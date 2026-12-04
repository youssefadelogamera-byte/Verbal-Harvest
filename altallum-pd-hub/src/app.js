// Irtiqa single-page app: state, router, shell (header, footer, tab bar) and event delegation.
import { createStore } from './store.js';
import { computeStats, BADGES } from '../shared/core.js';
import { CATEGORIES } from '../shared/seed.js';
import { esc, icon, toast, closeModal, formData, avatar, ribbonMark, LOGO, designCredit, designer, st } from './ui.js';
import { L, isAr, setLang, applyLang, errText, tx } from './i18n.js';
import * as Home from './views/home.js';
import * as Explore from './views/explore.js';
import * as Course from './views/course.js';
import * as Paths from './views/paths.js';
import * as Discover from './views/discover.js';
import * as Me from './views/me.js';
import * as Admin from './views/admin.js';
import * as Auth from './views/auth.js';
import * as About from './views/about.js';
import * as Certs from './views/certificates.js';

const app = {
  store: null,
  catalog: { settings: {}, courses: [], paths: [], announcements: [], community: { members: 0 } },
  user: null,
  progress: new Map(),
  assignments: [],
  cats: CATEGORIES,
  catMap: new Map(CATEGORIES.map((c) => [c.id, c])),
  courseMap: new Map(),
  pathMap: new Map(),
  route: { name: 'home', params: [], query: new URLSearchParams(), path: '' },
  afterAuth: null,

  call(method, params) {
    return this.store.call(method, params);
  },
  isAdmin() {
    return !!this.user && this.user.role === 'admin' && this.user.status !== 'pending';
  },
  isPending() {
    return !!this.user && this.user.status === 'pending';
  },
  stats() {
    return computeStats([...this.progress.values()], this.courseMap, this.catalog.paths);
  },
  go(hash) {
    if (location.hash === hash) render({ scroll: true });
    else location.hash = hash;
  },
  setQuery(query) {
    // Update the address bar without triggering a full re-render (used by the catalogue filters).
    const qs = query.toString();
    const next = `#/${this.route.path}${qs ? '?' + qs : ''}`;
    history.replaceState(null, '', next);
    this.route.query = query;
  },
  rerender: () => render({ scroll: false }),
  async reloadCatalog() {
    const data = await this.call('catalog.get');
    this.catalog = data;
    const cats = Array.isArray(data.settings?.categories) && data.settings.categories.length ? data.settings.categories : CATEGORIES;
    this.cats = cats;
    this.catMap = new Map(cats.map((c) => [c.id, c]));
    this.courseMap = new Map(data.courses.map((c) => [c.id, c]));
    this.pathMap = new Map(data.paths.map((p) => [p.id, p]));
  },
  async reloadMe() {
    const { user } = await this.call('auth.me');
    this.user = user;
    this.progress = new Map();
    this.assignments = [];
    if (user && user.status !== 'pending') {
      const st = await this.call('me.state');
      for (const p of st.progress) this.progress.set(p.courseId, p);
      this.assignments = st.assignments;
    }
  },
  requireUser(message, then) {
    if (this.user) return true;
    this.afterAuth = then || null;
    Auth.openAuth(this, 'register', message);
    return false;
  },
  // Saves progress for one course and celebrates new points, badges and levels.
  async setProgress(courseId, patch, { quiet = false } = {}) {
    const before = this.stats();
    const { progress } = await this.call('progress.set', { courseId, ...patch });
    if (progress) this.progress.set(courseId, progress);
    else this.progress.delete(courseId);
    const after = this.stats();
    if (!quiet) celebrate(before, after);
    return progress;
  },
};

