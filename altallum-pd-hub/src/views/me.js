// "My learning": level, CPD hours, assignments, course lists, badges, reflection journal, profile, printable record.
import { BADGES, TRACKS, LEVELS, POINTS } from '../../shared/core.js';
import { esc, icon, cover, avatar, ring, fmtHours, fmtNum, fmtDate, nCourses, emptyState, toast, safeHref, STATUS_LABELS, LOGO } from '../ui.js';
import { courseTitle } from './components.js';

const TABS = [
  ['in_progress', 'أتعلّمها الآن'],
  ['saved', 'في خطتي'],
  ['completed', 'أكملتها'],
  ['badges', 'الشارات'],
  ['journal', 'سجل التأمل'],
  ['profile', 'ملفي الشخصي'],
];

export function subjectOptions(app, selected = '') {
  const subs = app.cats.filter((c) => c.group === 'subjects');
  return `<option value="">اختر</option>${subs.map((c) => `<option value="${esc(c.id)}" ${selected === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="other" ${selected === 'other' ? 'selected' : ''}>مادة أخرى</option><option value="none" ${selected === 'none' ? 'selected' : ''}>لا أدرّس مادة</option>`;
}

export function render(app, route) {
  const u = app.user;
  const st = app.stats();
  const s = app.catalog.settings;
  const tab = TABS.some(([k]) => k === route.query.get('tab')) ? route.query.get('tab') : st.inProgress ? 'in_progress' : st.saved ? 'saved' : st.completed ? 'completed' : 'in_progress';
  const counts = { in_progress: st.inProgress, saved: st.saved, completed: st.completed, badges: st.badges.length };
  const next = st.level.next;
  const toNext = next ? next.min - st.points : 0;
  const pct = next ? Math.round(((st.points - st.level.min) / (next.min - st.level.min)) * 100) : 100;
  const goal = Number(s.cpdGoalHours) || 0;
  const subject = app.catMap.get(u.subject)?.name;

  return `
  <section class="me-head">
    <div class="wrap">
      ${avatar(u.name, 68)}
      <div>
        <h1>أهلًا، ${esc(u.name)}</h1>
        <p>${esc(TRACKS[u.track] || '')}${subject ? `، ${esc(subject)}` : ''}${u.jobTitle ? `، ${esc(u.jobTitle)}` : ''}${u.role === 'admin' ? '، مسؤول المنصة' : ''}</p>
      </div>
      <div class="level-box">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><span class="level-name">${esc(st.level.name)}</span><span>${fmtNum(st.points)} نقطة</span></div>
        <div class="bar" role="img" aria-label="التقدم نحو المستوى التالي ${pct}%"><i style="width:${pct}%"></i></div>
        <small>${next ? `باقي ${fmtNum(toNext)} نقطة لمستوى «${esc(next.name)}»` : 'وصلت إلى أعلى مستوى. شكرًا لأنك قدوة لزملائك!'}</small>
      </div>
    </div>
  </section>
  <div class="wrap">
    <div class="kpis">
      <div class="kpi kpi-ring">
        ${ring(st.hoursThisYear, goal || 1, 104, `ساعات التطوير هذا العام ${st.hoursThisYear} من ${goal}`)}
        <div><span class="kpi-label">ساعات التطوير المهني هذا العام</span><div class="kpi-value">${fmtNum(st.hoursThisYear)} <small>من ${fmtNum(goal)} ساعة</small></div><span class="hint">هدف المدرسة السنوي</span></div>
      </div>
      <div class="kpi"><span class="kpi-label">دورات أكملتها</span><span class="kpi-value">${fmtNum(st.completed)}</span><span class="hint">${fmtHours(st.hours)} إجمالًا</span></div>
      <div class="kpi"><span class="kpi-label">شهادات أضفتها</span><span class="kpi-value">${fmtNum(st.certs)}</span><span class="hint">${fmtNum(st.verified)} تحقّق منها المسؤول</span></div>
      <div class="kpi"><span class="kpi-label">شارات حصلت عليها</span><span class="kpi-value">${fmtNum(st.badges.length)} <small>من ${fmtNum(BADGES.length)}</small></span><a class="hint" href="#/me?tab=badges">اعرض الشارات</a></div>
    </div>
    ${assignments(app)}
    <div class="toolbar" style="margin-top:22px">
      <a class="btn btn-sm btn-ghost" href="#/me/record">${icon('print', 16)}سجل التطوير المهني</a>
      <a class="btn btn-sm btn-ghost" href="#/discover">${icon('sparkles', 16)}اقترح لي دورات</a>
      <button class="btn btn-sm btn-ghost" data-action="suggest">${icon('plus', 16)}اقترح دورة للمنصة</button>
    </div>
    <div class="tabs" role="tablist" aria-label="أقسام لوحة التعلّم">
      ${TABS.map(([k, label]) => `<a role="tab" href="#/me?tab=${k}" aria-selected="${tab === k}">${label}${counts[k] !== undefined ? `<span class="count">${fmtNum(counts[k])}</span>` : ''}</a>`).join('')}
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
      const name = a.courseId ? courseTitle(app.courseMap.get(a.courseId)) : app.pathMap.get(a.pathId)?.title;
      const href = a.courseId ? `#/course/${esc(a.courseId)}` : `#/path/${esc(a.pathId)}`;
      return { a, done, total: ids.length, complete, late, name, href };
    })
    .sort((x, y) => Number(x.complete) - Number(y.complete) || String(x.a.due || '9').localeCompare(String(y.a.due || '9')));
  return `<section style="margin-top:18px"><h2 style="font-size:1.3rem">مطلوب منك</h2><div class="assign-list">${items
    .map(
      (x) => `<div class="assign ${x.complete ? 'done' : x.late ? 'late' : ''}">
        <span style="color:${x.complete ? 'var(--ok)' : x.late ? 'var(--danger)' : 'var(--amber)'}">${icon(x.complete ? 'checkCircle' : 'flag', 24)}</span>
        <div><h3>${esc(x.name || '')}</h3><p>${x.complete ? 'أنجزتها، أحسنت!' : `${x.total > 1 ? `أكملت ${fmtNum(x.done)} من ${fmtNum(x.total)}. ` : ''}${x.a.due ? `${x.late ? 'انتهى الموعد في' : 'قبل'} ${esc(fmtDate(x.a.due))}. ` : ''}`}${esc(x.a.note || '')}</p></div>
        <a class="btn btn-sm ${x.complete ? 'btn-ghost' : ''}" href="${x.href}">${x.complete ? 'اعرض' : 'ابدأ'}</a>
      </div>`
    )
    .join('')}</div></section>`;
}

