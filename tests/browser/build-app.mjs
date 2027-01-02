// Bundles the real entry (src/main.tsx -> App -> TrainingPlanner + S8) for browser verification.
// Uses esbuild (a Vite dependency). CSS is emitted when present; set NODE_PATH if react is not in ./node_modules.
import { createRequire } from 'node:module';
const { build } = createRequire(import.meta.url)('esbuild'); // CJS require honours NODE_PATH
import fs from 'node:fs';
const out = process.argv[2] || 'dist-browser';
fs.mkdirSync(out, { recursive: true });
await build({
  entryPoints: ['src/main.tsx'], bundle: true, outfile: `${out}/app.js`, format: 'esm', jsx: 'automatic',
  loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning',
  nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean),
});
fs.writeFileSync(`${out}/index.html`, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Y-FORMS</title></head><body><div id="root"></div><script type="module" src="./app.js"></script></body></html>');
console.log('built', out);
