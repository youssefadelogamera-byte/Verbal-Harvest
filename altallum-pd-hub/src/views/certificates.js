// Certificates directory: every course listed, divided by field (side menu) and by type of
// certificate (chips), plus the "Certificates" menu in the header that opens the same divisions.
import { GROUPS } from '../../shared/seed.js';
import { CERT_TYPES } from '../../shared/core.js';
import { esc, icon, certPill, certLabel, certShort, catName, fmtNum, nCourses, fmtHours } from '../ui.js';
import { certRow, courseTitle, pageHead } from './components.js';
import { L, tx, fwdIcon } from '../i18n.js';
import { certExplain } from './home.js';

const TYPE_ORDER = ['free', 'badge', 'exam', 'paid', 'none'];

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const typeRank = (c) => TYPE_ORDER.indexOf(c.cert);

function link(cat, type) {
  const q = new URLSearchParams();
  if (cat) q.set('cat', cat);
  if (type) q.set('type', type);
  const s = q.toString();
  return `#/certificates${s ? '?' + s : ''}`;
}

function inCat(c, cat) {
  return !cat || (c.cats || []).includes(cat);
}

// ───────────── page ─────────────
export function render(app, route) {
  const courses = app.catalog.courses.slice().sort(byOrder);
  let cat = route.query.get('cat') || '';
  let type = route.query.get('type') || '';
  if (cat && !app.catMap.has(cat)) cat = '';
  if (type && !CERT_TYPES[type]) type = '';
  const current = app.catMap.get(cat);
  const inDivision = courses.filter((c) => inCat(c, cat));
  const shown = inDivision.filter((c) => !type || c.cert === type);

  const title = current ? catName(current) : L('All certificates', 'كل الشهادات');
  const group = current ? GROUPS.find((g) => g.id === current.group) : null;
  const sub = current
    ? `${tx(group, 'name')}. ${L(`${nCourses(inDivision.length)} in this field.`, `${nCourses(inDivision.length)} في هذا المجال.`)}`
    : L(
        `Every course on the platform, divided by field and by type of certificate. ${fmtNum(courses.length)} in total.`,
        `كل دورات المنصة مقسّمة حسب المجال ونوع الشهادة. ${fmtNum(courses.length)} إجمالًا.`
      );

  const chip = (k, label, count) =>
    `<a class="chip ${type === k ? 'on' : ''}" href="${link(cat, k)}" ${type === k ? 'aria-current="true"' : ''}>${label}<span class="chip-count">${fmtNum(count)}</span></a>`;
  const chips = [chip('', L('All types', 'كل الأنواع'), inDivision.length)]
    .concat(TYPE_ORDER.map((k) => ({ k, n: inDivision.filter((c) => c.cert === k).length })).filter((x) => x.n).map(({ k, n }) => chip(k, esc(certShort(k)), n)))
    .join('');

  return `${pageHead(L('Certificates', 'الشهادات'), '', [['#/', L('Home', 'الرئيسية')], ['', L('Certificates', 'الشهادات')]])}
  <div class="wrap cert-layout">
    <aside class="cert-side-menu" aria-label="${L('Fields', 'المجالات')}">
      ${sideMenu(app, courses, cat, type)}
    </aside>
    <div class="cert-content">
      <label class="cert-select">
        <span class="sr-only">${L('Field', 'المجال')}</span>
        <select data-change="cert-division" aria-label="${L('Choose a field', 'اختر المجال')}">${divisionOptions(app, courses, cat)}</select>
      </label>
      <header class="cert-head">
        <h2>${esc(title)}</h2>
        <p>${esc(sub)}</p>
      </header>
      <nav class="chips cert-types" aria-label="${L('Type of certificate', 'نوع الشهادة')}">${chips}</nav>
      ${type ? `<p class="cert-type-note">${icon('info', 16)}${esc(certExplain(type))}</p>` : ''}
      ${shown.length ? sections(app, shown, cat, type) : `<div class="empty">${icon('search', 36)}<h3>${L('Nothing here yet', 'لا شيء هنا بعد')}</h3><p>${L('Try another type or field.', 'جرّب نوعًا أو مجالًا آخر.')}</p><a class="btn btn-sm" href="${link(cat, '')}">${L('Show all types', 'اعرض كل الأنواع')}</a></div>`}
    </div>
  </div>
  <div class="section-tight"></div>`;
}

function sideMenu(app, courses, cat, type) {
  const count = (id) => courses.filter((c) => inCat(c, id) && (!type || c.cert === type)).length;
  const item = (id, label, ic, c1, c2) =>
    `<a href="${link(id, type)}" class="side-item ${cat === id ? 'on' : ''}" ${cat === id ? 'aria-current="page"' : ''}>
      <span class="side-ic" style="--c1:${c1};--c2:${c2}">${icon(ic, 16)}</span><span class="side-label">${esc(label)}</span><span class="side-count">${fmtNum(count(id))}</span>
    </a>`;
  return `<nav class="side-nav">
    ${item('', L('All certificates', 'كل الشهادات'), 'award', '#24008A', '#E5096F')}
    ${GROUPS.map(
      (g) => `<p class="side-group">${esc(tx(g, 'name'))}</p>
      ${app.cats
        .filter((k) => k.group === g.id)
        .map((k) => item(k.id, catName(k), k.icon, k.c1, k.c2))
        .join('')}`
    ).join('')}
  </nav>`;
}

