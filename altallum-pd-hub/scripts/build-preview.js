// Builds dist/irtiqa-preview.html: the whole platform in ONE file that opens by double-click,
// without a server. In that mode accounts and progress live in the browser (preview mode).
//   npm run build:preview
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(ROOT, 'dist', 'irtiqa-preview.html');

const result = await build({
  entryPoints: [path.join(ROOT, 'src/app.js')],
  bundle: true,
  format: 'iife',
  minify: true,
  target: ['es2020'],
  write: false,
  legalComments: 'none',
  charset: 'utf8',
});
const js = result.outputFiles[0].text;
const css = fs.readFileSync(path.join(ROOT, 'assets/styles.css'), 'utf8');
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'assets/logo.png')).toString('base64');

// Static references in index.html (favicon, loading screen) first, then inline the CSS and JS.
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replaceAll('assets/logo.png', logo);
html = html
  .replace('<link rel="stylesheet" href="assets/styles.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="src/app.js"></script>', () => `<script>window.IRTIQA_LOGO = ${JSON.stringify(logo)};</script>\n<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`Built ${path.relative(ROOT, out)} (${Math.round(html.length / 1024)} KB)`);
