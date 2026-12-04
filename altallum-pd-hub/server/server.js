// Irtiqa PD platform server. No npm dependencies: Node 22.13+ built-ins only.
//   node server/server.js            → http://localhost:8080
// Environment variables:
//   PORT          port to listen on (default 8080)
//   DATA_DIR      where the SQLite database is stored (default ./data). A leading ~ means the home folder:
//                 on hosts that replace the app folder on each deploy (Hostinger), use ~/irtiqa-data.
//   ADMIN_EMAIL   this email becomes an admin when it registers (the first account is always admin)
//   COOKIE_SECURE set to 1 to force Secure cookies (set automatically behind an https proxy)

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createCore, AppError, englishMessage } from '../shared/core.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 8080);
const DATA_DIR = path.resolve((process.env.DATA_DIR || path.join(ROOT, 'data')).replace(/^~(?=$|[\\/])/, os.homedir()));
const DATA_OUTSIDE_APP = path.relative(ROOT, DATA_DIR).startsWith('..') || path.isAbsolute(path.relative(ROOT, DATA_DIR));
const SESSION_DAYS = 30;
const COOKIE = 'irtiqa_sid';

fs.mkdirSync(DATA_DIR, { recursive: true });
const sqlite = new DatabaseSync(path.join(DATA_DIR, 'irtiqa.db'));
sqlite.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS records (
    coll TEXT NOT NULL,
    id   TEXT NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY (coll, id)
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    expires    INTEGER NOT NULL
  );
