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
  await call('admin.users.approve', { id: member.user.id });
  await assert.rejects(call('admin.overview', {}, s2), /لمسؤول المنصة/);
});

test('new accounts wait for approval before they can use the platform', async () => {
  const { core, call, session } = memoryCore();
  await core.ensureSeed();
  const owner = await call('auth.register', { name: 'Owner', email: 'o@x.org', password: 'password1' });
  assert.equal(owner.user.status, 'active', 'the first account is never pending');
  const t = { id: null };
  const reg = await call('auth.register', { name: 'New Teacher', email: 'new@x.org', password: 'password1' }, t);
  assert.equal(reg.user.status, 'pending');
  assert.ok(t.id, 'a pending account is signed in so it can see the waiting screen');
  const me = await call('auth.me', {}, t);
  assert.equal(me.user.status, 'pending');
  await assert.rejects(call('me.state', {}, t), (err) => err.code === 'pending_approval' && err.status === 403);
  await assert.rejects(call('progress.set', { courseId: 'google-genai-educators', status: 'saved' }, t), (err) => err.code === 'pending_approval');
  // Signing out and in again does not get around it.
  await call('auth.logout', {}, t);
  await call('auth.login', { email: 'new@x.org', password: 'password1' }, t);
  await assert.rejects(call('me.state', {}, t), (err) => err.code === 'pending_approval');

  const cat = await call('catalog.get', {}, session);
  assert.equal(cat.community.members, 1, 'pending accounts are not counted as members');
  assert.equal(cat.community.pending, 1, 'admins see how many are waiting');
  const pub = await call('catalog.get', {}, t);
  assert.equal(pub.community.pending, undefined, 'only admins see the waiting count');
  assert.equal(pub.settings.requireApproval, true);
  const ov = await call('admin.overview', {}, session);
  assert.equal(ov.users, 1);
  assert.equal(ov.pendingUsers, 1);
  const list = await call('admin.users.list', {}, session);
  assert.equal(list.users[0].status, 'pending', 'waiting accounts come first');

  await assert.rejects(call('admin.users.approve', { id: reg.user.id }, t), (err) => err.code === 'pending_approval');
  await call('admin.users.approve', { id: reg.user.id }, session);
  const state = await call('me.state', {}, t);
  assert.deepEqual(state.progress, []);
  assert.equal((await call('admin.overview', {}, session)).pendingUsers, 0);
});

test('approval can be turned off, and existing accounts stay approved', async () => {
  const { core, db, call } = memoryCore();
  await core.ensureSeed();
  await call('auth.register', { name: 'Owner', email: 'o@x.org', password: 'password1' });
  const legacy = { id: 'old-user', name: 'Old Member', email: 'old@x.org', role: 'member', passHash: 'h:password1', passSalt: 's' };
  db.put('users', legacy);
  const old = { id: null };
  await call('auth.login', { email: 'old@x.org', password: 'password1' }, old);
  await call('me.state', {}, old);
  await call('admin.settings.save', { settings: { requireApproval: false } });
  const reg = await call('auth.register', { name: 'Open Signup', email: 'open@x.org', password: 'password1' }, { id: null });
  assert.equal(reg.user.status, 'active');
  assert.equal((await call('catalog.get')).settings.requireApproval, false);
});

test('making a pending account an admin also approves it', async () => {
  const { core, call } = memoryCore();
  await core.ensureSeed();
  await call('auth.register', { name: 'Owner', email: 'o@x.org', password: 'password1' });
  const t = { id: null };
  const reg = await call('auth.register', { name: 'Deputy', email: 'd@x.org', password: 'password1' }, t);
  await call('admin.users.update', { id: reg.user.id, role: 'admin' });
  await call('admin.overview', {}, t);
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
