// Business logic of the platform. The same file runs in two places:
//   - on the Node server (data in SQLite, real shared accounts), and
//   - in the browser when no server is available (preview mode, data in localStorage).
// It never touches storage directly: it receives a small `db` adapter with all/get/put/del.

import { seedData, COURSES as SEED_COURSES, PATHS as SEED_PATHS, CATEGORIES as SEED_CATEGORIES, DEFAULT_SETTINGS, EN_FIELDS, SEED_VERSION, VERIFIED } from './seed.js';

// Every message is written in Arabic in the code; this table gives its English version.
const EN_MESSAGES = {
  'سجّل الدخول أولًا للمتابعة.': 'Sign in first to continue.',
  'اختر دورة أو مسارًا.': 'Choose a course or a path.',
  'اختر مجالًا واحدًا على الأقل.': 'Choose at least one field.',
  'أضف دورة واحدة على الأقل إلى المسار.': 'Add at least one course to the path.',
  'اكتب عنوان الدورة.': 'Enter the course title.',
  'اكتب بريدًا إلكترونيًا صحيحًا.': 'Enter a valid email address.',
  'رمز الانضمام غير صحيح. اطلبه من مسؤول التدريب في المدرسة.': 'That join code is not right. Ask the school’s training lead for it.',
  'البريد أو كلمة المرور غير صحيحة.': 'The email or password is not right.',
  'اكتب اسمك الكامل (حرفان على الأقل).': 'Enter your full name (at least 2 characters).',
  'كلمة المرور الحالية غير صحيحة.': 'Your current password is not right.',
  'طلب غير صالح.': 'Invalid request.',
  'حالة غير معروفة.': 'Unknown status.',
  'اكتب اسم الدورة المقترحة.': 'Enter the name of the course you suggest.',
  'اكتب اسم المسار.': 'Enter the path name.',
  'اكتب عنوان الإعلان.': 'Enter the announcement title.',
  'أضف رابط الدورة (يبدأ بـ https://).': 'Add the course link (starting with https://).',
  'رابط الدورة يجب أن يبدأ بـ https://': 'The course link must start with https://',
  'رابط الشهادة يجب أن يبدأ بـ https://': 'The certificate link must start with https://',
  'هذا البريد مسجّل بالفعل. سجّل الدخول بدلًا من ذلك.': 'This email already has an account. Sign in instead.',
  'هذه الصفحة لمسؤول المنصة فقط.': 'This page is for the platform admin only.',
  'لا يمكن إزالة صلاحية آخر مسؤول للمنصة.': 'You cannot remove the last admin of the platform.',
  'الدورة غير موجودة.': 'That course does not exist.',
  'هذه الدورة غير موجودة.': 'That course does not exist.',
  'المسار غير موجود.': 'That path does not exist.',
  'السجل غير موجود.': 'That record does not exist.',
  'العنصر غير موجود.': 'That item does not exist.',
  'المستخدم غير موجود.': 'That user does not exist.',
  'تعذّر الاتصال بالخادم. تحقّق من الإنترنت وحاول مرة أخرى.': 'Could not reach the server. Check your internet connection and try again.',
  'محاولات كثيرة. انتظر عشر دقائق ثم حاول مرة أخرى.': 'Too many attempts. Wait ten minutes, then try again.',
  'لا يمكنك حذف حسابك من هنا.': 'You cannot delete your own account here.',
  'لا يمكنك إزالة صلاحياتك بنفسك.': 'You cannot remove your own admin rights.',
  'استجابة غير متوقعة من الخادم.': 'Unexpected response from the server.',
  'حجم الطلب كبير جدًا.': 'The request is too large.',
  'طلب غير معروف.': 'Unknown request.',
  'كلمة المرور 8 أحرف على الأقل.': 'The password needs at least 8 characters.',
  'كلمة المرور الجديدة 8 أحرف على الأقل.': 'The new password needs at least 8 characters.',
  'كلمة المرور طويلة جدًا.': 'The password is too long.',
  'حدث خطأ غير متوقع في الخادم. حاول مرة أخرى.': 'Something went wrong on the server. Try again.',
  'حدث خطأ.': 'Something went wrong.',
  'حسابك بانتظار موافقة مسؤول المنصة.': 'Your account is waiting for the platform admin to approve it.',
};

export class AppError extends Error {
  constructor(code, message, status = 400, messageEn = '') {
    super(message);
    this.code = code;
    this.status = status;
    this.messageEn = messageEn || EN_MESSAGES[message] || message;
  }
}

export function englishMessage(message) {
  return EN_MESSAGES[message] || message;
}

export const TRACKS = {
  teacher: 'معلم/ة',
  admin_staff: 'إداري/ة',
  leader: 'قيادة مدرسية',
};
export const TRACKS_EN = {
  teacher: 'Teacher',
  admin_staff: 'Administrative staff',
  leader: 'School leadership',
};

export const STATUS_LABELS = {
  saved: 'في خطتي',
  in_progress: 'أتعلّمها الآن',
  completed: 'أكملتها',
};
export const STATUS_LABELS_EN = {
  saved: 'In my plan',
  in_progress: 'Learning now',
  completed: 'Completed',
};

export const CERT_TYPES = {
  free: { label: 'شهادة مجانية', short: 'شهادة مجانية', labelEn: 'Free certificate', shortEn: 'Free certificate' },
  badge: { label: 'شارة رقمية مجانية', short: 'شارة مجانية', labelEn: 'Free digital badge', shortEn: 'Free badge' },
  exam: { label: 'تدريب مجاني واعتماد برسوم رمزية', short: 'اعتماد برسوم رمزية', labelEn: 'Free training, low-fee certification exam', shortEn: 'Low-fee certification' },
  paid: { label: 'دراسة مجانية والشهادة اختيارية برسوم', short: 'الشهادة اختيارية', labelEn: 'Free to study, optional paid certificate', shortEn: 'Optional paid certificate' },
  none: { label: 'مورد رسمي مجاني بلا شهادة', short: 'مورد مجاني', labelEn: 'Free official resource, no certificate', shortEn: 'Free resource' },
};

