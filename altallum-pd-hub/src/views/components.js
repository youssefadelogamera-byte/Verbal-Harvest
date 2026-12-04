// Building blocks shared by several pages: course cards, rows, path cards.
import { esc, icon, cover, certPill, fmtHours, fmtNum, nCourses, LEVEL_NAMES, STATUS_LABELS, ribbonMark } from '../ui.js';

export const courseTitle = (c) => c?.titleAr || c?.title || '';

export function hasArabic(c) {
  return c.lang === 'ar' || c.lang === 'multi' || (c.links || []).some((l) => /عرب|arab/i.test(l.label));
}

export function isFreeCert(c) {
  return c.cert === 'free' || c.cert === 'badge';
}

export function audLabel(c) {
  const a = c.aud || [];
  if (a.includes('teachers') && a.includes('admins')) return 'للمعلمين والإداريين';
  if (a.includes('admins')) return 'للإداريين';
  return 'للمعلمين';
}

export function kindLabel(c) {
  if (c.kind === 'resource') return 'مورد رسمي';
  if (c.kind === 'collection') return 'مجموعة دورات';
  return '';
}

export function courseCard(app, c) {
  const rec = app.progress.get(c.id);
  const tags = [];
  if (rec && rec.status !== 'saved') tags.push(`<span class="pill tag-status ${esc(rec.status)}">${esc(STATUS_LABELS[rec.status])}</span>`);
  else if (c.isNew) tags.push('<span class="pill tag-new">جديد</span>');
  if (c.cambridge) tags.push('<span class="pill tag-cam">كامبريدج</span>');
  else if (kindLabel(c)) tags.push(`<span class="pill tag-cam">${kindLabel(c)}</span>`);
  const saved = !!rec;
  return `<article class="ccard">
    <a class="ccard-link" href="#/course/${esc(c.id)}">
      <div class="cover">${cover(c, app.catMap)}<div class="cover-tags">${tags.join('')}</div></div>
      ${rec?.status === 'completed' ? '<div class="progress-strip"><i style="width:100%"></i></div>' : rec?.status === 'in_progress' ? '<div class="progress-strip"><i style="width:45%"></i></div>' : ''}
      <div class="ccard-body">
        <h3>${esc(courseTitle(c))}</h3>
        ${c.titleAr && c.title ? `<p class="title-en" dir="ltr" lang="en">${esc(c.title)}</p>` : ''}
        <p class="prov">${esc(c.provider)}</p>
        <div class="meta">
          <span>${icon('clock', 15)}${fmtHours(c.hours)}</span>
          <span class="opt">${icon('bars', 15)}${LEVEL_NAMES[c.level] || 'مبتدئ'}</span>
          ${hasArabic(c) ? `<span class="opt">${icon('globe', 15)}بالعربية</span>` : ''}
        </div>
        <div class="ccard-foot">${certPill(c.cert)}</div>
      </div>
    </a>
    <button class="save-btn ${saved ? 'on' : ''}" data-action="toggle-save" data-id="${esc(c.id)}" aria-pressed="${saved}" aria-label="${saved ? 'في خطتي' : 'أضف إلى خطتي'}: ${esc(courseTitle(c))}" title="${saved ? 'في خطتي' : 'أضف إلى خطتي'}">${icon('bookmark', 18)}</button>
  </article>`;
}

let rowSeq = 0;
export function courseRow(app, { title, sub = '', courses, more = '', alt = false }) {
  if (!courses.length) return '';
  const id = `row${++rowSeq}`;
  return `<section class="section-tight ${alt ? 'section-alt' : ''}">
    <div class="wrap">
      <div class="section-head">
        <div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
        <div style="display:flex;align-items:center;gap:14px">
          ${more ? `<a class="more" href="${more}">عرض الكل</a>` : ''}
          <div class="row-nav">
            <button class="icon-btn" data-action="row-scroll" data-dir="prev" data-target="${id}" aria-label="السابق">${icon('chevR', 20)}</button>
            <button class="icon-btn" data-action="row-scroll" data-dir="next" data-target="${id}" aria-label="التالي">${icon('chevL', 20)}</button>
          </div>
        </div>
      </div>
      <div class="row-scroll"><div class="row-track" id="${id}">${courses.map((c) => courseCard(app, c)).join('')}</div></div>
    </div>
  </section>`;
}

export function pathInfo(app, p) {
  const courses = p.courses.map((id) => app.courseMap.get(id)).filter(Boolean);
  const hours = courses.reduce((s, c) => s + (Number(c.hours) || 0), 0);
  const done = courses.filter((c) => app.progress.get(c.id)?.status === 'completed').length;
  const freeCerts = courses.filter(isFreeCert).length;
  return { courses, hours, done, total: courses.length, freeCerts, pct: courses.length ? Math.round((done / courses.length) * 100) : 0 };
}

export function pathCard(app, p) {
  const info = pathInfo(app, p);
  const aud = (p.aud || []).includes('admins') ? ((p.aud || []).includes('teachers') ? 'للجميع' : 'للإداريين') : 'للمعلمين';
  return `<a class="path-card" href="#/path/${esc(p.id)}" style="--c1:${esc(p.c1 || '#24008A')};--c2:${esc(p.c2 || '#E5096F')}">
    <div class="path-top">
      ${ribbonMark('ribbons')}
      <span class="path-ic">${icon(p.icon || 'route', 24)}</span>
      <h3>${esc(p.title)}</h3>
    </div>
    <div class="path-body">
      <p>${esc(p.summary)}</p>
      ${app.user && info.done ? `<div><div class="bar" role="img" aria-label="أكملت ${info.done} من ${info.total}"><i style="width:${info.pct}%"></i></div><small class="hint">أكملت ${fmtNum(info.done)} من ${fmtNum(info.total)}</small></div>` : ''}
      <div class="path-stats">
        <span>${icon('book', 16)}${nCourses(info.total)}</span>
        <span>${icon('clock', 16)}${fmtHours(info.hours)}</span>
        <span>${icon('users', 16)}${aud}</span>
      </div>
    </div>
  </a>`;
}

export function catTile(app, cat) {
  const count = app.catalog.courses.filter((c) => (c.cats || []).includes(cat.id)).length;
  return `<a class="cat-tile" href="#/explore?cat=${esc(cat.id)}" style="--c1:${cat.c1};--c2:${cat.c2}">
    <span class="cat-icon">${icon(cat.icon, 24)}</span>
    <span><strong>${esc(cat.name)}</strong><small>${nCourses(count)}</small></span>
  </a>`;
}

export function pageHead(title, sub = '', crumbs = []) {
  const c = crumbs.length
    ? `<nav class="crumbs" aria-label="مسار التنقل">${crumbs.map(([href, label]) => (href ? `<a href="${href}">${esc(label)}</a>` : `<span>${esc(label)}</span>`)).join(icon('chevL', 14))}</nav>`
    : '';
  return `<div class="page-head"><div class="wrap">${c}<h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></div>`;
}
