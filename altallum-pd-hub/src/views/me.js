// "My learning": level, CPD hours, assignments, course lists, badges, reflection journal, profile, printable record.
import { BADGES, TRACKS, LEVELS, POINTS } from '../../shared/core.js';
import { esc, icon, cover, avatar, ring, fmtHours, fmtNum, fmtDate, emptyState, toast, safeHref, LOGO, trackName, catName, userLevelName, st as setting } from '../ui.js';
import { courseTitle, pathTitle } from './components.js';
import { L, isAr, backIcon } from '../i18n.js';

const TABS = () => [
  ['in_progress', L('Learning now', 'أتعلّمها الآن')],
  ['saved', L('In my plan', 'في خطتي')],
  ['completed', L('Completed', 'أكملتها')],
  ['badges', L('Badges', 'الشارات')],
  ['journal', L('Reflection journal', 'سجل التأمل')],
  ['profile', L('My profile', 'ملفي الشخصي')],
];

const badgeName = (b) => (isAr() ? b.name : b.nameEn || b.name);
const badgeDesc = (b) => (isAr() ? b.desc : b.descEn || b.desc);
const sep = () => L(', ', '، ');

export function subjectOptions(app, selected = '') {
  const subs = app.cats.filter((c) => c.group === 'subjects');
  return `<option value="">${L('Choose', 'اختر')}</option>${subs
    .map((c) => `<option value="${esc(c.id)}" ${selected === c.id ? 'selected' : ''}>${esc(catName(c))}</option>`)
    .join('')}<option value="other" ${selected === 'other' ? 'selected' : ''}>${L('Another subject', 'مادة أخرى')}</option><option value="none" ${selected === 'none' ? 'selected' : ''}>${L('I do not teach a subject', 'لا أدرّس مادة')}</option>`;
}

export function render(app, route) {
  const u = app.user;
  const st = app.stats();
  const s = app.catalog.settings;
  const tabs = TABS();
  const tab = tabs.some(([k]) => k === route.query.get('tab')) ? route.query.get('tab') : st.inProgress ? 'in_progress' : st.saved ? 'saved' : st.completed ? 'completed' : 'in_progress';
  const counts = { in_progress: st.inProgress, saved: st.saved, completed: st.completed, badges: st.badges.length };
  const next = st.level.next;
  const toNext = next ? next.min - st.points : 0;
  const pct = next ? Math.round(((st.points - st.level.min) / (next.min - st.level.min)) * 100) : 100;
  const goal = Number(s.cpdGoalHours) || 0;
  const subject = catName(app.catMap.get(u.subject));
  const about = [trackName(u.track), subject, u.jobTitle, u.role === 'admin' ? L('Platform admin', 'مسؤول المنصة') : ''].filter(Boolean).map(esc).join(sep());

  return `
  <section class="me-head">
    <div class="wrap">
      ${avatar(u.name, 68)}
      <div>
        <h1>${L('Hello,', 'أهلًا،')} ${esc(u.name)}</h1>
        <p>${about}</p>
      </div>
      <div class="level-box">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><span class="level-name">${esc(userLevelName(st.level))}</span><span>${L(`${fmtNum(st.points)} points`, `${fmtNum(st.points)} نقطة`)}</span></div>
        <div class="bar" role="img" aria-label="${L(`Progress to the next level ${pct}%`, `التقدم نحو المستوى التالي ${pct}%`)}"><i style="width:${pct}%"></i></div>
        <small>${
          next
            ? L(`${fmtNum(toNext)} points to “${esc(userLevelName(next))}”`, `باقي ${fmtNum(toNext)} نقطة لمستوى «${esc(userLevelName(next))}»`)
            : L('You reached the top level. Thank you for being a role model for your colleagues!', 'وصلت إلى أعلى مستوى. شكرًا لأنك قدوة لزملائك!')
        }</small>
      </div>
    </div>
  </section>
  <div class="wrap">
    <div class="kpis">
      <div class="kpi kpi-ring">
        ${ring(st.hoursThisYear, goal || 1, 104, L(`Development hours this year: ${st.hoursThisYear} of ${goal}`, `ساعات التطوير هذا العام ${st.hoursThisYear} من ${goal}`))}
        <div><span class="kpi-label">${L('Professional development hours this year', 'ساعات التطوير المهني هذا العام')}</span><div class="kpi-value">${fmtNum(st.hoursThisYear)} <small>${L(`of ${fmtNum(goal)} hours`, `من ${fmtNum(goal)} ساعة`)}</small></div><span class="hint">${L('The school’s yearly goal', 'هدف المدرسة السنوي')}</span></div>
      </div>
      <div class="kpi"><span class="kpi-label">${L('Courses completed', 'دورات أكملتها')}</span><span class="kpi-value">${fmtNum(st.completed)}</span><span class="hint">${L(`${fmtHours(st.hours)} in total`, `${fmtHours(st.hours)} إجمالًا`)}</span></div>
      <div class="kpi"><span class="kpi-label">${L('Certificates added', 'شهادات أضفتها')}</span><span class="kpi-value">${fmtNum(st.certs)}</span><span class="hint">${L(`${fmtNum(st.verified)} checked by the admin`, `${fmtNum(st.verified)} تحقّق منها المسؤول`)}</span></div>
      <div class="kpi"><span class="kpi-label">${L('Badges earned', 'شارات حصلت عليها')}</span><span class="kpi-value">${fmtNum(st.badges.length)} <small>${L(`of ${fmtNum(BADGES.length)}`, `من ${fmtNum(BADGES.length)}`)}</small></span><a class="hint" href="#/me?tab=badges">${L('See the badges', 'اعرض الشارات')}</a></div>
    </div>
    ${assignments(app)}
    <div class="toolbar" style="margin-top:22px">
      <a class="btn btn-sm btn-ghost" href="#/me/record">${icon('print', 16)}${L('Professional development record', 'سجل التطوير المهني')}</a>
      <a class="btn btn-sm btn-ghost" href="#/discover">${icon('sparkles', 16)}${L('Suggest courses for me', 'اقترح لي دورات')}</a>
      <button class="btn btn-sm btn-ghost" data-action="suggest">${icon('plus', 16)}${L('Suggest a course for the platform', 'اقترح دورة للمنصة')}</button>
    </div>
    <div class="tabs" role="tablist" aria-label="${L('Sections of my learning', 'أقسام لوحة التعلّم')}">
      ${tabs.map(([k, label]) => `<a role="tab" href="#/me?tab=${k}" aria-selected="${tab === k}">${label}${counts[k] !== undefined ? `<span class="count">${fmtNum(counts[k])}</span>` : ''}</a>`).join('')}
    </div>
    <div role="tabpanel" style="padding-bottom:60px">${panel(app, tab, st)}</div>
  </div>`;
}

