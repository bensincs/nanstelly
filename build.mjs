// Bundles the shared app into dist/. 
import { build } from 'esbuild';
import { cpSync, existsSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
cpSync('web', 'dist', { recursive: true }); for (const f of readdirSync('dist')) if (f !== 'app.js' && !existsSync('web/' + f)) rmSync('dist/' + f, { recursive: true, force: true });   // tidied, not emptied: the development server may be building too
await build({
  entryPoints: ['src/main.jsx'], outfile: 'dist/app.js', bundle: true, minify: true, format: 'iife',
  target: 'chrome63', supported: { destructuring: true }, jsx: 'automatic', jsxImportSource: 'preact', banner: { js: 'window.globalThis=window;window.queueMicrotask=window.queueMicrotask||function(f){Promise.resolve().then(f)};' },   // missing from older TVs
  define: { VERSION: JSON.stringify(version) },
});
writeFileSync('dist/index.html', readFileSync('web/index.html', 'utf8').replace(/VERSION/g, version));