// ───────────── routing ─────────────
const ROUTES = [
  { re: /^$/, name: 'home', view: Home.render, title: () => '' },
  { re: /^certificates$/, name: 'certificates', view: Certs.render, title: () => L('Certificates', 'الشهادات') },
  { re: /^explore$/, name: 'explore', view: Explore.render, after: Explore.after, title: () => L('Explore courses', 'استكشف الدورات') },
  { re: /^course\/([^/]+)$/, name: 'course', view: Course.render, title: (r) => tx(app.courseMap.get(r.params[0]), 'title') || L('Course', 'دورة') },
  { re: /^paths$/, name: 'paths', view: Paths.renderList, title: () => L('Learning paths', 'المسارات التعليمية') },
  { re: /^path\/([^/]+)$/, name: 'path', view: Paths.renderPath, title: (r) => tx(app.pathMap.get(r.params[0]), 'title') || L('Path', 'مسار') },
  { re: /^path\/([^/]+)\/certificate$/, name: 'pathCert', view: Paths.renderCertificate, auth: true, title: () => L('Path certificate', 'شهادة إتمام مسار') },
  { re: /^discover$/, name: 'discover', view: Discover.render, title: () => L('Find your course', 'اكتشف دورتك') },
  { re: /^me$/, name: 'me', view: Me.render, auth: true, title: () => L('My learning', 'تعلّمي') },
  { re: /^me\/record$/, name: 'record', view: Me.renderRecord, auth: true, title: () => L('Professional development record', 'سجل التطوير المهني') },
  { re: /^admin(?:\/([a-z-]+))?$/, name: 'admin', view: Admin.render, admin: true, title: () => L('Admin', 'لوحة الإدارة') },
  { re: /^about$/, name: 'about', view: About.render, title: () => L('About', 'عن المنصة') },
];

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const clean = decodeURIComponent(path).replace(/\/+$/, '');
  for (const r of ROUTES) {
    const m = clean.match(r.re);
    if (m) return { def: r, name: r.name, params: m.slice(1).map((x) => x || ''), query: new URLSearchParams(qs), path: clean };
  }
  return { def: null, name: 'notfound', params: [], query: new URLSearchParams(qs), path: clean };
}

let renderToken = 0;
let lastPath = null;

async function render({ scroll } = {}) {
  const token = ++renderToken;
  const r = parseRoute();
  app.route = r;
  const routeChanged = r.path !== lastPath;
  lastPath = r.path;
  renderHeader();
  renderTabbar();
  renderFooter();
  closeMenus();
  const view = document.getElementById('view');
  const s = app.catalog.settings || {};
  let html;
  let after = null;
  if (app.isPending() && r.name !== 'about') {
    html = Auth.renderPending(app);
  } else if (s.requireLogin && !app.user && r.name !== 'about') {
    html = Auth.renderGate(app);
  } else if (!r.def) {
    html = notFound();
  } else if (r.def.auth && !app.user) {
    html = Auth.renderGate(app, L('Sign in to see this page.', 'سجّل الدخول لترى هذه الصفحة.'));
  } else if (r.def.admin && !app.isAdmin()) {
    html = notAllowed();
  } else {
    try {
      const out = r.def.view(app, r);
      if (out && typeof out.then === 'function') {
        if (routeChanged) view.innerHTML = `<div class="boot"><p>${L('Loading…', 'جارٍ التحميل…')}</p></div>`;
        html = await out;
      } else html = out;
      after = r.def.after || null;
    } catch (err) {
      console.error(err);
      html = `<div class="wrap section">${errorBox(err)}</div>`;
    }
  }
  if (token !== renderToken) return; // a newer navigation started while we were loading
  view.innerHTML = html;
  if (after) after(app, r);
  const t = r.def?.title?.(r);
  const name = st(s, 'platformName') || L('Irtiqa', 'ارتقاء');
  document.title = t ? `${t} | ${name}` : `${name} | ${st(s, 'platformTagline')}`;
  if (scroll ?? routeChanged) {
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }
}

function errorBox(err) {
  return `<div class="empty">${icon('alert', 40)}<h3>${L('This page could not be shown', 'تعذّر عرض الصفحة')}</h3><p>${esc(errText(err))}</p><button class="btn btn-sm" data-action="reload">${L('Try again', 'أعد المحاولة')}</button></div>`;
}

