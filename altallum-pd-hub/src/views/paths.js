// Learning paths: list, detail (ordered steps) and the printable path certificate.
import { esc, icon, cover, certPill, fmtHours, fmtNum, fmtDate, nCourses, ribbonMark, toast, safeHref, LOGO } from '../ui.js';
import { pathCard, pathInfo, courseTitle, pageHead } from './components.js';

export function renderList(app, route) {
  const aud = route.query.get('aud') || '';
  const paths = app.catalog.paths.filter((p) => !aud || (p.aud || []).includes(aud));
  const chip = (v, label) => `<a class="chip ${aud === v ? 'on' : ''}" href="#/paths${v ? '?aud=' + v : ''}" ${aud === v ? 'aria-current="page"' : ''}>${label}</a>`;
  return `${pageHead('المسارات التعليمية', 'كل مسار سلسلة دورات مرتّبة لهدف واضح. أكمل دورات المسار لتحصل على شهادة إتمام من المنصة و100 نقطة إضافية.')}
  <section class="section-tight"><div class="wrap">
    <div class="chips" style="margin-bottom:20px">${chip('', 'كل المسارات')}${chip('teachers', 'للمعلمين')}${chip('admins', 'للإداريين والقيادات')}</div>
    <div class="path-grid">${paths.map((p) => pathCard(app, p)).join('')}</div>
  </div></section>
  <div class="section-tight"></div>`;
}

export function renderPath(app, route) {
  const p = app.pathMap.get(route.params[0]);
  if (!p) return `<div class="wrap section"><div class="empty">${icon('route', 40)}<h3>لم نجد هذا المسار</h3><p>ربما حذفه مسؤول المنصة.</p><a class="btn btn-sm" href="#/paths">كل المسارات</a></div></div>`;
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
        ? `<span class="status-dot ok">أكملتها</span>`
        : rec?.status === 'in_progress'
          ? `<button class="btn btn-sm btn-ghost" data-action="complete" data-id="${esc(c.id)}">أكملتها</button>`
          : `<a class="btn btn-sm ${cls === 'active' ? 'btn-accent' : 'btn-ghost'}" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" data-action="open-course" data-id="${esc(c.id)}">ابدأ</a>`;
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
        <nav class="crumbs" aria-label="مسار التنقل"><a href="#/paths">المسارات</a>${icon('chevL', 14)}<span>${esc(p.title)}</span></nav>
        <h1>${esc(p.title)}</h1>
        <p class="lead">${esc(p.summary)}</p>
        <div class="meta">
          <span>${icon('book', 18)}${nCourses(info.total)}</span>
          <span>${icon('clock', 18)}${fmtHours(info.hours)} تقريبًا</span>
          <span>${icon('award', 18)}${fmtNum(info.freeCerts)} بشهادة أو شارة مجانية</span>
        </div>
        ${
          app.user
            ? `<div style="max-width:420px;margin-top:18px"><div class="bar" style="background:rgba(255,255,255,.25)"><i style="width:${info.pct}%;background:linear-gradient(90deg,var(--amber),#fff)"></i></div><small>أكملت ${fmtNum(info.done)} من ${fmtNum(info.total)}</small></div>`
            : ''
        }
        <div class="hero-cta">
          ${complete ? `<a class="btn btn-light" href="#/path/${esc(p.id)}/certificate">${icon('award', 18)}اعرض شهادة إتمام المسار</a>` : `<button class="btn btn-light" data-action="path-plan" data-id="${esc(p.id)}">${icon('bookmark', 18)}أضف المسار كله إلى خطتي</button>`}
        </div>
      </div>
      <div aria-hidden="true"></div>
    </div>
  </section>
  <section class="section"><div class="wrap" style="max-width:900px">
    <h2>خطوات المسار</h2>
    <p class="hint" style="margin-bottom:20px">ننصح بالترتيب التالي، ويمكنك البدء بأي دورة.</p>
    <ol class="steps">${steps}</ol>
  </div></section>`;
}

export function renderCertificate(app, route) {
  const p = app.pathMap.get(route.params[0]);
  if (!p) return `<div class="wrap section"><div class="empty"><h3>لم نجد هذا المسار</h3></div></div>`;
  const info = pathInfo(app, p);
  const s = app.catalog.settings;
  if (!(info.total && info.done === info.total)) {
    return `<div class="wrap section"><div class="empty">${icon('lock', 40)}<h3>الشهادة تظهر بعد إكمال المسار</h3><p>أكملت ${fmtNum(info.done)} من ${fmtNum(info.total)}. تابع الخطوات المتبقية ثم عُد إلى هنا.</p><a class="btn btn-sm" href="#/path/${esc(p.id)}">العودة إلى المسار</a></div></div>`;
  }
  const last = info.courses.map((c) => app.progress.get(c.id)?.completedAt).filter(Boolean).sort().pop();
  const ribbons = ['#0A93E8', '#24008A', '#B5179E', '#E5096F'];
  return `<div class="print-page">
    <div class="print-tools">
      <a href="#/path/${esc(p.id)}" class="btn btn-sm btn-ghost">${icon('chevR', 16)}العودة إلى المسار</a>
      <button class="btn btn-sm" data-action="print">${icon('print', 16)}اطبع أو احفظ PDF</button>
    </div>
    <article class="certificate" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)}">
      ${ribbonMark('cert-ribbons a', ribbons)}${ribbonMark('cert-ribbons b', ribbons)}
      <div class="cert-inner">
        <img src="${LOGO}" alt="${esc(s.schoolName)}">
        <div class="cert-kicker">${esc(s.schoolName)}، منصة ${esc(s.platformName)} للتطوير المهني</div>
        <div class="cert-title">شهادة إتمام مسار تعليمي</div>
        <div class="cert-kicker">تشهد المنصة بأن</div>
        <div class="cert-name">${esc(app.user.name)}</div>
        <p class="cert-text">أتمّ بنجاح مسار «${esc(p.title)}» الذي يضم ${nCourses(info.total)} من ${esc([...new Set(info.courses.map((c) => c.provider))].slice(0, 3).join('، '))} وغيرها، بإجمالي ${fmtHours(info.hours)} تقريبًا من التعلّم المهني.</p>
        <div class="cert-sign">
          <div><strong>${esc(s.ownerName)}</strong>${esc(s.ownerTitle)}</div>
          <div><strong>${esc(fmtDate(last || new Date().toISOString()))}</strong>تاريخ الإتمام</div>
        </div>
      </div>
    </article>
    <p class="hint" style="text-align:center;margin-top:12px">شهادة داخلية من منصة المدرسة توثّق إتمام المسار. الشهادات الدولية لكل دورة تصدرها الجهات المانحة نفسها.</p>
  </div>`;
}

export const actions = {
  'path-plan': async (app, el) => {
    const p = app.pathMap.get(el.dataset.id);
    if (!p) return;
    if (!app.requireUser('أنشئ حسابك لتضيف المسار إلى خطتك.', () => actions['path-plan'](app, el))) return;
    let added = 0;
    for (const id of p.courses) {
      if (!app.progress.has(id) && app.courseMap.has(id)) {
        await app.setProgress(id, { status: 'saved' }, { quiet: true });
        added++;
      }
    }
    toast(added ? `أضفنا ${nCourses(added)} إلى خطتك` : 'كل دورات المسار في خطتك بالفعل');
    app.rerender();
  },
  print: () => window.print(),
};
export const forms = {};
