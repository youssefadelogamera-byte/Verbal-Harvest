// Admin panel: overview with charts, users, courses, paths, assignments, certificates,
// announcements, inbox, settings and data tools. Everything here calls admin.* methods in the core.
import { CERT_TYPES, TRACKS, computeStats } from '../../shared/core.js';
import { GROUPS } from '../../shared/seed.js';
import {
  esc, icon, avatar, certPill, certLabel, cover, fmtHours, fmtNum, fmtDate, fmtMonth, nCourses, emptyState, toast, designer,
  openModal, closeModal, askConfirm, downloadFile, toCsv, safeHref, levelName, langName, trackName, catName, userLevelName,
} from '../ui.js';
import { courseTitle, pathTitle } from './components.js';
import { L, tx, isAr, locale } from '../i18n.js';

const TABS = () => [
  ['overview', L('Overview', 'نظرة عامة'), 'dashboard'],
  ['users', L('Users', 'المستخدمون'), 'users'],
  ['courses', L('Courses', 'الدورات'), 'book'],
  ['paths', L('Paths', 'المسارات'), 'route'],
  ['assignments', L('Assignments', 'التكليفات'), 'flag'],
  ['certs', L('Certificates', 'الشهادات'), 'award'],
  ['announcements', L('Announcements', 'الإعلانات'), 'megaphone'],
  ['inbox', L('Reports and suggestions', 'البلاغات والاقتراحات'), 'inbox'],
  ['settings', L('Settings', 'الإعدادات'), 'sliders'],
  ['data', L('Data and reports', 'البيانات والتقارير'), 'download'],
];

const PATH_ICONS = ['route', 'compass', 'spark', 'laptop', 'shield', 'hands', 'aa', 'code', 'kanban', 'bulb', 'check', 'globe', 'flask', 'sigma', 'palette', 'blocks', 'chat', 'grid', 'trophy', 'star'];

const sep = () => L(', ', '، ');
const catLabel = (app, id) => catName(app.catMap.get(id)) || id || '';
const trackOptions = (selected = '') => Object.keys(TRACKS).map((k) => `<option value="${k}" ${selected === k ? 'selected' : ''}>${esc(trackName(k))}</option>`).join('');
const audLabel = (a) => (a === 'admins' ? L('Administrators', 'الإداريون') : L('Teachers', 'المعلمون'));

// Lists loaded by the current panel, reused by its dialogs.
const S = { users: [], courses: [], paths: [], announcements: [], picked: [] };

export async function render(app, route) {
  const tabs = TABS();
  const tab = tabs.some(([k]) => k === route.params[0]) ? route.params[0] : 'overview';
  const ov = await app.call('admin.overview');
  const badge = { users: ov.pendingUsers, inbox: ov.openReports + ov.openSuggestions, certs: ov.totals.pendingCerts };
  const body = await PANELS[tab](app, ov, route);
  return `<div class="wrap admin">
    <nav class="admin-nav" aria-label="${L('Admin sections', 'أقسام الإدارة')}">
      ${tabs.map(([k, label, ic]) => `<a href="#/admin/${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(ic, 18)}<span>${label}</span>${badge[k] ? `<span class="count">${fmtNum(badge[k])}</span>` : ''}</a>`).join('')}
    </nav>
    <div class="admin-main">${body}</div>
  </div>`;
}

// ───────────── charts (single series, brand indigo; hover shows the value, table view for every chart) ─────────────
function niceStep(x) {
  if (x <= 1) return 1;
  const pow = 10 ** Math.floor(Math.log10(x));
  for (const m of [1, 2, 5, 10]) if (m * pow >= x) return m * pow;
  return 10 * pow;
}

// Time runs in reading direction: oldest month on the left in English, on the right in Arabic.
function columnChart(points, { label }) {
  const W = 440;
  const H = 220;
  const top = 24;
  const bottom = 30;
  const side = 36;
  const n = points.length;
  const max = Math.max(0, ...points.map((p) => p.value));
  if (max === 0)
    return `<div class="chart-empty">${L('No completions in this period yet. They appear here when colleagues record what they finish.', 'لا إتمامات بعد في هذه الفترة. ستظهر هنا عندما يسجّل الزملاء إنجازاتهم.')}</div>`;
  const rtl = isAr();
  const step = niceStep(max / 4);
  const yMax = step * 4;
  const base = H - bottom;
  const plotH = base - top;
  const x0 = rtl ? 8 : side;
  const x1 = rtl ? W - side : W - 8;
  const band = (x1 - x0) / n;
  const bw = Math.min(24, band * 0.55);
  const y = (v) => base - (v / yMax) * plotH;
  const maxIdx = points.findIndex((p) => p.value === max);
  const grid = [0, 1, 2, 3, 4]
    .map((i) => {
      const v = step * i;
      const tx_ = rtl ? `x="${W - side + 8}" text-anchor="start"` : `x="${side - 8}" text-anchor="end"`;
      return `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}"/><text ${tx_} y="${y(v) + 4}">${fmtNum(v)}</text>`;
    })
    .join('');
  const cols = points
    .map((p, i) => {
      const cx = rtl ? x1 - band * (i + 0.5) : x0 + band * (i + 0.5);
      const l = cx - bw / 2;
      const r_ = cx + bw / 2;
      const yt = y(p.value);
      const h = base - yt;
      const r = Math.min(4, h);
      const d = p.value > 0 ? `M${l},${base} V${yt + r} Q${l},${yt} ${l + r},${yt} H${r_ - r} Q${r_},${yt} ${r_},${yt + r} V${base} Z` : '';
      const showVal = p.value > 0 && (i === maxIdx || i === n - 1);
      return `<g class="col" tabindex="0" aria-label="${esc(p.title)}: ${fmtNum(p.value)}">
        <title>${esc(p.title)}: ${fmtNum(p.value)}</title>
        <rect class="hit" x="${cx - band / 2}" y="${top}" width="${band}" height="${plotH + bottom}"/>
        ${d ? `<path class="mark" d="${d}"/>` : ''}
        ${showVal ? `<text class="val" x="${cx}" y="${yt - 7}" text-anchor="middle">${fmtNum(p.value)}</text>` : ''}
        <text x="${cx}" y="${H - 8}" text-anchor="middle">${esc(p.label)}</text>
      </g>`;
    })
    .join('');
  return `<svg class="colchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><g class="grid">${grid}</g>${cols}</svg>
    ${tableView(points.map((p) => [p.title, p.value]))}`;
}

function hbarChart(rows) {
  if (!rows.length) return `<div class="chart-empty">${L('No data yet.', 'لا بيانات بعد.')}</div>`;
  const max = Math.max(...rows.map((r) => r.value));
  return `<div class="hbars">${rows
    .map(
      (r) => `<div class="hbar" title="${esc(r.label)}: ${fmtNum(r.value)}">
        <span class="hbar-label">${esc(r.label)}</span>
        <span class="hbar-track"><span class="hbar-fill" style="width:${Math.max(2, (r.value / max) * 82)}%"></span><span class="hbar-val">${fmtNum(r.value)}</span></span>
      </div>`
    )
    .join('')}</div>${tableView(rows.map((r) => [r.label, r.value]))}`;
}

