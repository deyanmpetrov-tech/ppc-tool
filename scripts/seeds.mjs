// Runs every suite under several random seeds. Usage: node scripts/seeds.mjs [count=10] [first=1]
import { spawnSync } from 'node:child_process';
const count = Number(process.argv[2] ?? 10), first = Number(process.argv[3] ?? 1); let bad = 0;
for (let seed = first; seed < first + count; seed++) {
  const r = spawnSync('npx', ['vitest', 'run'], { env: { ...process.env, SEED: String(seed) }, encoding: 'utf8' });
  const line = (r.stdout.match(/Tests\s+.*/) ?? ['no result'])[0].trim();
  const failed = [...new Set([...r.stdout.matchAll(/FAIL\s+(.*)/g)].map((m) => m[1]))], why = [...r.stdout.matchAll(/AssertionError: (.*)/g)].map((m) => m[1]);
  if (why.length) failed.push(...why.map((w) => '  ' + w));
  console.log(`seed ${seed}: ${line}${failed.length ? '\n  ' + failed.join('\n  ') : ''}`);
  if (r.status !== 0) bad++;
}
console.log(bad ? `${bad} of ${count} seeds failed` : `all ${count} seeds green`);
process.exit(bad ? 1 : 0);
