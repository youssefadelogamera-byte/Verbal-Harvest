// Home page: hero, sources, continue learning, categories, curated rows, paths, challenge, leaderboard.
import { GROUPS } from '../../shared/seed.js';
import { CERT_TYPES } from '../../shared/core.js';
import { esc, icon, heroArt, avatar, fmtNum, fmtDate, nCourses, ribbonMark, certPill, LOGO, designCredit } from '../ui.js';
import { courseRow, pathCard, catTile, isFreeCert, hasArabic, courseTitle } from './components.js';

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
        <div class="hero-school"><img src="${LOGO}" alt="" width="51" height="34"><span>${esc(s.schoolName)}</span></div>
        <h1 class="hero-word">${esc(s.platformName)}</h1>
        <p class="hero-lead">${u ? `أهلًا ${esc(firstName(u.name))}، ماذا ستتعلّم هذا الأسبوع؟` : `دورات مجانية من كامبريدج والمجلس الثقافي البريطاني وأعرق الجامعات، اخترناها لمعلمي مدرستنا وإدارييها.`}</p>
        <form class="hero-search" role="search" data-form="search">
          <label>${icon('search', 22)}<span class="sr-only">ابحث عن دورة</span><input name="q" type="search" placeholder="جرّب: التقييم، الذكاء الاصطناعي، Excel" autocomplete="off"></label>
          <button class="btn btn-accent" type="submit">ابحث</button>
        </form>
        <div class="hero-quick">
          <span>الأكثر طلبًا:</span>
          <a href="#/explore?cat=ai">الذكاء الاصطناعي</a>
          <a href="#/explore?cat=assessment">التقييم من أجل التعلّم</a>
          <a href="#/explore?cat=wellbeing">حماية الطفل</a>
          <a href="#/explore?free=1">شهادات مجانية</a>
        </div>
        <div class="hero-cta">
          ${
            u
              ? `<a class="btn" href="#/me">${icon('dashboard', 18)}تابع تعلّمك</a>`
              : `<button class="btn" data-action="auth" data-mode="register">${icon('user', 18)}أنشئ حسابك المجاني</button>`
          }
          <a class="btn btn-ghost" href="#/discover">${icon('sparkles', 18)}اكتشف دورتك في دقيقة</a>
        </div>
        ${designCredit(s, 'on-hero')}
      </div>
      <div class="hero-visual">
        ${heroArt()}
        <div class="hero-fact f1"><span class="ic-wrap" style="background:var(--indigo)">${icon('book', 20)}</span><span><strong>${fmtNum(courses.length)}</strong>دورة ومورد</span></div>
        <div class="hero-fact f2"><span class="ic-wrap" style="background:var(--magenta)">${icon('award', 20)}</span><span><strong>${fmtNum(freeCerts)}</strong>شهادة وشارة مجانية</span></div>
      </div>
    </div>
  </section>
  <div class="wrap sources" aria-label="من الجهات المقدّمة للدورات">
    <strong>من مصادر تثق بها</strong>
    ${SOURCES.map(([n, serif]) => `<span class="source-name ${serif ? 'serif' : ''}">${n}</span>`).join('')}
  </div>`;

  const parts = [hero];

  if (u) parts.push(continueBlock(app));

  const ann = (app.catalog.announcements || []).slice(0, 3);
  if (ann.length) {
    parts.push(`<section class="section-tight"><div class="wrap"><div class="section-head"><h2>إعلانات التدريب</h2></div><div class="announce-list">${ann.map(announceItem).join('')}</div></div></section>`);
  }

  parts.push(categoriesBlock(app));

  const pick = (fn, n = 10) => courses.filter(fn).slice(0, n);
  parts.push(courseRow(app, { title: 'مختارات مسؤول التدريب', sub: 'دورات قصيرة وعملية بشهادات مجانية، نبدأ بها هذا الفصل.', courses: pick((c) => c.featured), more: '#/explore?sort=featured' }));
  parts.push(courseRow(app, { title: 'من كامبريدج والمجلس الثقافي البريطاني', sub: 'موارد رسمية ودورات تتماشى مع منهجنا بصفتنا مدرسة كامبريدج.', courses: pick((c) => c.cambridge || /British Council/i.test(c.provider), 12), more: '#/explore?src=cambridge', alt: true }));
  const fresh = pick((c) => c.isNew);
  if (fresh.length >= 4) parts.push(courseRow(app, { title: 'جديد على المنصة', courses: fresh, more: '#/explore?sort=new' }));
  parts.push(courseRow(app, { title: 'إنجاز سريع في أقل من 3 ساعات', sub: 'ابدأ بدورة قصيرة تنهيها في جلسة أو جلستين، وشهادتها مجانية.', courses: pick((c) => (Number(c.hours) || 0) <= 3 && isFreeCert(c), 12), more: '#/explore?dur=short&free=1' }));
  const adminCats = new Set(app.cats.filter((k) => k.group === 'admin').map((k) => k.id));
  parts.push(courseRow(app, { title: 'للطاقم الإداري والقيادات', sub: 'إدارة المشروعات والتواصل مع الأسر والمهارات الرقمية والقيادة التربوية.', courses: pick((c) => (c.aud || []).includes('admins') && (c.cats || []).some((k) => adminCats.has(k)), 12), more: '#/explore?aud=admins', alt: true }));
  parts.push(courseRow(app, { title: 'متاحة باللغة العربية', sub: 'دورات عربية أو عالمية لها نسخة مترجمة.', courses: pick(hasArabic, 12), more: '#/explore?ar=1' }));

  const paths = app.catalog.paths.slice(0, 6);
  if (paths.length) {
    parts.push(`<section class="section"><div class="wrap">
      <div class="section-head"><div><h2>مسارات تعليمية جاهزة</h2><p>سلسلة دورات مرتّبة لهدف واحد. أكمل المسار واحصل على شهادة إتمام من المنصة.</p></div><a class="more" href="#/paths">كل المسارات</a></div>
      <div class="path-grid">${paths.map((p) => pathCard(app, p)).join('')}</div>
    </div></section>`);
  }

  parts.push(`<section class="section-tight"><div class="wrap duo">${challengeBlock(app)}${ownerBlock(app)}</div></section>`);

  parts.push(`<section class="section"><div class="wrap duo">
    ${leaderBlock(app, leaderboard)}
    <div>
      <div class="section-head"><div><h2>كيف تقرأ نوع الشهادة؟</h2><p>نوضّح لكل دورة ما تحصل عليه مجانًا وما يحتاج رسومًا، قبل أن تبدأ.</p></div></div>
      <div class="cert-guide">${Object.keys(CERT_TYPES).slice(0, 4).map((k) => `<div>${certPill(k)}<br>${esc(certExplain[k])}</div>`).join('')}</div>
      <p class="hint" style="margin-top:10px"><a href="#/about">اقرأ دليل الشهادات كاملًا</a></p>
    </div>
  </div></section>`);

  if (!u) {
    parts.push(`<section class="section-tight"><div class="wrap"><div class="cta-band">${ribbonMark('ribbons')}
      <div><h2>ابدأ خطتك للتطوير المهني</h2><p>احفظ الدورات، وتابع ساعاتك وشهاداتك، واجمع النقاط والشارات مع زملائك.</p></div>
      <button class="btn btn-accent" data-action="auth" data-mode="register">أنشئ حسابك</button>
    </div></div></section>`);
  }
  return parts.join('');
}

export const certExplain = {
  free: 'تدرس مجانًا وتحصل على شهادة إتمام مجانية من الجهة المانحة.',
  badge: 'تحصل على شارة رقمية مجانية يمكنك عرضها في ملفك أو على LinkedIn.',
  exam: 'التدريب مجاني بالكامل، أما الاعتماد الرسمي فيكون عبر اختبار برسوم رمزية.',
  paid: 'المحتوى مجاني بالكامل، والشهادة اختيارية برسوم إن أردتها.',
  none: 'مورد رسمي مجاني للتعلّم الذاتي، تُحسب ساعاته في سجلك دون شهادة.',
};

function firstName(name) {
  return String(name || '').replace(/^(أ\.|د\.|م\.)\s*/, '').split(/\s+/)[0] || '';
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
    const name = a.courseId ? courseTitle(app.courseMap.get(a.courseId)) : app.pathMap.get(a.pathId)?.title;
    const href = a.courseId ? `#/course/${esc(a.courseId)}` : `#/path/${esc(a.pathId)}`;
    html += `<section class="section-tight"><div class="wrap"><div class="assign">
      <span style="color:var(--amber)">${icon('flag', 24)}</span>
      <div><h3>مطلوب منك: ${esc(name || '')}</h3><p>${a.due ? `قبل ${esc(fmtDate(a.due))}. ` : ''}${esc(a.note || '')}${pending.length > 1 ? ` ولديك ${fmtNum(pending.length - 1)} مهام أخرى.` : ''}</p></div>
      <a class="btn btn-sm" href="${href}">افتح</a>
    </div></div></section>`;
  }
  if (active.length) {
    html += courseRow(app, { title: 'تابع من حيث توقفت', courses: active, more: '#/me' });
  }
  return html;
}