function notFound() {
  return `<div class="wrap section"><div class="empty">${icon('search', 40)}<h3>${L('Page not found', 'الصفحة غير موجودة')}</h3><p>${L('The link may have changed or the course was removed. Look for what you need in the certificates list.', 'ربما تغيّر الرابط أو حُذفت الدورة. ابحث في الكتالوج عمّا تريد.')}</p><a class="btn btn-sm" href="#/certificates">${L('Browse certificates', 'تصفّح الشهادات')}</a></div></div>`;
}

function notAllowed() {
  return `<div class="wrap section"><div class="empty">${icon('lock', 40)}<h3>${L('This page is for the platform admin', 'هذه الصفحة لمسؤول المنصة')}</h3><p>${L('If you need admin rights, ask the school’s training lead.', 'إن كنت تحتاج صلاحية الإدارة فاطلبها من مسؤول التدريب في المدرسة.')}</p><a class="btn btn-sm" href="#/">${L('Back to home', 'العودة للرئيسية')}</a></div></div>`;
}

// ───────────── shell ─────────────
function navLink(href, label, names, cls = '') {
  const on = names.includes(app.route.name);
  return `<a href="${href}" class="${cls}" ${on ? 'aria-current="page"' : ''}>${label}</a>`;
}

function langButton(cls = '') {
  const next = isAr() ? 'en' : 'ar';
  return `<button class="lang-btn ${cls}" data-action="lang" data-lang="${next}" lang="${next}" aria-label="${isAr() ? 'Switch the interface to English' : 'غيّر لغة الواجهة إلى العربية'}">${icon('globe', 18)}<span>${isAr() ? 'English' : 'العربية'}</span></button>`;
}

// Number of sign-ups waiting for approval, shown next to Admin.
function pendingCount() {
  const n = app.catalog.community?.pending || 0;
  return n ? ` <span class="nav-count" aria-label="${L(`${n} waiting for approval`, `${n} بانتظار الموافقة`)}">${n}</span>` : '';
}