function assignments(app) {
  if (!app.assignments.length) return '';
  const today = new Date().toISOString().slice(0, 10);
  const items = app.assignments
    .map((a) => {
      const ids = a.courseId ? [a.courseId] : app.pathMap.get(a.pathId)?.courses || [];
      const done = ids.filter((id) => app.progress.get(id)?.status === 'completed').length;
      const complete = ids.length > 0 && done === ids.length;
      const late = !complete && a.due && a.due < today;
      const name = a.courseId ? courseTitle(app.courseMap.get(a.courseId)) : pathTitle(app.pathMap.get(a.pathId));
      const href = a.courseId ? `#/course/${esc(a.courseId)}` : `#/path/${esc(a.pathId)}`;
      return { a, done, total: ids.length, complete, late, name, href };
    })
    .sort((x, y) => Number(x.complete) - Number(y.complete) || String(x.a.due || '9').localeCompare(String(y.a.due || '9')));
  return `<section style="margin-top:18px"><h2 style="font-size:1.3rem">${L('Assigned to you', 'مطلوب منك')}</h2><div class="assign-list">${items
    .map((x) => {
      const progress = x.total > 1 ? L(`Completed ${fmtNum(x.done)} of ${fmtNum(x.total)}. `, `أكملت ${fmtNum(x.done)} من ${fmtNum(x.total)}. `) : '';
      const due = x.a.due ? `${x.late ? L('Was due on', 'انتهى الموعد في') : L('Due', 'قبل')} ${esc(fmtDate(x.a.due))}. ` : '';
      return `<div class="assign ${x.complete ? 'done' : x.late ? 'late' : ''}">
        <span style="color:${x.complete ? 'var(--ok)' : x.late ? 'var(--danger)' : 'var(--amber)'}">${icon(x.complete ? 'checkCircle' : 'flag', 24)}</span>
        <div><h3>${esc(x.name || '')}</h3><p>${x.complete ? L('Done. Well done!', 'أنجزتها، أحسنت!') : progress + due}${esc(x.a.note || '')}</p></div>
        <a class="btn btn-sm ${x.complete ? 'btn-ghost' : ''}" href="${x.href}">${x.complete ? L('View', 'اعرض') : L('Start', 'ابدأ')}</a>
      </div>`;
    })
    .join('')}</div></section>`;
}

