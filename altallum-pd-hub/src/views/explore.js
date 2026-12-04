// Catalogue page: search, filters (kept in the address bar so links can be shared) and results.
import { GROUPS } from '../../shared/seed.js';
import { CERT_TYPES } from '../../shared/core.js';
import { esc, icon, fmtNum, emptyState, LEVEL_NAMES } from '../ui.js';
import { courseCard, hasArabic, isFreeCert, courseTitle, kindLabel } from './components.js';

const SORTS = {
  featured: 'المختارة أولًا',
  new: 'الأحدث',
  short: 'الأقصر مدة',
  long: 'الأطول مدة',
  az: 'أبجديًا',
};

const DURATIONS = {
  short: { label: 'حتى 3 ساعات', test: (h) => h <= 3 },
  mid: { label: 'من 3 إلى 15 ساعة', test: (h) => h > 3 && h <= 15 },
  long: { label: 'أكثر من 15 ساعة', test: (h) => h > 15 },
};

export function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '') // harakat and tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

const hayCache = new WeakMap();
function haystack(app, c) {
  if (hayCache.has(c)) return hayCache.get(c);
  const cats = (c.cats || []).map((id) => {
    const k = app.catMap.get(id);
    return k ? `${k.name} ${k.en}` : id;
  });
  const h = normalize([c.title, c.titleAr, c.provider, c.platform, c.summary, ...(c.outcomes || []), ...cats].join(' '));
  hayCache.set(c, h);
  return h;
}

function readFilters(q) {
  const list = (k) => (q.get(k) || '').split(',').filter(Boolean);
  return {
    q: q.get('q') || '',
    cat: list('cat'),
    cert: list('cert'),
    level: list('level'),
    aud: q.get('aud') || '',
    dur: q.get('dur') || '',
    free: q.get('free') === '1',
    ar: q.get('ar') === '1',
    src: q.get('src') || '',
    kind: q.get('kind') || '',
    sort: SORTS[q.get('sort')] ? q.get('sort') : 'featured',
  };
}

export function filterCourses(app, f) {
  let list = app.catalog.courses.slice();
  if (f.q) {
    const terms = normalize(f.q).split(/\s+/).filter(Boolean);
    list = list.filter((c) => terms.every((t) => haystack(app, c).includes(t)));
  }
  if (f.cat.length) list = list.filter((c) => (c.cats || []).some((k) => f.cat.includes(k)));
  if (f.cert.length) list = list.filter((c) => f.cert.includes(c.cert));
  if (f.free) list = list.filter(isFreeCert);
  if (f.level.length) list = list.filter((c) => f.level.includes(String(c.level)));
  if (f.aud) list = list.filter((c) => (c.aud || []).includes(f.aud));
  if (f.dur && DURATIONS[f.dur]) list = list.filter((c) => DURATIONS[f.dur].test(Number(c.hours) || 0));
  if (f.ar) list = list.filter(hasArabic);
  if (f.src === 'cambridge') list = list.filter((c) => c.cambridge || /British Council/i.test(c.provider));
  if (f.kind) list = list.filter((c) => (c.kind || 'course') === f.kind);
  const by = {
    featured: (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.order ?? 0) - (b.order ?? 0),
    new: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || (a.order ?? 0) - (b.order ?? 0),
    short: (a, b) => (a.hours || 0) - (b.hours || 0),
    long: (a, b) => (b.hours || 0) - (a.hours || 0),
    az: (a, b) => courseTitle(a).localeCompare(courseTitle(b), 'ar'),
  };
  return list.sort(by[f.sort]);
}

function checkbox(name, value, label, checked, count) {
  return `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" data-multi ${checked ? 'checked' : ''}><span>${label}</span>${count !== undefined ? `<small>${fmtNum(count)}</small>` : ''}</label>`;
}