function renderHeader() {
  const s = app.catalog.settings || {};
  const u = app.user;
  const q = app.route.name === 'explore' ? app.route.query.get('q') || '' : '';
  const name = st(s, 'platformName') || L('Irtiqa', 'ارتقاء');
  const certsOn = ['certificates', 'course'].includes(app.route.name);
  document.getElementById('header').innerHTML = `
    <div class="wrap header-inner">
      <a class="brand" href="#/" aria-label="${esc(name)}: ${L('home page', 'الصفحة الرئيسية')}">
        <img src="${LOGO}" alt="" width="66" height="44">
        <span class="brand-text"><span class="brand-name">${esc(name)}</span><span class="brand-sub">${esc(L(s.schoolNameEn || s.schoolName || '', s.schoolName || ''))}</span></span>
      </a>
      <nav class="nav" aria-label="${L('Main menu', 'القائمة الرئيسية')}">
        <button class="nav-btn mega-trigger" data-action="mega-toggle" aria-expanded="false" aria-controls="mega" ${certsOn ? 'aria-current="page"' : ''}>${L('Certificates', 'الشهادات')}${icon('chevD', 16, 'nav-caret')}</button>
        ${navLink('#/explore', L('Courses', 'الدورات'), ['explore'])}
        ${navLink('#/paths', L('Paths', 'المسارات'), ['paths', 'path', 'pathCert'])}
        ${u && !app.isPending() ? navLink('#/me', L('My learning', 'تعلّمي'), ['me', 'record']) : ''}
        ${app.isAdmin() ? navLink('#/admin', `${L('Admin', 'الإدارة')}${pendingCount()}`, ['admin']) : ''}
      </nav>
      <form class="header-search" role="search" data-form="search">
        ${icon('search', 18)}
        <label class="sr-only" for="hq">${L('Search for a course', 'ابحث عن دورة')}</label>
        <input id="hq" name="q" type="search" value="${esc(q)}" placeholder="${L('Search courses', 'ابحث عن دورة')}" autocomplete="off">
      </form>
      <div class="header-end">
        ${langButton()}
        ${
          u
            ? `<div class="user-menu">
                <button class="user-btn" data-action="menu-toggle" aria-haspopup="true" aria-expanded="false" aria-controls="umenu" aria-label="${L('My account', 'حسابي')}">${avatar(u.name, 40)}</button>
                <div class="menu" id="umenu">
                  <div class="menu-head"><strong>${esc(u.name)}</strong><small class="en" dir="ltr">${esc(u.email)}</small></div>
                  ${
                    app.isPending()
                      ? ''
                      : `<a href="#/me">${icon('dashboard', 18)}${L('My learning', 'لوحة تعلّمي')}</a>
                  <a href="#/me?tab=profile">${icon('user', 18)}${L('My profile', 'ملفي الشخصي')}</a>
                  <a href="#/me/record">${icon('print', 18)}${L('Professional development record', 'سجل التطوير المهني')}</a>`
                  }
                  ${app.isAdmin() ? `<a href="#/admin">${icon('sliders', 18)}${L('Admin panel', 'لوحة الإدارة')}</a>` : ''}
                  <button data-action="logout">${icon('logout', 18)}${L('Sign out', 'تسجيل الخروج')}</button>
                </div>
              </div>`
            : `<button class="btn btn-sm btn-ghost" data-action="auth" data-mode="login">${L('Sign in', 'دخول')}</button>
               <button class="btn btn-sm btn-accent hide-xs" data-action="auth" data-mode="register">${L('Sign up', 'حساب جديد')}</button>`
        }
      </div>
    </div>
    <div class="mega" id="mega" hidden></div>`;
}

// ───── the Certificates menu ─────
let megaTimer;
let megaCat = 'ai';
const megaEl = () => document.getElementById('mega');
const megaIsOpen = () => !!megaEl() && !megaEl().hidden;

function setMegaCat(id) {
  megaCat = id;
  const pane = document.getElementById('mega-pane');
  if (!pane) return;
  document.querySelectorAll('[data-mega-cat]').forEach((a) => a.classList.toggle('on', a.dataset.megaCat === id));
  pane.innerHTML = Certs.megaPane(app, id);
}

function openMega() {
  const el = megaEl();
  if (!el || megaIsOpen()) return;
  el.innerHTML = Certs.megaMenu(app);
  el.hidden = false;
  document.querySelector('.mega-trigger')?.setAttribute('aria-expanded', 'true');
  setMegaCat(megaCat);
}

function closeMega() {
  clearTimeout(megaTimer);
  const el = megaEl();
  if (!el || el.hidden) return;
  el.hidden = true;
  el.innerHTML = '';
  document.querySelector('.mega-trigger')?.setAttribute('aria-expanded', 'false');
}

function renderTabbar() {
  const item = (href, ic, label, names) => {
    const on = names.includes(app.route.name);
    return `<a href="${href}" ${on ? 'aria-current="page"' : ''}>${icon(ic, 22)}<span>${label}</span></a>`;
  };
  document.getElementById('tabbar').innerHTML = [
    item('#/', 'home', L('Home', 'الرئيسية'), ['home']),
    item('#/certificates', 'award', L('Certificates', 'الشهادات'), ['certificates', 'course']),
    item('#/explore', 'search', L('Search', 'ابحث'), ['explore']),
    item('#/paths', 'route', L('Paths', 'المسارات'), ['paths', 'path', 'pathCert']),
    app.isAdmin() ? item('#/admin', 'sliders', L('Admin', 'الإدارة'), ['admin']) : item('#/me', 'dashboard', L('My learning', 'تعلّمي'), ['me', 'record']),
  ].join('');
}

