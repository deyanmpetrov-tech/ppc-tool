/**
 * Append-only store for the decision log: one JSON line per event, flushed to disk before the
 * event takes effect. The file lives OUTSIDE the repository; a path inside it is refused, so
 * client data cannot be committed by accident.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, openSync, fsyncSync, closeSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import type { LogEvent } from '../engine/desk';

export function defaultDataDir(): string {
  if (process.env.PPC_DESK_DATA) return resolve(process.env.PPC_DESK_DATA);
  return process.platform === 'darwin' ? join(homedir(), 'Library', 'Application Support', 'ppc-decision-desk') : join(homedir(), '.ppc-decision-desk');
}
function insideGitTree(dir: string): boolean { for (let d = dir; ; d = dirname(d)) { if (existsSync(join(d, '.git'))) return true; if (dirname(d) === d) return false; } }
export function openStore(dir: string, name: string) {
  mkdirSync(resolve(dir), { recursive: true });
  const full = realpathSync(resolve(dir)); // follow symlinks: the real location is what matters
  const repo = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'));
  if (full === repo || full.startsWith(repo + sep) || insideGitTree(full)) throw new Error('The data folder must be outside the repository.');
  const file = join(full, `${name}.jsonl`);
  return {
    file,
    /** Lines that cannot be read are counted, never silently dropped. */
    load(): { events: unknown[]; skipped: number } {
      if (!existsSync(file)) return { events: [], skipped: 0 };
      const events: unknown[] = []; let skipped = 0;
      for (const line of readFileSync(file, 'utf8').split('\n')) { if (!line.trim()) continue; try { events.push(JSON.parse(line)); } catch { skipped++; } }
      return { events, skipped };
    },
    append(e: LogEvent) { const fd = openSync(file, 'a'); try { appendFileSync(fd, JSON.stringify(e) + '\n'); fsyncSync(fd); } finally { closeSync(fd); } },
  };
}