export const LEVELS = [
  { min: 0, name: 'بداية الرحلة', nameEn: 'Getting started' },
  { min: 60, name: 'مستكشف', nameEn: 'Explorer' },
  { min: 200, name: 'متعلّم نشط', nameEn: 'Active learner' },
  { min: 450, name: 'ممارس متميز', nameEn: 'Skilled practitioner' },
  { min: 800, name: 'خبير تطوير', nameEn: 'Development expert' },
  { min: 1300, name: 'سفير التعلّم', nameEn: 'Learning ambassador' },
];

export const POINTS = { started: 10, completed: 50, cert: 20, verified: 30, reflection: 15, path: 100 };

export const BADGES = [
  { id: 'first-step', name: 'أول خطوة', desc: 'بدأت أول دورة', nameEn: 'First step', descEn: 'Started your first course', icon: 'flag' },
  { id: 'finisher', name: 'المنجز', desc: 'أكملت أول دورة', nameEn: 'Finisher', descEn: 'Completed your first course', icon: 'check' },
  { id: 'five', name: 'خماسي الإنجاز', desc: 'أكملت 5 دورات', nameEn: 'High five', descEn: 'Completed 5 courses', icon: 'star' },
  { id: 'ten', name: 'نجم التطوير', desc: 'أكملت 10 دورات', nameEn: 'Development star', descEn: 'Completed 10 courses', icon: 'trophy' },
  { id: 'ai-explorer', name: 'مستكشف الذكاء الاصطناعي', desc: 'أكملت دورتين في الذكاء الاصطناعي', nameEn: 'AI explorer', descEn: 'Completed 2 courses in AI', icon: 'spark' },
  { id: 'guardian', name: 'حارس الأمان', desc: 'أكملت دورة في الرفاه وحماية الطفل', nameEn: 'Guardian', descEn: 'Completed a course in wellbeing and safeguarding', icon: 'shield' },
  { id: 'reflective', name: 'الممارس المتأمل', desc: 'كتبت 3 تأملات فيما تعلمته', nameEn: 'Reflective practitioner', descEn: 'Wrote 3 reflections on what you learned', icon: 'pen' },
  { id: 'certified', name: 'جامع الشهادات', desc: 'أضفت 3 شهادات', nameEn: 'Certificate collector', descEn: 'Added 3 certificates', icon: 'medal' },
  { id: 'pathfinder', name: 'صاحب مسار', desc: 'أكملت مسارًا تعليميًا كاملًا', nameEn: 'Pathfinder', descEn: 'Completed a whole learning path', icon: 'route' },
  { id: 'polymath', name: 'متعدد المهارات', desc: 'أكملت دورات في 4 مجالات مختلفة', nameEn: 'Polymath', descEn: 'Completed courses in 4 different fields', icon: 'grid' },
  { id: 'cambridge', name: 'سفير كامبريدج', desc: 'أكملت موردين أو دورتين من كامبريدج', nameEn: 'Cambridge ambassador', descEn: 'Completed 2 Cambridge courses or resources', icon: 'crown' },
];

// ─────────── helpers ───────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function str(v, max = 500) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/\u0000/g, '').trim().slice(0, max);
}

export function safeUrl(v) {
  const s = str(v, 2000);
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    return u.toString();
  } catch {
    return '';
  }
}

function num(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function slugify(s) {
  return str(s, 60)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function levelFor(points) {
  let current = LEVELS[0];
  let next = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].min) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
    }
  }
  return { ...current, index: LEVELS.indexOf(current), next };
}

// Stats for one person, from their progress records. Used by the server (leaderboard, reports)
// and by the browser (dashboard), so the numbers always agree.
export function computeStats(progress, courseMap, paths = [], now = new Date()) {
  const list = progress || [];
  const completed = list.filter((p) => p.status === 'completed');
  const started = list.filter((p) => p.status === 'in_progress' || p.status === 'completed');
  const completedIds = new Set(completed.map((p) => p.courseId));
  const year = now.getFullYear();
  let points = 0;
  let hours = 0;
  let hoursThisYear = 0;
  const cats = new Set();
  let aiDone = 0;
  let wellbeingDone = 0;
  let cambridgeDone = 0;
  for (const p of started) points += POINTS.started;
  for (const p of completed) {
    points += POINTS.completed;
    const c = courseMap.get(p.courseId);
    if (!c) continue;
    const h = Number(c.hours) || 0;
    hours += h;
    if (p.completedAt && new Date(p.completedAt).getFullYear() === year) hoursThisYear += h;
    for (const k of c.cats || []) cats.add(k);
    if ((c.cats || []).includes('ai')) aiDone++;
    if ((c.cats || []).includes('wellbeing')) wellbeingDone++;
    if (c.cambridge) cambridgeDone++;
  }
  const certs = list.filter((p) => p.certUrl).length;
  const verified = list.filter((p) => p.certUrl && p.certVerified).length;
  const reflections = list.filter((p) => (p.reflection || '').length >= 20).length;
  points += certs * POINTS.cert + verified * POINTS.verified + reflections * POINTS.reflection;
  const pathsDone = paths.filter((p) => p.courses.length && p.courses.every((id) => completedIds.has(id))).map((p) => p.id);
  points += pathsDone.length * POINTS.path;

  const badges = [];
  if (started.length >= 1) badges.push('first-step');
  if (completed.length >= 1) badges.push('finisher');
  if (completed.length >= 5) badges.push('five');
  if (completed.length >= 10) badges.push('ten');
  if (aiDone >= 2) badges.push('ai-explorer');
  if (wellbeingDone >= 1) badges.push('guardian');
  if (reflections >= 3) badges.push('reflective');
  if (certs >= 3) badges.push('certified');
  if (pathsDone.length >= 1) badges.push('pathfinder');
  if (cats.size >= 4) badges.push('polymath');
  if (cambridgeDone >= 2) badges.push('cambridge');

  return {
    points,
    level: levelFor(points),
    completed: completed.length,
    inProgress: list.filter((p) => p.status === 'in_progress').length,
    saved: list.filter((p) => p.status === 'saved').length,
    hours: Math.round(hours * 10) / 10,
    hoursThisYear: Math.round(hoursThisYear * 10) / 10,
    certs,
    verified,
    reflections,
    pathsDone,
    badges,
  };
}