function announceItem(a) {
  const ic = a.kind === 'event' ? 'calendar' : a.kind === 'urgent' ? 'bell' : 'megaphone';
  return `<article class="announce ${esc(a.kind)}">
    <span class="ic-wrap">${icon(ic, 24)}</span>
    <div><h3>${a.pinned ? icon('flag', 16) + ' ' : ''}${esc(a.title)}</h3><p>${esc(a.body)}</p></div>
    ${a.link ? `<a class="btn btn-sm btn-ghost" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">التفاصيل</a>` : '<span></span>'}
  </article>`;
}

function categoriesBlock(app) {
  const tabs = GROUPS.map(
    (g, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-action="group-tab" data-group="${g.id}" aria-pressed="${i === 0}">${esc(g.name)}</button>`
  ).join('');
  const panels = GROUPS.map((g, i) => {
    const cats = app.cats.filter((c) => c.group === g.id);
    return `<div class="cat-grid" data-group-panel="${g.id}" ${i === 0 ? '' : 'hidden'}>${cats.map((c) => catTile(app, c)).join('')}</div>`;
  }).join('');
  return `<section class="section"><div class="wrap">
    <div class="section-head"><div><h2>تصفّح حسب المجال</h2><p>مهارات تدريس لكل المعلمين، ودورات لكل مادة، وأخرى للإداريين والقيادات.</p></div><a class="more" href="#/explore">كل الدورات</a></div>
    <div class="group-tabs" role="group" aria-label="المجموعات">${tabs}</div>
    ${panels}
  </div></section>`;
}