function renderFooter() {
  const s = app.catalog.settings || {};
  const year = new Date().getFullYear();
  const school = L(s.schoolNameEn || s.schoolName || '', s.schoolName || '');
  document.getElementById('footer').innerHTML = `
    ${ribbonMark('footer-ribbons')}
    <div class="wrap footer-grid">
      <div>
        <div class="footer-brand"><img src="${LOGO}" alt="${esc(school)}" width="75" height="50"><div><strong>${esc(st(s, 'platformName') || L('Irtiqa', 'ارتقاء'))}</strong><span>${esc(st(s, 'platformTagline'))}</span></div></div>
        ${designCredit(s, 'on-dark')}
        ${st(s, 'ownerName') ? `<p class="footer-owner">${L('Supervised by', 'إشراف')} <strong>${esc(st(s, 'ownerName'))}</strong></p>` : ''}
      </div>
      <div>
        <h3>${L('Browse', 'تصفّح')}</h3>
        <ul>
          <li><a href="#/certificates">${L('All certificates', 'كل الشهادات')}</a></li>
          <li><a href="#/certificates?type=free">${L('Free certificates', 'شهادات مجانية')}</a></li>
          <li><a href="#/paths">${L('Learning paths', 'المسارات التعليمية')}</a></li>
          <li><a href="#/discover">${L('Find your course in a minute', 'اكتشف دورتك في دقيقة')}</a></li>
        </ul>
      </div>
      <div>
        <h3>${L('Platform', 'المنصة')}</h3>
        <ul>
          <li><a href="#/about">${L('About the platform and certificate types', 'عن المنصة وأنواع الشهادات')}</a></li>
          ${app.user ? `<li><button class="link-btn" style="color:inherit;font-weight:400" data-action="suggest">${L('Suggest a course', 'اقترح دورة')}</button></li>` : ''}
          <li>${langButton('on-dark')}</li>
        </ul>
      </div>
    </div>
    <div class="wrap footer-bottom">
      <span>© ${year} ${esc(school)}${designer(s) ? `${L('. Designed by', '، تصميم')} <bdi dir="ltr">${esc(designer(s))}</bdi>` : ''}</span>
      <span>${L('Courses are offered by their own providers, and links open on their official platforms.', 'الدورات مقدّمة من جهاتها الأصلية، والروابط تفتح على منصاتها الرسمية.')}</span>
    </div>`;
}

function renderBanner() {
  const el = document.getElementById('banner');
  let off = false;
  try {
    off = sessionStorage.getItem('irtiqa-banner') === 'off';
  } catch {
    /* no storage: show the banner */
  }
  if (app.store.mode !== 'local' || off) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `<div class="preview-banner">${icon('info', 16)}<span>${L(
    'Preview: accounts and progress are saved in this browser only. To share the platform with your colleagues, run it on the server.',
    'نسخة معاينة: الحسابات والتقدّم محفوظة في هذا المتصفح فقط. لتشارك المنصة مع زملائك شغّلها على الخادم.'
  )}</span><button data-action="banner-off" aria-label="${L('Hide this notice', 'إخفاء التنبيه')}">${L('Hide', 'إخفاء')}</button></div>`;
}

function closeMenus() {
  closeMega();
  document.querySelectorAll('.menu.open').forEach((m) => m.classList.remove('open'));
  document.querySelectorAll('[data-action="menu-toggle"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
}

// ───────────── celebrations ─────────────
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#24008A', '#E5096F', '#0A93E8', '#F28A00', '#B5179E', '#F86300'];
  const box = document.createElement('div');
  box.className = 'confetti';
  for (let i = 0; i < 46; i++) {
    const p = document.createElement('i');
    p.style.left = `${Math.random() * 100}%`;
    p.style.color = colors[i % colors.length];
    p.style.setProperty('--x', `${(Math.random() - 0.5) * 200}px`);
    p.style.setProperty('--r', `${(Math.random() - 0.5) * 900}deg`);
    p.style.setProperty('--d', `${1.6 + Math.random() * 1.4}s`);
    p.style.setProperty('--delay', `${Math.random() * 0.35}s`);
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3600);
}

