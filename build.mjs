// Bundles the shared app into dist/. One plain script, because LG TVs open the app from a file.
import { build } from 'esbuild';
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
rmSync('dist', { recursive: true, force: true });
cpSync('web', 'dist', { recursive: true });
await build({
  entryPoints: ['src/main.jsx'], outfile: 'dist/app.js', bundle: true, minify: true, format: 'iife',
  target: ['chrome63', 'safari13'], supported: { destructuring: true }, jsx: 'automatic', jsxImportSource: 'preact', define: { VERSION: JSON.stringify(version) },
});
writeFileSync('dist/index.html', readFileSync('web/index.html', 'utf8').replace(/VERSION/g, version));
