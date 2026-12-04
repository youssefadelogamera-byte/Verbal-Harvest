// Home page: hero, sources, continue learning, categories, curated rows, paths, challenge, leaderboard.
import { GROUPS } from '../../shared/seed.js';
import { CERT_TYPES } from '../../shared/core.js';
import { esc, icon, heroArt, avatar, fmtNum, fmtDate, nCourses, ribbonMark, certPill, LOGO, designCredit, st, levelByIndex } from '../ui.js';
import { courseRow, pathCard, catTile, isFreeCert, hasArabic, courseTitle, pathTitle } from './components.js';
import { L, tx } from '../i18n.js';

const SOURCES = [
  ['University of Cambridge', true],
  ['British Council', false],
  ['Harvard', true],
  ['Stanford', true],
  ['Yale', true],
  ['The Open University', false],
  ['UNESCO', false],
  ['UNICEF', false],
  ['Google', false],
  ['Microsoft', false],
];

export async function render(app) {
  const s = app.catalog.settings;
  const courses = app.catalog.courses;
  const freeCerts = courses.filter(isFreeCert).length;
  const u = app.user;
  let leaderboard = { enabled: false, rows: [] };
  try {
    leaderboard = await app.call('leaderboard.get');
  } catch {
    /* the home page still works without it */
  }

  const hero = `
  <section class="hero">
    <div class="wrap hero-grid">
      <div>
        <div class="hero-school"><img src="${LOGO}" alt="" width="51" height="34"><span>${esc(L(s.schoolNameEn || s.schoolName, s.schoolName))}</span></div>
        <h1 class="hero-word">${esc(st(s, 'platformName'))}</h1>
        <p class="hero-lead">${
          u
            ? L(`Welcome, ${esc(firstName(u.name))}. What will you learn this week?`, `أهلًا ${esc(firstName(u.name))}، ماذا ستتعلّم هذا الأسبوع؟`)
            : L('Free courses from Cambridge, the British Council and leading universities, chosen for our teachers and administrators.', 'دورات مجانية من كامبريدج والمجلس الثقافي البريطاني وأعرق الجامعات، اخترناها لمعلمي مدرستنا وإدارييها.')
        }</p>
        <form class="hero-search" role="search" data-form="search">
          <label>${icon('search', 22)}<span class="sr-only">${L('Search for a course', 'ابحث عن دورة')}</span><input name="q" type="search" placeholder="${L('Try: assessment, AI, Excel', 'جرّب: التقييم، الذكاء الاصطناعي، Excel')}" autocomplete="off"></label>
          <button class="btn btn-accent" type="submit">${L('Search', 'ابحث')}</button>
        </form>
        <div class="hero-quick">
          <span>${L('Popular:', 'الأكثر طلبًا:')}</span>
          <a href="#/certificates?cat=ai">${L('AI in education', 'الذكاء الاصطناعي')}</a>
          <a href="#/certificates?cat=assessment">${L('Assessment for learning', 'التقييم من أجل التعلّم')}</a>
          <a href="#/certificates?cat=wellbeing">${L('Child safeguarding', 'حماية الطفل')}</a>
          <a href="#/certificates?type=free">${L('Free certificates', 'شهادات مجانية')}</a>
        </div>
        <div class="hero-cta">
          ${
            u
              ? `<a class="btn" href="#/me">${icon('dashboard', 18)}${L('Continue learning', 'تابع تعلّمك')}</a>`
              : `<button class="btn" data-action="auth" data-mode="register">${icon('user', 18)}${L('Create your free account', 'أنشئ حسابك المجاني')}</button>`
          }
          <a class="btn btn-ghost" href="#/discover">${icon('sparkles', 18)}${L('Find your course in a minute', 'اكتشف دورتك في دقيقة')}</a>
        </div>
        ${designCredit(s, 'on-hero')}
      </div>
      <div class="hero-visual">
        ${heroArt()}
        <div class="hero-fact f1"><span class="ic-wrap" style="background:var(--indigo)">${icon('book', 20)}</span><span><strong>${fmtNum(courses.length)}</strong>${L('courses and resources', 'دورة ومورد')}</span></div>
        <div class="hero-fact f2"><span class="ic-wrap" style="background:var(--magenta)">${icon('award', 20)}</span><span><strong>${fmtNum(freeCerts)}</strong>${L('free certificates and badges', 'شهادة وشارة مجانية')}</span></div>
      </div>
    </div>
  </section>
  <div class="wrap sources" aria-label="${L('Some of the course providers', 'من الجهات المقدّمة للدورات')}">
    <strong>${L('From sources you trust', 'من مصادر تثق بها')}</strong>
    ${SOURCES.map(([n, serif]) => `<span class="source-name ${serif ? 'serif' : ''}">${n}</span>`).join('')}
  </div>`;

  const parts = [hero];

  if (u) parts.push(continueBlock(app));

  const ann = (app.catalog.announcements || []).slice(0, 3);
  if (ann.length) {
    parts.push(`<section class="section-tight"><div class="wrap"><div class="section-head"><h2>${L('Training announcements', 'إعلانات التدريب')}</h2></div><div class="announce-list">${ann.map(announceItem).join('')}</div></div></section>`);
  }

  parts.push(categoriesBlock(app));

  const pick = (fn, n = 10) => courses.filter(fn).slice(0, n);
  parts.push(courseRow(app, { title: L('Picked by the training lead', 'مختارات مسؤول التدريب'), sub: L('Short, practical courses with free certificates to start this term.', 'دورات قصيرة وعملية بشهادات مجانية، نبدأ بها هذا الفصل.'), courses: pick((c) => c.featured), more: '#/explore?sort=featured' }));
  parts.push(courseRow(app, { title: L('From Cambridge and the British Council', 'من كامبريدج والمجلس الثقافي البريطاني'), sub: L('Official resources and courses that match our curriculum as a Cambridge school.', 'موارد رسمية ودورات تتماشى مع منهجنا بصفتنا مدرسة كامبريدج.'), courses: pick((c) => c.cambridge || /British Council/i.test(c.provider), 12), more: '#/explore?src=cambridge', alt: true }));
  const fresh = pick((c) => c.isNew);
  if (fresh.length >= 4) parts.push(courseRow(app, { title: L('New on the platform', 'جديد على المنصة'), courses: fresh, more: '#/explore?sort=new' }));
  parts.push(courseRow(app, { title: L('Quick wins in under 3 hours', 'إنجاز سريع في أقل من 3 ساعات'), sub: L('Start with a short course you can finish in one or two sittings, with a free certificate.', 'ابدأ بدورة قصيرة تنهيها في جلسة أو جلستين، وشهادتها مجانية.'), courses: pick((c) => (Number(c.hours) || 0) <= 3 && isFreeCert(c), 12), more: '#/explore?dur=short&free=1' }));
  const adminCats = new Set(app.cats.filter((k) => k.group === 'admin').map((k) => k.id));
  parts.push(courseRow(app, { title: L('For administrative staff and leaders', 'للطاقم الإداري والقيادات'), sub: L('Project management, family communication, digital skills and school leadership.', 'إدارة المشروعات والتواصل مع الأسر والمهارات الرقمية والقيادة التربوية.'), courses: pick((c) => (c.aud || []).includes('admins') && (c.cats || []).some((k) => adminCats.has(k)), 12), more: '#/explore?aud=admins', alt: true }));
  parts.push(courseRow(app, { title: L('Available in Arabic', 'متاحة باللغة العربية'), sub: L('Arabic courses, or international courses with an Arabic version.', 'دورات عربية أو عالمية لها نسخة مترجمة.'), courses: pick(hasArabic, 12), more: '#/explore?ar=1' }));

  const paths = app.catalog.paths.slice(0, 6);
  if (paths.length) {
    parts.push(`<section class="section"><div class="wrap">
      <div class="section-head"><div><h2>${L('Ready-made learning paths', 'مسارات تعليمية جاهزة')}</h2><p>${L('A series of courses in order, for one goal. Complete the path and get a certificate of completion from the platform.', 'سلسلة دورات مرتّبة لهدف واحد. أكمل المسار واحصل على شهادة إتمام من المنصة.')}</p></div><a class="more" href="#/paths">${L('All paths', 'كل المسارات')}</a></div>
      <div class="path-grid">${paths.map((p) => pathCard(app, p)).join('')}</div>
    </div></section>`);
  }

  parts.push(`<section class="section-tight"><div class="wrap duo">${challengeBlock(app)}${ownerBlock(app)}</div></section>`);

  parts.push(`<section class="section"><div class="wrap duo">
    ${leaderBlock(app, leaderboard)}
    <div>
      <div class="section-head"><div><h2>${L('How to read the certificate type', 'كيف تقرأ نوع الشهادة؟')}</h2><p>${L('For every course we show what you get for free and what needs a fee, before you start.', 'نوضّح لكل دورة ما تحصل عليه مجانًا وما يحتاج رسومًا، قبل أن تبدأ.')}</p></div></div>
      <div class="cert-guide">${Object.keys(CERT_TYPES).slice(0, 4).map((k) => `<div>${certPill(k)}<br>${esc(certExplain(k))}</div>`).join('')}</div>
      <p class="hint" style="margin-top:10px"><a href="#/certificates">${L('Browse all certificates by type', 'تصفّح كل الشهادات حسب النوع')}</a></p>
    </div>
  </div></section>`);

  if (!u) {
    parts.push(`<section class="section-tight"><div class="wrap"><div class="cta-band">${ribbonMark('ribbons')}
      <div><h2>${L('Start your professional development plan', 'ابدأ خطتك للتطوير المهني')}</h2><p>${L('Save courses, track your hours and certificates, and collect points and badges with your colleagues.', 'احفظ الدورات، وتابع ساعاتك وشهاداتك، واجمع النقاط والشارات مع زملائك.')}</p></div>
      <button class="btn btn-accent" data-action="auth" data-mode="register">${L('Create your account', 'أنشئ حسابك')}</button>
    </div></div></section>`);
  }
  return parts.join('');
}