function celebrate(before, after) {
  const gained = after.points - before.points;
  const newBadges = after.badges.filter((b) => !before.badges.includes(b));
  const levelUp = after.level.index > before.level.index;
  if (newBadges.length || levelUp) {
    confetti();
    const b = BADGES.find((x) => x.id === newBadges[0]);
    Auth.openCelebration(app, { gained, badge: b, level: levelUp ? after.level : null, extraBadges: newBadges.length - 1 });
  } else if (gained > 0) {
    toast(L(`Well done! +${gained} points`, `أحسنت! +${gained} نقطة`));
  }
  if (after.completed > before.completed && !newBadges.length && !levelUp) confetti();
}
app.confetti = confetti;
app.celebrate = celebrate;

// ───────────── events ─────────────
const ACTIONS = {
  ...Home.actions,
  ...Explore.actions,
  ...Course.actions,
  ...Paths.actions,
  ...Discover.actions,
  ...Me.actions,
  ...Admin.actions,
  ...Auth.actions,
  'modal-close': () => closeModal(),
  reload: () => location.reload(),
  'banner-off': () => {
    try {
      sessionStorage.setItem('irtiqa-banner', 'off');
    } catch {
      /* ignore */
    }
    document.getElementById('banner').innerHTML = '';
  },
  lang: (_app, el) => {
    setLang(el.dataset.lang);
    renderBanner();
    render({ scroll: false });
  },
  'mega-toggle': (_app, el, ev) => {
    if (ev.detail === 0 || !megaIsOpen()) {
      // keyboard (detail 0) or first click: toggle; a click right after a hover-open keeps it open
      if (megaIsOpen()) closeMega();
      else openMega();
    } else if (Date.now() - megaOpenedAt > 400) closeMega();
  },
  'menu-toggle': (_app, el) => {
    const menu = el.parentElement.querySelector('.menu');
    const open = !menu.classList.contains('open');
    closeMenus();
    menu.classList.toggle('open', open);
    el.setAttribute('aria-expanded', String(open));
  },
  'pending-check': async () => {
    await app.onAuthChange();
    if (app.isPending()) toast(L('Not approved yet. Try again later.', 'لم تتم الموافقة بعد. حاول لاحقًا.'));
    else toast(L('Your account is approved. Welcome!', 'تمت الموافقة على حسابك. أهلًا بك!'));
  },
  logout: async () => {
    await app.call('auth.logout');
    await app.reloadMe();
    toast(L('You signed out. See you soon.', 'سجّلت الخروج. نراك قريبًا.'));
    app.go('#/');
  },
  'row-scroll': (_app, el) => {
    const track = document.getElementById(el.dataset.target);
    if (!track) return;
    let dir = el.dataset.dir === 'next' ? 1 : -1;
    if (isAr()) dir = -dir; // RTL: "next" moves to the left
    track.scrollBy({ left: dir * track.clientWidth * 0.9, behavior: 'smooth' });
  },
};

const FORMS = {
  ...Home.forms,
  ...Explore.forms,
  ...Course.forms,
  ...Paths.forms,
  ...Discover.forms,
  ...Me.forms,
  ...Admin.forms,
  ...Auth.forms,
  search: (_app, data) => {
    const q = String(data.q || '').trim();
    app.go(q ? `#/explore?q=${encodeURIComponent(q)}` : '#/explore');
  },
};

const CHANGES = { ...Explore.changes, ...Admin.changes, ...Discover.changes, ...Me.changes, ...Certs.changes };

function showFormError(form, err) {
  const box = form.querySelector('.form-error');
  const msg = errText(err);
  if (box) {
    box.innerHTML = `${icon('alert', 18)}<span>${esc(msg)}</span>`;
    box.classList.add('show');
    box.scrollIntoView({ block: 'nearest' });
  } else toast(msg, 'error');
}