function courseList(app, status) {
  const recs = [...app.progress.values()]
    .filter((p) => p.status === status && app.courseMap.has(p.courseId))
    .sort((a, b) => String(b.completedAt || b.updatedAt).localeCompare(String(a.completedAt || a.updatedAt)));
  if (!recs.length) {
    const msg = {
      in_progress: ['play', 'لا دورات قيد التعلّم', 'افتح أي دورة من خطتك واضغط «ابدأ الدورة»، وسننقلها إلى هنا تلقائيًا.'],
      saved: ['bookmark', 'خطتك فارغة', 'احفظ الدورات التي تهمك بالضغط على أيقونة الحفظ في أي بطاقة.'],
      completed: ['trophy', 'لم تكمل دورة بعد', 'عندما تنهي دورة اضغط «أكملتُ الدورة» وأضف رابط شهادتك لتُحسب ساعاتك.'],
    }[status];
    return emptyState(msg[0], msg[1], msg[2], `<a class="btn btn-sm" href="#/explore">استكشف الدورات</a>`);
  }
  return `<div class="list-rows">${recs
    .map((p) => {
      const c = app.courseMap.get(p.courseId);
      const id = esc(c.id);
      let info = '';
      let acts = '';
      if (status === 'in_progress') {
        info = p.startedAt ? `بدأتها في ${esc(fmtDate(p.startedAt))}` : '';
        acts = `<a class="btn btn-sm btn-ghost" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)}افتح الدورة</a><button class="btn btn-sm" data-action="complete" data-id="${id}">أكملتها</button>`;
      } else if (status === 'saved') {
        info = `أضفتها في ${esc(fmtDate(p.createdAt))}`;
        acts = `<a class="btn btn-sm" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" data-action="open-course" data-id="${id}">ابدأ</a><button class="btn btn-sm btn-ghost" data-action="remove-progress" data-id="${id}">إزالة</button>`;
      } else {
        info = `أكملتها في ${esc(fmtDate(p.completedAt))}${p.certUrl ? (p.certVerified ? '، الشهادة موثّقة' : '، الشهادة بانتظار التحقق') : ''}`;
        acts = `${p.certUrl ? `<a class="btn btn-sm btn-ghost" href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${icon('award', 16)}الشهادة</a>` : ''}<button class="btn btn-sm btn-ghost" data-action="complete" data-id="${id}">${p.certUrl ? 'تعديل' : 'أضف الشهادة'}</button>`;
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
  return `<p class="hint">النقاط: تبدأ دورة +${POINTS.started}، تكملها +${POINTS.completed}، تضيف شهادة +${POINTS.cert}، يتحقق منها المسؤول +${POINTS.verified}، تكتب تأملًا +${POINTS.reflection}، تكمل مسارًا +${POINTS.path}.</p>
  <div class="badges">${BADGES.map((b) => {
    const has = st.badges.includes(b.id);
    return `<div class="badge ${has ? '' : 'locked'}"><div class="badge-medal">${icon(has ? b.icon : 'lock', 28)}</div><strong>${esc(b.name)}</strong><small>${esc(b.desc)}</small></div>`;
  }).join('')}</div>
  <h3 style="margin-top:28px">المستويات</h3>
  <div class="chips">${LEVELS.map((l) => `<span class="chip ${st.level.name === l.name ? 'on' : ''}">${esc(l.name)} <small>${fmtNum(l.min)}+</small></span>`).join('')}</div>`;
}