`);

const q = {
  all: sqlite.prepare('SELECT data FROM records WHERE coll = ?'),
  get: sqlite.prepare('SELECT data FROM records WHERE coll = ? AND id = ?'),
  put: sqlite.prepare('INSERT INTO records (coll, id, data) VALUES (?, ?, ?) ON CONFLICT(coll, id) DO UPDATE SET data = excluded.data'),
  del: sqlite.prepare('DELETE FROM records WHERE coll = ? AND id = ?'),
  sessGet: sqlite.prepare('SELECT user_id, expires FROM sessions WHERE token_hash = ?'),
  sessPut: sqlite.prepare('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)'),
  sessDel: sqlite.prepare('DELETE FROM sessions WHERE token_hash = ?'),
  sessDelUser: sqlite.prepare('DELETE FROM sessions WHERE user_id = ?'),
  sessPurge: sqlite.prepare('DELETE FROM sessions WHERE expires < ?'),
};

const db = {
  all: (coll) => q.all.all(coll).map((r) => JSON.parse(r.data)),
  get: (coll, id) => {
    const r = q.get.get(coll, String(id));
    return r ? JSON.parse(r.data) : null;
  },
  put: (coll, obj) => {
    q.put.run(coll, String(obj.id), JSON.stringify(obj));
  },
  del: (coll, id) => {
    q.del.run(coll, String(id));
  },
};

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, hash, salt) {
  if (!hash || !salt) return false;
  const a = crypto.scryptSync(password, salt, 64);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const core = createCore({
  db,
  hashPassword,
  verifyPassword,
  makeId: () => crypto.randomUUID(),
  ownerEmail: process.env.ADMIN_EMAIL || '',
  onUserDeleted: (id) => q.sessDelUser.run(id),
});
if (await core.ensureSeed()) console.log('Seeded the course catalogue.');

// ───── sessions ─────
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function isHttps(req) {
  return process.env.COOKIE_SECURE === '1' || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function cookieHeader(req, value, maxAge) {
  const parts = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (isHttps(req)) parts.push('Secure');
  return parts.join('; ');
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const row = q.sessGet.get(sha(token));
  if (!row || row.expires < Date.now()) return null;
  return db.get('users', row.user_id);
}

// ───── rate limiting for sign-in / sign-up ─────
const attempts = new Map();
function rateLimited(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  attempts.set(ip, list);
  return list.length > 20;
}
setInterval(() => {
  q.sessPurge.run(Date.now());
  const now = Date.now();
  for (const [ip, list] of attempts) if (!list.some((t) => now - t < 10 * 60 * 1000)) attempts.delete(ip);
}, 60 * 60 * 1000).unref();

// ───── static files ─────
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};
const PUBLIC_DIRS = ['assets', 'src', 'shared'];

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https: data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'",
};

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath).replace(/^\/+/, '');
  if (rel === '' || rel === 'index.html') rel = 'index.html';
  else if (!PUBLIC_DIRS.includes(rel.split('/')[0])) rel = 'index.html';
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'text/plain', 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'text/plain; charset=utf-8', 'Not found');
    const ext = path.extname(file).toLowerCase();
    const longCache = rel.startsWith('assets/') && ext !== '.css';
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': longCache ? 'public, max-age=86400' : 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function send(res, status, type, body, extra = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': type, 'Cache-Control': 'no-store', ...extra });
  res.end(body);
}

function readBody(req, limit = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new AppError('too_large', 'حجم الطلب كبير جدًا.', 413));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function handleRpc(req, res) {
  const extraHeaders = {};
  try {
    if (!String(req.headers['content-type'] || '').startsWith('application/json') || req.headers['x-irtiqa'] !== '1') {
      throw new AppError('bad_request', 'طلب غير صالح.', 400);
    }
    const body = JSON.parse((await readBody(req)) || '{}');
    const method = String(body.method || '');
    if ((method === 'auth.login' || method === 'auth.register') && rateLimited(req)) {
      throw new AppError('rate_limited', 'محاولات كثيرة. انتظر عشر دقائق ثم حاول مرة أخرى.', 429);
    }
    const ctx = {
      user: currentUser(req),
      login: (userId) => {
        const token = crypto.randomBytes(32).toString('hex');
        q.sessPut.run(sha(token), userId, Date.now() + SESSION_DAYS * 86400 * 1000);
        extraHeaders['Set-Cookie'] = cookieHeader(req, token, SESSION_DAYS * 86400);
      },
      logout: () => {
        const token = parseCookies(req.headers.cookie)[COOKIE];
        if (token) q.sessDel.run(sha(token));
        extraHeaders['Set-Cookie'] = cookieHeader(req, '', 0);
      },
    };
    const data = await core.handle(method, body.params, ctx);
    send(res, 200, 'application/json; charset=utf-8', JSON.stringify({ ok: true, data }), extraHeaders);
  } catch (err) {
    const known = err instanceof AppError;
    if (!known) console.error(err);
    const status = known ? err.status : err instanceof SyntaxError ? 400 : 500;
    const message = known ? err.message : 'حدث خطأ غير متوقع في الخادم. حاول مرة أخرى.';
    const messageEn = known ? err.messageEn : englishMessage(message);
    send(res, status, 'application/json; charset=utf-8', JSON.stringify({ ok: false, error: { code: known ? err.code : 'server_error', message, messageEn } }), extraHeaders);
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/health') {
    // dataOutsideApp: false means a redeploy that replaces the app folder would also replace the database.
    return send(res, 200, 'application/json', JSON.stringify({ ok: true, app: 'irtiqa', mode: 'server', dataOutsideApp: DATA_OUTSIDE_APP }));
  }
  if (url.pathname === '/api/rpc') {
    if (req.method !== 'POST') return send(res, 405, 'text/plain', 'Method not allowed', { Allow: 'POST' });
    return handleRpc(req, res);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain', 'Method not allowed');
  serveStatic(req, res, url.pathname);
});

server.listen(PORT, () => {
  console.log(`Irtiqa is running on http://localhost:${PORT}`);
  console.log(`Database: ${path.join(DATA_DIR, 'irtiqa.db')}`);
  if (!process.env.DATA_DIR) console.log('Note: the database is inside the app folder. If your host replaces that folder on each deploy, set DATA_DIR=~/irtiqa-data.');
});