document.addEventListener('click', async (ev) => {
  if (!ev.target.closest('.user-menu')) document.querySelectorAll('.menu.open').forEach((m) => m.classList.remove('open'));
  if (!ev.target.closest('#mega, .mega-trigger')) closeMega();
  const dlg = document.getElementById('modal');
  if (ev.target === dlg) {
    closeModal();
    return;
  }
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.action];
  if (!fn) return;
  try {
    await fn(app, el, ev);
  } catch (err) {
    console.error(err);
    toast(errText(err), 'error');
  }
});

document.addEventListener('submit', async (ev) => {
  const form = ev.target.closest('form[data-form]');
  if (!form) return;
  ev.preventDefault();
  const fn = FORMS[form.dataset.form];
  if (!fn) return;
  const btns = form.querySelectorAll('button[type="submit"], button:not([type])');
  btns.forEach((b) => (b.disabled = true));
  form.querySelector('.form-error')?.classList.remove('show');
  try {
    await fn(app, formData(form), form, ev);
  } catch (err) {
    console.error(err);
    showFormError(form, err);
  } finally {
    btns.forEach((b) => (b.disabled = false));
  }
});

document.addEventListener('change', async (ev) => {
  const el = ev.target.closest('[data-change]');
  if (!el) return;
  const fn = CHANGES[el.dataset.change];
  if (!fn) return;
  try {
    await fn(app, el, ev);
  } catch (err) {
    console.error(err);
    toast(errText(err), 'error');
  }
});

let inputTimer;
document.addEventListener('input', (ev) => {
  const el = ev.target.closest('[data-input]');
  if (!el) return;
  const fn = CHANGES[el.dataset.input];
  if (!fn) return;
  clearTimeout(inputTimer);
  inputTimer = setTimeout(() => fn(app, el, ev), 220);
});

// Pointer devices: the Certificates menu opens on hover, and the field under the pointer fills the list.
let megaOpenedAt = 0;
const canHover = () => matchMedia('(hover: hover) and (min-width: 1000px)').matches;
document.addEventListener('mouseover', (ev) => {
  const cat = ev.target.closest('[data-mega-cat]');
  if (cat && cat.dataset.megaCat !== megaCat) setMegaCat(cat.dataset.megaCat);
  if (!canHover()) return;
  const inside = ev.target.closest('.mega-trigger, #mega');
  clearTimeout(megaTimer);
  if (inside && !megaIsOpen() && ev.target.closest('.mega-trigger')) {
    megaTimer = setTimeout(() => {
      openMega();
      megaOpenedAt = Date.now();
    }, 140);
  } else if (!inside && megaIsOpen()) megaTimer = setTimeout(closeMega, 320);
});
document.addEventListener('focusin', (ev) => {
  const cat = ev.target.closest('[data-mega-cat]');
  if (cat && cat.dataset.megaCat !== megaCat) setMegaCat(cat.dataset.megaCat);
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (megaIsOpen()) document.querySelector('.mega-trigger')?.focus();
    closeMenus();
    document.querySelector('.filters.open') && ACTIONS['filters-close']?.(app);
  }
});

window.addEventListener('hashchange', () => render());

// ───────────── boot ─────────────
async function boot() {
  applyLang();
  try {
    app.store = await createStore();
    renderBanner();
    await Promise.all([app.reloadCatalog(), app.reloadMe()]);
  } catch (err) {
    console.error(err);
    document.getElementById('view').innerHTML = `<div class="wrap section">${errorBox(err)}</div>`;
    return;
  }
  app.onAuthChange = async () => {
    await Promise.all([app.reloadCatalog(), app.reloadMe()]);
    render({ scroll: false });
  };
  render({ scroll: false });
}

window.irtiqa = app; // handy for debugging from the browser console
boot();