function challengeBlock(app) {
  const ch = app.catalog.settings.monthlyChallenge || {};
  if (!ch.title) return '<div></div>';
  return `<div class="challenge">${ribbonMark('ribbons')}
    <span class="challenge-label">${icon('target', 16)}تحدي الشهر</span>
    <h2>${esc(ch.title)}</h2>
    <p>${esc(ch.body)}</p>
    ${ch.category ? `<a class="btn btn-light" href="#/explore?cat=${esc(ch.category)}">ابدأ التحدي</a>` : ''}
  </div>`;
}

function ownerBlock(app) {
  const s = app.catalog.settings;
  return `<div class="owner-card">
    <h2>كلمة مسؤول التدريب</h2>
    <blockquote>${esc(s.ownerMessage)}</blockquote>
    <div class="owner-sign">${avatar(s.ownerName, 52)}<div><strong>${esc(s.ownerName)}</strong><small>${esc(s.ownerTitle)}</small></div></div>
  </div>`;
}

function leaderBlock(app, lb) {
  const members = app.catalog.community?.members || 0;
  if (!lb.enabled) {
    return `<div><div class="section-head"><div><h2>تعلّم مع زملائك</h2><p>${members ? `${fmtNum(members)} من زملائك على المنصة.` : ''} كل دورة تكملها وكل شهادة تضيفها تقرّبك من مستوى جديد.</p></div></div>${pointsHow()}</div>`;
  }
  const rows = lb.rows.slice(0, 5);
  return `<div>
    <div class="section-head"><div><h2>لوحة الشرف</h2><p>الأكثر نشاطًا في التطوير المهني هذا العام.</p></div></div>
    ${
      rows.length
        ? `<ol class="leader-list">${rows
            .map(
              (r, i) => `<li class="${r.id === lb.me ? 'me' : ''}"><span class="leader-rank">${fmtNum(i + 1)}</span>${avatar(r.name, 38)}<span><strong>${esc(r.name)}</strong><small>${esc(r.level)}، ${nCourses(r.completed)} مكتملة</small></span><span class="leader-points">${fmtNum(r.points)} نقطة</span></li>`
            )
            .join('')}</ol>`
        : `<div class="empty">${icon('trophy', 36)}<h3>لوحة الشرف بانتظارك</h3><p>أول من يبدأ دورة يظهر هنا.</p></div>`
    }
  </div>`;
}

function pointsHow() {
  return `<ul class="leader-list">
    <li><span class="leader-rank">${icon('play', 18)}</span><span></span><span><strong>تبدأ دورة</strong></span><span class="leader-points">+10</span></li>
    <li><span class="leader-rank">${icon('check', 18)}</span><span></span><span><strong>تكمل دورة</strong></span><span class="leader-points">+50</span></li>
    <li><span class="leader-rank">${icon('award', 18)}</span><span></span><span><strong>تضيف رابط شهادتك</strong></span><span class="leader-points">+20</span></li>
    <li><span class="leader-rank">${icon('pen', 18)}</span><span></span><span><strong>تكتب ما ستطبّقه في صفك</strong></span><span class="leader-points">+15</span></li>
    <li><span class="leader-rank">${icon('route', 18)}</span><span></span><span><strong>تكمل مسارًا كاملًا</strong></span><span class="leader-points">+100</span></li>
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