function tableView(rows) {
  return `<details class="chart-table"><summary>${L('Show as a table', 'اعرض كجدول')}</summary><table class="data"><tbody>${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="num">${fmtNum(b)}</td></tr>`).join('')}</tbody></table></details>`;
}

// ───────────── panels ─────────────
const PANELS = {
  async overview(app, ov) {
    const t = ov.totals;
    const s = app.catalog.settings;
    const school = isAr() ? s.schoolName : s.schoolNameEn || s.schoolName;
    const months = ov.months.map((m) => {
      const [yy, mm] = m.key.split('-').map(Number);
      let title = m.key;
      try {
        title = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(new Date(yy, mm - 1, 1));
      } catch {
        /* keep the key */
      }
      return { label: fmtMonth(m.key), title, value: m.count };
    });
    const cats = Object.entries(ov.byCategory)
      .map(([k, v]) => ({ label: catLabel(app, k), value: v }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    const setup =
      ov.users < 3
        ? `<div class="form-card"><h2>${L('Start here', 'ابدأ من هنا')}</h2><ol class="prose" style="padding-inline-start:20px;margin:0">
            <li>${L(
              '<a href="#/admin/settings">Write your name and message</a> as colleagues should see them, and set the yearly hours goal.',
              '<a href="#/admin/settings">اكتب اسمك ورسالتك</a> كما تريد أن تظهر للزملاء، وحدّد هدف الساعات السنوي.'
            )}</li>
            <li>${
              app.catalog.settings.requireApproval
                ? L(
                    'New accounts wait for your approval in <a href="#/admin/users">Users</a>, so only school staff get in.',
                    'كل حساب جديد ينتظر موافقتك في <a href="#/admin/users">المستخدمون</a>، فلا يدخل إلا منسوبو المدرسة.'
                  )
                : L(
                    'Set a <a href="#/admin/settings">join code</a> so only school staff can sign up.',
                    'ضع <a href="#/admin/settings">رمز انضمام</a> حتى لا يسجّل في المنصة إلا منسوبو المدرسة.'
                  )
            }</li>
            <li><button class="link-btn" data-action="admin-invite">${L('Share the platform link', 'شارك رابط المنصة')}</button> ${L('with teachers and administrators.', 'مع المعلمين والإداريين.')}</li>
            <li>${L(
              '<a href="#/admin/assignments">Assign a path to the team</a>, such as “New teacher in a Cambridge school”.',
              '<a href="#/admin/assignments">كلّف الفريق بمسار</a>، مثل «المعلم الجديد في مدرسة كامبريدج».'
            )}</li>
          </ol></div>`
        : '';
    const track = Object.keys(TRACKS)
      .map((k) => `<li style="justify-content:space-between"><span>${esc(trackName(k))}</span><strong>${fmtNum(ov.byTrack[k] || 0)}</strong></li>`)
      .join('');
    const waiting = ov.pendingUsers
      ? `<a class="approval-callout" href="#/admin/users">${icon('users', 22)}<span><strong>${L(
          ov.pendingUsers === 1 ? '1 person is waiting for your approval' : `${fmtNum(ov.pendingUsers)} people are waiting for your approval`,
          ov.pendingUsers === 1 ? 'شخص واحد ينتظر موافقتك' : `${fmtNum(ov.pendingUsers)} أشخاص ينتظرون موافقتك`
        )}</strong><small>${L('Check that they work at the school, then approve them.', 'تأكد أنهم من منسوبي المدرسة، ثم وافق عليهم.')}</small></span>${icon(isAr() ? 'chevL' : 'chevR', 20)}</a>`
      : '';
    return `<h1>${L('Overview', 'نظرة عامة')}</h1><p class="lead">${L(`Professional development at ${esc(school)}.`, `متابعة التطوير المهني في ${esc(school)}.`)}</p>
      ${waiting}${setup}
      <div class="stat-tiles">
        <div class="stat hero-stat"><div class="stat-label">${L('Development hours the team has completed', 'ساعات تطوير مهني أنجزها الفريق')}</div><div class="stat-value">${fmtNum(t.hours)}</div><div class="stat-note">${L(`From ${nCourses(t.completed)} completed`, `من ${nCourses(t.completed)} مكتملة`)}</div></div>
        <div class="stat"><div class="stat-label">${L('Members', 'الأعضاء')}</div><div class="stat-value">${fmtNum(ov.users)}</div><div class="stat-note">${L(`${fmtNum(ov.active30)} active in the last 30 days`, `${fmtNum(ov.active30)} نشطون خلال 30 يومًا`)}</div></div>
        <div class="stat"><div class="stat-label">${L('Learning now', 'قيد التعلّم الآن')}</div><div class="stat-value">${fmtNum(t.inProgress)}</div><div class="stat-note">${L(`${fmtNum(t.saved)} courses in colleagues’ plans`, `${fmtNum(t.saved)} دورة في خطط الزملاء`)}</div></div>
        <div class="stat"><div class="stat-label">${L('Certificates uploaded', 'شهادات مرفوعة')}</div><div class="stat-value">${fmtNum(t.certs)}</div><div class="stat-note">${
          t.pendingCerts ? `<a href="#/admin/certs">${L(`${fmtNum(t.pendingCerts)} waiting for you to check`, `${fmtNum(t.pendingCerts)} بانتظار تحققك`)}</a>` : L('Nothing waiting to be checked', 'لا شيء بانتظار التحقق')
        }</div></div>
        <div class="stat"><div class="stat-label">${L('Reports and suggestions', 'بلاغات واقتراحات')}</div><div class="stat-value">${fmtNum(ov.openReports + ov.openSuggestions)}</div><div class="stat-note"><a href="#/admin/inbox">${L('Open the inbox', 'افتح الصندوق')}</a></div></div>
      </div>
      <div class="charts">
        <div class="chart-card"><h3>${L('Courses completed each month', 'الدورات المكتملة شهريًا')}</h3><p class="sub">${L('Last 6 months', 'آخر 6 أشهر')}</p>${columnChart(months, { label: L('Courses completed each month', 'الدورات المكتملة شهريًا') })}</div>
        <div class="chart-card"><h3>${L('Most completed fields', 'المجالات الأكثر إتمامًا')}</h3><p class="sub">${L('Completions in each field', 'عدد الإتمامات في كل مجال')}</p>${hbarChart(cats)}</div>
      </div>
      <div class="charts">
        <div class="chart-card"><h3>${L('Most popular courses', 'الدورات الأكثر إقبالًا')}</h3><p class="sub">${L('Started or completed by colleagues', 'بدأها أو أكملها الزملاء')}</p>
          ${
            ov.topCourses.length
              ? `<table class="data"><thead><tr><th>${L('Course', 'الدورة')}</th><th>${L('Started', 'بدأها')}</th><th>${L('Completed', 'أكملها')}</th><th>${L('In plans', 'في الخطط')}</th></tr></thead><tbody>${ov.topCourses
                  .map(
                    (r) =>
                      `<tr><td><a href="#/course/${esc(r.courseId)}">${esc(courseTitle(app.courseMap.get(r.courseId)) || r.courseId)}</a></td><td class="num">${fmtNum(r.started)}</td><td class="num">${fmtNum(r.completed)}</td><td class="num">${fmtNum(r.saved)}</td></tr>`
                  )
                  .join('')}</tbody></table>`
              : `<div class="chart-empty">${L('Nobody has started a course yet.', 'لم يبدأ أحد دورة بعد.')}</div>`
          }
        </div>
        <div class="chart-card"><h3>${L('Latest achievements', 'آخر الإنجازات')}</h3><p class="sub">${L('Most recently completed courses', 'أحدث الدورات المكتملة')}</p>
          ${
            ov.recent.length
              ? `<ul class="leader-list">${ov.recent
                  .map(
                    (r) =>
                      `<li style="grid-template-columns:auto 1fr auto">${avatar(r.userName, 34)}<span><strong>${esc(r.userName)}</strong><small>${esc(courseTitle(app.courseMap.get(r.courseId)) || '')}</small></span><small class="hint">${esc(fmtDate(r.completedAt))}</small></li>`
                  )
                  .join('')}</ul>`
              : `<div class="chart-empty">${L('No achievements yet.', 'لا إنجازات بعد.')}</div>`
          }
          <h3 style="margin-top:20px">${L('Members by role', 'الأعضاء حسب الدور')}</h3>
          <ul class="picked-list" style="margin-top:8px">${track}</ul>
        </div>
      </div>`;
  },

  async users(app) {
    const { users: all } = await app.call('admin.users.list');
    S.users = all;
    const pending = all.filter((u) => u.status === 'pending');
    const users = all.filter((u) => u.status !== 'pending');
    const approvalOn = app.catalog.settings.requireApproval;
    const waiting = pending.length
      ? `<section class="form-card approval-card" aria-labelledby="approval-h">
          <h2 id="approval-h">${L('Waiting for your approval', 'بانتظار موافقتك')} <span class="count-pill">${fmtNum(pending.length)}</span></h2>
          <p class="hint">${L(
            'Check that each person works at the school. Approve lets them in. Decline deletes the account.',
            'تأكد أن كل شخص من منسوبي المدرسة. «موافقة» تسمح له بالدخول، و«رفض» يحذف الحساب.'
          )}</p>
          <ul class="approval-list">${pending
            .map((u) => {
              const sub = u.subject ? catLabel(app, u.subject) : '';
              const n = esc(u.name);
              return `<li>
                ${avatar(u.name, 40)}
                <div class="approval-who"><strong>${n}</strong><small class="en" dir="ltr">${esc(u.email)}</small><small class="hint">${esc(trackName(u.track))}${sub ? `${sep()}${esc(sub)}` : ''}${sep()}${L('signed up', 'سجّل')} ${esc(fmtDate(u.createdAt))}</small></div>
                <div class="approval-actions">
                  <button class="btn btn-sm btn-ghost" data-action="admin-user-decline" data-id="${esc(u.id)}" aria-label="${L(`Decline ${n}`, `رفض ${n}`)}">${L('Decline', 'رفض')}</button>
                  <button class="btn btn-sm" data-action="admin-user-approve" data-id="${esc(u.id)}" aria-label="${L(`Approve ${n}`, `موافقة على ${n}`)}">${icon('check', 16)}${L('Approve', 'موافقة')}</button>
                </div>
              </li>`;
            })
            .join('')}</ul>
        </section>`
      : approvalOn
      ? `<p class="hint approval-note">${icon('shield', 18)}<span>${L(
          'New accounts wait for your approval and appear here. You can change this in Settings.',
          'الحسابات الجديدة تنتظر موافقتك وتظهر هنا. يمكنك تغيير ذلك من الإعدادات.'
        )}</span></p>`
      : '';
    const rows = users
      .map((u) => {
        const st = u.stats;
        const sub = u.subject ? catLabel(app, u.subject) : '';
        const n = esc(u.name);
        return `<tr data-search="${esc(`${u.name} ${u.email} ${sub} ${u.jobTitle || ''}`.toLowerCase())}" data-track="${esc(u.track || '')}">
          <td><div class="cell-main">${avatar(u.name, 36)}<span><strong>${n}</strong><small class="en" dir="ltr">${esc(u.email)}</small></span></div></td>
          <td>${esc(trackName(u.track))}${sub ? `<br><small class="hint">${esc(sub)}</small>` : ''}</td>
          <td>${u.role === 'admin' ? `<span class="pill tag-status">${L('Admin', 'مسؤول')}</span>` : `<span class="pill cert-none">${L('Member', 'عضو')}</span>`}</td>
          <td class="num">${fmtNum(st.points)}<br><small class="hint">${esc(userLevelName(st.level))}</small></td>
          <td class="num">${fmtNum(st.completed)}</td>
          <td class="num">${fmtNum(st.hoursThisYear)}</td>
          <td><small>${u.lastSeen ? esc(fmtDate(u.lastSeen)) : ''}</small></td>
          <td><div class="row-actions">
            <button class="icon-btn" data-action="admin-user-view" data-id="${esc(u.id)}" aria-label="${L(`View progress of ${n}`, `عرض تقدّم ${n}`)}" title="${L('View progress', 'عرض التقدّم')}">${icon('eye', 18)}</button>
            <button class="icon-btn" data-action="admin-user-edit" data-id="${esc(u.id)}" aria-label="${L(`Edit ${n}`, `تعديل ${n}`)}" title="${L('Edit role and access', 'تعديل الدور والصلاحية')}">${icon('edit', 18)}</button>
            <button class="icon-btn" data-action="admin-user-reset" data-id="${esc(u.id)}" aria-label="${L(`Set a password for ${n}`, `تعيين كلمة مرور لـ ${n}`)}" title="${L('Set a password', 'تعيين كلمة مرور')}">${icon('lock', 18)}</button>
            ${u.id !== app.user.id ? `<button class="icon-btn" data-action="admin-user-del" data-id="${esc(u.id)}" aria-label="${L(`Delete ${n}`, `حذف ${n}`)}" title="${L('Delete', 'حذف')}">${icon('trash', 18)}</button>` : ''}
          </div></td>
        </tr>`;
      })
      .join('');
    return `<h1>${L('Users', 'المستخدمون')}</h1><p class="lead">${L(
      `${users.length === 1 ? '1 member' : `${fmtNum(users.length)} members`}. Admins see the admin panel and manage content.`,
      `${fmtNum(users.length)} عضو. المسؤولون يرون لوحة الإدارة ويديرون المحتوى.`
    )}</p>
      ${waiting}
      <div class="toolbar">
        <input class="input" type="search" placeholder="${L('Search by name or email', 'ابحث بالاسم أو البريد')}" data-input="admin-filter-rows" aria-label="${L('Search users', 'ابحث في المستخدمين')}">
        <select class="input" style="max-width:200px" data-change="admin-filter-track" aria-label="${L('Filter by role', 'تصفية حسب الدور')}"><option value="">${L('All roles', 'كل الأدوار')}</option>${trackOptions()}</select>
        <span class="spacer"></span>
        <button class="btn btn-sm" data-action="admin-invite">${icon('plus', 16)}${L('Invite colleagues', 'دعوة الزملاء')}</button>
      </div>
      <div class="table-wrap"><table class="data" id="rows"><thead><tr><th>${L('Name', 'الاسم')}</th><th>${L('Role and subject', 'الدور والمادة')}</th><th>${L('Access', 'الصلاحية')}</th><th>${L('Points', 'النقاط')}</th><th>${L('Completed', 'مكتملة')}</th><th>${L('Hours this year', 'ساعات العام')}</th><th>${L('Last seen', 'آخر دخول')}</th><th><span class="sr-only">${L('Actions', 'إجراءات')}</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  },

  async courses(app) {
    const courses = app.catalog.courses;
    S.courses = courses;
    const rows = courses
      .map((c) => {
        const cats = (c.cats || []).map((k) => catLabel(app, k)).join(sep());
        const tags = [c.featured ? L('Picked', 'مختارة') : '', c.isNew ? L('New', 'جديدة') : '', c.cambridge ? L('Cambridge', 'كامبريدج') : '', c.hidden ? L('Hidden', 'مخفية') : ''].filter(Boolean).join(sep());
        return `<tr class="${c.hidden ? 'is-hidden' : ''}" data-search="${esc(`${c.title} ${c.titleAr} ${c.provider} ${cats}`.toLowerCase())}" data-cats="${esc((c.cats || []).join(' '))}">
          <td><div class="cell-main"><span class="cover" style="width:72px;border-radius:8px;flex:none">${cover(c, app.catMap)}</span><span><strong>${esc(courseTitle(c))}</strong><small>${esc(c.provider)}</small></span></div></td>
          <td><small>${esc(cats)}</small></td>
          <td>${certPill(c.cert)}</td>
          <td class="num">${fmtNum(c.hours)}</td>
          <td><small>${tags}</small></td>
          <td><div class="row-actions">
            <a class="icon-btn" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" aria-label="${L('Open the course link', 'افتح رابط الدورة')}" title="${L('Open the link', 'افتح الرابط')}">${icon('external', 18)}</a>
            <button class="icon-btn" data-action="admin-course-edit" data-id="${esc(c.id)}" aria-label="${L('Edit', 'تعديل')}" title="${L('Edit', 'تعديل')}">${icon('edit', 18)}</button>
            <button class="icon-btn" data-action="admin-course-hide" data-id="${esc(c.id)}" aria-label="${c.hidden ? L('Show', 'إظهار') : L('Hide', 'إخفاء')}" title="${c.hidden ? L('Show to members', 'إظهار للأعضاء') : L('Hide from members', 'إخفاء عن الأعضاء')}">${icon(c.hidden ? 'eyeOff' : 'eye', 18)}</button>
            <button class="icon-btn" data-action="admin-course-del" data-id="${esc(c.id)}" aria-label="${L('Delete', 'حذف')}" title="${L('Delete', 'حذف')}">${icon('trash', 18)}</button>
          </div></td>
        </tr>`;
      })
      .join('');
    const catOpts = GROUPS.map((g) => `<optgroup label="${esc(tx(g, 'name'))}">${app.cats.filter((c) => c.group === g.id).map((c) => `<option value="${c.id}">${esc(catName(c))}</option>`).join('')}</optgroup>`).join('');
    return `<h1>${L('Courses', 'الدورات')}</h1><p class="lead">${L(
      `${fmtNum(courses.length)} courses and resources. Add a new course, update links and certificate terms, or hide what you do not want to show.`,
      `${fmtNum(courses.length)} دورة ومورد. أضف دورة جديدة، أو عدّل الروابط وشروط الشهادات، أو أخفِ ما لا تريد عرضه.`
    )}</p>
      <div class="toolbar">
        <input class="input" type="search" placeholder="${L('Search courses', 'ابحث في الدورات')}" data-input="admin-filter-rows" aria-label="${L('Search courses', 'ابحث في الدورات')}">
        <select class="input" style="max-width:240px" data-change="admin-filter-cat" aria-label="${L('Filter by field', 'تصفية حسب المجال')}"><option value="">${L('All fields', 'كل المجالات')}</option>${catOpts}</select>
        <span class="spacer"></span>
        <button class="btn btn-sm btn-accent" data-action="admin-course-new">${icon('plus', 16)}${L('Add a course', 'إضافة دورة')}</button>
      </div>
      <div class="table-wrap"><table class="data" id="rows"><thead><tr><th>${L('Course', 'الدورة')}</th><th>${L('Field', 'المجال')}</th><th>${L('Certificate', 'الشهادة')}</th><th>${L('Hours', 'ساعات')}</th><th>${L('Tags', 'وسوم')}</th><th><span class="sr-only">${L('Actions', 'إجراءات')}</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  },

  async paths(app) {
    S.paths = app.catalog.paths;
    return `<h1>${L('Paths', 'المسارات')}</h1><p class="lead">${L(
      'Arrange courses into paths for specific goals. When a colleague completes every course in a path, they get a completion certificate from the platform.',
      'رتّب الدورات في مسارات لأهداف محددة. عندما يكمل الزميل كل دورات المسار يحصل على شهادة إتمام من المنصة.'
    )}</p>
      <div class="toolbar"><span class="spacer"></span><button class="btn btn-sm btn-accent" data-action="admin-path-new">${icon('plus', 16)}${L('New path', 'مسار جديد')}</button></div>
      <div class="table-wrap"><table class="data"><thead><tr><th>${L('Path', 'المسار')}</th><th>${L('Courses', 'الدورات')}</th><th>${L('For', 'الفئة')}</th><th><span class="sr-only">${L('Actions', 'إجراءات')}</span></th></tr></thead><tbody>${app.catalog.paths
        .map((p) => {
          const summary = tx(p, 'summary') || '';
          return `<tr><td><div class="cell-main"><span class="cat-icon" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)};width:40px;height:40px">${icon(p.icon || 'route', 20)}</span><span><strong>${esc(pathTitle(p))}</strong><small>${esc(summary.slice(0, 90))}${summary.length > 90 ? '…' : ''}</small></span></div></td>
          <td class="num">${fmtNum(p.courses.length)}</td>
          <td><small>${(p.aud || []).map(audLabel).join(sep())}</small></td>
          <td><div class="row-actions"><a class="icon-btn" href="#/path/${esc(p.id)}" aria-label="${L('View', 'عرض')}" title="${L('View', 'عرض')}">${icon('eye', 18)}</a><button class="icon-btn" data-action="admin-path-edit" data-id="${esc(p.id)}" aria-label="${L('Edit', 'تعديل')}" title="${L('Edit', 'تعديل')}">${icon('edit', 18)}</button><button class="icon-btn" data-action="admin-path-del" data-id="${esc(p.id)}" aria-label="${L('Delete', 'حذف')}" title="${L('Delete', 'حذف')}">${icon('trash', 18)}</button></div></td></tr>`;
        })
        .join('')}</tbody></table></div>`;
  },

  async assignments(app) {
    const [{ assignments }, { users: all }] = await Promise.all([app.call('admin.assignments.list'), app.call('admin.users.list')]);
    const users = all.filter((u) => u.status !== 'pending');
    S.users = users;
    const targetLabel = (t) => {
      if (!t || t.type === 'all') return L('All members', 'كل الأعضاء');
      if (t.type === 'track') return `${L('Role:', 'دور:')} ${trackName(t.value)}`;
      if (t.type === 'subject') return `${L('Subject:', 'مادة:')} ${catLabel(app, t.value)}`;
      return `${L('Member:', 'عضو:')} ${users.find((u) => u.id === t.value)?.name || ''}`;
    };
    const list = assignments.length
      ? `<div class="table-wrap"><table class="data"><thead><tr><th>${L('Assignment', 'التكليف')}</th><th>${L('For', 'لمن')}</th><th>${L('Due', 'الموعد')}</th><th>${L('Progress', 'الإنجاز')}</th><th><span class="sr-only">${L('Actions', 'إجراءات')}</span></th></tr></thead><tbody>${assignments
          .map((a) => {
            const name = a.courseId ? courseTitle(app.courseMap.get(a.courseId)) : pathTitle(app.pathMap.get(a.pathId));
            const pct = a.targetCount ? Math.round((a.doneCount / a.targetCount) * 100) : 0;
            return `<tr><td><strong>${esc(name || '')}</strong><br><small class="hint">${a.courseId ? L('Course', 'دورة') : L('Path', 'مسار')}${a.note ? `${sep()}${esc(a.note)}` : ''}</small></td><td>${esc(targetLabel(a.target))}</td><td>${a.due ? esc(fmtDate(a.due)) : L('Open', 'مفتوح')}</td>
            <td style="min-width:150px"><div class="bar"><i style="width:${pct}%"></i></div><small>${L(`${fmtNum(a.doneCount)} of ${fmtNum(a.targetCount)}`, `${fmtNum(a.doneCount)} من ${fmtNum(a.targetCount)}`)}</small></td>
            <td><div class="row-actions"><button class="icon-btn" data-action="admin-assign-del" data-id="${esc(a.id)}" aria-label="${L('Delete the assignment', 'حذف التكليف')}" title="${L('Delete', 'حذف')}">${icon('trash', 18)}</button></div></td></tr>`;
          })
          .join('')}</tbody></table></div>`
      : emptyState('flag', L('No assignments yet', 'لا تكليفات بعد'), L('Assign a course or path to a team or a colleague. It appears on their dashboard with the due date.', 'كلّف فريقًا أو زميلًا بدورة أو مسار، وستظهر لهم في لوحتهم مع الموعد.'));
    const courseOpts = app.catalog.courses.map((c) => `<option value="${esc(c.id)}">${esc(courseTitle(c))}</option>`).join('');
    const pathOpts = app.catalog.paths.map((p) => `<option value="${esc(p.id)}">${esc(pathTitle(p))}</option>`).join('');
    return `<h1>${L('Assignments', 'التكليفات')}</h1><p class="lead">${L('Ask colleagues to complete a course or path by a set date, and follow their progress.', 'اطلب من الزملاء إكمال دورة أو مسار في موعد محدد، وتابع نسبة الإنجاز.')}</p>
      <form class="form-card" data-form="admin-assign">
        <h2>${L('New assignment', 'تكليف جديد')}</h2>
        <div class="form-error" role="alert"></div>
        <div class="row-2">
          <label class="field"><span>${L('Type', 'النوع')}</span><select name="kind" data-change="assign-kind"><option value="path">${L('Path', 'مسار')}</option><option value="course">${L('Course', 'دورة')}</option></select></label>
          <label class="field" id="assign-item"><span>${L('Path', 'المسار')}</span><select name="pathId">${pathOpts}</select><select name="courseId" hidden disabled>${courseOpts}</select></label>
        </div>
        <div class="row-2">
          <label class="field"><span>${L('For whom?', 'لمن؟')}</span><select name="targetType" data-change="assign-target"><option value="all">${L('All members', 'كل الأعضاء')}</option><option value="track">${L('A role', 'دور محدد')}</option><option value="subject">${L('Teachers of a subject', 'معلمو مادة')}</option><option value="user">${L('One member', 'عضو محدد')}</option></select></label>
          <label class="field" id="assign-target-value" hidden><span>${L('Choice', 'الاختيار')}</span><select name="targetValue"></select></label>
        </div>
        <div class="row-2">
          <label class="field"><span>${L('Due date (optional)', 'آخر موعد (اختياري)')}</span><input type="date" name="due"></label>
          <label class="field"><span>${L('Note for colleagues (optional)', 'ملاحظة للزملاء (اختياري)')}</span><input name="note" maxlength="600" placeholder="${L('For example: part of the term 2 development plan', 'مثل: ضمن خطة التطوير للفصل الثاني')}"></label>
        </div>
        <div class="form-actions"><button class="btn" type="submit">${L('Send the assignment', 'أرسل التكليف')}</button></div>
      </form>
      ${list}`;
  },

  async certs(app) {
    const { certs } = await app.call('admin.certs.list');
    if (!certs.length)
      return `<h1>${L('Certificates', 'الشهادات')}</h1><p class="lead">${L('Certificates that colleagues upload appear here for you to check.', 'هنا تظهر الشهادات التي يرفعها الزملاء لتتحقق منها.')}</p>${emptyState(
        'award',
        L('No certificates yet', 'لا شهادات بعد'),
        L('When a colleague completes a course and adds their certificate link, it appears here.', 'عندما يكمل زميل دورة ويضيف رابط شهادته ستظهر هنا.')
      )}`;
    return `<h1>${L('Certificates', 'الشهادات')}</h1><p class="lead">${L(
      'Open each certificate link, check the name and the course, then mark it checked. A checked certificate gives its owner 30 points.',
      'افتح رابط كل شهادة وتأكد من الاسم والدورة، ثم وثّقها. الشهادة الموثّقة تمنح صاحبها 30 نقطة.'
    )}</p>
      <div class="table-wrap"><table class="data"><thead><tr><th>${L('Member', 'العضو')}</th><th>${L('Course', 'الدورة')}</th><th>${L('Date', 'التاريخ')}</th><th>${L('Certificate', 'الشهادة')}</th><th>${L('Status', 'الحالة')}</th><th><span class="sr-only">${L('Actions', 'إجراءات')}</span></th></tr></thead><tbody>${certs
        .map(
          (p) => `<tr><td><div class="cell-main">${avatar(p.userName, 32)}<strong>${esc(p.userName)}</strong></div></td><td>${esc(courseTitle(app.courseMap.get(p.courseId)) || p.courseId)}</td><td><small>${esc(fmtDate(p.completedAt || p.updatedAt))}</small></td>
          <td><a href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)} ${L('Open', 'افتح')}</a></td>
          <td>${p.certVerified ? `<span class="status-dot ok">${L('Checked', 'موثّقة')}</span>` : `<span class="status-dot warn">${L('Waiting to be checked', 'بانتظار التحقق')}</span>`}</td>
          <td><button class="btn btn-sm ${p.certVerified ? 'btn-ghost' : ''}" data-action="admin-cert-verify" data-user="${esc(p.userId)}" data-course="${esc(p.courseId)}" data-verified="${p.certVerified ? '0' : '1'}">${p.certVerified ? L('Undo check', 'إلغاء التوثيق') : L('Mark checked', 'وثّقها')}</button></td></tr>`
        )
        .join('')}</tbody></table></div>`;
  },

  async announcements(app) {
    const list = app.catalog.announcements || [];
    S.announcements = list;
    const today = new Date().toISOString().slice(0, 10);
    return `<h1>${L('Announcements', 'الإعلانات')}</h1><p class="lead">${L(
      'Announcements appear at the top of the home page for every member: an upcoming workshop, a deadline, a new course.',
      'تظهر الإعلانات في أعلى الصفحة الرئيسية لكل الأعضاء: ورشة قادمة، موعد تسليم، دورة جديدة.'
    )}</p>
      <div class="toolbar"><span class="spacer"></span><button class="btn btn-sm btn-accent" data-action="admin-ann-new">${icon('plus', 16)}${L('New announcement', 'إعلان جديد')}</button></div>
      ${
        list.length
          ? `<div class="announce-list">${list
              .map((a) => {
                const when = a.expires
                  ? `${a.expires < today ? L('Ended on', 'انتهى في') : L('Shows until', 'يظهر حتى')} ${esc(fmtDate(a.expires))}`
                  : L('No end date', 'بلا تاريخ انتهاء');
                return `<article class="announce ${esc(a.kind)}"><span class="ic-wrap">${icon(a.kind === 'event' ? 'calendar' : a.kind === 'urgent' ? 'bell' : 'megaphone', 22)}</span>
              <div><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="hint">${a.pinned ? `${L('Pinned', 'مثبّت')}${sep()}` : ''}${when}</small></div>
              <div class="row-actions"><button class="icon-btn" data-action="admin-ann-edit" data-id="${esc(a.id)}" aria-label="${L('Edit', 'تعديل')}" title="${L('Edit', 'تعديل')}">${icon('edit', 18)}</button><button class="icon-btn" data-action="admin-ann-del" data-id="${esc(a.id)}" aria-label="${L('Delete', 'حذف')}" title="${L('Delete', 'حذف')}">${icon('trash', 18)}</button></div></article>`;
              })
              .join('')}</div>`
          : emptyState('megaphone', L('No announcements', 'لا إعلانات'), L('Announce a training workshop, a new challenge or a deadline.', 'أعلن عن ورشة تدريبية أو تحدٍّ جديد أو موعد تسليم.'))
      }`;
  },

  async inbox(app) {
    const { reports, suggestions } = await app.call('admin.inbox.list');
    const KIND = { broken: L('Link not working', 'رابط لا يعمل'), changed: L('Certificate terms changed', 'تغيّرت شروط الشهادة'), other: L('Note', 'ملاحظة') };
    const statusText = (s) =>
      s === 'open'
        ? `<span class="status-dot warn">${L('Open', 'مفتوح')}</span>`
        : s === 'done'
          ? `<span class="status-dot ok">${L('Handled', 'تمت المعالجة')}</span>`
          : `<span class="status-dot muted">${L('Dismissed', 'مُتجاهَل')}</span>`;
    const rep = reports.length
      ? reports
          .map(
            (r) => `<div class="inbox-item ${r.status !== 'open' ? 'closed' : ''}"><div><h3>${esc(KIND[r.kind] || '')}: ${esc(courseTitle(app.courseMap.get(r.courseId)) || r.courseId)}</h3><p>${esc(r.message || L('No details', 'بلا تفاصيل'))}</p><small class="hint">${esc(r.userName)}${sep()}${esc(fmtDate(r.createdAt))}</small> ${statusText(r.status)}</div>
            <div class="row-actions" style="align-items:start">${app.courseMap.has(r.courseId) ? `<button class="btn btn-sm btn-ghost" data-action="admin-course-edit" data-id="${esc(r.courseId)}">${L('Edit the course', 'عدّل الدورة')}</button>` : ''}${
              r.status === 'open'
                ? `<button class="btn btn-sm" data-action="admin-inbox-resolve" data-type="report" data-id="${esc(r.id)}" data-status="done">${L('Done', 'تمت')}</button>`
                : `<button class="btn btn-sm btn-ghost" data-action="admin-inbox-resolve" data-type="report" data-id="${esc(r.id)}" data-status="open">${L('Reopen', 'إعادة فتح')}</button>`
            }</div></div>`
          )
          .join('')
      : emptyState('inbox', L('No reports', 'لا بلاغات'), L('When a colleague reports a broken link, it appears here.', 'عندما يبلغ زميل عن رابط لا يعمل يظهر هنا.'));
    const sug = suggestions.length
      ? suggestions
          .map(
            (r) => `<div class="inbox-item ${r.status !== 'open' ? 'closed' : ''}"><div><h3>${esc(r.title)}</h3><p><a href="${safeHref(r.url)}" target="_blank" rel="noopener noreferrer" class="en" dir="ltr">${esc(r.url)}</a>${r.provider ? `<br>${esc(r.provider)}` : ''}${r.note ? `<br>${esc(r.note)}` : ''}</p><small class="hint">${esc(r.userName)}${sep()}${esc(fmtDate(r.createdAt))}</small> ${statusText(r.status)}</div>
            <div class="row-actions" style="align-items:start">${
              r.status === 'open'
                ? `<button class="btn btn-sm" data-action="admin-suggest-add" data-id="${esc(r.id)}">${L('Add as a course', 'أضفها دورة')}</button><button class="btn btn-sm btn-ghost" data-action="admin-inbox-resolve" data-type="suggestion" data-id="${esc(r.id)}" data-status="dismissed">${L('Dismiss', 'تجاهل')}</button>`
                : `<button class="btn btn-sm btn-ghost" data-action="admin-inbox-resolve" data-type="suggestion" data-id="${esc(r.id)}" data-status="open">${L('Reopen', 'إعادة فتح')}</button>`
            }</div></div>`
          )
          .join('')
      : emptyState('plus', L('No suggestions', 'لا اقتراحات'), L('Colleagues can suggest courses from their dashboard or the page footer.', 'يستطيع الزملاء اقتراح دورات من لوحتهم أو من أسفل الصفحة.'));
    S.suggestions = suggestions;
    const openRep = reports.filter((r) => r.status === 'open').length;
    const openSug = suggestions.filter((r) => r.status === 'open').length;
    return `<h1>${L('Reports and suggestions', 'البلاغات والاقتراحات')}</h1><p class="lead">${L('What colleagues send about links and suggested courses.', 'ما يرسله الزملاء عن الروابط والدورات المقترحة.')}</p>
      <h2 style="font-size:1.25rem">${L(`Link reports (${fmtNum(openRep)} open)`, `بلاغات الروابط (${fmtNum(openRep)} مفتوح)`)}</h2>${rep}
      <h2 style="font-size:1.25rem;margin-top:26px">${L(`Suggested courses (${fmtNum(openSug)} open)`, `دورات مقترحة (${fmtNum(openSug)} مفتوح)`)}</h2>${sug}`;
  },

  async settings(app) {
    const s = app.catalog.settings;
    const ch = s.monthlyChallenge || {};
    const catOpts = app.cats.map((c) => `<option value="${c.id}" ${ch.category === c.id ? 'selected' : ''}>${esc(catName(c))}</option>`).join('');
    // Each text the members read has an Arabic and an English version, shown by the interface language.
    const pair = (label, nameAr, nameEn, max, { area = false, required = false } = {}) => {
      const field = (name, dir, lab) =>
        area
          ? `<label class="field"><span>${lab}</span><textarea name="${name}" dir="${dir}" maxlength="${max}">${esc(s[name] || '')}</textarea></label>`
          : `<label class="field"><span>${lab}</span><input name="${name}" dir="${dir}" value="${esc(s[name] || '')}" maxlength="${max}" ${required && dir === 'rtl' ? 'required' : ''}></label>`;
      return `<div class="row-2 bi-pair">${field(nameEn, 'ltr', `${label} ${L('(English)', '(بالإنجليزية)')}`)}${field(nameAr, 'rtl', `${label} ${L('(Arabic)', '(بالعربية)')}`)}</div>`;
    };
    return `<h1>${L('Settings', 'الإعدادات')}</h1><p class="lead">${L(
      'The platform name, your details as admin, joining, and the monthly challenge. Texts have an English and an Arabic version; members see the one that matches their interface language.',
      'اسم المنصة، وبياناتك كمسؤول، والانضمام، والتحدي الشهري. لكل نص نسخة إنجليزية وأخرى عربية، ويرى كل عضو النسخة التي تطابق لغة واجهته.'
    )}</p>
      <form data-form="admin-settings">
        <div class="form-error" role="alert"></div>
        <div class="form-card"><h2>${L('Platform identity', 'هوية المنصة')}</h2>
          ${pair(L('Platform name', 'اسم المنصة'), 'platformName', 'platformNameEn', 60, { required: true })}
          ${pair(L('Short description', 'الوصف المختصر'), 'platformTagline', 'platformTaglineEn', 160)}
          ${pair(L('School name', 'اسم المدرسة'), 'schoolName', 'schoolNameEn', 120)}
        </div>
        <div class="form-card"><h2>${L('Training lead', 'مسؤول التدريب')}</h2>
          ${pair(L('Name on the site and certificates', 'الاسم كما يظهر في الموقع والشهادات'), 'ownerName', 'ownerNameEn', 80)}
          <label class="field"><span>${L('Designer name shown on the interface', 'اسم المصمم كما يظهر على الواجهة')}</span><input name="designedBy" value="${esc(designer(s))}" dir="ltr" maxlength="80"><small>${L(
            'Shown on the home page, at the bottom of every page and in the sign-in window.',
            'يظهر في الصفحة الرئيسية وأسفل كل الصفحات ونافذة الدخول.'
          )}</small></label>
          ${pair(L('Your message on the home page', 'كلمة مسؤول التدريب في الصفحة الرئيسية'), 'ownerMessage', 'ownerMessageEn', 1200, { area: true })}
        </div>
        <div class="form-card"><h2>${L('Joining and privacy', 'الانضمام والخصوصية')}</h2>
          <label class="field"><span>${L('Join code', 'رمز الانضمام')}</span><input name="joinCode" value="${esc(s.joinCode || '')}" maxlength="60" autocomplete="off" placeholder="${L('For example: ALT2026', 'مثل: ALT2026')}"><small>${L(
            'Optional. If you set a code, nobody can create an account without it.',
            'اختياري. إن كتبت رمزًا فلن يستطيع أحد إنشاء حساب إلا به.'
          )}</small></label>
          <label class="check"><input type="checkbox" name="requireApproval" ${s.requireApproval ? 'checked' : ''}>${L(
            'Approve new accounts: people who sign up wait for an admin to approve them before they can use the platform',
            'وافق على الحسابات الجديدة: من يسجّل ينتظر موافقة المسؤول قبل أن يستخدم المنصة'
          )}</label>
          <label class="check"><input type="checkbox" name="requireLogin" ${s.requireLogin ? 'checked' : ''}>${L('Members only: ask people to sign in before they can browse courses', 'اجعل المنصة كلها للأعضاء فقط (يطلب الدخول قبل تصفّح الدورات)')}</label>
          <label class="check"><input type="checkbox" name="showLeaderboard" ${s.showLeaderboard ? 'checked' : ''}>${L('Show the leaderboard on the home page', 'اعرض لوحة الشرف في الصفحة الرئيسية')}</label>
          <label class="field" style="margin-top:10px;max-width:280px"><span>${L('Yearly development hours goal per member', 'هدف ساعات التطوير السنوي لكل عضو')}</span><input name="cpdGoalHours" type="number" min="0" max="500" value="${esc(s.cpdGoalHours)}"></label>
        </div>
        <div class="form-card"><h2>${L('Challenge of the month', 'تحدي الشهر')}</h2>
          <div class="row-2 bi-pair">
            <label class="field"><span>${L('Title (English)', 'العنوان (بالإنجليزية)')}</span><input name="chTitleEn" dir="ltr" value="${esc(ch.titleEn || '')}" maxlength="160"></label>
            <label class="field"><span>${L('Title (Arabic)', 'العنوان (بالعربية)')}</span><input name="chTitle" dir="rtl" value="${esc(ch.title || '')}" maxlength="160"></label>
          </div>
          <small class="hint">${L('Leave both titles empty to hide the challenge.', 'اترك العنوانين فارغين لإخفاء التحدي.')}</small>
          <div class="row-2 bi-pair" style="margin-top:10px">
            <label class="field"><span>${L('Description (English)', 'الوصف (بالإنجليزية)')}</span><textarea name="chBodyEn" dir="ltr" maxlength="800">${esc(ch.bodyEn || '')}</textarea></label>
            <label class="field"><span>${L('Description (Arabic)', 'الوصف (بالعربية)')}</span><textarea name="chBody" dir="rtl" maxlength="800">${esc(ch.body || '')}</textarea></label>
          </div>
          <label class="field" style="max-width:360px"><span>${L('Linked field', 'المجال المرتبط')}</span><select name="chCategory"><option value="">${L('No field', 'بلا مجال')}</option>${catOpts}</select></label>
        </div>
        <div class="form-actions" style="justify-content:flex-start"><button class="btn btn-accent" type="submit">${L('Save settings', 'حفظ الإعدادات')}</button></div>
      </form>`;
  },

  async data() {
    return `<h1>${L('Data and reports', 'البيانات والتقارير')}</h1><p class="lead">${L('Download reports for the school leadership, and take a backup regularly.', 'نزّل تقارير لإدارة المدرسة، وخذ نسخة احتياطية بانتظام.')}</p>
      <div class="charts">
        <div class="form-card"><h2>${L('Excel reports', 'تقارير Excel')}</h2><p class="hint">${L('CSV files that open directly in Excel, Arabic included.', 'ملفات CSV تفتح مباشرة في Excel وتدعم العربية.')}</p>
          <div class="chips"><button class="btn btn-sm" data-action="admin-csv-users">${icon('download', 16)}${L('Members and hours', 'تقرير الأعضاء والساعات')}</button><button class="btn btn-sm btn-ghost" data-action="admin-csv-completions">${icon('download', 16)}${L('All completed courses', 'كل الدورات المكتملة')}</button></div>
        </div>
        <div class="form-card"><h2>${L('Backup', 'نسخة احتياطية')}</h2><p class="hint">${L('A JSON file with every course, path, setting and progress record (no passwords).', 'ملف JSON بكل الدورات والمسارات والإعدادات والتقدّم (بدون كلمات المرور).')}</p>
          <div class="chips"><button class="btn btn-sm" data-action="admin-export">${icon('download', 16)}${L('Download a backup', 'نزّل نسخة احتياطية')}</button>
          <label class="btn btn-sm btn-ghost">${icon('upload', 16)}${L('Import courses from a file', 'استورد دورات من ملف')}<input type="file" accept="application/json,.json" data-change="admin-import" hidden></label></div>
          <p class="hint" style="margin-top:10px">${L(
            'Importing adds the courses, paths and settings in the file and updates the ones you already have. It deletes nothing.',
            'الاستيراد يضيف الدورات والمسارات والإعدادات من الملف ويحدّث الموجود منها، ولا يحذف شيئًا.'
          )}</p>
        </div>
      </div>
      <div class="form-card"><h2>${L('Restore the default courses', 'استعادة الدورات الافتراضية')}</h2><p class="hint">${L(
        'If you deleted a course or path from the original list by mistake, bring it back without touching your other changes.',
        'إن حذفت دورة أو مسارًا من القائمة الأصلية بالخطأ، أعِدهما دون أن تتأثر تعديلاتك الأخرى.'
      )}</p>
        <button class="btn btn-sm btn-ghost" data-action="admin-merge-seed">${icon('refresh', 16)}${L('Restore missing courses and paths', 'استعد الدورات والمسارات الناقصة')}</button></div>`;
  },
};

// ───────────── dialogs ─────────────
function courseForm(app, c = {}) {
  const cats = c.cats || [];
  const aud = c.aud || ['teachers'];
  const links = [...(c.links || []), { label: '', url: '' }, { label: '', url: '' }].slice(0, 2);
  const catChecks = GROUPS.map(
    (g) => `<strong style="grid-column:1/-1;font-size:.82rem;color:var(--muted);margin-top:6px">${esc(tx(g, 'name'))}</strong>${app.cats
      .filter((k) => k.group === g.id)
      .map((k) => `<label class="check"><input type="checkbox" name="cats" value="${k.id}" data-multi ${cats.includes(k.id) ? 'checked' : ''}>${esc(catName(k))}</label>`)
      .join('')}`
  ).join('');
  const sel = (name, options, value) =>
    `<select name="${name}">${Object.entries(options).map(([k, v]) => `<option value="${k}" ${String(value) === String(k) ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  const en = L('(English)', '(بالإنجليزية)');
  const ar = L('(Arabic)', '(بالعربية)');
  openModal(
    `<h2>${c.id ? L('Edit course', 'تعديل دورة') : L('Add a course', 'إضافة دورة')}</h2>
    <form data-form="admin-course" data-id="${esc(c.id || '')}">
      <div class="form-error" role="alert"></div>
      <div class="row-2 bi-pair">
        <label class="field"><span>${L('Title', 'العنوان')} ${en}</span><input name="title" value="${esc(c.title || '')}" dir="ltr" maxlength="200"></label>
        <label class="field"><span>${L('Title', 'العنوان')} ${ar}</span><input name="titleAr" value="${esc(c.titleAr || '')}" dir="rtl" maxlength="200"></label>
      </div>
      <label class="field"><span>${L('Course link', 'رابط الدورة')}</span><input name="url" type="url" value="${esc(c.url || '')}" dir="ltr" placeholder="https://" required></label>
      <div class="row-2">
        <label class="field"><span>${L('Provider', 'الجهة المانحة')}</span><input name="provider" value="${esc(c.provider || '')}" maxlength="120" placeholder="University of Cambridge"></label>
        <label class="field"><span>${L('Platform', 'المنصة')}</span><input name="platform" value="${esc(c.platform || '')}" maxlength="120" placeholder="Coursera, FutureLearn, edX…"></label>
      </div>
      <div class="row-2">
        <label class="field"><span>${L('Certificate type', 'نوع الشهادة')}</span>${sel('cert', Object.fromEntries(Object.keys(CERT_TYPES).map((k) => [k, certLabel(k)])), c.cert || 'free')}</label>
        <label class="field"><span>${L('Kind', 'النوع')}</span>${sel('kind', { course: L('Course', 'دورة'), collection: L('Collection of courses', 'مجموعة دورات'), resource: L('Official resource', 'مورد رسمي') }, c.kind || 'course')}</label>
      </div>
      <div class="row-2 bi-pair">
        <label class="field"><span>${L('Certificate note for colleagues', 'توضيح الشهادة للزملاء')} ${en}</span><textarea name="certNoteEn" dir="ltr" maxlength="600" style="min-height:70px" placeholder="Free certificate after passing the final test with 80%.">${esc(c.certNoteEn || '')}</textarea></label>
        <label class="field"><span>${L('Certificate note for colleagues', 'توضيح الشهادة للزملاء')} ${ar}</span><textarea name="certNote" dir="rtl" maxlength="600" style="min-height:70px" placeholder="مثل: شهادة مجانية بعد اجتياز الاختبار النهائي بنسبة 80٪.">${esc(c.certNote || '')}</textarea></label>
      </div>
      <div class="row-2">
        <label class="field"><span>${L('Length in hours', 'المدة بالساعات')}</span><input name="hours" type="number" min="0" max="500" step="0.5" value="${esc(c.hours ?? 2)}"></label>
        <label class="field"><span>${L('Level', 'المستوى')}</span>${sel('level', { 1: levelName(1), 2: levelName(2), 3: levelName(3) }, c.level || 1)}</label>
      </div>
      <div class="row-2">
        <label class="field"><span>${L('Language', 'اللغة')}</span>${sel('lang', { en: langName('en'), ar: langName('ar'), multi: langName('multi') }, c.lang || 'en')}</label>
        <div class="field"><span class="field-label">${L('Suitable for', 'مناسبة لـ')}</span><div class="chips">
          <label class="check"><input type="checkbox" name="aud" value="teachers" data-multi ${aud.includes('teachers') ? 'checked' : ''}>${L('Teachers', 'المعلمين')}</label>
          <label class="check"><input type="checkbox" name="aud" value="admins" data-multi ${aud.includes('admins') ? 'checked' : ''}>${L('Administrators', 'الإداريين')}</label>
        </div></div>
      </div>
      <div class="field"><span class="field-label">${L('Fields', 'المجالات')}</span><div class="check-grid">${catChecks}</div></div>
      <div class="row-2 bi-pair">
        <label class="field"><span>${L('Summary', 'نبذة')} ${en}</span><textarea name="summaryEn" dir="ltr" maxlength="1200">${esc(c.summaryEn || '')}</textarea></label>
        <label class="field"><span>${L('Summary', 'نبذة')} ${ar}</span><textarea name="summary" dir="rtl" maxlength="1200">${esc(c.summary || '')}</textarea></label>
      </div>
      <div class="row-2 bi-pair">
        <label class="field"><span>${L('What will colleagues learn? One point per line', 'ماذا سيتعلّم الزميل؟ سطر لكل نقطة')} ${en}</span><textarea name="outcomesEn" dir="ltr" style="min-height:90px">${esc((c.outcomesEn || []).join('\n'))}</textarea></label>
        <label class="field"><span>${L('What will colleagues learn? One point per line', 'ماذا سيتعلّم الزميل؟ سطر لكل نقطة')} ${ar}</span><textarea name="outcomes" dir="rtl" style="min-height:90px">${esc((c.outcomes || []).join('\n'))}</textarea></label>
      </div>
      <div class="field"><span class="field-label">${L('Extra links (optional)', 'روابط إضافية (اختياري)')}</span>
        ${links
          .map(
            (l, i) =>
              `<div class="row-2" style="margin-bottom:8px"><input class="input" name="linkLabel${i}" value="${esc(l.label)}" placeholder="${L('For example: Arabic version', 'مثل: النسخة العربية')}" aria-label="${L(`Link ${i + 1} label`, `عنوان الرابط ${i + 1}`)}"><input class="input" name="linkUrl${i}" value="${esc(l.url)}" dir="ltr" placeholder="https://" aria-label="${L(`Link ${i + 1}`, `الرابط ${i + 1}`)}"></div>`
          )
          .join('')}
      </div>
      <label class="field"><span>${L('Cover image (optional)', 'صورة الغلاف (اختياري)')}</span><input name="image" type="url" value="${esc(c.image || '')}" dir="ltr" placeholder="https://"><small>${L(
        'Leave empty and the platform uses a cover in the school colours.',
        'اتركه فارغًا لتستخدم المنصة غلافًا ملوّنًا بهوية المدرسة.'
      )}</small></label>
      <div class="chips" style="margin-bottom:12px">
        <label class="check"><input type="checkbox" name="featured" ${c.featured ? 'checked' : ''}>${L('Picked by the training lead', 'من المختارات')}</label>
        <label class="check"><input type="checkbox" name="isNew" ${c.isNew ? 'checked' : ''}>${L('New', 'جديدة')}</label>
        <label class="check"><input type="checkbox" name="cambridge" ${c.cambridge ? 'checked' : ''}>${L('Cambridge', 'كامبريدج')}</label>
        <label class="check"><input type="checkbox" name="hidden" ${c.hidden ? 'checked' : ''}>${L('Hidden from members', 'مخفية عن الأعضاء')}</label>
      </div>
      <input type="hidden" name="verified" value="${esc(c.verified || '')}">
      <label class="check"><input type="checkbox" name="markVerified" ${c.id ? '' : 'checked'}>${L('I checked the link and certificate terms this month', 'راجعتُ الرابط وشروط الشهادة هذا الشهر')}</label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn btn-accent" type="submit">${c.id ? L('Save changes', 'حفظ التعديلات') : L('Add the course', 'أضف الدورة')}</button></div>
    </form>`,
    { wide: true }
  );
}

function pathForm(app, p = {}) {
  S.picked = [...(p.courses || [])];
  const aud = p.aud || ['teachers'];
  const en = L('(English)', '(بالإنجليزية)');
  const ar = L('(Arabic)', '(بالعربية)');
  openModal(
    `<h2>${p.id ? L('Edit path', 'تعديل مسار') : L('New path', 'مسار جديد')}</h2>
    <form data-form="admin-path" data-id="${esc(p.id || '')}">
      <div class="form-error" role="alert"></div>
      <div class="row-2 bi-pair">
        <label class="field"><span>${L('Path name', 'اسم المسار')} ${en}</span><input name="titleEn" dir="ltr" value="${esc(p.titleEn || '')}" maxlength="120"></label>
        <label class="field"><span>${L('Path name', 'اسم المسار')} ${ar}</span><input name="title" dir="rtl" value="${esc(p.title || '')}" maxlength="120"></label>
      </div>
      <div class="row-2 bi-pair">
        <label class="field"><span>${L('Short description', 'وصف قصير')} ${en}</span><textarea name="summaryEn" dir="ltr" maxlength="600" style="min-height:70px">${esc(p.summaryEn || '')}</textarea></label>
        <label class="field"><span>${L('Short description', 'وصف قصير')} ${ar}</span><textarea name="summary" dir="rtl" maxlength="600" style="min-height:70px">${esc(p.summary || '')}</textarea></label>
      </div>
      <div class="row-2">
        <div class="field"><span class="field-label">${L('Suitable for', 'مناسب لـ')}</span><div class="chips">
          <label class="check"><input type="checkbox" name="aud" value="teachers" data-multi ${aud.includes('teachers') ? 'checked' : ''}>${L('Teachers', 'المعلمين')}</label>
          <label class="check"><input type="checkbox" name="aud" value="admins" data-multi ${aud.includes('admins') ? 'checked' : ''}>${L('Administrators', 'الإداريين')}</label>
        </div></div>
        <div class="field"><span class="field-label">${L('Icon and two colours', 'الأيقونة واللونان')}</span><div class="chips" style="align-items:center">
          <select class="input" name="icon" style="max-width:150px" aria-label="${L('Icon', 'الأيقونة')}">${PATH_ICONS.map((i) => `<option value="${i}" ${p.icon === i ? 'selected' : ''}>${i}</option>`).join('')}</select>
          <input type="color" name="c1" value="${esc(p.c1 || '#24008A')}" aria-label="${L('First colour', 'اللون الأول')}"><input type="color" name="c2" value="${esc(p.c2 || '#E5096F')}" aria-label="${L('Second colour', 'اللون الثاني')}">
        </div></div>
      </div>
      <div class="field"><span class="field-label">${L('Courses in the path, in order', 'دورات المسار بالترتيب')}</span>
        <ul class="picked-list" id="picked"></ul>
        <div class="chips"><select class="input" id="pick-select" style="flex:1;min-width:220px" aria-label="${L('Choose a course to add', 'اختر دورة لإضافتها')}">${app.catalog.courses.map((c) => `<option value="${esc(c.id)}">${esc(courseTitle(c))}</option>`).join('')}</select><button class="btn btn-sm btn-ghost" type="button" data-action="path-pick-add">${icon('plus', 16)}${L('Add', 'أضف')}</button></div>
      </div>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn btn-accent" type="submit">${L('Save the path', 'حفظ المسار')}</button></div>
    </form>`,
    { wide: true }
  );
  drawPicked(app);
}

function drawPicked(app) {
  const el = document.getElementById('picked');
  if (!el) return;
  el.innerHTML = S.picked.length
    ? S.picked
        .map(
          (id, i) => `<li><strong>${fmtNum(i + 1)}</strong><span>${esc(courseTitle(app.courseMap.get(id)) || id)}</span>
          <button class="icon-btn" type="button" data-action="path-pick-move" data-i="${i}" data-dir="-1" aria-label="${L('Move up', 'لأعلى')}" ${i === 0 ? 'disabled' : ''}>${icon('up', 16)}</button>
          <button class="icon-btn" type="button" data-action="path-pick-move" data-i="${i}" data-dir="1" aria-label="${L('Move down', 'لأسفل')}" ${i === S.picked.length - 1 ? 'disabled' : ''}>${icon('down', 16)}</button>
          <button class="icon-btn" type="button" data-action="path-pick-remove" data-i="${i}" aria-label="${L('Remove', 'إزالة')}">${icon('x', 16)}</button></li>`
        )
        .join('')
    : `<li><span class="hint">${L('No courses added yet.', 'لم تضف دورات بعد.')}</span></li>`;
}

function annForm(a = {}) {
  const opt = (v, label) => `<option value="${v}" ${a.kind === v ? 'selected' : ''}>${label}</option>`;
  openModal(`<h2>${a.id ? L('Edit announcement', 'تعديل إعلان') : L('New announcement', 'إعلان جديد')}</h2>
    <form data-form="admin-ann" data-id="${esc(a.id || '')}">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Title', 'العنوان')}</span><input name="title" value="${esc(a.title || '')}" dir="auto" maxlength="160" required></label>
      <label class="field"><span>${L('Text', 'النص')}</span><textarea name="body" dir="auto" maxlength="1500">${esc(a.body || '')}</textarea></label>
      <div class="row-2">
        <label class="field"><span>${L('Type', 'النوع')}</span><select name="kind">${opt('info', L('Information', 'معلومة'))}${opt('event', L('Event or workshop', 'فعالية أو ورشة'))}${opt('urgent', L('Important and urgent', 'مهم وعاجل'))}</select></label>
        <label class="field"><span>${L('Show until (optional)', 'يظهر حتى (اختياري)')}</span><input type="date" name="expires" value="${esc(a.expires || '')}"></label>
      </div>
      <label class="field"><span>${L('Link (optional)', 'رابط (اختياري)')}</span><input type="url" name="link" value="${esc(a.link || '')}" dir="ltr" placeholder="https://"></label>
      <label class="check"><input type="checkbox" name="pinned" ${a.pinned ? 'checked' : ''}>${L('Pin it above other announcements', 'ثبّته أعلى الإعلانات')}</label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn btn-accent" type="submit">${L('Publish the announcement', 'نشر الإعلان')}</button></div>
    </form>`);
}

async function userView(app, id) {
  const { user, progress } = await app.call('admin.users.get', { id });
  const st = computeStats(progress, app.courseMap, app.catalog.paths);
  const STATUS = { saved: L('In plan', 'في الخطة'), in_progress: L('Learning', 'يتعلّمها'), completed: L('Completed', 'أكملها') };
  const rows = progress
    .slice()
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .map((p) => {
      const c = app.courseMap.get(p.courseId);
      return `<tr><td>${esc(courseTitle(c) || p.courseId)}</td><td>${esc(STATUS[p.status] || '')}</td><td><small>${esc(fmtDate(p.completedAt || p.updatedAt))}</small></td><td>${
        p.certUrl ? `<a href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${p.certVerified ? L('Checked', 'موثّقة') : L('Attached', 'مرفقة')}</a>` : ''
      }</td></tr>${p.reflection ? `<tr><td colspan="4"><small class="hint" style="white-space:pre-line">${esc(p.reflection)}</small></td></tr>` : ''}`;
    })
    .join('');
  openModal(
    `<div class="cell-main" style="display:flex;gap:12px;align-items:center;margin-bottom:12px">${avatar(user.name, 52)}<div><h2 style="margin:0">${esc(user.name)}</h2><small class="hint en" dir="ltr">${esc(user.email)}</small></div></div>
    <div class="stat-tiles"><div class="stat"><div class="stat-label">${L('Points', 'النقاط')}</div><div class="stat-value">${fmtNum(st.points)}</div><div class="stat-note">${esc(userLevelName(st.level))}</div></div><div class="stat"><div class="stat-label">${L('Completed', 'مكتملة')}</div><div class="stat-value">${fmtNum(st.completed)}</div></div><div class="stat"><div class="stat-label">${L('Hours this year', 'ساعات العام')}</div><div class="stat-value">${fmtNum(st.hoursThisYear)}</div></div><div class="stat"><div class="stat-label">${L('Certificates', 'شهادات')}</div><div class="stat-value">${fmtNum(st.certs)}</div></div></div>
    ${
      rows
        ? `<div class="table-wrap"><table class="data"><thead><tr><th>${L('Course', 'الدورة')}</th><th>${L('Status', 'الحالة')}</th><th>${L('Date', 'التاريخ')}</th><th>${L('Certificate', 'الشهادة')}</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : emptyState('book', L('Not started yet', 'لم يبدأ بعد'), L('They have not saved or started any course yet.', 'لم يحفظ أو يبدأ أي دورة حتى الآن.'))
    }`,
    { wide: true }
  );
}

function userEdit(app, u) {
  openModal(`<h2>${L(`Edit ${esc(u.name)}`, `تعديل ${esc(u.name)}`)}</h2>
    <form data-form="admin-user" data-id="${esc(u.id)}">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Name', 'الاسم')}</span><input name="name" value="${esc(u.name)}" required maxlength="80"></label>
      <div class="row-2">
        <label class="field"><span>${L('Role', 'الدور')}</span><select name="track">${trackOptions(u.track)}</select></label>
        <label class="field"><span>${L('Access', 'الصلاحية')}</span><select name="role"><option value="member" ${u.role !== 'admin' ? 'selected' : ''}>${L('Member', 'عضو')}</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>${L('Admin (sees the admin panel)', 'مسؤول (يرى لوحة الإدارة)')}</option></select></label>
      </div>
      <label class="field"><span>${L('Job title', 'المسمى الوظيفي')}</span><input name="jobTitle" value="${esc(u.jobTitle || '')}" maxlength="80"></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn" type="submit">${L('Save', 'حفظ')}</button></div>
    </form>`);
}

function inviteModal(app) {
  const s = app.catalog.settings;
  const link = `${location.origin}${location.pathname}`;
  // The invitation carries both languages, so it reads well in any staff group.
  const nameEn = s.platformNameEn || s.platformName;
  const schoolEn = s.schoolNameEn || s.schoolName;
  const en = `Join ${nameEn}, the professional development platform of ${schoolEn}: free courses from Cambridge, the British Council and leading universities, with recognised certificates.`;
  const ar = `انضم إلى منصة ${s.platformName} للتطوير المهني في ${s.schoolName}: دورات مجانية من كامبريدج والمجلس الثقافي البريطاني وأعرق الجامعات بشهادات معتمدة.`;
  const code = s.joinCode ? `\n${L('Join code', 'رمز الانضمام')}: ${s.joinCode}` : '';
  const text = `${isAr() ? `${ar}\n${en}` : `${en}\n${ar}`}\n${link}${code}`;
  openModal(`<h2>${L('Invite colleagues', 'دعوة الزملاء')}</h2>
    <p class="sub">${L('Send this message in the staff group or by email.', 'أرسل هذه الرسالة في مجموعة المعلمين أو بالبريد.')}</p>
    ${
      app.store.mode === 'local'
        ? `<p class="form-error show">${icon('alert', 18)}<span>${L(
            'This is the preview copy: accounts are kept in your browser only. Run the platform on the server before inviting colleagues.',
            'أنت في نسخة المعاينة: الحسابات محفوظة في متصفحك فقط. شغّل المنصة على الخادم قبل دعوة الزملاء.'
          )}</span></p>`
        : ''
    }
    <label class="field"><span>${L('Invitation text', 'نص الدعوة')}</span><textarea id="invite-text" readonly dir="auto" style="min-height:160px">${esc(text)}</textarea></label>
    ${
      s.requireApproval
        ? `<p class="hint">${L(
            'Anyone with the link can sign up, but nobody gets in until you approve them in <a href="#/admin/users" data-action="modal-close-go">Users</a>.',
            'يستطيع أي شخص لديه الرابط التسجيل، لكن لا يدخل أحد حتى توافق عليه في <a href="#/admin/users" data-action="modal-close-go">المستخدمون</a>.'
          )}</p>`
        : s.joinCode
        ? ''
        : `<p class="hint">${L(
            'Anyone with the link can sign up. To limit it to school staff, set a <a href="#/admin/settings" data-action="modal-close-go">join code</a>.',
            'التسجيل مفتوح لأي شخص لديه الرابط. لتقصره على منسوبي المدرسة ضع <a href="#/admin/settings" data-action="modal-close-go">رمز انضمام</a>.'
          )}</p>`
    }
    <div class="form-actions"><button class="btn" data-action="copy-invite">${icon('copy', 16)}${L('Copy the text', 'انسخ النص')}</button></div>`);
}

function rowFilter() {
  const q = (document.querySelector('[data-input="admin-filter-rows"]')?.value || '').trim().toLowerCase();
  const track = document.querySelector('[data-change="admin-filter-track"]')?.value || '';
  const cat = document.querySelector('[data-change="admin-filter-cat"]')?.value || '';
  document.querySelectorAll('#rows tbody tr').forEach((tr) => {
    const okQ = !q || (tr.dataset.search || '').includes(q);
    const okT = !track || tr.dataset.track === track;
    const okC = !cat || (tr.dataset.cats || '').split(' ').includes(cat);
    tr.hidden = !(okQ && okT && okC);
  });
}

async function refreshCatalog(app) {
  await app.reloadCatalog();
  app.rerender();
}

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const today = () => new Date().toISOString().slice(0, 10);

// ───────────── actions, forms, changes ─────────────
export const actions = {
  'admin-invite': (app) => inviteModal(app),
  'copy-invite': async () => {
    const el = document.getElementById('invite-text');
    try {
      await navigator.clipboard.writeText(el.value);
    } catch {
      el.select();
      document.execCommand('copy');
    }
    toast(L('Invitation text copied', 'نسخنا نص الدعوة'));
  },
  'admin-user-view': (app, el) => userView(app, el.dataset.id),
  'admin-user-edit': (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (u) userEdit(app, u);
  },
  'admin-user-reset': (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (!u) return;
    openModal(`<h2>${L('New password', 'كلمة مرور جديدة')}</h2><p class="sub">${L(
      `For ${esc(u.name)}. Send it to them and ask them to change it from their profile.`,
      `لـ ${esc(u.name)}. أرسلها له، واطلب منه تغييرها من ملفه الشخصي.`
    )}</p>
      <form data-form="admin-reset" data-id="${esc(u.id)}"><div class="form-error" role="alert"></div>
      <label class="field"><span>${L('New password', 'كلمة المرور الجديدة')}</span><input name="password" minlength="8" required value="${esc(suggestPassword())}" dir="ltr" autocomplete="off"></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn" type="submit">${L('Save the password', 'احفظ كلمة المرور')}</button></div></form>`);
  },
  'admin-user-approve': async (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (!u) return;
    el.disabled = true;
    await app.call('admin.users.approve', { id: u.id });
    toast(L(`${u.name} can now use the platform`, `يستطيع ${u.name} الآن استخدام المنصة`));
    await refreshCatalog(app);
  },
  'admin-user-decline': async (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (!u) return;
    const ok = await askConfirm(
      L(`Decline ${u.name}?`, `رفض ${u.name}؟`),
      L('Their account is deleted. If they are from the school, they can sign up again.', 'يُحذف الحساب. إن كان من منسوبي المدرسة فيستطيع التسجيل من جديد.'),
      L('Decline', 'رفض')
    );
    if (!ok) return;
    await app.call('admin.users.delete', { id: u.id });
    toast(L('Account declined and deleted', 'رفضنا الحساب وحذفناه'));
    await refreshCatalog(app);
  },
  'admin-user-del': async (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (!u) return;
    const ok = await askConfirm(L(`Delete ${u.name}’s account?`, `حذف حساب ${u.name}؟`), L('Their account and all their progress are deleted for good.', 'يُحذف الحساب وكل تقدّمه نهائيًا.'));
    if (!ok) return;
    await app.call('admin.users.delete', { id: u.id });
    toast(L('Account deleted', 'حذفنا الحساب'));
    app.rerender();
  },
  'admin-course-new': (app) => courseForm(app),
  'admin-course-edit': (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (c) courseForm(app, c);
  },
  'admin-course-hide': async (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (!c) return;
    await app.call('admin.courses.save', { course: { ...c, hidden: !c.hidden } });
    toast(c.hidden ? L('The course is visible to members again', 'أظهرنا الدورة للأعضاء') : L('The course is hidden from members', 'أخفينا الدورة عن الأعضاء'));
    await refreshCatalog(app);
  },
  'admin-course-del': async (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (!c) return;
    const ok = await askConfirm(
      L(`Delete “${courseTitle(c)}”?`, `حذف «${courseTitle(c)}»؟`),
      L('It is also removed from paths. You can hide it instead of deleting it.', 'ستُزال من المسارات أيضًا. يمكنك إخفاؤها بدلًا من حذفها.')
    );
    if (!ok) return;
    await app.call('admin.courses.delete', { id: c.id });
    toast(L('Course deleted', 'حذفنا الدورة'));
    await refreshCatalog(app);
  },
  'admin-path-new': (app) => pathForm(app),
  'admin-path-edit': (app, el) => {
    const p = app.pathMap.get(el.dataset.id);
    if (p) pathForm(app, p);
  },
  'admin-path-del': async (app, el) => {
    const p = app.pathMap.get(el.dataset.id);
    if (!p) return;
    const ok = await askConfirm(L(`Delete the “${pathTitle(p)}” path?`, `حذف مسار «${pathTitle(p)}»؟`), L('Its courses are not deleted.', 'لن تُحذف دوراته.'));
    if (!ok) return;
    await app.call('admin.paths.delete', { id: p.id });
    toast(L('Path deleted', 'حذفنا المسار'));
    await refreshCatalog(app);
  },
  'path-pick-add': (app) => {
    const id = document.getElementById('pick-select')?.value;
    if (id && !S.picked.includes(id)) S.picked.push(id);
    drawPicked(app);
  },
  'path-pick-move': (app, el) => {
    const i = Number(el.dataset.i);
    const j = i + Number(el.dataset.dir);
    if (j < 0 || j >= S.picked.length) return;
    [S.picked[i], S.picked[j]] = [S.picked[j], S.picked[i]];
    drawPicked(app);
  },
  'path-pick-remove': (app, el) => {
    S.picked.splice(Number(el.dataset.i), 1);
    drawPicked(app);
  },
  'admin-assign-del': async (app, el) => {
    if (!(await askConfirm(L('Delete this assignment?', 'حذف هذا التكليف؟')))) return;
    await app.call('admin.assignments.delete', { id: el.dataset.id });
    toast(L('Assignment deleted', 'حذفنا التكليف'));
    app.rerender();
  },
  'admin-cert-verify': async (app, el) => {
    await app.call('admin.progress.verify', { userId: el.dataset.user, courseId: el.dataset.course, verified: el.dataset.verified === '1' });
    toast(el.dataset.verified === '1' ? L('Certificate checked', 'وثّقنا الشهادة') : L('Check removed', 'ألغينا التوثيق'));
    if (el.dataset.user === app.user.id) await app.reloadMe();
    app.rerender();
  },
  'admin-ann-new': () => annForm(),
  'admin-ann-edit': (app, el) => {
    const a = S.announcements.find((x) => x.id === el.dataset.id);
    if (a) annForm(a);
  },
  'admin-ann-del': async (app, el) => {
    if (!(await askConfirm(L('Delete this announcement?', 'حذف هذا الإعلان؟')))) return;
    await app.call('admin.announcements.delete', { id: el.dataset.id });
    toast(L('Announcement deleted', 'حذفنا الإعلان'));
    await refreshCatalog(app);
  },
  'admin-inbox-resolve': async (app, el) => {
    await app.call('admin.inbox.resolve', { type: el.dataset.type, id: el.dataset.id, status: el.dataset.status });
    app.rerender();
  },
  'admin-suggest-add': (app, el) => {
    const s = (S.suggestions || []).find((x) => x.id === el.dataset.id);
    if (!s) return;
    S.fromSuggestion = s.id;
    courseForm(app, { title: s.title, url: s.url, provider: s.provider, summary: s.note, cats: [], aud: ['teachers'] });
  },
  'admin-export': async (app) => {
    const data = await app.call('admin.export');
    downloadFile(`irtiqa-backup-${today()}.json`, JSON.stringify(data, null, 2));
    toast(L('Backup downloaded', 'نزّلنا النسخة الاحتياطية'));
  },
  'admin-csv-users': async (app) => {
    const { users } = await app.call('admin.users.list');
    const rows = [
      [
        L('Name', 'الاسم'), L('Email', 'البريد'), L('Role', 'الدور'), L('Subject', 'المادة'), L('Job title', 'المسمى'), L('Courses completed', 'دورات مكتملة'), L('Total hours', 'إجمالي الساعات'),
        L('Hours this year', 'ساعات هذا العام'), L('Certificates', 'شهادات'), L('Checked certificates', 'شهادات موثّقة'), L('Points', 'النقاط'), L('Level', 'المستوى'), L('Last seen', 'آخر دخول'),
      ],
    ];
    for (const u of users.filter((x) => x.status !== 'pending')) {
      const st = u.stats;
      rows.push([u.name, u.email, trackName(u.track), u.subject ? catLabel(app, u.subject) : '', u.jobTitle || '', st.completed, st.hours, st.hoursThisYear, st.certs, st.verified, st.points, userLevelName(st.level), (u.lastSeen || '').slice(0, 10)]);
    }
    downloadFile(`irtiqa-members-${today()}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
  },
  'admin-csv-completions': async (app) => {
    const data = await app.call('admin.export');
    const names = new Map(data.users.map((u) => [u.id, u]));
    const rows = [[L('Name', 'الاسم'), L('Email', 'البريد'), L('Course', 'الدورة'), L('Provider', 'الجهة المانحة'), L('Hours', 'الساعات'), L('Completed on', 'تاريخ الإتمام'), L('Certificate link', 'رابط الشهادة'), L('Checked', 'موثّقة'), L('Reflection', 'التأمل')]];
    for (const p of data.progress.filter((x) => x.status === 'completed')) {
      const c = app.courseMap.get(p.courseId) || {};
      const u = names.get(p.userId) || {};
      rows.push([u.name || '', u.email || '', courseTitle(c) || p.courseId, c.provider || '', c.hours || '', (p.completedAt || '').slice(0, 10), p.certUrl || '', p.certVerified ? L('Yes', 'نعم') : L('No', 'لا'), p.reflection || '']);
    }
    downloadFile(`irtiqa-completions-${today()}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
  },
  'admin-merge-seed': async (app) => {
    const { added } = await app.call('admin.mergeSeed');
    toast(added ? L(`Restored ${fmtNum(added)} items`, `استعدنا ${fmtNum(added)} عنصرًا`) : L('Nothing is missing; the original list is complete', 'لا شيء ناقص، القائمة الأصلية كاملة'));
    await refreshCatalog(app);
  },
};

function suggestPassword() {
  const words = ['Learn', 'Grow', 'Teach', 'Bright', 'Star', 'Rise'];
  const w = words[Math.floor(Math.random() * words.length)];
  return `${w}-${Math.floor(1000 + Math.random() * 9000)}-${Math.random().toString(36).slice(2, 5)}`;
}

export const forms = {
  'admin-course': async (app, d, form) => {
    const id = form.dataset.id;
    const links = [0, 1].map((i) => ({ label: d[`linkLabel${i}`], url: d[`linkUrl${i}`] })).filter((l) => l.label && l.url);
    const course = {
      ...(id ? app.courseMap.get(id) : {}),
      id: id || undefined,
      title: d.title,
      titleAr: d.titleAr,
      url: d.url,
      provider: d.provider,
      platform: d.platform,
      cert: d.cert,
      kind: d.kind,
      certNote: d.certNote,
      certNoteEn: d.certNoteEn,
      hours: Number(d.hours),
      level: Number(d.level),
      lang: d.lang,
      aud: d.aud || [],
      cats: d.cats || [],
      summary: d.summary,
      summaryEn: d.summaryEn,
      outcomes: lines(d.outcomes),
      outcomesEn: lines(d.outcomesEn),
      links,
      image: d.image,
      featured: d.featured,
      isNew: d.isNew,
      cambridge: d.cambridge,
      hidden: d.hidden,
      verified: d.markVerified ? new Date().toISOString().slice(0, 7) : d.verified,
    };
    await app.call('admin.courses.save', { course });
    if (S.fromSuggestion && !id) {
      await app.call('admin.inbox.resolve', { type: 'suggestion', id: S.fromSuggestion, status: 'done' });
      S.fromSuggestion = null;
    }
    closeModal();
    toast(id ? L('Changes saved', 'حفظنا التعديلات') : L('Course added', 'أضفنا الدورة'));
    await refreshCatalog(app);
  },
  'admin-path': async (app, d, form) => {
    const id = form.dataset.id;
    await app.call('admin.paths.save', {
      path: { id: id || undefined, title: d.title, titleEn: d.titleEn, summary: d.summary, summaryEn: d.summaryEn, aud: d.aud || [], icon: d.icon, c1: d.c1, c2: d.c2, courses: S.picked },
    });
    closeModal();
    toast(L('Path saved', 'حفظنا المسار'));
    await refreshCatalog(app);
  },
  'admin-user': async (app, d, form) => {
    await app.call('admin.users.update', { id: form.dataset.id, name: d.name, track: d.track, role: d.role, jobTitle: d.jobTitle });
    closeModal();
    toast(L('Changes saved', 'حفظنا التعديلات'));
    if (form.dataset.id === app.user.id) await app.reloadMe();
    app.rerender();
  },
  'admin-reset': async (app, d, form) => {
    await app.call('admin.users.resetPassword', { id: form.dataset.id, password: d.password });
    closeModal();
    toast(L('Password changed', 'غيّرنا كلمة المرور'));
  },
  'admin-assign': async (app, d, form) => {
    const target = { type: d.targetType, value: d.targetType === 'all' ? '' : d.targetValue };
    await app.call('admin.assignments.save', { assignment: { courseId: d.kind === 'course' ? d.courseId : '', pathId: d.kind === 'path' ? d.pathId : '', target, due: d.due, note: d.note } });
    form.reset();
    toast(L('Assignment sent', 'أرسلنا التكليف'));
    await app.reloadMe();
    app.rerender();
  },
  'admin-ann': async (app, d, form) => {
    await app.call('admin.announcements.save', { announcement: { id: form.dataset.id || undefined, ...d } });
    closeModal();
    toast(L('Announcement published', 'نشرنا الإعلان'));
    await refreshCatalog(app);
  },
  'admin-settings': async (app, d) => {
    await app.call('admin.settings.save', {
      settings: {
        platformName: d.platformName,
        platformNameEn: d.platformNameEn,
        platformTagline: d.platformTagline,
        platformTaglineEn: d.platformTaglineEn,
        schoolName: d.schoolName,
        schoolNameEn: d.schoolNameEn,
        ownerName: d.ownerName,
        ownerNameEn: d.ownerNameEn,
        ownerMessage: d.ownerMessage,
        ownerMessageEn: d.ownerMessageEn,
        designedBy: d.designedBy,
        joinCode: d.joinCode,
        requireLogin: d.requireLogin,
        requireApproval: d.requireApproval,
        showLeaderboard: d.showLeaderboard,
        cpdGoalHours: Number(d.cpdGoalHours),
        monthlyChallenge: { title: d.chTitle, titleEn: d.chTitleEn, body: d.chBody, bodyEn: d.chBodyEn, category: d.chCategory },
      },
    });
    toast(L('Settings saved', 'حفظنا الإعدادات'));
    await refreshCatalog(app);
  },
};

export const changes = {
  'admin-filter-rows': () => rowFilter(),
  'admin-filter-track': () => rowFilter(),
  'admin-filter-cat': () => rowFilter(),
  'assign-kind': (_app, el) => {
    const box = document.getElementById('assign-item');
    const isCourse = el.value === 'course';
    box.querySelector('span').textContent = isCourse ? L('Course', 'الدورة') : L('Path', 'المسار');
    const [pathSel, courseSel] = box.querySelectorAll('select');
    pathSel.hidden = pathSel.disabled = isCourse;
    courseSel.hidden = courseSel.disabled = !isCourse;
  },
  'assign-target': (app, el) => {
    const box = document.getElementById('assign-target-value');
    const sel = box.querySelector('select');
    const t = el.value;
    box.hidden = t === 'all';
    if (t === 'track') sel.innerHTML = trackOptions();
    if (t === 'subject') sel.innerHTML = app.cats.filter((c) => c.group === 'subjects').map((c) => `<option value="${c.id}">${esc(catName(c))}</option>`).join('');
    if (t === 'user') sel.innerHTML = S.users.map((u) => `<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('');
  },
  'admin-import': async (app, el) => {
    const file = el.files?.[0];
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      el.value = '';
      throw new Error(L('The file is not valid JSON.', 'الملف ليس JSON صالحًا.'));
    }
    const ok = await askConfirm(
      L('Import from this file?', 'استيراد من هذا الملف؟'),
      L('Courses, paths and settings in the file are added or updated. Nothing is deleted.', 'تُضاف الدورات والمسارات والإعدادات من الملف أو تُحدَّث، ولا يُحذف شيء.'),
      L('Import', 'استيراد'),
      false
    );
    if (!ok) {
      el.value = '';
      return;
    }
    const { added, updated } = await app.call('admin.import', { data });
    toast(L(`Added ${fmtNum(added)}, updated ${fmtNum(updated)}`, `أضفنا ${fmtNum(added)} وحدّثنا ${fmtNum(updated)}`));
    el.value = '';
    await refreshCatalog(app);
  },
};
