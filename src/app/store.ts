/**
 * Append-only store for the decision log: one JSON line per event, flushed to disk before the
 * event takes effect. The file lives OUTSIDE the repository; a path inside it is refused, so
 * client data cannot be committed by accident.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, openSync, fsyncSync, closeSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import type { LogEvent } from '../engine/desk';

export function defaultDataDir(): string {
  if (process.env.PPC_DESK_DATA) return resolve(process.env.PPC_DESK_DATA);
  return process.platform === 'darwin' ? join(homedir(), 'Library', 'Application Support', 'ppc-decision-desk') : join(homedir(), '.ppc-decision-desk');
}
export function openStore(dir: string, name: string, repoRoot = process.cwd()) {
  const full = resolve(dir), repo = resolve(repoRoot);
  if (full === repo || full.startsWith(repo + sep)) throw new Error('The data folder must be outside the repository.');
  mkdirSync(full, { recursive: true });
  const file = join(full, `${name}.jsonl`);
  return {
    file,
    load(): unknown[] {
      if (!existsSync(file)) return [];
      const out: unknown[] = [];
      for (const line of readFileSync(file, 'utf8').split('\n')) { if (!line.trim()) continue; try { out.push(JSON.parse(line)); } catch { /* a torn last line after a crash is skipped; earlier lines are intact */ } }
      return out;
    },
    append(e: LogEvent) { const fd = openSync(file, 'a'); try { appendFileSync(fd, JSON.stringify(e) + '\n'); fsyncSync(fd); } finally { closeSync(fd); } },
  };
}
