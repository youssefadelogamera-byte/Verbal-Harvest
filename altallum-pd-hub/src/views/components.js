// Building blocks shared by several pages: course cards, rows, certificate list rows, path cards.
import { esc, icon, cover, certPill, fmtHours, fmtNum, nCourses, levelName, statusName, ribbonMark, catName, safeHref } from '../ui.js';
import { L, isAr, tx, fwdIcon, backIcon } from '../i18n.js';

export const courseTitle = (c) => tx(c, 'title');
export const pathTitle = (p) => tx(p, 'title');

// In Arabic, the course's original English title is shown under the Arabic one.
export function altTitle(c) {
  return isAr() && c.titleAr && c.title && c.titleAr !== c.title ? `<p class="title-en" dir="ltr" lang="en">${esc(c.title)}</p>` : '';
}

export function hasArabic(c) {
  return c.lang === 'ar' || c.lang === 'multi' || (c.links || []).some((l) => /عرب|arab/i.test(l.label));
}

export function isFreeCert(c) {
  return c.cert === 'free' || c.cert === 'badge';
}

export function audLabel(c) {
  const a = c.aud || [];
  if (a.includes('teachers') && a.includes('admins')) return L('For teachers and administrators', 'للمعلمين والإداريين');
  if (a.includes('admins')) return L('For administrators', 'للإداريين');
  return L('For teachers', 'للمعلمين');
}

export function kindLabel(c) {
  if (c.kind === 'resource') return L('Official resource', 'مورد رسمي');
  if (c.kind === 'collection') return L('Course collection', 'مجموعة دورات');
  return '';
}

function statusTag(app, c) {
  const rec = app.progress.get(c.id);
  if (rec && rec.status !== 'saved') return `<span class="pill tag-status ${esc(rec.status)}">${esc(statusName(rec.status))}</span>`;
  return '';
}

export function courseCard(app, c) {
  const rec = app.progress.get(c.id);
  const tags = [];
  const status = statusTag(app, c);
  if (status) tags.push(status);
  else if (c.isNew) tags.push(`<span class="pill tag-new">${L('New', 'جديد')}</span>`);
  if (c.cambridge) tags.push(`<span class="pill tag-cam">${L('Cambridge', 'كامبريدج')}</span>`);
  else if (kindLabel(c)) tags.push(`<span class="pill tag-cam">${kindLabel(c)}</span>`);
  const saved = !!rec;
  const saveLabel = saved ? L('In my plan', 'في خطتي') : L('Add to my plan', 'أضف إلى خطتي');
  return `<article class="ccard">
    <a class="ccard-link" href="#/course/${esc(c.id)}">
      <div class="cover">${cover(c, app.catMap)}<div class="cover-tags">${tags.join('')}</div></div>
      ${rec?.status === 'completed' ? '<div class="progress-strip"><i style="width:100%"></i></div>' : rec?.status === 'in_progress' ? '<div class="progress-strip"><i style="width:45%"></i></div>' : ''}
      <div class="ccard-body">
        <h3>${esc(courseTitle(c))}</h3>
        ${altTitle(c)}
        <p class="prov">${esc(c.provider)}</p>
        <div class="meta">
          <span>${icon('clock', 15)}${fmtHours(c.hours)}</span>
          <span class="opt">${icon('bars', 15)}${levelName(c.level)}</span>
          ${hasArabic(c) ? `<span class="opt">${icon('globe', 15)}${L('In Arabic', 'بالعربية')}</span>` : ''}
        </div>
        <div class="ccard-foot">${certPill(c.cert)}</div>
      </div>
    </a>
    <button class="save-btn ${saved ? 'on' : ''}" data-action="toggle-save" data-id="${esc(c.id)}" aria-pressed="${saved}" aria-label="${saveLabel}: ${esc(courseTitle(c))}" title="${saveLabel}">${icon('bookmark', 18)}</button>
  </article>`;
}

