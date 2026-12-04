// Learning paths: list, detail (ordered steps) and the printable path certificate.
import { esc, icon, cover, certPill, fmtHours, fmtNum, fmtDate, nCourses, ribbonMark, toast, safeHref, LOGO, st } from '../ui.js';
import { pathCard, pathInfo, courseTitle, pathTitle, pageHead } from './components.js';
import { L, tx, isAr, fwdIcon, backIcon } from '../i18n.js';

export function renderList(app, route) {
  const aud = route.query.get('aud') || '';
  const paths = app.catalog.paths.filter((p) => !aud || (p.aud || []).includes(aud));
  const chip = (v, label) => `<a class="chip ${aud === v ? 'on' : ''}" href="#/paths${v ? '?aud=' + v : ''}" ${aud === v ? 'aria-current="page"' : ''}>${label}</a>`;
  return `${pageHead(
    L('Learning paths', 'المسارات التعليمية'),
    L(
      'Each path is an ordered series of courses for one clear goal. Complete a path to get a completion certificate from the platform and 100 extra points.',
      'كل مسار سلسلة دورات مرتّبة لهدف واضح. أكمل دورات المسار لتحصل على شهادة إتمام من المنصة و100 نقطة إضافية.'
    ),
    [['#/', L('Home', 'الرئيسية')], ['', L('Paths', 'المسارات')]]
  )}
  <section class="section-tight"><div class="wrap">
    <div class="chips" style="margin-bottom:20px">${chip('', L('All paths', 'كل المسارات'))}${chip('teachers', L('For teachers', 'للمعلمين'))}${chip('admins', L('For administrators and leaders', 'للإداريين والقيادات'))}</div>
    <div class="path-grid">${paths.map((p) => pathCard(app, p)).join('')}</div>
  </div></section>
  <div class="section-tight"></div>`;
}

export function renderPath(app, route) {
  const p = app.pathMap.get(route.params[0]);
  if (!p)
    return `<div class="wrap section"><div class="empty">${icon('route', 40)}<h3>${L('We could not find this path', 'لم نجد هذا المسار')}</h3><p>${L('The platform admin may have removed it.', 'ربما حذفه مسؤول المنصة.')}</p><a class="btn btn-sm" href="#/paths">${L('All paths', 'كل المسارات')}</a></div></div>`;
  const info = pathInfo(app, p);
  const complete = info.total > 0 && info.done === info.total;
  let activeMarked = false;
  const steps = info.courses
    .map((c, i) => {
      const rec = app.progress.get(c.id);
      const done = rec?.status === 'completed';
      let cls = done ? 'done' : '';
      if (!done && !activeMarked) {
        cls = 'active';
        activeMarked = true;
      }
      const action = done
        ? `<span class="status-dot ok">${L('Completed', 'أكملتها')}</span>`
        : rec?.status === 'in_progress'
          ? `<button class="btn btn-sm btn-ghost" data-action="complete" data-id="${esc(c.id)}">${L('I completed it', 'أكملتها')}</button>`
          : `<a class="btn btn-sm ${cls === 'active' ? 'btn-accent' : 'btn-ghost'}" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" data-action="open-course" data-id="${esc(c.id)}">${L('Start', 'ابدأ')}</a>`;
      return `<li class="step ${cls}">
        <span class="step-num">${done ? icon('check', 24) : fmtNum(i + 1)}</span>
        <div class="step-card">
          <a class="cover" href="#/course/${esc(c.id)}" tabindex="-1" aria-hidden="true">${cover(c, app.catMap)}</a>
          <div>
            <h3><a href="#/course/${esc(c.id)}">${esc(courseTitle(c))}</a></h3>
            <div class="meta"><span>${esc(c.provider)}</span><span>${icon('clock', 15)}${fmtHours(c.hours)}</span></div>
            <div style="margin-top:6px">${certPill(c.cert)}</div>
          </div>
          <div>${action}</div>
        </div>
      </li>`;
    })
    .join('');

  return `
  <section class="course-hero" style="--c1:${esc(p.c1 || '#24008A')};--c2:${esc(p.c2 || '#E5096F')}">
    ${ribbonMark('hero-ribbons')}
    <div class="wrap">
      <div>
        <nav class="crumbs" aria-label="${L('Breadcrumb', 'مسار التنقل')}"><a href="#/paths">${L('Paths', 'المسارات')}</a>${icon(fwdIcon(), 14)}<span>${esc(pathTitle(p))}</span></nav>
        <h1>${esc(pathTitle(p))}</h1>
        <p class="lead">${esc(tx(p, 'summary'))}</p>
        <div class="meta">
          <span>${icon('book', 18)}${nCourses(info.total)}</span>
          <span>${icon('clock', 18)}${L(`About ${fmtHours(info.hours)}`, `${fmtHours(info.hours)} تقريبًا`)}</span>
          <span>${icon('award', 18)}${L(`${fmtNum(info.freeCerts)} with a free certificate or badge`, `${fmtNum(info.freeCerts)} بشهادة أو شارة مجانية`)}</span>
        </div>
        ${
          app.user
            ? `<div style="max-width:420px;margin-top:18px"><div class="bar" style="background:rgba(255,255,255,.25)"><i style="width:${info.pct}%;background:linear-gradient(90deg,var(--amber),#fff)"></i></div><small>${L(`Completed ${fmtNum(info.done)} of ${fmtNum(info.total)}`, `أكملت ${fmtNum(info.done)} من ${fmtNum(info.total)}`)}</small></div>`
            : ''
        }
        <div class="hero-cta">
          ${
            complete
              ? `<a class="btn btn-light" href="#/path/${esc(p.id)}/certificate">${icon('award', 18)}${L('View the path certificate', 'اعرض شهادة إتمام المسار')}</a>`
              : `<button class="btn btn-light" data-action="path-plan" data-id="${esc(p.id)}">${icon('bookmark', 18)}${L('Add the whole path to my plan', 'أضف المسار كله إلى خطتي')}</button>`
          }
        </div>
      </div>
      <div aria-hidden="true"></div>
    </div>
  </section>
  <section class="section"><div class="wrap" style="max-width:900px">
    <h2>${L('Steps in this path', 'خطوات المسار')}</h2>
    <p class="hint" style="margin-bottom:20px">${L('We suggest this order, but you can start with any course.', 'ننصح بالترتيب التالي، ويمكنك البدء بأي دورة.')}</p>
    <ol class="steps">${steps}</ol>
  </div></section>`;
}

