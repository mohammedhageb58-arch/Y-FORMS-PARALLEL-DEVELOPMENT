// Builds the S7 demo into ONE self-contained HTML file (JS and CSS inlined, no network needed) so it can be opened on a phone or tablet.
// Uses esbuild (a dependency of vite). Usage: node scripts/build-s7-standalone.mjs [outFile]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const root = process.cwd();
const out = path.resolve(root, process.argv[2] ?? 'releases/s7-design-system/yforms-s7-design-system-demo.html');

const res = await esbuild.build({
  entryPoints: [path.join(root, 'src/s7-main.tsx')],
  bundle: true, write: false, minify: true, format: 'iife', target: 'es2020', jsx: 'automatic', outdir: path.join(root, '.s7-out'),
  define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none', logLevel: 'error',
  loader: { '.css': 'css' },
  nodePaths: (process.env.NODE_PATH ?? '').split(path.delimiter).filter(Boolean),
});
const js = res.outputFiles.find((f) => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
const css = res.outputFiles.find((f) => f.path.endsWith('.css')).text;
const template = fs.readFileSync(path.join(root, 's7-design-system.html'), 'utf8');
const html = template
  .replace('</head>', `<style>${css}</style>\n</head>`)
  .replace(/<script type="module" src="\/src\/s7-main\.tsx"><\/script>/, () => `<script>${js}</script>`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
const sha = crypto.createHash('sha256').update(html).digest('hex');
console.log(JSON.stringify({ file: path.relative(root, out), bytes: Buffer.byteLength(html), sha256: sha }));