export function certExplain(k) {
  return {
    free: L('Study for free and get a free certificate of completion from the provider.', 'تدرس مجانًا وتحصل على شهادة إتمام مجانية من الجهة المانحة.'),
    badge: L('Get a free digital badge you can show on your profile or on LinkedIn.', 'تحصل على شارة رقمية مجانية يمكنك عرضها في ملفك أو على LinkedIn.'),
    exam: L('The training is completely free; the official certification is an exam with a small fee.', 'التدريب مجاني بالكامل، أما الاعتماد الرسمي فيكون عبر اختبار برسوم رمزية.'),
    paid: L('All the content is free, and the certificate is optional for a fee if you want it.', 'المحتوى مجاني بالكامل، والشهادة اختيارية برسوم إن أردتها.'),
    none: L('A free official resource for self-study. Its hours count in your record, with no certificate.', 'مورد رسمي مجاني للتعلّم الذاتي، تُحسب ساعاته في سجلك دون شهادة.'),
  }[k] || '';
}

function firstName(name) {
  return String(name || '').replace(/^(أ\.|د\.|م\.|mr\.?|mrs\.?|ms\.?|dr\.?)\s*/i, '').split(/\s+/)[0] || '';
}

function continueBlock(app) {
  const active = [...app.progress.values()]
    .filter((p) => p.status === 'in_progress')
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .map((p) => app.courseMap.get(p.courseId))
    .filter(Boolean);
  const pending = app.assignments.filter((a) => {
    const ids = a.courseId ? [a.courseId] : app.pathMap.get(a.pathId)?.courses || [];
    return ids.length && !ids.every((id) => app.progress.get(id)?.status === 'completed');
  });
  let html = '';
  if (pending.length) {
    const a = pending[0];
    const name = a.courseId ? courseTitle(app.courseMap.get(a.courseId)) : pathTitle(app.pathMap.get(a.pathId));
    const href = a.courseId ? `#/course/${esc(a.courseId)}` : `#/path/${esc(a.pathId)}`;
    html += `<section class="section-tight"><div class="wrap"><div class="assign">
      <span style="color:var(--amber)">${icon('flag', 24)}</span>
      <div><h3>${L('Assigned to you:', 'مطلوب منك:')} ${esc(name || '')}</h3><p>${a.due ? `${L('Due', 'قبل')} ${esc(fmtDate(a.due))}. ` : ''}${esc(a.note || '')}${pending.length > 1 ? L(` You have ${fmtNum(pending.length - 1)} more.`, ` ولديك ${fmtNum(pending.length - 1)} مهام أخرى.`) : ''}</p></div>
      <a class="btn btn-sm" href="${href}">${L('Open', 'افتح')}</a>
    </div></div></section>`;
  }
  if (active.length) {
    html += courseRow(app, { title: L('Pick up where you left off', 'تابع من حيث توقفت'), courses: active, more: '#/me' });
  }
  return html;
}

