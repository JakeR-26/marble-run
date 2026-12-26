// Bundles src/main.ts and inlines it into one static dist/index.html. `--serve [port]` rebuilds on request.
import esbuild from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { createServer } from 'node:http';
const root = new URL('..', import.meta.url).pathname;
export async function build(entry = 'src/main.ts', minify = true) {
  const r = await esbuild.build({ absWorkingDir: root, entryPoints: [entry], bundle: true, write: false, outfile: 'out.js', format: 'iife', target: 'es2022', minify, legalComments: 'none', loader: { '.css': 'text', '.woff2': 'dataurl', '.svg': 'text' }, logLevel: 'warning' });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  return readFileSync(root + 'src/index.html', 'utf8').replace('<!--SCRIPT-->', () => `<script>${js}</script>`);
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const k = process.argv.indexOf('--serve');
  if (k < 0) { const html = await build(); mkdirSync(root + 'dist', { recursive: true }); writeFileSync(root + 'dist/index.html', html); console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB'); }
  else { const port = +(process.argv[k + 1] || 5173); createServer(async (q, s) => { try { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(await build('src/main.ts', false)); } catch (e) { s.statusCode = 500; s.end(String(e)); } }).listen(port, () => console.log('http://localhost:' + port)); }
}
