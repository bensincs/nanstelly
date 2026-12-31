// Bundles the shared app into dist/. 
import { build } from 'esbuild';
import { cpSync, existsSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
cpSync('web', 'dist', { recursive: true }); for (const f of readdirSync('dist')) if (f !== 'app.js' && !existsSync('web/' + f)) rmSync('dist/' + f, { recursive: true, force: true });   // tidied, not emptied: the development server may be building too
await build({
  entryPoints: ['src/main.jsx'], outfile: 'dist/app.js', bundle: true, minify: true, format: 'iife',
  target: ['chrome63', 'safari13'], supported: { destructuring: true }, jsx: 'automatic', jsxImportSource: 'preact', define: { VERSION: JSON.stringify(version) },
});
writeFileSync('dist/index.html', readFileSync('web/index.html', 'utf8').replace(/VERSION/g, version));
