// Builds dist/irtiqa-hostinger.zip: the files a Node.js host needs to run the platform, without
// tests, build tools or local data. Upload it in hPanel as a Node.js web app (see HOSTINGER.md).
//   npm run build:deploy
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'dist');
const STAGE = path.join(OUT_DIR, 'irtiqa-hostinger');
const ZIP = path.join(OUT_DIR, 'irtiqa-hostinger.zip');

fs.rmSync(STAGE, { recursive: true, force: true });
fs.rmSync(ZIP, { force: true });
fs.mkdirSync(STAGE, { recursive: true });

for (const item of ['index.html', 'app.cjs', 'assets', 'src', 'shared', 'server', 'HOSTINGER.md']) {
  fs.cpSync(path.join(ROOT, item), path.join(STAGE, item), { recursive: true });
}

// No dependencies to install on the host: Node's built-ins are enough.
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const runtime = {
  name: pkg.name,
  version: pkg.version,
  private: true,
  type: 'module',
  description: pkg.description,
  engines: pkg.engines,
  main: 'app.cjs',
  scripts: { start: 'node app.cjs' },
};
fs.writeFileSync(path.join(STAGE, 'package.json'), JSON.stringify(runtime, null, 2) + '\n');

execFileSync('zip', ['-qr', ZIP, '.'], { cwd: STAGE });
fs.rmSync(STAGE, { recursive: true, force: true });
console.log(`Built ${path.relative(ROOT, ZIP)} (${Math.round(fs.statSync(ZIP).size / 1024)} KB)`);
