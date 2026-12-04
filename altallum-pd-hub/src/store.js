// Picks where data lives:
//   - "server": the page is served by server/server.js → shared accounts in SQLite.
//   - "local":  no server (opened as a file or a static preview) → everything in this browser's localStorage.
import { createCore, AppError } from '../shared/core.js';

export async function createStore() {
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    try {
      const r = await fetch('api/health', { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        if (j && j.app === 'irtiqa') return apiStore();
      }
    } catch {
      /* no server: fall through to local mode */
    }
  }
  return localStore();
}

function apiStore() {
  return {
    mode: 'server',
    async call(method, params = {}) {
      let res;
      try {
        res = await fetch('api/rpc', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-Irtiqa': '1' },
          body: JSON.stringify({ method, params }),
        });
      } catch {
        throw new AppError('offline', 'تعذّر الاتصال بالخادم. تحقّق من الإنترنت وحاول مرة أخرى.', 0);
      }
      let body = null;
      try {
        body = await res.json();
      } catch {
        throw new AppError('server_error', 'استجابة غير متوقعة من الخادم.', res.status);
      }
      if (!body.ok) throw new AppError(body.error?.code || 'error', body.error?.message || 'حدث خطأ.', res.status, body.error?.messageEn || '');
      return body.data;
    },
  };
}

// ───── local (preview) mode ─────
const PREFIX = 'irtiqa:v1:';

function storageAvailable() {
  try {
    const k = PREFIX + 'probe';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

function localStore() {
  const persistent = storageAvailable();
  const memory = new Map();
  const cache = {};
  const read = (key) => (persistent ? localStorage.getItem(PREFIX + key) : memory.get(key) ?? null);
  const write = (key, value) => (persistent ? localStorage.setItem(PREFIX + key, value) : memory.set(key, value));
  const remove = (key) => (persistent ? localStorage.removeItem(PREFIX + key) : memory.delete(key));
  const coll = (c) => {
    if (!cache[c]) {
      try {
        cache[c] = JSON.parse(read(c) || '{}') || {};
      } catch {
        cache[c] = {};
      }
    }
    return cache[c];
  };
  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const db = {
    all: (c) => Object.values(coll(c)).map(clone),
    get: (c, id) => clone(coll(c)[id] ?? null),
    put: (c, obj) => {
      coll(c)[obj.id] = clone(obj);
      write(c, JSON.stringify(coll(c)));
    },
    del: (c, id) => {
      delete coll(c)[id];
      write(c, JSON.stringify(coll(c)));
    },
  };
  const core = createCore({
    db,
    hashPassword: browserHash,
    verifyPassword: browserVerify,
    makeId: () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`),
  });
  let seeded = false;
  return {
    mode: 'local',
    persistent,
    async call(method, params = {}) {
      if (!seeded) {
        await core.ensureSeed();
        seeded = true;
      }
      const sid = read('session');
      const ctx = {
        user: sid ? db.get('users', sid) : null,
        login: (id) => write('session', id),
        logout: () => remove('session'),
      };
      // Return a copy so the UI never shares objects with the "database".
      return clone(await core.handle(method, params, ctx));
    },
  };
}

const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function pbkdf2(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 120000 }, key, 256);
  return toHex(bits);
}

function weakHash(password, salt) {
  // Only used if WebCrypto is unavailable (very old browsers). Preview mode only.
  let h = 2166136261;
  for (const ch of salt + password) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return 'w' + (h >>> 0).toString(16);
}

async function browserHash(password) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = crypto.subtle ? await pbkdf2(password, salt) : weakHash(password, salt);
  return { hash, salt };
}

async function browserVerify(password, hash, salt) {
  if (!hash || !salt) return false;
  const h = hash.startsWith('w') ? weakHash(password, salt) : await pbkdf2(password, salt);
  return h === hash;
}