function announceItem(a) {
  const ic = a.kind === 'event' ? 'calendar' : a.kind === 'urgent' ? 'bell' : 'megaphone';
  return `<article class="announce ${esc(a.kind)}">
    <span class="ic-wrap">${icon(ic, 24)}</span>
    <div><h3>${a.pinned ? icon('flag', 16) + ' ' : ''}${esc(a.title)}</h3><p>${esc(a.body)}</p></div>
    ${a.link ? `<a class="btn btn-sm btn-ghost" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${L('Details', 'التفاصيل')}</a>` : '<span></span>'}
  </article>`;
}

function categoriesBlock(app) {
  const tabs = GROUPS.map(
    (g, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-action="group-tab" data-group="${g.id}" aria-pressed="${i === 0}">${esc(tx(g, 'name'))}</button>`
  ).join('');
  const panels = GROUPS.map((g, i) => {
    const cats = app.cats.filter((c) => c.group === g.id);
    return `<div class="cat-grid" data-group-panel="${g.id}" ${i === 0 ? '' : 'hidden'}>${cats.map((c) => catTile(app, c)).join('')}</div>`;
  }).join('');
  return `<section class="section"><div class="wrap">
    <div class="section-head"><div><h2>${L('Browse by field', 'تصفّح حسب المجال')}</h2><p>${L('Teaching skills for every teacher, courses for each subject, and more for administrators and leaders.', 'مهارات تدريس لكل المعلمين، ودورات لكل مادة، وأخرى للإداريين والقيادات.')}</p></div><a class="more" href="#/certificates">${L('All certificates', 'كل الشهادات')}</a></div>
    <div class="group-tabs" role="group" aria-label="${L('Groups', 'المجموعات')}">${tabs}</div>
    ${panels}
  </div></section>`;
}

function challengeBlock(app) {
  const ch = app.catalog.settings.monthlyChallenge || {};
  if (!ch.title) return '<div></div>';
  return `<div class="challenge">${ribbonMark('ribbons')}
    <span class="challenge-label">${icon('target', 16)}${L('Challenge of the month', 'تحدي الشهر')}</span>
    <h2>${esc(tx(ch, 'title'))}</h2>
    <p>${esc(tx(ch, 'body'))}</p>
    ${ch.category ? `<a class="btn btn-light" href="#/certificates?cat=${esc(ch.category)}">${L('Take the challenge', 'ابدأ التحدي')}</a>` : ''}
  </div>`;
}

function ownerBlock(app) {
  const s = app.catalog.settings;
  return `<div class="owner-card">
    <h2>${L('A word from the training lead', 'كلمة مسؤول التدريب')}</h2>
    <blockquote>${esc(st(s, 'ownerMessage'))}</blockquote>
    <div class="owner-sign">${avatar(st(s, 'ownerName'), 52)}<div><strong>${esc(st(s, 'ownerName'))}</strong><small>${esc(st(s, 'ownerTitle'))}</small></div></div>
  </div>`;
}

function leaderBlock(app, lb) {
  const members = app.catalog.community?.members || 0;
  if (!lb.enabled) {
    return `<div><div class="section-head"><div><h2>${L('Learn with your colleagues', 'تعلّم مع زملائك')}</h2><p>${members ? L(`${fmtNum(members)} colleagues are on the platform. `, `${fmtNum(members)} من زملائك على المنصة. `) : ''}${L('Every course you complete and every certificate you add brings you closer to a new level.', 'كل دورة تكملها وكل شهادة تضيفها تقرّبك من مستوى جديد.')}</p></div></div>${pointsHow()}</div>`;
  }
  const rows = lb.rows.slice(0, 5);
  return `<div>
    <div class="section-head"><div><h2>${L('Honour board', 'لوحة الشرف')}</h2><p>${L('The most active in professional development this year.', 'الأكثر نشاطًا في التطوير المهني هذا العام.')}</p></div></div>
    ${
      rows.length
        ? `<ol class="leader-list">${rows
            .map(
              (r, i) => `<li class="${r.id === lb.me ? 'me' : ''}"><span class="leader-rank">${fmtNum(i + 1)}</span>${avatar(r.name, 38)}<span><strong>${esc(r.name)}</strong><small>${esc(r.levelIndex !== undefined ? levelByIndex(r.levelIndex) : r.level)}${L(', ', '، ')}${L(`${nCourses(r.completed)} completed`, `${nCourses(r.completed)} مكتملة`)}</small></span><span class="leader-points">${L(`${fmtNum(r.points)} pts`, `${fmtNum(r.points)} نقطة`)}</span></li>`
            )
            .join('')}</ol>`
        : `<div class="empty">${icon('trophy', 36)}<h3>${L('The honour board is waiting for you', 'لوحة الشرف بانتظارك')}</h3><p>${L('The first person to start a course appears here.', 'أول من يبدأ دورة يظهر هنا.')}</p></div>`
    }
  </div>`;
}

function pointsHow() {
  return `<ul class="leader-list">
    <li><span class="leader-rank">${icon('play', 18)}</span><span></span><span><strong>${L('Start a course', 'تبدأ دورة')}</strong></span><span class="leader-points">+10</span></li>
    <li><span class="leader-rank">${icon('check', 18)}</span><span></span><span><strong>${L('Complete a course', 'تكمل دورة')}</strong></span><span class="leader-points">+50</span></li>
    <li><span class="leader-rank">${icon('award', 18)}</span><span></span><span><strong>${L('Add your certificate link', 'تضيف رابط شهادتك')}</strong></span><span class="leader-points">+20</span></li>
    <li><span class="leader-rank">${icon('pen', 18)}</span><span></span><span><strong>${L('Write what you will apply in class', 'تكتب ما ستطبّقه في صفك')}</strong></span><span class="leader-points">+15</span></li>
    <li><span class="leader-rank">${icon('route', 18)}</span><span></span><span><strong>${L('Complete a whole path', 'تكمل مسارًا كاملًا')}</strong></span><span class="leader-points">+100</span></li>
  </ul>`;
}

export const actions = {
  'group-tab': (_app, el) => {
    const g = el.dataset.group;
    el.parentElement.querySelectorAll('[data-group]').forEach((b) => {
      const on = b.dataset.group === g;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('[data-group-panel]').forEach((p) => (p.hidden = p.dataset.groupPanel !== g));
  },
};
export const forms = {};