function courseList(app, status) {
  const recs = [...app.progress.values()]
    .filter((p) => p.status === status && app.courseMap.has(p.courseId))
    .sort((a, b) => String(b.completedAt || b.updatedAt).localeCompare(String(a.completedAt || a.updatedAt)));
  if (!recs.length) {
    const msg = {
      in_progress: ['play', L('No courses in progress', 'لا دورات قيد التعلّم'), L('Open any course in your plan and press “Start the course”; we will move it here.', 'افتح أي دورة من خطتك واضغط «ابدأ الدورة»، وسننقلها إلى هنا تلقائيًا.')],
      saved: ['bookmark', L('Your plan is empty', 'خطتك فارغة'), L('Save the courses you like with the bookmark button on any card.', 'احفظ الدورات التي تهمك بالضغط على أيقونة الحفظ في أي بطاقة.')],
      completed: ['trophy', L('No completed courses yet', 'لم تكمل دورة بعد'), L('When you finish a course, press “I completed the course” and add your certificate link so your hours count.', 'عندما تنهي دورة اضغط «أكملتُ الدورة» وأضف رابط شهادتك لتُحسب ساعاتك.')],
    }[status];
    return emptyState(msg[0], msg[1], msg[2], `<a class="btn btn-sm" href="#/certificates">${L('Browse certificates', 'تصفّح الشهادات')}</a>`);
  }
  return `<div class="list-rows">${recs
    .map((p) => {
      const c = app.courseMap.get(p.courseId);
      const id = esc(c.id);
      let info = '';
      let acts = '';
      if (status === 'in_progress') {
        info = p.startedAt ? L(`Started on ${esc(fmtDate(p.startedAt))}`, `بدأتها في ${esc(fmtDate(p.startedAt))}`) : '';
        acts = `<a class="btn btn-sm btn-ghost" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}${L('Open the course', 'افتح الدورة')}</a><button class="btn btn-sm" data-action="complete" data-id="${id}">${L('I completed it', 'أكملتها')}</button>`;
      } else if (status === 'saved') {
        info = L(`Added on ${esc(fmtDate(p.createdAt))}`, `أضفتها في ${esc(fmtDate(p.createdAt))}`);
        acts = `<a class="btn btn-sm" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" data-action="open-course" data-id="${id}">${L('Start', 'ابدأ')}</a><button class="btn btn-sm btn-ghost" data-action="remove-progress" data-id="${id}">${L('Remove', 'إزالة')}</button>`;
      } else {
        const cert = p.certUrl ? (p.certVerified ? L(', certificate checked', '، الشهادة موثّقة') : L(', certificate waiting to be checked', '، الشهادة بانتظار التحقق')) : '';
        info = L(`Completed on ${esc(fmtDate(p.completedAt))}`, `أكملتها في ${esc(fmtDate(p.completedAt))}`) + cert;
        acts = `${p.certUrl ? `<a class="btn btn-sm btn-ghost" href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${icon('award', 16)}${L('Certificate', 'الشهادة')}</a>` : ''}<button class="btn btn-sm btn-ghost" data-action="complete" data-id="${id}">${p.certUrl ? L('Edit', 'تعديل') : L('Add the certificate', 'أضف الشهادة')}</button>`;
      }
      return `<div class="lrow">
        <a class="cover" href="#/course/${id}" tabindex="-1" aria-hidden="true">${cover(c, app.catMap)}</a>
        <div>
          <h3><a href="#/course/${id}">${esc(courseTitle(c))}</a></h3>
          <div class="meta"><span>${esc(c.provider)}</span><span>${icon('clock', 15)}${fmtHours(c.hours)}</span></div>
          <small class="hint">${info}</small>
        </div>
        <div class="lrow-actions">${acts}</div>
      </div>`;
    })
    .join('')}</div>`;
}

function badgesPanel(st) {
  return `<p class="hint">${L(
    `Points: start a course +${POINTS.started}, complete it +${POINTS.completed}, add a certificate +${POINTS.cert}, admin checks it +${POINTS.verified}, write a reflection +${POINTS.reflection}, complete a path +${POINTS.path}.`,
    `النقاط: تبدأ دورة +${POINTS.started}، تكملها +${POINTS.completed}، تضيف شهادة +${POINTS.cert}، يتحقق منها المسؤول +${POINTS.verified}، تكتب تأملًا +${POINTS.reflection}، تكمل مسارًا +${POINTS.path}.`
  )}</p>
  <div class="badges">${BADGES.map((b) => {
    const has = st.badges.includes(b.id);
    return `<div class="badge ${has ? '' : 'locked'}"><div class="badge-medal">${icon(has ? b.icon : 'lock', 28)}</div><strong>${esc(badgeName(b))}</strong><small>${esc(badgeDesc(b))}</small></div>`;
  }).join('')}</div>
  <h3 style="margin-top:28px">${L('Levels', 'المستويات')}</h3>
  <div class="chips">${LEVELS.map((l) => `<span class="chip ${st.level.name === l.name ? 'on' : ''}">${esc(userLevelName(l))} <small>${fmtNum(l.min)}+</small></span>`).join('')}</div>`;
}

function journal(app) {
  const items = [...app.progress.values()]
    .filter((p) => (p.reflection || '').trim())
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  if (!items.length)
    return emptyState(
      'pen',
      L('Your reflection journal is empty', 'سجل التأمل فارغ'),
      L('After each course, write one idea you applied. The journal helps with your yearly review and earns you points.', 'بعد كل دورة اكتب فكرة واحدة طبّقتها. هذا السجل يساعدك في مراجعة الأداء السنوية، ويمنحك نقاطًا.')
    );
  return `<div class="journal">${items
    .map((p) => {
      const c = app.courseMap.get(p.courseId);
      return `<article><h3>${esc(courseTitle(c) || p.courseId)}</h3><time>${esc(fmtDate(p.updatedAt))}</time><p>${esc(p.reflection)}</p></article>`;
    })
    .join('')}</div>`;
}

function profile(app) {
  const u = app.user;
  const s = app.catalog.settings;
  return `<div class="two-col">
    <form class="form-card" data-form="profile">
      <h2>${L('My details', 'بياناتي')}</h2>
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Full name', 'الاسم الكامل')}</span><input name="name" value="${esc(u.name)}" required maxlength="80"></label>
      <div class="row-2">
        <label class="field"><span>${L('My role', 'دوري')}</span><select name="track">${Object.keys(TRACKS).map((k) => `<option value="${k}" ${u.track === k ? 'selected' : ''}>${esc(trackName(k))}</option>`).join('')}</select></label>
        <label class="field"><span>${L('Subject', 'المادة')}</span><select name="subject">${subjectOptions(app, u.subject)}</select></label>
      </div>
      <label class="field"><span>${L('Job title (optional)', 'المسمى الوظيفي (اختياري)')}</span><input name="jobTitle" value="${esc(u.jobTitle || '')}" maxlength="80" placeholder="${L('For example: Year 6 science teacher', 'مثل: معلمة علوم للصف السادس')}"></label>
      <label class="field"><span>${L('Email', 'البريد الإلكتروني')}</span><input value="${esc(u.email)}" dir="ltr" disabled></label>
      <div class="form-actions"><button class="btn" type="submit">${L('Save details', 'حفظ البيانات')}</button></div>
    </form>
    <form class="form-card" data-form="password">
      <h2>${L('Change password', 'تغيير كلمة المرور')}</h2>
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Current password', 'كلمة المرور الحالية')}</span><input name="currentPassword" type="password" autocomplete="current-password" required></label>
      <label class="field"><span>${L('New password', 'كلمة المرور الجديدة')}</span><input name="newPassword" type="password" autocomplete="new-password" minlength="8" required><small>${L('At least 8 characters.', '8 أحرف على الأقل.')}</small></label>
      <div class="form-actions"><button class="btn btn-ghost" type="submit">${L('Change password', 'تغيير كلمة المرور')}</button></div>
      <p class="hint" style="margin-top:14px">${L(`Forgot your password? Ask ${esc(setting(s, 'ownerName') || 'the platform admin')} to set a new one for you.`, `نسيت كلمة المرور؟ اطلب من ${esc(s.ownerName || 'مسؤول المنصة')} تعيين كلمة جديدة لك.`)}</p>
    </form>
  </div>`;
}

function panel(app, tab, st) {
  if (tab === 'badges') return badgesPanel(st);
  if (tab === 'journal') return journal(app);
  if (tab === 'profile') return profile(app);
  return courseList(app, tab);
}

// ───────────── printable CPD record ─────────────
export function renderRecord(app) {
  const u = app.user;
  const s = app.catalog.settings;
  const st = app.stats();
  const school = L(s.schoolNameEn || s.schoolName, s.schoolName);
  const done = [...app.progress.values()]
    .filter((p) => p.status === 'completed' && app.courseMap.has(p.courseId))
    .sort((a, b) => String(a.completedAt).localeCompare(String(b.completedAt)));
  const rows = done
    .map((p, i) => {
      const c = app.courseMap.get(p.courseId);
      const second = isAr() && c.titleAr ? `<br><small class="hint en" dir="ltr">${esc(c.title)}</small>` : '';
      return `<tr><td class="num">${fmtNum(i + 1)}</td><td><strong>${esc(courseTitle(c))}</strong>${second}</td><td>${esc(c.provider)}</td><td class="num">${fmtHours(c.hours)}</td><td>${esc(fmtDate(p.completedAt))}</td><td>${
        p.certUrl ? `<a href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${p.certVerified ? L('Checked', 'موثّقة') : L('Attached', 'مرفقة')}</a>` : L('None', 'لا يوجد')
      }</td></tr>`;
    })
    .join('');
  return `<div class="print-page">
    <div class="print-tools">
      <a href="#/me" class="btn btn-sm btn-ghost">${icon(backIcon(), 16)}${L('Back to my learning', 'العودة إلى لوحتي')}</a>
      <button class="btn btn-sm" data-action="print">${icon('print', 16)}${L('Print or save as PDF', 'اطبع أو احفظ PDF')}</button>
    </div>
    <article class="record">
      <header class="record-head">
        <div><h1>${L('Continuing professional development record', 'سجل التطوير المهني المستمر')}</h1><p style="margin:0;color:var(--muted)">${esc(school)}${sep()}${L(`${esc(setting(s, 'platformName'))} platform`, `منصة ${esc(s.platformName)}`)}</p></div>
        <img src="${LOGO}" alt="${esc(school)}">
      </header>
      <div class="record-totals">
        <span>${L('Name:', 'الاسم:')} <strong>${esc(u.name)}</strong></span>
        <span>${L('Role:', 'الدور:')} <strong>${esc(trackName(u.track))}</strong></span>
        <span>${L('Courses completed:', 'الدورات المكتملة:')} <strong>${fmtNum(st.completed)}</strong></span>
        <span>${L('Total hours:', 'إجمالي الساعات:')} <strong>${fmtNum(st.hours)}</strong></span>
        <span>${L('Hours this year:', 'ساعات هذا العام:')} <strong>${L(`${fmtNum(st.hoursThisYear)} of ${fmtNum(s.cpdGoalHours)}`, `${fmtNum(st.hoursThisYear)} من ${fmtNum(s.cpdGoalHours)}`)}</strong></span>
      </div>
      ${
        done.length
          ? `<div class="table-wrap" style="border-radius:8px"><table class="data"><thead><tr><th>${L('No.', 'م')}</th><th>${L('Course', 'الدورة')}</th><th>${L('Provider', 'الجهة المانحة')}</th><th>${L('Hours', 'الساعات')}</th><th>${L('Completed on', 'تاريخ الإتمام')}</th><th>${L('Certificate', 'الشهادة')}</th></tr></thead><tbody>${rows}</tbody></table></div>`
          : emptyState('book', L('No completed courses yet', 'لا دورات مكتملة بعد'), L('When you complete a course it appears here.', 'عندما تكمل دورة تظهر هنا تلقائيًا.'))
      }
      <div class="record-foot">
        <span>${L('Issued on', 'تاريخ الإصدار:')} ${esc(fmtDate(new Date().toISOString()))}</span>
        <span>${L('Approved by', 'اعتماد:')} ${esc(setting(s, 'ownerName'))}${sep()}${esc(setting(s, 'ownerTitle'))}</span>
      </div>
    </article>
  </div>`;
}

export const actions = {};
export const changes = {};
export const forms = {
  profile: async (app, data) => {
    const { user } = await app.call('me.update', { name: data.name, track: data.track, subject: data.subject, jobTitle: data.jobTitle });
    app.user = user;
    toast(L('Your details are saved', 'حفظنا بياناتك'));
    app.rerender();
  },
  password: async (app, data, form) => {
    await app.call('me.update', { currentPassword: data.currentPassword, newPassword: data.newPassword });
    form.reset();
    toast(L('Your password is changed', 'غيّرنا كلمة المرور'));
  },
};
