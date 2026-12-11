/**
 * Append-only store for the decision log.
 * - One JSON line per event, flushed to disk before the event takes effect.
 * - Every line carries a keyed hash of itself and the line before (a chain). The key lives in a
 *   different folder, so a line that was edited, inserted or copied from another log is detected.
 * - The first line names the set of accounts the log belongs to; a log for other accounts is refused.
 * - One process at a time (lock file). The file is a regular file outside any git work tree.
 */
import { appendFileSync, closeSync, constants, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import type { LogEvent } from '../engine/desk';

export function defaultDataDir(): string {
  if (process.env.PPC_DESK_DATA) return resolve(process.env.PPC_DESK_DATA);
  return process.platform === 'darwin' ? join(homedir(), 'Library', 'Application Support', 'ppc-decision-desk') : join(homedir(), '.ppc-decision-desk');
}
/** The key that signs log lines is kept apart from the log itself. */
export function defaultKeyDir(): string {
  if (process.env.PPC_DESK_KEYS) return resolve(process.env.PPC_DESK_KEYS);
  return join(homedir(), '.config', 'ppc-decision-desk');
}
function insideGitTree(dir: string): boolean { for (let d = dir; ; d = dirname(d)) { if (existsSync(join(d, '.git'))) return true; if (dirname(d) === d) return false; } }
function assertOutsideRepo(path: string) {
  const repo = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'));
  if (path === repo || path.startsWith(repo + sep) || insideGitTree(path)) throw new Error('The data folder must be outside the repository.');
}
function privateDir(dir: string): string {
  const want = resolve(dir);
  for (let d = want; ; d = dirname(d)) { if (existsSync(d)) { assertOutsideRepo(realpathSync(d)); break; } if (dirname(d) === d) break; } // checked BEFORE anything is created
  mkdirSync(want, { recursive: true, mode: 0o700 });
  const full = realpathSync(want); assertOutsideRepo(full);
  try { chmodSync(full, 0o700); } catch { /* not ours to change */ }
  return full;
}
function loadKey(keyDir: string): Buffer {
  const f = join(keyDir, 'log.key');
  if (!existsSync(f)) writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' });
  const st = lstatSync(f); if (!st.isFile()) throw new Error('The signing key must be a regular file.');
  const text = readFileSync(f, 'utf8').trim();
  if (!/^[0-9a-f]{64}$/.test(text)) throw new Error('The signing key file is damaged (it must hold 64 hex characters). Restore it from backup, or move it away to start a new log.');
  try { chmodSync(f, 0o600); } catch { /* not ours to change */ }
  return Buffer.from(text, 'hex');
}

export interface LoadResult { events: unknown[]; /** lines that could not be read, failed the chain, or followed a break; plus one if the log is shorter than last time */ skipped: number; /** the log on disk ends earlier than the desk last wrote it: something was removed */ rolledBack: boolean }

export function openStore(dir: string, name: string, fingerprint = 'default', keyDir = defaultKeyDir()) {
  const full = privateDir(dir), keys = privateDir(keyDir); // real locations, outside any repository, private
  if (full === keys) throw new Error('The signing key must be kept in a different folder from the decision log.');
  const file = join(full, `${name}.jsonl`), lock = join(full, `${name}.lock`);
  if (existsSync(file)) {
    const st = lstatSync(file);
    if (!st.isFile()) throw new Error('The decision log must be a regular file, not a link or a device.');
    assertOutsideRepo(dirname(realpathSync(file)));
  }
  // one process at a time: a second desk on the same log would overwrite decisions
  const takeLock = () => writeFileSync(lock, String(process.pid), { mode: 0o600, flag: 'wx' }); // created only if absent; never follows a link
  try { takeLock(); } catch {
    if (lstatSync(lock).isSymbolicLink() || !lstatSync(lock).isFile()) throw new Error('The lock file must be a regular file, not a link.');
    const pid = Number(readFileSync(lock, 'utf8')); let alive = false;
    try { if (pid > 0 && pid !== process.pid) { process.kill(pid, 0); alive = true; } } catch { alive = false; }
    if (alive) throw new Error(`Another desk (process ${pid}) is already using this decision log. Close it first.`);
    rmSync(lock, { force: true }); takeLock();
  }
  const release = () => { try { if (existsSync(lock) && readFileSync(lock, 'utf8') === String(process.pid)) rmSync(lock, { force: true }); } catch { /* best effort */ } };
  process.once('exit', release);

  const key = loadKey(keys), stateFile = join(keys, `${name}.state`);
  // every line is bound to this set of accounts, to the line before it, and to the key
  const mac = (prev: string, body: string) => createHmac('sha256', key).update(fingerprint).update('\n').update(prev).update('\n').update(body).digest('hex').slice(0, 32);
  let last = '';
  const write = (body: string) => {
    const fd = openSync(file, constants.O_WRONLY | constants.O_APPEND | constants.O_CREAT | constants.O_NOFOLLOW, 0o600);
    try { const m = mac(last, body); appendFileSync(fd, `${body}\t${m}\n`); fsyncSync(fd); last = m; } finally { closeSync(fd); }
    writeFileSync(stateFile, last, { mode: 0o600 }); // kept beside the key: where the log ended, so a shortened log is noticed
  };

  return {
    file, release,
    /** Reads the log. Stops trusting at the first line that is torn, edited, or out of chain. */
    load(): LoadResult {
      const header = JSON.stringify({ type: 'header', fingerprint });
      const expected = existsSync(stateFile) ? readFileSync(stateFile, 'utf8').trim() : '';
      if (!existsSync(file) || readFileSync(file, 'utf8').length === 0) { write(header); return { events: [], skipped: expected ? 1 : 0, rolledBack: expected !== '' }; }
      const raw = readFileSync(file, 'utf8');
      const lines = raw.split('\n'); const complete = raw.endsWith('\n') ? lines.slice(0, -1) : lines;
      const events: unknown[] = []; let skipped = 0, broken = false, prev = '', sawExpected = expected === '';
      complete.forEach((line, i) => {
        const tab = line.lastIndexOf('\t'), body = tab >= 0 ? line.slice(0, tab) : line, m = tab >= 0 ? line.slice(tab + 1) : '';
        if (i === 0 && body.startsWith('{"type":"header"') && body !== header) throw new Error('This decision log belongs to a different set of accounts. It was not loaded.');
        if (i === 0 && line.trim() === '') { broken = true; skipped++; return; } // a log must start with its signed header
        if (broken) { // only a signed "resume" marker written by the desk itself re-opens the chain
          if (tab >= 0 && body.startsWith('{"type":"resume"') && mac(prev, body) === m) { broken = false; prev = m; if (m === expected) sawExpected = true; } else if (line.trim()) skipped++;
          return;
        }
        if (tab < 0 || mac(prev, body) !== m) { broken = true; if (line.trim()) skipped++; return; }
        if (i > 0) { try { events.push(JSON.parse(body)); } catch { broken = true; skipped++; return; } }
        prev = m; if (m === expected) sawExpected = true;
      });
      last = prev;
      // a torn or untrusted tail must never swallow the next decision: start a fresh line and re-anchor the chain
      const hadSkips = skipped > 0; skipped = hadSkips ? skipped : 0;
      if (broken || !raw.endsWith('\n')) { const fd = openSync(file, constants.O_WRONLY | constants.O_APPEND | constants.O_NOFOLLOW); try { appendFileSync(fd, (raw.endsWith('\n') ? '' : '\n')); fsyncSync(fd); } finally { closeSync(fd); } write(JSON.stringify({ type: 'resume', after: skipped })); }
      try { chmodSync(file, 0o600); } catch { /* not ours to change */ }
      const rolledBack = !sawExpected; if (rolledBack) skipped++; // the place where the desk last stopped writing is gone: lines were removed
      writeFileSync(stateFile, last, { mode: 0o600 });
      return { events: events.filter((e) => (e as { type?: string }).type !== 'resume'), skipped, rolledBack };
    },
    append(e: LogEvent) { write(JSON.stringify(e)); },
  };
}
