/** Bundles the interface and writes synthetic demo data for the prototypes. */
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { demoState } from '../src/app/demo';

await build({ entryPoints: ['src/ui/app.ts'], bundle: true, format: 'iife', target: 'es2022', outfile: 'prototypes/app.js', logLevel: 'warning' });
const main = demoState({ seed: Number(process.env.DEMO_SEED ?? 3) }, 150).vm, quiet = demoState({ seed: 21, quietShare: 1 }, 110).vm;
writeFileSync('prototypes/data.js', `window.DATA = ${JSON.stringify({ main, quiet })};\n`);
console.log('built: today', main.today.length, 'followed', main.followed.length, 'quiet today', quiet.today.length);