function radio(name, value, label, checked) {
  return `<label class="check"><input type="radio" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
}

export function render(app, route) {
  const f = readFilters(route.query);
  const all = app.catalog.courses;
  const countCat = (id) => all.filter((c) => (c.cats || []).includes(id)).length;
  const countCert = (k) => all.filter((c) => c.cert === k).length;

  const catGroups = GROUPS.map(
    (g) => `<p class="filter-sub">${esc(g.name)}</p>${app.cats
      .filter((c) => c.group === g.id)
      .map((c) => checkbox('cat', c.id, esc(c.name), f.cat.includes(c.id), countCat(c.id)))
      .join('')}`
  ).join('');

  return `
  <div class="page-head"><div class="wrap">
    <h1>استكشف الدورات</h1>
    <p>${fmtNum(all.length)} دورة ومورد مجاني من جامعات ومؤسسات عالمية. اضغط على أي دورة لتعرف نوع شهادتها ثم انتقل إلى منصتها.</p>
    <form class="hero-search" role="search" data-form="explore-search" style="margin-top:16px;max-width:680px">
      <label>${icon('search', 22)}<span class="sr-only">ابحث في الدورات</span><input name="q" type="search" value="${esc(f.q)}" placeholder="ابحث باسم الدورة أو المهارة أو الجهة" autocomplete="off" data-input="explore-q"></label>
    </form>
  </div></div>
  <div class="wrap explore">
    <div class="filters-backdrop" data-action="filters-close"></div>
    <aside class="filters" id="filters" aria-label="تصفية النتائج">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong style="font-family:var(--font-display);font-size:1.2rem;color:var(--ink)">تصفية النتائج</strong>
        <button class="icon-btn filters-close" data-action="filters-close" aria-label="إغلاق التصفية">${icon('x', 20)}</button>
      </div>
      <form id="filter-form" data-change="filter">
        <label class="free-switch"><input type="checkbox" name="free" value="1" ${f.free ? 'checked' : ''}><span>شهادة أو شارة مجانية فقط</span></label>
        <div class="filter-group"><h3>الفئة</h3>
          ${radio('aud', '', 'الكل', !f.aud)}${radio('aud', 'teachers', 'المعلمون', f.aud === 'teachers')}${radio('aud', 'admins', 'الإداريون والقيادات', f.aud === 'admins')}
        </div>
        <div class="filter-group"><h3>المجال</h3>${catGroups}</div>
        <div class="filter-group"><h3>نوع الشهادة</h3>
          ${Object.entries(CERT_TYPES).map(([k, t]) => checkbox('cert', k, esc(t.label), f.cert.includes(k), countCert(k))).join('')}
        </div>
        <div class="filter-group"><h3>المدة</h3>
          ${radio('dur', '', 'أي مدة', !f.dur)}${Object.entries(DURATIONS).map(([k, d]) => radio('dur', k, d.label, f.dur === k)).join('')}
        </div>
        <div class="filter-group"><h3>المستوى</h3>
          ${Object.entries(LEVEL_NAMES).map(([k, n]) => checkbox('level', k, n, f.level.includes(k))).join('')}
        </div>
        <div class="filter-group"><h3>المصدر واللغة</h3>
          <label class="check"><input type="checkbox" name="src" value="cambridge" ${f.src === 'cambridge' ? 'checked' : ''}><span>كامبريدج والمجلس الثقافي البريطاني</span></label>
          <label class="check"><input type="checkbox" name="ar" value="1" ${f.ar ? 'checked' : ''}><span>متاح باللغة العربية</span></label>
          <label class="check"><input type="checkbox" name="kind" value="resource" ${f.kind === 'resource' ? 'checked' : ''}><span>موارد رسمية فقط</span></label>
        </div>
        <input type="hidden" name="sort" value="${esc(f.sort)}">
      </form>
      <button class="btn btn-block filters-close" data-action="filters-close" style="margin-top:14px">اعرض النتائج</button>
    </aside>
    <section aria-label="النتائج">
      <div id="results">${results(app, f)}</div>
    </section>
  </div>`;
}

function results(app, f) {
  const list = filterCourses(app, f);
  const chips = [];
  const remove = (key, value = '') => `data-action="filter-remove" data-key="${key}" data-value="${esc(value)}"`;
  if (f.q) chips.push(`<button class="chip" ${remove('q')}>«${esc(f.q)}» ${icon('x', 14)}</button>`);
  if (f.free) chips.push(`<button class="chip" ${remove('free')}>شهادة مجانية ${icon('x', 14)}</button>`);
  if (f.aud) chips.push(`<button class="chip" ${remove('aud')}>${f.aud === 'admins' ? 'الإداريون' : 'المعلمون'} ${icon('x', 14)}</button>`);
  for (const c of f.cat) chips.push(`<button class="chip" ${remove('cat', c)}>${esc(app.catMap.get(c)?.name || c)} ${icon('x', 14)}</button>`);
  for (const c of f.cert) chips.push(`<button class="chip" ${remove('cert', c)}>${esc(CERT_TYPES[c]?.short || c)} ${icon('x', 14)}</button>`);
  for (const l of f.level) chips.push(`<button class="chip" ${remove('level', l)}>${esc(LEVEL_NAMES[l] || l)} ${icon('x', 14)}</button>`);
  if (f.dur) chips.push(`<button class="chip" ${remove('dur')}>${esc(DURATIONS[f.dur]?.label || '')} ${icon('x', 14)}</button>`);
  if (f.src) chips.push(`<button class="chip" ${remove('src')}>كامبريدج والمجلس البريطاني ${icon('x', 14)}</button>`);
  if (f.ar) chips.push(`<button class="chip" ${remove('ar')}>بالعربية ${icon('x', 14)}</button>`);
  if (f.kind) chips.push(`<button class="chip" ${remove('kind')}>${esc(kindLabel({ kind: f.kind }) || f.kind)} ${icon('x', 14)}</button>`);
  if (chips.length > 1) chips.push(`<button class="link-btn" data-action="filter-clear">مسح الكل</button>`);

  return `
    <div class="results-bar">
      <span class="count" aria-live="polite">${list.length ? `${fmtNum(list.length)} نتيجة` : 'لا نتائج'}</span>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn btn-sm btn-ghost filters-toggle" data-action="filters-open">${icon('filter', 16)}تصفية</button>
        <label class="sr-only" for="sort">ترتيب النتائج</label>
        <select id="sort" data-change="sort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      </div>
    </div>
    ${chips.length ? `<div class="active-filters">${chips.join('')}</div>` : ''}
    ${
      list.length
        ? `<div class="grid-cards">${list.map((c) => courseCard(app, c)).join('')}</div>`
        : emptyState(
            'search',
            'لم نجد دورة بهذه الشروط',
            'جرّب كلمة أعم، أو أزل بعض عوامل التصفية. وإن كنت تعرف دورة مناسبة فاقترحها علينا لنضيفها.',
            `<div class="chips" style="justify-content:center"><button class="btn btn-sm" data-action="filter-clear">مسح التصفية</button><button class="btn btn-sm btn-ghost" data-action="suggest">اقترح دورة</button></div>`
          )
    }`;
}

function queryFromForm(app) {
  const form = document.getElementById('filter-form');
  const q = new URLSearchParams();
  const current = app.route.query.get('q');
  const search = document.querySelector('[data-input="explore-q"]');
  const text = search ? search.value.trim() : current || '';
  if (text) q.set('q', text);
  const fd = new FormData(form);
  const multi = (k) => fd.getAll(k).filter(Boolean);
  if (fd.get('free')) q.set('free', '1');
  if (fd.get('aud')) q.set('aud', fd.get('aud'));
  if (multi('cat').length) q.set('cat', multi('cat').join(','));
  if (multi('cert').length) q.set('cert', multi('cert').join(','));
  if (fd.get('dur')) q.set('dur', fd.get('dur'));
  if (multi('level').length) q.set('level', multi('level').join(','));
  if (fd.get('src')) q.set('src', 'cambridge');
  if (fd.get('ar')) q.set('ar', '1');
  if (fd.get('kind')) q.set('kind', 'resource');
  const sort = document.getElementById('sort')?.value || fd.get('sort');
  if (sort && sort !== 'featured') q.set('sort', sort);
  return q;
}

function update(app) {
  const q = queryFromForm(app);
  app.setQuery(q);
  const el = document.getElementById('results');
  if (el) el.innerHTML = results(app, readFilters(q));
  const hq = document.getElementById('hq');
  if (hq) hq.value = q.get('q') || '';
}

export function after() {
  /* nothing to wire: events are delegated */
}

export const changes = {
  filter: (app) => update(app),
  sort: (app) => update(app),
  'explore-q': (app) => update(app),
};

export const actions = {
  'filter-remove': (app, el) => {
    const q = new URLSearchParams(app.route.query);
    const { key, value } = el.dataset;
    if (value && q.get(key)?.includes(',')) {
      q.set(key, q.get(key).split(',').filter((v) => v !== value).join(','));
    } else if (value) {
      const left = (q.get(key) || '').split(',').filter((v) => v && v !== value);
      if (left.length) q.set(key, left.join(','));
      else q.delete(key);
    } else q.delete(key);
    app.go(`#/explore${q.toString() ? '?' + q : ''}`);
  },
  'filter-clear': (app) => app.go('#/explore'),
  'filters-open': () => {
    document.getElementById('filters')?.classList.add('open');
    document.querySelector('.filters-backdrop')?.classList.add('open');
  },
  'filters-close': () => {
    document.getElementById('filters')?.classList.remove('open');
    document.querySelector('.filters-backdrop')?.classList.remove('open');
  },
};

export const forms = {
  'explore-search': (app) => update(app),
};