function journal(app) {
  const items = [...app.progress.values()]
    .filter((p) => (p.reflection || '').trim())
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  if (!items.length) return emptyState('pen', 'سجل التأمل فارغ', 'بعد كل دورة اكتب فكرة واحدة طبّقتها. هذا السجل يساعدك في مراجعة الأداء السنوية، ويمنحك نقاطًا.');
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
      <h2>بياناتي</h2>
      <div class="form-error" role="alert"></div>
      <label class="field"><span>الاسم الكامل</span><input name="name" value="${esc(u.name)}" required maxlength="80"></label>
      <div class="row-2">
        <label class="field"><span>دوري</span><select name="track">${Object.entries(TRACKS).map(([k, v]) => `<option value="${k}" ${u.track === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field"><span>المادة</span><select name="subject">${subjectOptions(app, u.subject)}</select></label>
      </div>
      <label class="field"><span>المسمى الوظيفي (اختياري)</span><input name="jobTitle" value="${esc(u.jobTitle || '')}" maxlength="80" placeholder="مثل: معلمة علوم للصف السادس"></label>
      <label class="field"><span>البريد الإلكتروني</span><input value="${esc(u.email)}" dir="ltr" disabled></label>
      <div class="form-actions"><button class="btn" type="submit">حفظ البيانات</button></div>
    </form>
    <form class="form-card" data-form="password">
      <h2>تغيير كلمة المرور</h2>
      <div class="form-error" role="alert"></div>
      <label class="field"><span>كلمة المرور الحالية</span><input name="currentPassword" type="password" autocomplete="current-password" required></label>
      <label class="field"><span>كلمة المرور الجديدة</span><input name="newPassword" type="password" autocomplete="new-password" minlength="8" required><small>8 أحرف على الأقل.</small></label>
      <div class="form-actions"><button class="btn btn-ghost" type="submit">تغيير كلمة المرور</button></div>
      <p class="hint" style="margin-top:14px">نسيت كلمة المرور؟ اطلب من ${esc(s.ownerName || 'مسؤول المنصة')} تعيين كلمة جديدة لك.</p>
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
  const done = [...app.progress.values()]
    .filter((p) => p.status === 'completed' && app.courseMap.has(p.courseId))
    .sort((a, b) => String(a.completedAt).localeCompare(String(b.completedAt)));
  const rows = done
    .map((p, i) => {
      const c = app.courseMap.get(p.courseId);
      return `<tr><td class="num">${fmtNum(i + 1)}</td><td><strong>${esc(courseTitle(c))}</strong><br><small class="hint en" dir="ltr">${esc(c.title)}</small></td><td>${esc(c.provider)}</td><td class="num">${fmtHours(c.hours)}</td><td>${esc(fmtDate(p.completedAt))}</td><td>${p.certUrl ? `<a href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${p.certVerified ? 'موثّقة' : 'مرفقة'}</a>` : 'لا يوجد'}</td></tr>`;
    })
    .join('');
  return `<div class="print-page">
    <div class="print-tools">
      <a href="#/me" class="btn btn-sm btn-ghost">${icon('chevR', 16)}العودة إلى لوحتي</a>
      <button class="btn btn-sm" data-action="print">${icon('print', 16)}اطبع أو احفظ PDF</button>
    </div>
    <article class="record">
      <header class="record-head">
        <div><h1>سجل التطوير المهني المستمر</h1><p style="margin:0;color:var(--muted)">${esc(s.schoolName)}، منصة ${esc(s.platformName)}</p></div>
        <img src="${LOGO}" alt="${esc(s.schoolName)}">
      </header>
      <div class="record-totals">
        <span>الاسم: <strong>${esc(u.name)}</strong></span>
        <span>الدور: <strong>${esc(TRACKS[u.track] || '')}</strong></span>
        <span>الدورات المكتملة: <strong>${fmtNum(st.completed)}</strong></span>
        <span>إجمالي الساعات: <strong>${fmtNum(st.hours)}</strong></span>
        <span>ساعات هذا العام: <strong>${fmtNum(st.hoursThisYear)} من ${fmtNum(s.cpdGoalHours)}</strong></span>
      </div>
      ${
        done.length
          ? `<div class="table-wrap" style="border-radius:8px"><table class="data"><thead><tr><th>م</th><th>الدورة</th><th>الجهة المانحة</th><th>الساعات</th><th>تاريخ الإتمام</th><th>الشهادة</th></tr></thead><tbody>${rows}</tbody></table></div>`
          : emptyState('book', 'لا دورات مكتملة بعد', 'عندما تكمل دورة تظهر هنا تلقائيًا.')
      }
      <div class="record-foot">
        <span>تاريخ الإصدار: ${esc(fmtDate(new Date().toISOString()))}</span>
        <span>اعتماد: ${esc(s.ownerName)}، ${esc(s.ownerTitle)}</span>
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
    toast('حفظنا بياناتك');
    app.rerender();
  },
  password: async (app, data, form) => {
    await app.call('me.update', { currentPassword: data.currentPassword, newPassword: data.newPassword });
    form.reset();
    toast('غيّرنا كلمة المرور');
  },
};