// One certificate as a row of a list: the certificates directory uses it.
export function certRow(app, c) {
  const rec = app.progress.get(c.id);
  const saved = !!rec;
  const saveLabel = saved ? L('In my plan', 'في خطتي') : L('Add to my plan', 'أضف إلى خطتي');
  const cat = app.catMap.get(c.cats?.[0]);
  return `<li class="cert-row">
    <a class="cert-thumb" href="#/course/${esc(c.id)}" tabindex="-1" aria-hidden="true">${cover(c, app.catMap)}</a>
    <div class="cert-main">
      <h3><a href="#/course/${esc(c.id)}">${esc(courseTitle(c))}</a></h3>
      ${altTitle(c)}
      <p class="cert-meta"><span>${esc(c.provider)}</span>${cat ? `<span>${esc(catName(cat))}</span>` : ''}<span>${icon('clock', 14)}${fmtHours(c.hours)}</span><span>${levelName(c.level)}</span></p>
    </div>
    <div class="cert-side">
      ${certPill(c.cert)}
      ${statusTag(app, c)}
    </div>
    <div class="cert-actions">
      <a class="btn btn-sm" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" data-action="open-course" data-id="${esc(c.id)}">${L('Go to course', 'اذهب للدورة')}${icon('external', 15)}</a>
      <button class="icon-btn save-mini ${saved ? 'on' : ''}" data-action="toggle-save" data-id="${esc(c.id)}" aria-pressed="${saved}" aria-label="${saveLabel}: ${esc(courseTitle(c))}" title="${saveLabel}">${icon('bookmark', 18)}</button>
    </div>
  </li>`;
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
          ${more ? `<a class="more" href="${more}">${L('See all', 'عرض الكل')}</a>` : ''}
          <div class="row-nav">
            <button class="icon-btn" data-action="row-scroll" data-dir="prev" data-target="${id}" aria-label="${L('Previous', 'السابق')}">${icon(backIcon(), 20)}</button>
            <button class="icon-btn" data-action="row-scroll" data-dir="next" data-target="${id}" aria-label="${L('Next', 'التالي')}">${icon(fwdIcon(), 20)}</button>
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

export function pathAud(p) {
  const a = p.aud || [];
  if (a.includes('admins')) return a.includes('teachers') ? L('For everyone', 'للجميع') : L('For administrators', 'للإداريين');
  return L('For teachers', 'للمعلمين');
}

export function pathCard(app, p) {
  const info = pathInfo(app, p);
  const doneText = L(`Completed ${fmtNum(info.done)} of ${fmtNum(info.total)}`, `أكملت ${fmtNum(info.done)} من ${fmtNum(info.total)}`);
  return `<a class="path-card" href="#/path/${esc(p.id)}" style="--c1:${esc(p.c1 || '#24008A')};--c2:${esc(p.c2 || '#E5096F')}">
    <div class="path-top">
      ${ribbonMark('ribbons')}
      <span class="path-ic">${icon(p.icon || 'route', 24)}</span>
      <h3>${esc(pathTitle(p))}</h3>
    </div>
    <div class="path-body">
      <p>${esc(tx(p, 'summary'))}</p>
      ${app.user && info.done ? `<div><div class="bar" role="img" aria-label="${doneText}"><i style="width:${info.pct}%"></i></div><small class="hint">${doneText}</small></div>` : ''}
      <div class="path-stats">
        <span>${icon('book', 16)}${nCourses(info.total)}</span>
        <span>${icon('clock', 16)}${fmtHours(info.hours)}</span>
        <span>${icon('users', 16)}${pathAud(p)}</span>
      </div>
    </div>
  </a>`;
}

export function catTile(app, cat) {
  const count = app.catalog.courses.filter((c) => (c.cats || []).includes(cat.id)).length;
  return `<a class="cat-tile" href="#/certificates?cat=${esc(cat.id)}" style="--c1:${cat.c1};--c2:${cat.c2}">
    <span class="cat-icon">${icon(cat.icon, 24)}</span>
    <span><strong>${esc(catName(cat))}</strong><small>${nCourses(count)}</small></span>
  </a>`;
}

export function pageHead(title, sub = '', crumbs = []) {
  const c = crumbs.length
    ? `<nav class="crumbs" aria-label="${L('Breadcrumb', 'مسار التنقل')}">${crumbs.map(([href, label]) => (href ? `<a href="${href}">${esc(label)}</a>` : `<span>${esc(label)}</span>`)).join(icon(fwdIcon(), 14))}</nav>`
    : '';
  return `<div class="page-head"><div class="wrap">${c}<h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></div>`;
}