function divisionOptions(app, courses, cat) {
  const opt = (id, label) => `<option value="${esc(id)}" ${cat === id ? 'selected' : ''}>${esc(label)} (${fmtNum(courses.filter((c) => inCat(c, id)).length)})</option>`;
  return (
    opt('', L('All certificates', 'كل الشهادات')) +
    GROUPS.map((g) => `<optgroup label="${esc(tx(g, 'name'))}">${app.cats.filter((k) => k.group === g.id).map((k) => opt(k.id, catName(k))).join('')}</optgroup>`).join('')
  );
}

// A field is divided by type of certificate; "all certificates" is divided by field.
function sections(app, list, cat, type) {
  const block = (id, heading, sub, items) =>
    `<section class="cert-section" aria-labelledby="${id}">
      <h3 class="cert-section-head" id="${id}">${heading}<span class="cert-section-count">${esc(sub)}</span></h3>
      <ul class="cert-list">${items.map((c) => certRow(app, c)).join('')}</ul>
    </section>`;
  if (cat) {
    if (type) return block('s-type', esc(certLabel(type)), nCourses(list.length), list);
    return TYPE_ORDER.map((k) => {
      const items = list.filter((c) => c.cert === k);
      return items.length ? block(`s-${k}`, esc(certLabel(k)), nCourses(items.length), items) : '';
    }).join('');
  }
  return app.cats
    .map((k) => {
      const items = list.filter((c) => c.cats?.[0] === k.id).sort((a, b) => typeRank(a) - typeRank(b) || byOrder(a, b));
      if (!items.length) return '';
      return block(`s-${k.id}`, `<a href="${link(k.id, type)}">${esc(catName(k))}</a>`, nCourses(items.length), items);
    })
    .join('');
}

// ───────────── header menu ─────────────
// The mega menu lists the fields on one side and, for the field under the pointer, its certificates.
export function megaMenu(app) {
  const courses = app.catalog.courses.slice().sort(byOrder);
  const fields = GROUPS.map(
    (g) => `<p class="mega-group">${esc(tx(g, 'name'))}</p>
    ${app.cats
      .filter((k) => k.group === g.id)
      .map(
        (k) => `<a class="mega-cat" href="${link(k.id, '')}" data-mega-cat="${esc(k.id)}">
          <span class="side-ic" style="--c1:${k.c1};--c2:${k.c2}">${icon(k.icon, 15)}</span><span>${esc(catName(k))}</span>${icon(fwdIcon(), 14, 'mega-arrow')}
        </a>`
      )
      .join('')}`
  ).join('');
  const types = TYPE_ORDER.map((k) => {
    const n = courses.filter((c) => c.cert === k).length;
    return n ? `<a class="mega-type" href="${link('', k)}">${certPill(k)}<span class="side-count">${fmtNum(n)}</span></a>` : '';
  }).join('');
  return `<div class="wrap mega-inner">
    <nav class="mega-fields" aria-label="${L('Fields', 'المجالات')}">
      <a class="mega-cat mega-all" href="#/certificates" data-mega-cat="">${icon('award', 16)}<span>${L('All certificates', 'كل الشهادات')}</span><span class="side-count">${fmtNum(courses.length)}</span></a>
      ${fields}
    </nav>
    <div class="mega-pane" id="mega-pane" aria-live="polite"></div>
    <div class="mega-types">
      <p class="mega-group">${L('By type of certificate', 'حسب نوع الشهادة')}</p>
      ${types}
    </div>
  </div>`;
}

export function megaPane(app, catId) {
  const courses = app.catalog.courses.slice().sort(byOrder);
  const k = app.catMap.get(catId);
  const items = (k ? courses.filter((c) => inCat(c, catId)) : courses.filter((c) => c.featured)).sort((a, b) => typeRank(a) - typeRank(b) || byOrder(a, b));
  const heading = k ? catName(k) : L('Picked by the training lead', 'مختارات مسؤول التدريب');
  const more = k ? link(catId, '') : '#/certificates';
  return `<p class="mega-pane-head"><strong>${esc(heading)}</strong><span>${nCourses(items.length)}</span></p>
    <ul class="mega-list">${items
      .slice(0, 9)
      .map(
        (c) => `<li><a href="#/course/${esc(c.id)}"><span class="mega-title">${esc(courseTitle(c))}</span><span class="mega-sub"><bdi>${esc(c.provider)}</bdi>${L(', ', '، ')}${fmtHours(c.hours)}</span></a>${certPill(c.cert)}</li>`
      )
      .join('')}</ul>
    <a class="more" href="${more}">${k ? L(`See all ${fmtNum(items.length)} in ${catName(k)}`, `اعرض كل ${nCourses(items.length)} في ${catName(k)}`) : L('See all certificates', 'اعرض كل الشهادات')}</a>`;
}

export const actions = {};
export const forms = {};
export const changes = {
  'cert-division': (app, el) => {
    const type = app.route.query.get('type') || '';
    app.go(link(el.value, type));
  },
};