export function assignmentAppliesTo(a, user) {
  if (!user) return false;
  const t = a.target || { type: 'all' };
  if (t.type === 'all') return true;
  if (t.type === 'track') return user.track === t.value;
  if (t.type === 'subject') return user.subject === t.value;
  if (t.type === 'user') return user.id === t.value;
  return false;
}

export function publicUser(u) {
  if (!u) return null;
  const { passHash, passSalt, ...rest } = u;
  return rest;
}

// A new account waits for an admin to approve it unless the admin turned approval off.
// Accounts saved before approval existed have no status and count as approved.
export const isPending = (u) => !!u && u.status === 'pending';
export const approvalRequired = (s) => !s || s.requireApproval !== false;

// ─────────── core ───────────
export function createCore(env) {
  const { db, hashPassword, verifyPassword, makeId, ownerEmail = '' } = env;
  const nowIso = () => new Date().toISOString();

  async function settings() {
    return (await db.get('settings', 'main')) || seedData().settings;
  }

  // Adds the English text of the default content to data saved before it existed. It only fills
  // fields that are empty, so nothing the admin wrote is replaced.
  async function upgradeContent(s) {
    const fill = (target, source, fields) => {
      let changed = false;
      for (const f of fields) {
        const empty = target[f] === undefined || target[f] === '' || (Array.isArray(target[f]) && !target[f].length);
        if (empty && source[f] !== undefined) {
          target[f] = structuredClone(source[f]);
          changed = true;
        }
      }
      return changed;
    };
    const seedCourses = new Map(SEED_COURSES.map((c) => [c.id, c]));
    for (const c of await db.all('courses')) {
      const src = seedCourses.get(c.id);
      if (src && fill(c, src, EN_FIELDS.course)) await db.put('courses', c);
    }
    const seedPaths = new Map(SEED_PATHS.map((p) => [p.id, p]));
    for (const p of await db.all('paths')) {
      const src = seedPaths.get(p.id);
      if (src && fill(p, src, EN_FIELDS.path)) await db.put('paths', p);
    }
    fill(s, DEFAULT_SETTINGS, EN_FIELDS.settings);
    const seedCats = new Map(SEED_CATEGORIES.map((c) => [c.id, c]));
    for (const cat of s.categories || []) {
      const src = seedCats.get(cat.id);
      if (src) fill(cat, src, EN_FIELDS.category);
      else if (!cat.nameEn && cat.en) cat.nameEn = cat.en;
    }
    const ch = s.monthlyChallenge;
    const dch = DEFAULT_SETTINGS.monthlyChallenge;
    if (ch && ch.title === dch.title && !ch.titleEn) Object.assign(ch, { titleEn: dch.titleEn, bodyEn: dch.bodyEn });
    s.seedVersion = SEED_VERSION;
    await db.put('settings', s);
  }

  async function ensureSeed() {
    const existing = await db.get('settings', 'main');
    if (existing) {
      if ((existing.seedVersion || 1) < SEED_VERSION) await upgradeContent(existing);
      return false;
    }
    const seed = seedData();
    await db.put('settings', seed.settings);
    for (const c of seed.courses) await db.put('courses', c);
    for (const p of seed.paths) await db.put('paths', p);
    return true;
  }

  async function courseMap() {
    const all = await db.all('courses');
    return new Map(all.map((c) => [c.id, c]));
  }

  async function sortedPaths() {
    return (await db.all('paths')).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  function needUser(ctx) {
    if (!ctx.user) throw new AppError('auth_required', 'سجّل الدخول أولًا للمتابعة.', 401);
    if (isPending(ctx.user)) throw new AppError('pending_approval', 'حسابك بانتظار موافقة مسؤول المنصة.', 403);
    return ctx.user;
  }

  async function approvedUsers() {
    return (await db.all('users')).filter((u) => !isPending(u));
  }

  function needAdmin(ctx) {
    const u = needUser(ctx);
    if (u.role !== 'admin') throw new AppError('forbidden', 'هذه الصفحة لمسؤول المنصة فقط.', 403);
    return u;
  }

  async function userProgress(userId) {
    return (await db.all('progress')).filter((p) => p.userId === userId);
  }

  async function findUserByEmail(email) {
    const e = str(email, 200).toLowerCase();
    return (await db.all('users')).find((u) => u.email === e) || null;
  }

  function cleanProfile(params, existing = {}) {
    const out = {};
    if (params.name !== undefined) {
      out.name = str(params.name, 80);
      if (out.name.length < 2) throw new AppError('bad_name', 'اكتب اسمك الكامل (حرفان على الأقل).');
    }
    if (params.track !== undefined) {
      out.track = TRACKS[params.track] ? params.track : existing.track || 'teacher';
    }
    if (params.subject !== undefined) out.subject = str(params.subject, 40);
    if (params.jobTitle !== undefined) out.jobTitle = str(params.jobTitle, 80);
    if (params.interests !== undefined) {
      out.interests = Array.isArray(params.interests) ? params.interests.map((x) => str(x, 40)).filter(Boolean).slice(0, 20) : [];
    }
    if (params.weeklyMinutes !== undefined) out.weeklyMinutes = num(params.weeklyMinutes, 0, 2000, 60);
    return out;
  }

  function cleanCourse(input, existing) {
    const c = { ...(existing || {}) };
    c.title = str(input.title, 200);
    c.titleAr = str(input.titleAr, 200);
    if (!c.title && !c.titleAr) throw new AppError('bad_course', 'اكتب عنوان الدورة.');
    c.url = safeUrl(input.url);
    if (!c.url) throw new AppError('bad_url', 'رابط الدورة يجب أن يبدأ بـ https://');
    c.provider = str(input.provider, 120);
    c.platform = str(input.platform, 120);
    c.summary = str(input.summary, 1200);
    c.certNote = str(input.certNote, 600);
    c.summaryEn = str(input.summaryEn, 1200);
    c.certNoteEn = str(input.certNoteEn, 600);
    c.outcomesEn = (Array.isArray(input.outcomesEn) ? input.outcomesEn : []).map((x) => str(x, 200)).filter(Boolean).slice(0, 8);
    c.image = safeUrl(input.image);
    c.cats = (Array.isArray(input.cats) ? input.cats : []).map((x) => str(x, 40)).filter(Boolean).slice(0, 6);
    if (!c.cats.length) throw new AppError('bad_cats', 'اختر مجالًا واحدًا على الأقل.');
    c.aud = (Array.isArray(input.aud) ? input.aud : []).filter((x) => x === 'teachers' || x === 'admins');
    if (!c.aud.length) c.aud = ['teachers'];
    c.outcomes = (Array.isArray(input.outcomes) ? input.outcomes : []).map((x) => str(x, 200)).filter(Boolean).slice(0, 8);
    c.links = (Array.isArray(input.links) ? input.links : [])
      .map((l) => ({ label: str(l && l.label, 80), url: safeUrl(l && l.url) }))
      .filter((l) => l.label && l.url)
      .slice(0, 4);
    c.level = num(input.level, 1, 3, 1);
    c.hours = num(input.hours, 0, 500, 1);
    c.lang = ['en', 'ar', 'multi'].includes(input.lang) ? input.lang : 'en';
    c.cert = CERT_TYPES[input.cert] ? input.cert : 'free';
    c.kind = ['course', 'collection', 'resource'].includes(input.kind) ? input.kind : 'course';
    c.featured = !!input.featured;
    c.isNew = !!input.isNew;
    c.cambridge = !!input.cambridge;
    c.hidden = !!input.hidden;
    c.verified = str(input.verified, 10) || new Date().toISOString().slice(0, 7);
    return c;
  }

  const M = {
    // ───── public ─────
    async 'catalog.get'(_p, ctx) {
      const s = await settings();
      const isAdmin = ctx.user && ctx.user.role === 'admin';
      let courses = (await db.all('courses')).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      if (!isAdmin) courses = courses.filter((c) => !c.hidden);
      const now = Date.now();
      const announcements = (await db.all('announcements'))
        .filter((a) => isAdmin || !a.expires || new Date(a.expires).getTime() > now)
        .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.createdAt).localeCompare(String(a.createdAt)));
      const users = await db.all('users');
      const { joinCode, ...publicSettings } = s;
      return {
        settings: { ...publicSettings, requireApproval: approvalRequired(s), hasJoinCode: !!joinCode, ...(isAdmin ? { joinCode } : {}) },
        courses,
        paths: await sortedPaths(),
        announcements,
        community: { members: users.filter((u) => !isPending(u)).length, ...(isAdmin ? { pending: users.filter(isPending).length } : {}) },
      };
    },

    // ───── auth ─────
    async 'auth.register'(p, ctx) {
      const s = await settings();
      const name = str(p.name, 80);
      const email = str(p.email, 200).toLowerCase();
      const password = String(p.password || '');
      if (name.length < 2) throw new AppError('bad_name', 'اكتب اسمك الكامل (حرفان على الأقل).');
      if (!EMAIL_RE.test(email)) throw new AppError('bad_email', 'اكتب بريدًا إلكترونيًا صحيحًا.');
      if (password.length < 8) throw new AppError('weak_password', 'كلمة المرور 8 أحرف على الأقل.');
      if (password.length > 200) throw new AppError('weak_password', 'كلمة المرور طويلة جدًا.');
      const users = await db.all('users');
      if (s.joinCode && users.length > 0 && str(p.joinCode, 60).toLowerCase() !== String(s.joinCode).trim().toLowerCase()) {
        throw new AppError('bad_join_code', 'رمز الانضمام غير صحيح. اطلبه من مسؤول التدريب في المدرسة.');
      }
      if (users.some((u) => u.email === email)) throw new AppError('email_taken', 'هذا البريد مسجّل بالفعل. سجّل الدخول بدلًا من ذلك.');
      const isOwner = users.length === 0 || (ownerEmail && ownerEmail.toLowerCase() === email);
      const { hash, salt } = await hashPassword(password);
      const profile = cleanProfile({ track: p.track || 'teacher', subject: p.subject || '', jobTitle: p.jobTitle || '', interests: p.interests || [] });
      const user = {
        id: makeId(),
        name,
        email,
        role: isOwner ? 'admin' : 'member',
        status: isOwner || !approvalRequired(s) ? 'active' : 'pending',
        ...profile,
        createdAt: nowIso(),
        lastSeen: nowIso(),
        passHash: hash,
        passSalt: salt,
      };
      await db.put('users', user);
      await ctx.login(user.id);
      return { user: publicUser(user) };
    },

    async 'auth.login'(p, ctx) {
      const user = await findUserByEmail(p.email);
      const ok = user && (await verifyPassword(String(p.password || ''), user.passHash, user.passSalt));
      if (!ok) throw new AppError('bad_login', 'البريد أو كلمة المرور غير صحيحة.', 401);
      user.lastSeen = nowIso();
      await db.put('users', user);
      await ctx.login(user.id);
      return { user: publicUser(user) };
    },

    async 'auth.logout'(_p, ctx) {
      await ctx.logout();
      return { ok: true };
    },

    async 'auth.me'(_p, ctx) {
      if (!ctx.user) return { user: null };
      const last = ctx.user.lastSeen ? new Date(ctx.user.lastSeen).getTime() : 0;
      if (Date.now() - last > 6 * 3600 * 1000) {
        ctx.user.lastSeen = nowIso();
        await db.put('users', ctx.user);
      }
      return { user: publicUser(ctx.user) };
    },

    // ───── signed-in member ─────
    async 'me.state'(_p, ctx) {
      const u = needUser(ctx);
      const assignments = (await db.all('assignments')).filter((a) => assignmentAppliesTo(a, u));
      return { progress: await userProgress(u.id), assignments };
    },

    async 'me.update'(p, ctx) {
      const u = needUser(ctx);
      Object.assign(u, cleanProfile(p, u));
      if (p.newPassword) {
        const ok = await verifyPassword(String(p.currentPassword || ''), u.passHash, u.passSalt);
        if (!ok) throw new AppError('bad_password', 'كلمة المرور الحالية غير صحيحة.');
        if (String(p.newPassword).length < 8) throw new AppError('weak_password', 'كلمة المرور الجديدة 8 أحرف على الأقل.');
        const { hash, salt } = await hashPassword(String(p.newPassword));
        u.passHash = hash;
        u.passSalt = salt;
      }
      await db.put('users', u);
      return { user: publicUser(u) };
    },

    async 'progress.set'(p, ctx) {
      const u = needUser(ctx);
      const courseId = str(p.courseId, 80);
      const course = await db.get('courses', courseId);
      if (!course) throw new AppError('no_course', 'هذه الدورة غير موجودة.', 404);
      const id = `${u.id}:${courseId}`;
      if (p.status === null || p.status === 'remove') {
        await db.del('progress', id);
        return { progress: null };
      }
      const rec = (await db.get('progress', id)) || { id, userId: u.id, courseId, createdAt: nowIso() };
      if (p.status !== undefined) {
        if (!STATUS_LABELS[p.status]) throw new AppError('bad_status', 'حالة غير معروفة.');
        rec.status = p.status;
        if (p.status === 'in_progress' && !rec.startedAt) rec.startedAt = nowIso();
        if (p.status === 'completed') {
          if (!rec.startedAt) rec.startedAt = nowIso();
          if (!rec.completedAt) rec.completedAt = nowIso();
        } else {
          delete rec.completedAt;
        }
      }
      if (!rec.status) rec.status = 'saved';
      if (p.certUrl !== undefined) {
        const url = safeUrl(p.certUrl);
        if (p.certUrl && !url) throw new AppError('bad_url', 'رابط الشهادة يجب أن يبدأ بـ https://');
        if (url !== rec.certUrl) rec.certVerified = false;
        rec.certUrl = url;
      }
      if (p.reflection !== undefined) rec.reflection = str(p.reflection, 3000);
      if (p.rating !== undefined) rec.rating = p.rating ? num(p.rating, 1, 5, 5) : 0;
      rec.updatedAt = nowIso();
      await db.put('progress', rec);
      return { progress: rec };
    },

    async 'leaderboard.get'(_p, ctx) {
      const s = await settings();
      if (!s.showLeaderboard) return { enabled: false, rows: [] };
      const [users, progress, cmap, paths] = [await approvedUsers(), await db.all('progress'), await courseMap(), await sortedPaths()];
      const byUser = new Map();
      for (const p of progress) {
        if (!byUser.has(p.userId)) byUser.set(p.userId, []);
        byUser.get(p.userId).push(p);
      }
      const rows = users
        .map((u) => {
          const st = computeStats(byUser.get(u.id) || [], cmap, paths);
          return { id: u.id, name: u.name, track: u.track, subject: u.subject, points: st.points, completed: st.completed, level: st.level.name, levelIndex: st.level.index, badges: st.badges.length };
        })
        .filter((r) => r.points > 0)
        .sort((a, b) => b.points - a.points || b.completed - a.completed)
        .slice(0, 10);
      return { enabled: true, rows, me: ctx.user ? ctx.user.id : null };
    },

    async 'reports.create'(p, ctx) {
      const u = needUser(ctx);
      const course = await db.get('courses', str(p.courseId, 80));
      if (!course) throw new AppError('no_course', 'هذه الدورة غير موجودة.', 404);
      const kind = ['broken', 'changed', 'other'].includes(p.kind) ? p.kind : 'other';
      const rec = { id: makeId(), courseId: course.id, userId: u.id, userName: u.name, kind, message: str(p.message, 1000), status: 'open', createdAt: nowIso() };
      await db.put('reports', rec);
      return { ok: true };
    },

    async 'suggestions.create'(p, ctx) {
      const u = needUser(ctx);
      const title = str(p.title, 200);
      const url = safeUrl(p.url);
      if (!title) throw new AppError('bad_title', 'اكتب اسم الدورة المقترحة.');
      if (!url) throw new AppError('bad_url', 'أضف رابط الدورة (يبدأ بـ https://).');
      const rec = { id: makeId(), userId: u.id, userName: u.name, title, url, provider: str(p.provider, 120), note: str(p.note, 1000), status: 'open', createdAt: nowIso() };
      await db.put('suggestions', rec);
      return { ok: true };
    },

    // ───── admin ─────
    async 'admin.overview'(_p, ctx) {
      needAdmin(ctx);
      const all = await db.all('users');
      const [users, progress, cmap, paths, reports, suggestions] = [
        all.filter((u) => !isPending(u)), await db.all('progress'), await courseMap(), await sortedPaths(), await db.all('reports'), await db.all('suggestions'),
      ];
      const month = 30 * 24 * 3600 * 1000;
      const now = Date.now();
      const byTrack = {};
      for (const u of users) byTrack[u.track || 'teacher'] = (byTrack[u.track || 'teacher'] || 0) + 1;
      const completed = progress.filter((p) => p.status === 'completed');
      const courseStats = new Map();
      for (const p of progress) {
        const s = courseStats.get(p.courseId) || { courseId: p.courseId, saved: 0, started: 0, completed: 0 };
        if (p.status === 'saved') s.saved++;
        if (p.status === 'in_progress') s.started++;
        if (p.status === 'completed') s.completed++;
        courseStats.set(p.courseId, s);
      }
      const byCategory = {};
      let hours = 0;
      for (const p of completed) {
        const c = cmap.get(p.courseId);
        if (!c) continue;
        hours += Number(c.hours) || 0;
        for (const k of c.cats || []) byCategory[k] = (byCategory[k] || 0) + 1;
      }
      const months = [];
      const d = new Date();
      for (let i = 5; i >= 0; i--) {
        const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
        const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
        months.push({ key, count: completed.filter((p) => String(p.completedAt || '').startsWith(key)).length });
      }
      const userName = new Map(users.map((u) => [u.id, u.name]));
      const recent = completed
        .slice()
        .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))
        .slice(0, 8)
        .map((p) => ({ ...p, userName: userName.get(p.userId) || '' }));
      return {
        users: users.length,
        pendingUsers: all.filter(isPending).length,
        admins: users.filter((u) => u.role === 'admin').length,
        active30: users.filter((u) => u.lastSeen && now - new Date(u.lastSeen).getTime() < month).length,
        byTrack,
        totals: {
          saved: progress.filter((p) => p.status === 'saved').length,
          inProgress: progress.filter((p) => p.status === 'in_progress').length,
          completed: completed.length,
          hours: Math.round(hours * 10) / 10,
          certs: progress.filter((p) => p.certUrl).length,
          pendingCerts: progress.filter((p) => p.certUrl && !p.certVerified).length,
        },
        topCourses: [...courseStats.values()].sort((a, b) => b.completed + b.started - (a.completed + a.started)).slice(0, 8),
        byCategory,
        months,
        recent,
        openReports: reports.filter((r) => r.status === 'open').length,
        openSuggestions: suggestions.filter((r) => r.status === 'open').length,
        pathsCount: paths.length,
      };
    },

    async 'admin.users.list'(_p, ctx) {
      needAdmin(ctx);
      const [users, progress, cmap, paths] = [await db.all('users'), await db.all('progress'), await courseMap(), await sortedPaths()];
      const byUser = new Map();
      for (const p of progress) {
        if (!byUser.has(p.userId)) byUser.set(p.userId, []);
        byUser.get(p.userId).push(p);
      }
      return {
        users: users
          .map((u) => ({ ...publicUser(u), stats: computeStats(byUser.get(u.id) || [], cmap, paths) }))
          .sort((a, b) => (isPending(b) ? 1 : 0) - (isPending(a) ? 1 : 0) || String(a.name).localeCompare(String(b.name), 'ar')),
      };
    },

    async 'admin.users.get'(p, ctx) {
      needAdmin(ctx);
      const u = await db.get('users', str(p.id, 80));
      if (!u) throw new AppError('no_user', 'المستخدم غير موجود.', 404);
      return { user: publicUser(u), progress: await userProgress(u.id) };
    },

    async 'admin.users.update'(p, ctx) {
      const me = needAdmin(ctx);
      const u = await db.get('users', str(p.id, 80));
      if (!u) throw new AppError('no_user', 'المستخدم غير موجود.', 404);
      Object.assign(u, cleanProfile(p, u));
      if (p.role !== undefined) {
        const role = p.role === 'admin' ? 'admin' : 'member';
        if (role !== 'admin' && u.role === 'admin') {
          const admins = (await db.all('users')).filter((x) => x.role === 'admin');
          if (admins.length <= 1) throw new AppError('last_admin', 'لا يمكن إزالة صلاحية آخر مسؤول للمنصة.');
          if (u.id === me.id) throw new AppError('self_demote', 'لا يمكنك إزالة صلاحياتك بنفسك.');
        }
        u.role = role;
        if (role === 'admin' && isPending(u)) {
          u.status = 'active';
          u.approvedAt = nowIso();
        }
      }
      await db.put('users', u);
      return { user: publicUser(u) };
    },

    async 'admin.users.approve'(p, ctx) {
      const me = needAdmin(ctx);
      const u = await db.get('users', str(p.id, 80));
      if (!u) throw new AppError('no_user', 'المستخدم غير موجود.', 404);
      u.status = 'active';
      u.approvedAt = nowIso();
      u.approvedBy = me.id;
      await db.put('users', u);
      return { user: publicUser(u) };
    },

    async 'admin.users.resetPassword'(p, ctx) {
      needAdmin(ctx);
      const u = await db.get('users', str(p.id, 80));
      if (!u) throw new AppError('no_user', 'المستخدم غير موجود.', 404);
      const pw = String(p.password || '');
      if (pw.length < 8) throw new AppError('weak_password', 'كلمة المرور 8 أحرف على الأقل.');
      const { hash, salt } = await hashPassword(pw);
      u.passHash = hash;
      u.passSalt = salt;
      await db.put('users', u);
      return { ok: true };
    },

    async 'admin.users.delete'(p, ctx) {
      const me = needAdmin(ctx);
      const id = str(p.id, 80);
      if (id === me.id) throw new AppError('self_delete', 'لا يمكنك حذف حسابك من هنا.');
      const u = await db.get('users', id);
      if (!u) throw new AppError('no_user', 'المستخدم غير موجود.', 404);
      for (const rec of await userProgress(id)) await db.del('progress', rec.id);
      await db.del('users', id);
      if (env.onUserDeleted) await env.onUserDeleted(id);
      return { ok: true };
    },

    async 'admin.courses.save'(p, ctx) {
      needAdmin(ctx);
      const input = p.course || {};
      let existing = input.id ? await db.get('courses', str(input.id, 80)) : null;
      const course = cleanCourse(input, existing);
      if (!existing) {
        const all = await db.all('courses');
        const base = slugify(course.title) || 'course';
        let id = base;
        let i = 2;
        while (all.some((c) => c.id === id)) id = `${base}-${i++}`;
        course.id = id;
        course.order = all.reduce((m, c) => Math.max(m, c.order ?? 0), 0) + 1;
        course.createdAt = nowIso();
      }
      course.updatedAt = nowIso();
      await db.put('courses', course);
      return { course };
    },

    async 'admin.courses.delete'(p, ctx) {
      needAdmin(ctx);
      const id = str(p.id, 80);
      await db.del('courses', id);
      for (const path of await db.all('paths')) {
        if (path.courses.includes(id)) {
          path.courses = path.courses.filter((x) => x !== id);
          await db.put('paths', path);
        }
      }
      return { ok: true };
    },

    async 'admin.paths.save'(p, ctx) {
      needAdmin(ctx);
      const input = p.path || {};
      const existing = input.id ? await db.get('paths', str(input.id, 80)) : null;
      const cmap = await courseMap();
      const path = {
        ...(existing || {}),
        title: str(input.title, 120),
        summary: str(input.summary, 600),
        titleEn: str(input.titleEn, 120),
        summaryEn: str(input.summaryEn, 600),
        aud: (Array.isArray(input.aud) ? input.aud : []).filter((x) => x === 'teachers' || x === 'admins'),
        icon: str(input.icon, 20) || 'route',
        c1: /^#[0-9a-fA-F]{6}$/.test(input.c1 || '') ? input.c1 : '#24008A',
        c2: /^#[0-9a-fA-F]{6}$/.test(input.c2 || '') ? input.c2 : '#E5096F',
        courses: (Array.isArray(input.courses) ? input.courses : []).map((x) => str(x, 80)).filter((id) => cmap.has(id)),
      };
      if (!path.title && path.titleEn) path.title = path.titleEn;
      if (!path.title) throw new AppError('bad_title', 'اكتب اسم المسار.');
      if (!path.courses.length) throw new AppError('bad_courses', 'أضف دورة واحدة على الأقل إلى المسار.');
      if (!path.aud.length) path.aud = ['teachers'];
      if (!existing) {
        const all = await db.all('paths');
        path.id = `path-${makeId().slice(0, 8)}`;
        path.order = all.reduce((m, x) => Math.max(m, x.order ?? 0), 0) + 1;
      }
      await db.put('paths', path);
      return { path };
    },

    async 'admin.paths.delete'(p, ctx) {
      needAdmin(ctx);
      await db.del('paths', str(p.id, 80));
      return { ok: true };
    },

    async 'admin.settings.save'(p, ctx) {
      needAdmin(ctx);
      const s = await settings();
      const i = p.settings || {};
      const textFields = {
        platformName: 60, platformTagline: 160, schoolName: 120, schoolNameEn: 120, ownerName: 80, ownerTitle: 120, ownerMessage: 1200, joinCode: 60, designedBy: 80,
        platformNameEn: 60, platformTaglineEn: 160, ownerNameEn: 80, ownerTitleEn: 120, ownerMessageEn: 1200,
      };
      for (const [k, max] of Object.entries(textFields)) if (i[k] !== undefined) s[k] = str(i[k], max);
      if (i.cpdGoalHours !== undefined) s.cpdGoalHours = num(i.cpdGoalHours, 0, 500, 30);
      if (i.showLeaderboard !== undefined) s.showLeaderboard = !!i.showLeaderboard;
      if (i.requireLogin !== undefined) s.requireLogin = !!i.requireLogin;
      if (i.requireApproval !== undefined) s.requireApproval = !!i.requireApproval;
      if (i.monthlyChallenge !== undefined) {
        const m = i.monthlyChallenge || {};
        s.monthlyChallenge = { title: str(m.title, 160), body: str(m.body, 800), titleEn: str(m.titleEn, 160), bodyEn: str(m.bodyEn, 800), category: str(m.category, 40) };
      }
      if (!s.platformName) s.platformName = 'ارتقاء';
      await db.put('settings', s);
      return { settings: s };
    },

    async 'admin.announcements.save'(p, ctx) {
      needAdmin(ctx);
      const i = p.announcement || {};
      const existing = i.id ? await db.get('announcements', str(i.id, 80)) : null;
      const a = {
        ...(existing || { id: makeId(), createdAt: nowIso() }),
        title: str(i.title, 160),
        body: str(i.body, 1500),
        kind: ['info', 'event', 'urgent'].includes(i.kind) ? i.kind : 'info',
        pinned: !!i.pinned,
        link: safeUrl(i.link),
        expires: str(i.expires, 10),
      };
      if (!a.title) throw new AppError('bad_title', 'اكتب عنوان الإعلان.');
      await db.put('announcements', a);
      return { announcement: a };
    },

    async 'admin.announcements.delete'(p, ctx) {
      needAdmin(ctx);
      await db.del('announcements', str(p.id, 80));
      return { ok: true };
    },

    async 'admin.assignments.list'(_p, ctx) {
      needAdmin(ctx);
      const [assignments, users, progress, paths] = [await db.all('assignments'), await approvedUsers(), await db.all('progress'), await sortedPaths()];
      const done = new Set(progress.filter((p) => p.status === 'completed').map((p) => `${p.userId}:${p.courseId}`));
      const pathMap = new Map(paths.map((p) => [p.id, p]));
      return {
        assignments: assignments
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
          .map((a) => {
            const targets = users.filter((u) => assignmentAppliesTo(a, u));
            const ids = a.courseId ? [a.courseId] : (pathMap.get(a.pathId)?.courses || []);
            const finished = targets.filter((u) => ids.length && ids.every((cid) => done.has(`${u.id}:${cid}`)));
            return { ...a, targetCount: targets.length, doneCount: finished.length };
          }),
      };
    },

    async 'admin.assignments.save'(p, ctx) {
      needAdmin(ctx);
      const i = p.assignment || {};
      const t = i.target || {};
      const target = { type: ['all', 'track', 'subject', 'user'].includes(t.type) ? t.type : 'all', value: str(t.value, 80) };
      const a = {
        id: i.id ? str(i.id, 80) : makeId(),
        courseId: str(i.courseId, 80),
        pathId: str(i.pathId, 80),
        target,
        due: str(i.due, 10),
        note: str(i.note, 600),
        createdAt: nowIso(),
      };
      if (!a.courseId && !a.pathId) throw new AppError('bad_assignment', 'اختر دورة أو مسارًا.');
      if (a.courseId && !(await db.get('courses', a.courseId))) throw new AppError('no_course', 'الدورة غير موجودة.');
      if (a.pathId && !(await db.get('paths', a.pathId))) throw new AppError('no_path', 'المسار غير موجود.');
      await db.put('assignments', a);
      return { assignment: a };
    },

    async 'admin.assignments.delete'(p, ctx) {
      needAdmin(ctx);
      await db.del('assignments', str(p.id, 80));
      return { ok: true };
    },

    async 'admin.certs.list'(_p, ctx) {
      needAdmin(ctx);
      const [progress, users] = [await db.all('progress'), await db.all('users')];
      const names = new Map(users.map((u) => [u.id, u.name]));
      return {
        certs: progress
          .filter((p) => p.certUrl)
          .sort((a, b) => (a.certVerified ? 1 : 0) - (b.certVerified ? 1 : 0) || String(b.updatedAt).localeCompare(String(a.updatedAt)))
          .map((p) => ({ ...p, userName: names.get(p.userId) || '' })),
      };
    },

    async 'admin.progress.verify'(p, ctx) {
      needAdmin(ctx);
      const rec = await db.get('progress', `${str(p.userId, 80)}:${str(p.courseId, 80)}`);
      if (!rec) throw new AppError('no_record', 'السجل غير موجود.', 404);
      rec.certVerified = !!p.verified;
      rec.verifiedAt = p.verified ? nowIso() : '';
      await db.put('progress', rec);
      return { progress: rec };
    },

    async 'admin.inbox.list'(_p, ctx) {
      needAdmin(ctx);
      const byDate = (a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || String(b.createdAt).localeCompare(String(a.createdAt));
      return { reports: (await db.all('reports')).sort(byDate), suggestions: (await db.all('suggestions')).sort(byDate) };
    },

    async 'admin.inbox.resolve'(p, ctx) {
      needAdmin(ctx);
      const coll = p.type === 'suggestion' ? 'suggestions' : 'reports';
      const rec = await db.get(coll, str(p.id, 80));
      if (!rec) throw new AppError('no_record', 'العنصر غير موجود.', 404);
      rec.status = ['done', 'dismissed', 'open'].includes(p.status) ? p.status : 'done';
      rec.resolvedAt = nowIso();
      await db.put(coll, rec);
      return { ok: true };
    },

    async 'admin.export'(_p, ctx) {
      needAdmin(ctx);
      const out = { app: 'irtiqa-pd', exportedAt: nowIso() };
      out.settings = await settings();
      for (const coll of ['courses', 'paths', 'announcements', 'assignments', 'progress', 'reports', 'suggestions']) out[coll] = await db.all(coll);
      out.users = (await db.all('users')).map(publicUser);
      return out;
    },

    async 'admin.import'(p, ctx) {
      needAdmin(ctx);
      const data = p.data || {};
      let added = 0;
      let updated = 0;
      if (Array.isArray(data.courses)) {
        const existingIds = new Set((await db.all('courses')).map((c) => c.id));
        for (const raw of data.courses.slice(0, 1000)) {
          try {
            const existing = raw && raw.id ? await db.get('courses', str(raw.id, 80)) : null;
            const c = cleanCourse(raw, existing);
            c.id = existing ? existing.id : slugify(raw.id || c.title) || makeId();
            c.order = num(raw.order, 0, 100000, existing?.order ?? 999);
            await db.put('courses', c);
            if (existingIds.has(c.id)) updated++;
            else added++;
          } catch {
            /* skip invalid rows */
          }
        }
      }
      if (Array.isArray(data.paths)) {
        for (const raw of data.paths.slice(0, 200)) {
          if (!raw || !raw.id || !raw.title || !Array.isArray(raw.courses)) continue;
          await db.put('paths', { id: str(raw.id, 80), title: str(raw.title, 120), summary: str(raw.summary, 600), titleEn: str(raw.titleEn, 120), summaryEn: str(raw.summaryEn, 600), aud: raw.aud || ['teachers'], icon: str(raw.icon, 20), c1: raw.c1, c2: raw.c2, courses: raw.courses.map((x) => str(x, 80)), order: num(raw.order, 0, 1000, 99) });
        }
      }
      if (data.settings && typeof data.settings === 'object') await M['admin.settings.save']({ settings: data.settings }, ctx);
      return { added, updated };
    },

    async 'admin.mergeSeed'(_p, ctx) {
      needAdmin(ctx);
      const courses = await db.all('courses');
      const have = new Set(courses.map((c) => c.id));
      let order = courses.reduce((m, c) => Math.max(m, c.order ?? 0), 0);
      let added = 0;
      for (const c of SEED_COURSES) {
        if (have.has(c.id)) continue;
        await db.put('courses', { ...structuredClone(c), order: ++order, verified: VERIFIED });
        added++;
      }
      const paths = await db.all('paths');
      const havePaths = new Set(paths.map((p) => p.id));
      let pOrder = paths.reduce((m, p) => Math.max(m, p.order ?? 0), 0);
      for (const p of SEED_PATHS) {
        if (havePaths.has(p.id)) continue;
        await db.put('paths', { ...structuredClone(p), order: ++pOrder });
        added++;
      }
      return { added };
    },
  };

  async function handle(method, params, ctx) {
    const fn = Object.prototype.hasOwnProperty.call(M, method) ? M[method] : null;
    if (!fn) throw new AppError('unknown_method', 'طلب غير معروف.', 404);
    return fn(params && typeof params === 'object' ? params : {}, ctx);
  }

  return { handle, ensureSeed, settings, methods: Object.keys(M) };
}
