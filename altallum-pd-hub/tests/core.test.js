import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createCore, computeStats } from '../shared/core.js';

function memoryCore(opts = {}) {
  const data = {};
  const coll = (c) => (data[c] ||= new Map());
  const db = {
    all: (c) => [...coll(c).values()].map((x) => structuredClone(x)),
    get: (c, id) => structuredClone(coll(c).get(id) ?? null),
    put: (c, o) => coll(c).set(o.id, structuredClone(o)),
    del: (c, id) => coll(c).delete(id),
  };
  const core = createCore({
    db,
    hashPassword: (p) => ({ hash: 'h:' + p, salt: 's' }),
    verifyPassword: (p, h) => h === 'h:' + p,
    makeId: () => crypto.randomUUID(),
    ...opts,
  });
  const session = { id: null };
  const call = (method, params = {}, as = session) =>
    core.handle(method, params, {
      user: as.id ? db.get('users', as.id) : null,
      login: (id) => (as.id = id),
      logout: () => (as.id = null),
    });
  return { core, db, call, session };
}

test('first account becomes admin, later ones are members', async () => {
  const { core, call } = memoryCore();
  await core.ensureSeed();
  const owner = await call('auth.register', { name: 'Owner', email: 'owner@school.org', password: 'password1' });
  assert.equal(owner.user.role, 'admin');
  assert.equal(owner.user.passHash, undefined, 'password hash must never leave the core');
  const s2 = { id: null };
  const member = await call('auth.register', { name: 'Teacher', email: 't@school.org', password: 'password1' }, s2);
  assert.equal(member.user.role, 'member');
  await assert.rejects(call('admin.overview', {}, s2), /لمسؤول المنصة/);
});

test('join code is required once set', async () => {
  const { core, call, session } = memoryCore();
  await core.ensureSeed();
  await call('auth.register', { name: 'Owner', email: 'o@x.org', password: 'password1' });
  await call('admin.settings.save', { settings: { joinCode: 'ALT2026' } });
  const guest = { id: null };
  await assert.rejects(call('auth.register', { name: 'A B', email: 'a@x.org', password: 'password1', joinCode: 'nope' }, guest), /رمز الانضمام/);
  const ok = await call('auth.register', { name: 'A B', email: 'a@x.org', password: 'password1', joinCode: 'alt2026' }, guest);
  assert.equal(ok.user.role, 'member');
  const cat = await call('catalog.get', {}, guest);
  assert.equal(cat.settings.joinCode, undefined, 'join code is hidden from members');
  assert.equal(cat.settings.hasJoinCode, true);
  assert.ok(session.id);
});

test('progress, points and leaderboard', async () => {
  const { core, call } = memoryCore();
  await core.ensureSeed();
  await call('auth.register', { name: 'Owner', email: 'o@x.org', password: 'password1' });
  await call('progress.set', { courseId: 'google-genai-educators', status: 'in_progress' });
  const done = await call('progress.set', { courseId: 'google-genai-educators', status: 'completed', certUrl: 'https://example.com/cert', reflection: 'سأستخدم الأوامر الواضحة في تخطيط درس العلوم القادم.' });
  assert.ok(done.progress.completedAt);
  assert.equal(done.progress.certVerified, false);
  await assert.rejects(call('progress.set', { courseId: 'google-genai-educators', certUrl: 'javascript:alert(1)' }), /https/);
  const state = await call('me.state');
  const catalog = await call('catalog.get');
  const stats = computeStats(state.progress, new Map(catalog.courses.map((c) => [c.id, c])), catalog.paths);
  assert.equal(stats.completed, 1);
  assert.equal(stats.points, 10 + 50 + 20 + 15);
  assert.ok(stats.badges.includes('finisher'));
  const lb = await call('leaderboard.get');
  assert.equal(lb.rows[0].points, stats.points);
});

test('admins manage courses; unsafe links are rejected', async () => {
  const { core, call } = memoryCore();
  await core.ensureSeed();
  await call('auth.register', { name: 'Owner', email: 'o@x.org', password: 'password1' });
  await assert.rejects(call('admin.courses.save', { course: { title: 'X', url: 'javascript:alert(1)', cats: ['ai'] } }), /https/);
  const saved = await call('admin.courses.save', { course: { title: 'New Course', url: 'https://example.com', cats: ['ai'], aud: ['teachers'] } });
  assert.equal(saved.course.id, 'new-course');
  await call('admin.courses.delete', { id: 'kaya-safeguarding' });
  const cat = await call('catalog.get');
  assert.ok(!cat.paths.some((p) => p.courses.includes('kaya-safeguarding')), 'deleted course is removed from paths');
  const merged = await call('admin.mergeSeed');
  assert.equal(merged.added, 1, 'merge restores the default course that was deleted');
});

test('the last admin cannot be demoted', async () => {
  const { core, call, session } = memoryCore();
  await core.ensureSeed();
  await call('auth.register', { name: 'Owner', email: 'o@x.org', password: 'password1' });
  await assert.rejects(call('admin.users.update', { id: session.id, role: 'member' }), /آخر مسؤول/);
});

test('ADMIN_EMAIL gets admin even when not first', async () => {
  const { core, call } = memoryCore({ ownerEmail: 'boss@x.org' });
  await core.ensureSeed();
  await call('auth.register', { name: 'First', email: 'first@x.org', password: 'password1' }, { id: null });
  const boss = await call('auth.register', { name: 'Boss', email: 'boss@x.org', password: 'password1' }, { id: null });
  assert.equal(boss.user.role, 'admin');
});