export function renderCertificate(app, route) {
  const p = app.pathMap.get(route.params[0]);
  if (!p) return `<div class="wrap section"><div class="empty"><h3>${L('We could not find this path', 'لم نجد هذا المسار')}</h3></div></div>`;
  const info = pathInfo(app, p);
  const s = app.catalog.settings;
  if (!(info.total && info.done === info.total)) {
    return `<div class="wrap section"><div class="empty">${icon('lock', 40)}<h3>${L('The certificate appears when you complete the path', 'الشهادة تظهر بعد إكمال المسار')}</h3><p>${L(
      `You have completed ${fmtNum(info.done)} of ${fmtNum(info.total)}. Finish the remaining steps, then come back here.`,
      `أكملت ${fmtNum(info.done)} من ${fmtNum(info.total)}. تابع الخطوات المتبقية ثم عُد إلى هنا.`
    )}</p><a class="btn btn-sm" href="#/path/${esc(p.id)}">${L('Back to the path', 'العودة إلى المسار')}</a></div></div>`;
  }
  const last = info.courses.map((c) => app.progress.get(c.id)?.completedAt).filter(Boolean).sort().pop();
  const ribbons = ['#0A93E8', '#24008A', '#B5179E', '#E5096F'];
  const school = isAr() ? s.schoolName : s.schoolNameEn || s.schoolName;
  const providers = [...new Set(info.courses.map((c) => c.provider))].slice(0, 3).join(L(', ', '، '));
  return `<div class="print-page">
    <div class="print-tools">
      <a href="#/path/${esc(p.id)}" class="btn btn-sm btn-ghost">${icon(backIcon(), 16)}${L('Back to the path', 'العودة إلى المسار')}</a>
      <button class="btn btn-sm" data-action="print">${icon('print', 16)}${L('Print or save as PDF', 'اطبع أو احفظ PDF')}</button>
    </div>
    <article class="certificate" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)}">
      ${ribbonMark('cert-ribbons a', ribbons)}${ribbonMark('cert-ribbons b', ribbons)}
      <div class="cert-inner">
        <img src="${LOGO}" alt="${esc(school)}">
        <div class="cert-kicker">${L(`${esc(school)}, ${esc(st(s, 'platformName'))} professional development platform`, `${esc(school)}، منصة ${esc(s.platformName)} للتطوير المهني`)}</div>
        <div class="cert-title">${L('Learning path certificate', 'شهادة إتمام مسار تعليمي')}</div>
        <div class="cert-kicker">${L('This certifies that', 'تشهد المنصة بأن')}</div>
        <div class="cert-name">${esc(app.user.name)}</div>
        <p class="cert-text">${L(
          `has completed the “${esc(pathTitle(p))}” path: ${nCourses(info.total)} from ${esc(providers)} and others, about ${fmtHours(info.hours)} of professional learning in total.`,
          `أتمّ بنجاح مسار «${esc(pathTitle(p))}» الذي يضم ${nCourses(info.total)} من ${esc(providers)} وغيرها، بإجمالي ${fmtHours(info.hours)} تقريبًا من التعلّم المهني.`
        )}</p>
        <div class="cert-sign">
          <div><strong>${esc(st(s, 'ownerName'))}</strong>${esc(st(s, 'ownerTitle'))}</div>
          <div><strong>${esc(fmtDate(last || new Date().toISOString()))}</strong>${L('Date completed', 'تاريخ الإتمام')}</div>
        </div>
      </div>
    </article>
    <p class="hint" style="text-align:center;margin-top:12px">${L(
      'An internal certificate from the school platform that records the completed path. Each course’s international certificate is issued by its own provider.',
      'شهادة داخلية من منصة المدرسة توثّق إتمام المسار. الشهادات الدولية لكل دورة تصدرها الجهات المانحة نفسها.'
    )}</p>
  </div>`;
}

export const actions = {
  'path-plan': async (app, el) => {
    const p = app.pathMap.get(el.dataset.id);
    if (!p) return;
    if (!app.requireUser(L('Create your account to add the path to your plan.', 'أنشئ حسابك لتضيف المسار إلى خطتك.'), () => actions['path-plan'](app, el))) return;
    let added = 0;
    for (const id of p.courses) {
      if (!app.progress.has(id) && app.courseMap.has(id)) {
        await app.setProgress(id, { status: 'saved' }, { quiet: true });
        added++;
      }
    }
    toast(added ? L(`Added ${nCourses(added)} to your plan`, `أضفنا ${nCourses(added)} إلى خطتك`) : L('Every course in this path is already in your plan', 'كل دورات المسار في خطتك بالفعل'));
    app.rerender();
  },
  print: () => window.print(),
};
export const forms = {};
