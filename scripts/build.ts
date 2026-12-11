/** Bundles the interface into web/app.js. */
import { build } from 'esbuild';
await build({ entryPoints: ['src/ui/app.ts'], bundle: true, format: 'iife', target: 'es2022', outfile: 'web/app.js', logLevel: 'warning' });
console.log('built web/app.js');
