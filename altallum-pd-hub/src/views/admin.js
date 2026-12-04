// Admin panel: overview with charts, users, courses, paths, assignments, certificates,
// announcements, inbox, settings and data tools. Everything here calls admin.* methods in the core.
import { CERT_TYPES, TRACKS, computeStats } from '../../shared/core.js';
import { GROUPS } from '../../shared/seed.js';
import {
  esc, icon, avatar, certPill, cover, fmtHours, fmtNum, fmtDate, fmtMonth, nCourses, emptyState, toast, designer,
  openModal, closeModal, downloadFile, toCsv, safeHref, LEVEL_NAMES, LANG_NAMES,
} from '../ui.js';
import { courseTitle } from './components.js';

const TABS = [
  ['overview', 'نظرة عامة', 'dashboard'],
  ['users', 'المستخدمون', 'users'],
  ['courses', 'الدورات', 'book'],
  ['paths', 'المسارات', 'route'],
  ['assignments', 'التكليفات', 'flag'],
  ['certs', 'الشهادات', 'award'],
  ['announcements', 'الإعلانات', 'megaphone'],
  ['inbox', 'البلاغات والاقتراحات', 'inbox'],
  ['settings', 'الإعدادات', 'sliders'],
  ['data', 'البيانات والتقارير', 'download'],
];

const PATH_ICONS = ['route', 'compass', 'spark', 'laptop', 'shield', 'hands', 'aa', 'code', 'kanban', 'bulb', 'check', 'globe', 'flask', 'sigma', 'palette', 'blocks', 'chat', 'grid', 'trophy', 'star'];

// Lists loaded by the current panel, reused by its dialogs.
const S = { users: [], courses: [], paths: [], announcements: [], picked: [] };

export async function render(app, route) {
  const tab = TABS.some(([k]) => k === route.params[0]) ? route.params[0] : 'overview';
  const ov = await app.call('admin.overview');
  const badge = { inbox: ov.openReports + ov.openSuggestions, certs: ov.totals.pendingCerts };
  const body = await PANELS[tab](app, ov, route);
  return `<div class="wrap admin">
    <nav class="admin-nav" aria-label="أقسام الإدارة">
      ${TABS.map(([k, label, ic]) => `<a href="#/admin/${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(ic, 18)}<span>${label}</span>${badge[k] ? `<span class="count">${fmtNum(badge[k])}</span>` : ''}</a>`).join('')}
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

function columnChart(points, { label }) {
  const W = 440;
  const H = 220;
  const top = 24;
  const bottom = 30;
  const side = 36;
  const n = points.length;
  const max = Math.max(0, ...points.map((p) => p.value));
  if (max === 0) return `<div class="chart-empty">لا إتمامات بعد في هذه الفترة. ستظهر هنا عندما يسجّل الزملاء إنجازاتهم.</div>`;
  const step = niceStep(max / 4);
  const yMax = step * 4;
  const base = H - bottom;
  const plotH = base - top;
  const plotW = W - side - 8;
  const band = plotW / n;
  const bw = Math.min(24, band * 0.55);
  const y = (v) => base - (v / yMax) * plotH;
  const maxIdx = points.findIndex((p) => p.value === max);
  const grid = [0, 1, 2, 3, 4]
    .map((i) => {
      const v = step * i;
      return `<line x1="8" x2="${W - side}" y1="${y(v)}" y2="${y(v)}"/><text x="${W - side + 8}" y="${y(v) + 4}" text-anchor="start">${fmtNum(v)}</text>`;
    })
    .join('');
  const cols = points
    .map((p, i) => {
      const cx = W - side - band * (i + 0.5); // right to left: oldest month on the right
      const x0 = cx - bw / 2;
      const x1 = cx + bw / 2;
      const yt = y(p.value);
      const h = base - yt;
      const r = Math.min(4, h);
      const d = p.value > 0 ? `M${x0},${base} V${yt + r} Q${x0},${yt} ${x0 + r},${yt} H${x1 - r} Q${x1},${yt} ${x1},${yt + r} V${base} Z` : '';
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
  if (!rows.length) return `<div class="chart-empty">لا بيانات بعد.</div>`;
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
  return `<details class="chart-table"><summary>اعرض كجدول</summary><table class="data"><tbody>${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="num">${fmtNum(b)}</td></tr>`).join('')}</tbody></table></details>`;
}

// ───────────── panels ─────────────
const PANELS = {
  async overview(app, ov) {
    const t = ov.totals;
    const s = app.catalog.settings;
    const months = ov.months.map((m) => {
      const [yy, mm] = m.key.split('-').map(Number);
      let title = m.key;
      try {
        title = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' }).format(new Date(yy, mm - 1, 1));
      } catch {
        /* keep the key */
      }
      return { label: fmtMonth(m.key), title, value: m.count };
    });
    const cats = Object.entries(ov.byCategory)
      .map(([k, v]) => ({ label: app.catMap.get(k)?.name || k, value: v }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
    const setup =
      ov.users < 3
        ? `<div class="form-card"><h2>ابدأ من هنا</h2><ol class="prose" style="padding-inline-start:20px;margin:0">
            <li><a href="#/admin/settings">اكتب اسمك ورسالتك</a> كما تريد أن تظهر للزملاء، وحدّد هدف الساعات السنوي.</li>
            <li>ضع <a href="#/admin/settings">رمز انضمام</a> حتى لا يسجّل في المنصة إلا منسوبو المدرسة.</li>
            <li><button class="link-btn" data-action="admin-invite">شارك رابط المنصة</button> مع المعلمين والإداريين.</li>
            <li><a href="#/admin/assignments">كلّف الفريق بمسار</a>، مثل «المعلم الجديد في مدرسة كامبريدج».</li>
          </ol></div>`
        : '';
    const track = Object.entries(TRACKS).map(([k, v]) => `<li style="justify-content:space-between"><span>${esc(v)}</span><strong>${fmtNum(ov.byTrack[k] || 0)}</strong></li>`).join('');
    return `<h1>نظرة عامة</h1><p class="lead">متابعة التطوير المهني في ${esc(s.schoolName)}.</p>
      ${setup}
      <div class="stat-tiles">
        <div class="stat hero-stat"><div class="stat-label">ساعات تطوير مهني أنجزها الفريق</div><div class="stat-value">${fmtNum(t.hours)}</div><div class="stat-note">من ${nCourses(t.completed)} مكتملة</div></div>
        <div class="stat"><div class="stat-label">الأعضاء</div><div class="stat-value">${fmtNum(ov.users)}</div><div class="stat-note">${fmtNum(ov.active30)} نشطون خلال 30 يومًا</div></div>
        <div class="stat"><div class="stat-label">قيد التعلّم الآن</div><div class="stat-value">${fmtNum(t.inProgress)}</div><div class="stat-note">${fmtNum(t.saved)} دورة في خطط الزملاء</div></div>
        <div class="stat"><div class="stat-label">شهادات مرفوعة</div><div class="stat-value">${fmtNum(t.certs)}</div><div class="stat-note">${t.pendingCerts ? `<a href="#/admin/certs">${fmtNum(t.pendingCerts)} بانتظار تحققك</a>` : 'لا شيء بانتظار التحقق'}</div></div>
        <div class="stat"><div class="stat-label">بلاغات واقتراحات</div><div class="stat-value">${fmtNum(ov.openReports + ov.openSuggestions)}</div><div class="stat-note"><a href="#/admin/inbox">افتح الصندوق</a></div></div>
      </div>
      <div class="charts">
        <div class="chart-card"><h3>الدورات المكتملة شهريًا</h3><p class="sub">آخر 6 أشهر</p>${columnChart(months, { label: 'الدورات المكتملة شهريًا' })}</div>
        <div class="chart-card"><h3>المجالات الأكثر إتمامًا</h3><p class="sub">عدد الإتمامات في كل مجال</p>${hbarChart(cats)}</div>
      </div>
      <div class="charts">
        <div class="chart-card"><h3>الدورات الأكثر إقبالًا</h3><p class="sub">بدأها أو أكملها الزملاء</p>
          ${
            ov.topCourses.length
              ? `<table class="data"><thead><tr><th>الدورة</th><th>بدأها</th><th>أكملها</th><th>في الخطط</th></tr></thead><tbody>${ov.topCourses
                  .map((r) => `<tr><td><a href="#/course/${esc(r.courseId)}">${esc(courseTitle(app.courseMap.get(r.courseId)) || r.courseId)}</a></td><td class="num">${fmtNum(r.started)}</td><td class="num">${fmtNum(r.completed)}</td><td class="num">${fmtNum(r.saved)}</td></tr>`)
                  .join('')}</tbody></table>`
              : '<div class="chart-empty">لم يبدأ أحد دورة بعد.</div>'
          }
        </div>
        <div class="chart-card"><h3>آخر الإنجازات</h3><p class="sub">أحدث الدورات المكتملة</p>
          ${
            ov.recent.length
              ? `<ul class="leader-list">${ov.recent
                  .map((r) => `<li style="grid-template-columns:auto 1fr auto">${avatar(r.userName, 34)}<span><strong>${esc(r.userName)}</strong><small>${esc(courseTitle(app.courseMap.get(r.courseId)) || '')}</small></span><small class="hint">${esc(fmtDate(r.completedAt))}</small></li>`)
                  .join('')}</ul>`
              : '<div class="chart-empty">لا إنجازات بعد.</div>'
          }
          <h3 style="margin-top:20px">الأعضاء حسب الدور</h3>
          <ul class="picked-list" style="margin-top:8px">${track}</ul>
        </div>
      </div>`;
  },

  async users(app) {
    const { users } = await app.call('admin.users.list');
    S.users = users;
    const rows = users
      .map((u) => {
        const st = u.stats;
        const sub = app.catMap.get(u.subject)?.name || '';
        return `<tr data-search="${esc(`${u.name} ${u.email} ${sub} ${u.jobTitle || ''}`.toLowerCase())}" data-track="${esc(u.track || '')}">
          <td><div class="cell-main">${avatar(u.name, 36)}<span><strong>${esc(u.name)}</strong><small class="en" dir="ltr">${esc(u.email)}</small></span></div></td>
          <td>${esc(TRACKS[u.track] || '')}${sub ? `<br><small class="hint">${esc(sub)}</small>` : ''}</td>
          <td>${u.role === 'admin' ? '<span class="pill tag-status">مسؤول</span>' : '<span class="pill cert-none">عضو</span>'}</td>
          <td class="num">${fmtNum(st.points)}<br><small class="hint">${esc(st.level.name)}</small></td>
          <td class="num">${fmtNum(st.completed)}</td>
          <td class="num">${fmtNum(st.hoursThisYear)}</td>
          <td><small>${u.lastSeen ? esc(fmtDate(u.lastSeen)) : ''}</small></td>
          <td><div class="row-actions">
            <button class="icon-btn" data-action="admin-user-view" data-id="${esc(u.id)}" aria-label="عرض تقدّم ${esc(u.name)}" title="عرض التقدّم">${icon('eye', 18)}</button>
            <button class="icon-btn" data-action="admin-user-edit" data-id="${esc(u.id)}" aria-label="تعديل ${esc(u.name)}" title="تعديل الدور والصلاحية">${icon('edit', 18)}</button>
            <button class="icon-btn" data-action="admin-user-reset" data-id="${esc(u.id)}" aria-label="تعيين كلمة مرور لـ ${esc(u.name)}" title="تعيين كلمة مرور">${icon('lock', 18)}</button>
            ${u.id !== app.user.id ? `<button class="icon-btn" data-action="admin-user-del" data-id="${esc(u.id)}" aria-label="حذف ${esc(u.name)}" title="حذف">${icon('trash', 18)}</button>` : ''}
          </div></td>
        </tr>`;
      })
      .join('');
    return `<h1>المستخدمون</h1><p class="lead">${fmtNum(users.length)} عضو. المسؤولون يرون لوحة الإدارة ويديرون المحتوى.</p>
      <div class="toolbar">
        <input class="input" type="search" placeholder="ابحث بالاسم أو البريد" data-input="admin-filter-rows" aria-label="ابحث في المستخدمين">
        <select class="input" style="max-width:200px" data-change="admin-filter-track" aria-label="تصفية حسب الدور"><option value="">كل الأدوار</option>${Object.entries(TRACKS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <span class="spacer"></span>
        <button class="btn btn-sm" data-action="admin-invite">${icon('plus', 16)}دعوة الزملاء</button>
      </div>
      <div class="table-wrap"><table class="data" id="rows"><thead><tr><th>الاسم</th><th>الدور والمادة</th><th>الصلاحية</th><th>النقاط</th><th>مكتملة</th><th>ساعات العام</th><th>آخر دخول</th><th><span class="sr-only">إجراءات</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  },

  async courses(app) {
    const courses = app.catalog.courses;
    S.courses = courses;
    const rows = courses
      .map((c) => {
        const cats = (c.cats || []).map((k) => app.catMap.get(k)?.name || k).join('، ');
        return `<tr class="${c.hidden ? 'is-hidden' : ''}" data-search="${esc(`${c.title} ${c.titleAr} ${c.provider} ${cats}`.toLowerCase())}" data-cats="${esc((c.cats || []).join(' '))}">
          <td><div class="cell-main"><span class="cover" style="width:72px;border-radius:8px;flex:none">${cover(c, app.catMap)}</span><span><strong>${esc(courseTitle(c))}</strong><small>${esc(c.provider)}</small></span></div></td>
          <td><small>${esc(cats)}</small></td>
          <td>${certPill(c.cert)}</td>
          <td class="num">${fmtNum(c.hours)}</td>
          <td><small>${[c.featured ? 'مختارة' : '', c.isNew ? 'جديدة' : '', c.cambridge ? 'كامبريدج' : '', c.hidden ? 'مخفية' : ''].filter(Boolean).join('، ')}</small></td>
          <td><div class="row-actions">
            <a class="icon-btn" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" aria-label="افتح رابط الدورة" title="افتح الرابط">${icon('external', 18)}</a>
            <button class="icon-btn" data-action="admin-course-edit" data-id="${esc(c.id)}" aria-label="تعديل" title="تعديل">${icon('edit', 18)}</button>
            <button class="icon-btn" data-action="admin-course-hide" data-id="${esc(c.id)}" aria-label="${c.hidden ? 'إظهار' : 'إخفاء'}" title="${c.hidden ? 'إظهار للأعضاء' : 'إخفاء عن الأعضاء'}">${icon(c.hidden ? 'eyeOff' : 'eye', 18)}</button>
            <button class="icon-btn" data-action="admin-course-del" data-id="${esc(c.id)}" aria-label="حذف" title="حذف">${icon('trash', 18)}</button>
          </div></td>
        </tr>`;
      })
      .join('');
    const catOpts = GROUPS.map((g) => `<optgroup label="${esc(g.name)}">${app.cats.filter((c) => c.group === g.id).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</optgroup>`).join('');
    return `<h1>الدورات</h1><p class="lead">${fmtNum(courses.length)} دورة ومورد. أضف دورة جديدة، أو عدّل الروابط وشروط الشهادات، أو أخفِ ما لا تريد عرضه.</p>
      <div class="toolbar">
        <input class="input" type="search" placeholder="ابحث في الدورات" data-input="admin-filter-rows" aria-label="ابحث في الدورات">
        <select class="input" style="max-width:240px" data-change="admin-filter-cat" aria-label="تصفية حسب المجال"><option value="">كل المجالات</option>${catOpts}</select>
        <span class="spacer"></span>
        <button class="btn btn-sm btn-accent" data-action="admin-course-new">${icon('plus', 16)}إضافة دورة</button>
      </div>
      <div class="table-wrap"><table class="data" id="rows"><thead><tr><th>الدورة</th><th>المجال</th><th>الشهادة</th><th>ساعات</th><th>وسوم</th><th><span class="sr-only">إجراءات</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  },

  async paths(app) {
    S.paths = app.catalog.paths;
    return `<h1>المسارات</h1><p class="lead">رتّب الدورات في مسارات لأهداف محددة. عندما يكمل الزميل كل دورات المسار يحصل على شهادة إتمام من المنصة.</p>
      <div class="toolbar"><span class="spacer"></span><button class="btn btn-sm btn-accent" data-action="admin-path-new">${icon('plus', 16)}مسار جديد</button></div>
      <div class="table-wrap"><table class="data"><thead><tr><th>المسار</th><th>الدورات</th><th>الفئة</th><th><span class="sr-only">إجراءات</span></th></tr></thead><tbody>${app.catalog.paths
        .map(
          (p) => `<tr><td><div class="cell-main"><span class="cat-icon" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)};width:40px;height:40px">${icon(p.icon || 'route', 20)}</span><span><strong>${esc(p.title)}</strong><small>${esc(p.summary).slice(0, 90)}…</small></span></div></td>
          <td class="num">${fmtNum(p.courses.length)}</td>
          <td><small>${(p.aud || []).map((a) => (a === 'admins' ? 'الإداريون' : 'المعلمون')).join('، ')}</small></td>
          <td><div class="row-actions"><a class="icon-btn" href="#/path/${esc(p.id)}" aria-label="عرض" title="عرض">${icon('eye', 18)}</a><button class="icon-btn" data-action="admin-path-edit" data-id="${esc(p.id)}" aria-label="تعديل" title="تعديل">${icon('edit', 18)}</button><button class="icon-btn" data-action="admin-path-del" data-id="${esc(p.id)}" aria-label="حذف" title="حذف">${icon('trash', 18)}</button></div></td></tr>`
        )
        .join('')}</tbody></table></div>`;
  },

  async assignments(app) {
    const [{ assignments }, { users }] = await Promise.all([app.call('admin.assignments.list'), app.call('admin.users.list')]);
    S.users = users;
    const targetLabel = (t) => {
      if (!t || t.type === 'all') return 'كل الأعضاء';
      if (t.type === 'track') return `دور: ${TRACKS[t.value] || t.value}`;
      if (t.type === 'subject') return `مادة: ${app.catMap.get(t.value)?.name || t.value}`;
      return `عضو: ${users.find((u) => u.id === t.value)?.name || ''}`;
    };
    const list = assignments.length
      ? `<div class="table-wrap"><table class="data"><thead><tr><th>التكليف</th><th>لمن</th><th>الموعد</th><th>الإنجاز</th><th><span class="sr-only">إجراءات</span></th></tr></thead><tbody>${assignments
          .map((a) => {
            const name = a.courseId ? courseTitle(app.courseMap.get(a.courseId)) : app.pathMap.get(a.pathId)?.title;
            const pct = a.targetCount ? Math.round((a.doneCount / a.targetCount) * 100) : 0;
            return `<tr><td><strong>${esc(name || '')}</strong><br><small class="hint">${a.courseId ? 'دورة' : 'مسار'}${a.note ? `، ${esc(a.note)}` : ''}</small></td><td>${esc(targetLabel(a.target))}</td><td>${a.due ? esc(fmtDate(a.due)) : 'مفتوح'}</td>
            <td style="min-width:150px"><div class="bar"><i style="width:${pct}%"></i></div><small>${fmtNum(a.doneCount)} من ${fmtNum(a.targetCount)}</small></td>
            <td><div class="row-actions"><button class="icon-btn" data-action="admin-assign-del" data-id="${esc(a.id)}" aria-label="حذف التكليف" title="حذف">${icon('trash', 18)}</button></div></td></tr>`;
          })
          .join('')}</tbody></table></div>`
      : emptyState('flag', 'لا تكليفات بعد', 'كلّف فريقًا أو زميلًا بدورة أو مسار، وستظهر لهم في لوحتهم مع الموعد.');
    const courseOpts = app.catalog.courses.map((c) => `<option value="${esc(c.id)}">${esc(courseTitle(c))}</option>`).join('');
    const pathOpts = app.catalog.paths.map((p) => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');
    return `<h1>التكليفات</h1><p class="lead">اطلب من الزملاء إكمال دورة أو مسار في موعد محدد، وتابع نسبة الإنجاز.</p>
      <form class="form-card" data-form="admin-assign">
        <h2>تكليف جديد</h2>
        <div class="form-error" role="alert"></div>
        <div class="row-2">
          <label class="field"><span>النوع</span><select name="kind" data-change="assign-kind"><option value="path">مسار</option><option value="course">دورة</option></select></label>
          <label class="field" id="assign-item"><span>المسار</span><select name="pathId">${pathOpts}</select><select name="courseId" hidden disabled>${courseOpts}</select></label>
        </div>
        <div class="row-2">
          <label class="field"><span>لمن؟</span><select name="targetType" data-change="assign-target"><option value="all">كل الأعضاء</option><option value="track">دور محدد</option><option value="subject">معلمو مادة</option><option value="user">عضو محدد</option></select></label>
          <label class="field" id="assign-target-value" hidden><span>الاختيار</span><select name="targetValue"></select></label>
        </div>
        <div class="row-2">
          <label class="field"><span>آخر موعد (اختياري)</span><input type="date" name="due"></label>
          <label class="field"><span>ملاحظة للزملاء (اختياري)</span><input name="note" maxlength="600" placeholder="مثل: ضمن خطة التطوير للفصل الثاني"></label>
        </div>
        <div class="form-actions"><button class="btn" type="submit">أرسل التكليف</button></div>
      </form>
      ${list}`;
  },

  async certs(app) {
    const { certs } = await app.call('admin.certs.list');
    if (!certs.length) return `<h1>الشهادات</h1><p class="lead">هنا تظهر الشهادات التي يرفعها الزملاء لتتحقق منها.</p>${emptyState('award', 'لا شهادات بعد', 'عندما يكمل زميل دورة ويضيف رابط شهادته ستظهر هنا.')}`;
    return `<h1>الشهادات</h1><p class="lead">افتح رابط كل شهادة وتأكد من الاسم والدورة، ثم وثّقها. الشهادة الموثّقة تمنح صاحبها 30 نقطة.</p>
      <div class="table-wrap"><table class="data"><thead><tr><th>العضو</th><th>الدورة</th><th>التاريخ</th><th>الشهادة</th><th>الحالة</th><th><span class="sr-only">إجراءات</span></th></tr></thead><tbody>${certs
        .map(
          (p) => `<tr><td><div class="cell-main">${avatar(p.userName, 32)}<strong>${esc(p.userName)}</strong></div></td><td>${esc(courseTitle(app.courseMap.get(p.courseId)) || p.courseId)}</td><td><small>${esc(fmtDate(p.completedAt || p.updatedAt))}</small></td>
          <td><a href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${icon('external', 16)} افتح</a></td>
          <td>${p.certVerified ? '<span class="status-dot ok">موثّقة</span>' : '<span class="status-dot warn">بانتظار التحقق</span>'}</td>
          <td><button class="btn btn-sm ${p.certVerified ? 'btn-ghost' : ''}" data-action="admin-cert-verify" data-user="${esc(p.userId)}" data-course="${esc(p.courseId)}" data-verified="${p.certVerified ? '0' : '1'}">${p.certVerified ? 'إلغاء التوثيق' : 'وثّقها'}</button></td></tr>`
        )
        .join('')}</tbody></table></div>`;
  },

  async announcements(app) {
    const list = app.catalog.announcements || [];
    S.announcements = list;
    const today = new Date().toISOString().slice(0, 10);
    return `<h1>الإعلانات</h1><p class="lead">تظهر الإعلانات في أعلى الصفحة الرئيسية لكل الأعضاء: ورشة قادمة، موعد تسليم، دورة جديدة.</p>
      <div class="toolbar"><span class="spacer"></span><button class="btn btn-sm btn-accent" data-action="admin-ann-new">${icon('plus', 16)}إعلان جديد</button></div>
      ${
        list.length
          ? `<div class="announce-list">${list
              .map(
                (a) => `<article class="announce ${esc(a.kind)}"><span class="ic-wrap">${icon(a.kind === 'event' ? 'calendar' : a.kind === 'urgent' ? 'bell' : 'megaphone', 22)}</span>
              <div><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="hint">${a.pinned ? 'مثبّت، ' : ''}${a.expires ? (a.expires < today ? 'انتهى في ' : 'يظهر حتى ') + esc(fmtDate(a.expires)) : 'بلا تاريخ انتهاء'}</small></div>
              <div class="row-actions"><button class="icon-btn" data-action="admin-ann-edit" data-id="${esc(a.id)}" aria-label="تعديل" title="تعديل">${icon('edit', 18)}</button><button class="icon-btn" data-action="admin-ann-del" data-id="${esc(a.id)}" aria-label="حذف" title="حذف">${icon('trash', 18)}</button></div></article>`
              )
              .join('')}</div>`
          : emptyState('megaphone', 'لا إعلانات', 'أعلن عن ورشة تدريبية أو تحدٍّ جديد أو موعد تسليم.')
      }`;
  },

  async inbox(app) {
    const { reports, suggestions } = await app.call('admin.inbox.list');
    const KIND = { broken: 'رابط لا يعمل', changed: 'تغيّرت شروط الشهادة', other: 'ملاحظة' };
    const statusText = (s) => (s === 'open' ? '<span class="status-dot warn">مفتوح</span>' : s === 'done' ? '<span class="status-dot ok">تمت المعالجة</span>' : '<span class="status-dot muted">مُتجاهَل</span>');
    const rep = reports.length
      ? reports
          .map(
            (r) => `<div class="inbox-item ${r.status !== 'open' ? 'closed' : ''}"><div><h3>${esc(KIND[r.kind] || '')}: ${esc(courseTitle(app.courseMap.get(r.courseId)) || r.courseId)}</h3><p>${esc(r.message || 'بلا تفاصيل')}</p><small class="hint">${esc(r.userName)}، ${esc(fmtDate(r.createdAt))}</small> ${statusText(r.status)}</div>
            <div class="row-actions" style="align-items:start">${app.courseMap.has(r.courseId) ? `<button class="btn btn-sm btn-ghost" data-action="admin-course-edit" data-id="${esc(r.courseId)}">عدّل الدورة</button>` : ''}${r.status === 'open' ? `<button class="btn btn-sm" data-action="admin-inbox-resolve" data-type="report" data-id="${esc(r.id)}" data-status="done">تمت</button>` : `<button class="btn btn-sm btn-ghost" data-action="admin-inbox-resolve" data-type="report" data-id="${esc(r.id)}" data-status="open">إعادة فتح</button>`}</div></div>`
          )
          .join('')
      : emptyState('inbox', 'لا بلاغات', 'عندما يبلغ زميل عن رابط لا يعمل يظهر هنا.');
    const sug = suggestions.length
      ? suggestions
          .map(
            (r) => `<div class="inbox-item ${r.status !== 'open' ? 'closed' : ''}"><div><h3>${esc(r.title)}</h3><p><a href="${safeHref(r.url)}" target="_blank" rel="noopener noreferrer" class="en" dir="ltr">${esc(r.url)}</a>${r.provider ? `<br>${esc(r.provider)}` : ''}${r.note ? `<br>${esc(r.note)}` : ''}</p><small class="hint">${esc(r.userName)}، ${esc(fmtDate(r.createdAt))}</small> ${statusText(r.status)}</div>
            <div class="row-actions" style="align-items:start">${r.status === 'open' ? `<button class="btn btn-sm" data-action="admin-suggest-add" data-id="${esc(r.id)}">أضفها دورة</button><button class="btn btn-sm btn-ghost" data-action="admin-inbox-resolve" data-type="suggestion" data-id="${esc(r.id)}" data-status="dismissed">تجاهل</button>` : `<button class="btn btn-sm btn-ghost" data-action="admin-inbox-resolve" data-type="suggestion" data-id="${esc(r.id)}" data-status="open">إعادة فتح</button>`}</div></div>`
          )
          .join('')
      : emptyState('plus', 'لا اقتراحات', 'يستطيع الزملاء اقتراح دورات من لوحتهم أو من أسفل الصفحة.');
    S.suggestions = suggestions;
    return `<h1>البلاغات والاقتراحات</h1><p class="lead">ما يرسله الزملاء عن الروابط والدورات المقترحة.</p>
      <h2 style="font-size:1.25rem">بلاغات الروابط (${fmtNum(reports.filter((r) => r.status === 'open').length)} مفتوح)</h2>${rep}
      <h2 style="font-size:1.25rem;margin-top:26px">دورات مقترحة (${fmtNum(suggestions.filter((r) => r.status === 'open').length)} مفتوح)</h2>${sug}`;
  },

  async settings(app) {
    const s = app.catalog.settings;
    const ch = s.monthlyChallenge || {};
    const catOpts = app.cats.map((c) => `<option value="${c.id}" ${ch.category === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
    return `<h1>الإعدادات</h1><p class="lead">اسم المنصة، وبياناتك كمسؤول، والانضمام، والتحدي الشهري.</p>
      <form data-form="admin-settings">
        <div class="form-error" role="alert"></div>
        <div class="form-card"><h2>هوية المنصة</h2>
          <div class="row-2"><label class="field"><span>اسم المنصة</span><input name="platformName" value="${esc(s.platformName)}" maxlength="60" required></label>
          <label class="field"><span>الوصف المختصر</span><input name="platformTagline" value="${esc(s.platformTagline)}" maxlength="160"></label></div>
          <div class="row-2"><label class="field"><span>اسم المدرسة</span><input name="schoolName" value="${esc(s.schoolName)}" maxlength="120"></label>
          <label class="field"><span>اسم المدرسة بالإنجليزية</span><input name="schoolNameEn" value="${esc(s.schoolNameEn)}" dir="ltr" maxlength="120"></label></div>
        </div>
        <div class="form-card"><h2>مسؤول التدريب</h2>
          <div class="row-2"><label class="field"><span>الاسم كما يظهر في الموقع والشهادات</span><input name="ownerName" value="${esc(s.ownerName)}" maxlength="80"></label>
          <label class="field"><span>المسمى الوظيفي</span><input name="ownerTitle" value="${esc(s.ownerTitle)}" maxlength="120"></label></div>
          <label class="field"><span>اسم المصمم كما يظهر على الواجهة</span><input name="designedBy" value="${esc(designer(s))}" dir="ltr" maxlength="80"><small>يظهر في الصفحة الرئيسية وأسفل كل الصفحات ونافذة الدخول.</small></label>
          <label class="field"><span>كلمة مسؤول التدريب في الصفحة الرئيسية</span><textarea name="ownerMessage" maxlength="1200">${esc(s.ownerMessage)}</textarea></label>
        </div>
        <div class="form-card"><h2>الانضمام والخصوصية</h2>
          <label class="field"><span>رمز الانضمام</span><input name="joinCode" value="${esc(s.joinCode || '')}" maxlength="60" autocomplete="off" placeholder="مثل: ALT2026"><small>إن كتبت رمزًا فلن يستطيع أحد إنشاء حساب إلا به. اتركه فارغًا ليكون التسجيل مفتوحًا.</small></label>
          <label class="check"><input type="checkbox" name="requireLogin" ${s.requireLogin ? 'checked' : ''}>اجعل المنصة كلها للأعضاء فقط (يطلب الدخول قبل تصفّح الدورات)</label>
          <label class="check"><input type="checkbox" name="showLeaderboard" ${s.showLeaderboard ? 'checked' : ''}>اعرض لوحة الشرف في الصفحة الرئيسية</label>
          <label class="field" style="margin-top:10px;max-width:280px"><span>هدف ساعات التطوير السنوي لكل عضو</span><input name="cpdGoalHours" type="number" min="0" max="500" value="${esc(s.cpdGoalHours)}"></label>
        </div>
        <div class="form-card"><h2>تحدي الشهر</h2>
          <label class="field"><span>العنوان</span><input name="chTitle" value="${esc(ch.title || '')}" maxlength="160"><small>اتركه فارغًا لإخفاء التحدي.</small></label>
          <label class="field"><span>الوصف</span><textarea name="chBody" maxlength="800">${esc(ch.body || '')}</textarea></label>
          <label class="field" style="max-width:360px"><span>المجال المرتبط</span><select name="chCategory"><option value="">بلا مجال</option>${catOpts}</select></label>
        </div>
        <div class="form-actions" style="justify-content:flex-start"><button class="btn btn-accent" type="submit">حفظ الإعدادات</button></div>
      </form>`;
  },

  async data(app) {
    return `<h1>البيانات والتقارير</h1><p class="lead">نزّل تقارير لإدارة المدرسة، وخذ نسخة احتياطية بانتظام.</p>
      <div class="charts">
        <div class="form-card"><h2>تقارير Excel</h2><p class="hint">ملفات CSV تفتح مباشرة في Excel وتدعم العربية.</p>
          <div class="chips"><button class="btn btn-sm" data-action="admin-csv-users">${icon('download', 16)}تقرير الأعضاء والساعات</button><button class="btn btn-sm btn-ghost" data-action="admin-csv-completions">${icon('download', 16)}كل الدورات المكتملة</button></div>
        </div>
        <div class="form-card"><h2>نسخة احتياطية</h2><p class="hint">ملف JSON بكل الدورات والمسارات والإعدادات والتقدّم (بدون كلمات المرور).</p>
          <div class="chips"><button class="btn btn-sm" data-action="admin-export">${icon('download', 16)}نزّل نسخة احتياطية</button>
          <label class="btn btn-sm btn-ghost">${icon('upload', 16)}استورد دورات من ملف<input type="file" accept="application/json,.json" data-change="admin-import" hidden></label></div>
          <p class="hint" style="margin-top:10px">الاستيراد يضيف الدورات والمسارات والإعدادات من الملف ويحدّث الموجود منها، ولا يحذف شيئًا.</p>
        </div>
      </div>
      <div class="form-card"><h2>استعادة الدورات الافتراضية</h2><p class="hint">إن حذفت دورة أو مسارًا من القائمة الأصلية بالخطأ، أعِدهما دون أن تتأثر تعديلاتك الأخرى.</p>
        <button class="btn btn-sm btn-ghost" data-action="admin-merge-seed">${icon('refresh', 16)}استعد الدورات والمسارات الناقصة</button></div>`;
  },
};

// ───────────── dialogs ─────────────
function courseForm(app, c = {}) {
  const cats = c.cats || [];
  const aud = c.aud || ['teachers'];
  const links = [...(c.links || []), { label: '', url: '' }, { label: '', url: '' }].slice(0, 2);
  const catChecks = GROUPS.map(
    (g) => `<strong style="grid-column:1/-1;font-size:.82rem;color:var(--muted);margin-top:6px">${esc(g.name)}</strong>${app.cats
      .filter((k) => k.group === g.id)
      .map((k) => `<label class="check"><input type="checkbox" name="cats" value="${k.id}" data-multi ${cats.includes(k.id) ? 'checked' : ''}>${esc(k.name)}</label>`)
      .join('')}`
  ).join('');
  const sel = (name, options, value) => `<select name="${name}">${Object.entries(options).map(([k, v]) => `<option value="${k}" ${String(value) === String(k) ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  openModal(
    `<h2>${c.id ? 'تعديل دورة' : 'إضافة دورة'}</h2>
    <form data-form="admin-course" data-id="${esc(c.id || '')}">
      <div class="form-error" role="alert"></div>
      <div class="row-2">
        <label class="field"><span>العنوان بالعربية</span><input name="titleAr" value="${esc(c.titleAr || '')}" maxlength="200"></label>
        <label class="field"><span>العنوان الأصلي</span><input name="title" value="${esc(c.title || '')}" dir="ltr" maxlength="200"></label>
      </div>
      <label class="field"><span>رابط الدورة</span><input name="url" type="url" value="${esc(c.url || '')}" dir="ltr" placeholder="https://" required></label>
      <div class="row-2">
        <label class="field"><span>الجهة المانحة</span><input name="provider" value="${esc(c.provider || '')}" maxlength="120" placeholder="University of Cambridge"></label>
        <label class="field"><span>المنصة</span><input name="platform" value="${esc(c.platform || '')}" maxlength="120" placeholder="Coursera، FutureLearn، edX…"></label>
      </div>
      <div class="row-2">
        <label class="field"><span>نوع الشهادة</span>${sel('cert', Object.fromEntries(Object.entries(CERT_TYPES).map(([k, v]) => [k, v.label])), c.cert || 'free')}</label>
        <label class="field"><span>النوع</span>${sel('kind', { course: 'دورة', collection: 'مجموعة دورات', resource: 'مورد رسمي' }, c.kind || 'course')}</label>
      </div>
      <label class="field"><span>توضيح الشهادة للزملاء</span><textarea name="certNote" maxlength="600" style="min-height:70px" placeholder="مثل: شهادة مجانية بعد اجتياز الاختبار النهائي بنسبة 80٪.">${esc(c.certNote || '')}</textarea></label>
      <div class="row-2">
        <label class="field"><span>المدة بالساعات</span><input name="hours" type="number" min="0" max="500" step="0.5" value="${esc(c.hours ?? 2)}"></label>
        <label class="field"><span>المستوى</span>${sel('level', LEVEL_NAMES, c.level || 1)}</label>
      </div>
      <div class="row-2">
        <label class="field"><span>اللغة</span>${sel('lang', LANG_NAMES, c.lang || 'en')}</label>
        <div class="field"><span class="field-label">مناسبة لـ</span><div class="chips">
          <label class="check"><input type="checkbox" name="aud" value="teachers" data-multi ${aud.includes('teachers') ? 'checked' : ''}>المعلمين</label>
          <label class="check"><input type="checkbox" name="aud" value="admins" data-multi ${aud.includes('admins') ? 'checked' : ''}>الإداريين</label>
        </div></div>
      </div>
      <div class="field"><span class="field-label">المجالات</span><div class="check-grid">${catChecks}</div></div>
      <label class="field"><span>نبذة</span><textarea name="summary" maxlength="1200">${esc(c.summary || '')}</textarea></label>
      <label class="field"><span>ماذا سيتعلّم الزميل؟ (سطر لكل نقطة)</span><textarea name="outcomes" style="min-height:90px">${esc((c.outcomes || []).join('\n'))}</textarea></label>
      <div class="field"><span class="field-label">روابط إضافية (اختياري)</span>
        ${links.map((l, i) => `<div class="row-2" style="margin-bottom:8px"><input class="input" name="linkLabel${i}" value="${esc(l.label)}" placeholder="مثل: النسخة العربية" aria-label="عنوان الرابط ${i + 1}"><input class="input" name="linkUrl${i}" value="${esc(l.url)}" dir="ltr" placeholder="https://" aria-label="الرابط ${i + 1}"></div>`).join('')}
      </div>
      <label class="field"><span>صورة الغلاف (اختياري)</span><input name="image" type="url" value="${esc(c.image || '')}" dir="ltr" placeholder="https://"><small>اتركه فارغًا لتستخدم المنصة غلافًا ملوّنًا بهوية المدرسة.</small></label>
      <div class="chips" style="margin-bottom:12px">
        <label class="check"><input type="checkbox" name="featured" ${c.featured ? 'checked' : ''}>من المختارات</label>
        <label class="check"><input type="checkbox" name="isNew" ${c.isNew ? 'checked' : ''}>جديدة</label>
        <label class="check"><input type="checkbox" name="cambridge" ${c.cambridge ? 'checked' : ''}>كامبريدج</label>
        <label class="check"><input type="checkbox" name="hidden" ${c.hidden ? 'checked' : ''}>مخفية عن الأعضاء</label>
      </div>
      <input type="hidden" name="verified" value="${esc(c.verified || '')}">
      <label class="check"><input type="checkbox" name="markVerified" ${c.id ? '' : 'checked'}>راجعتُ الرابط وشروط الشهادة هذا الشهر</label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn btn-accent" type="submit">${c.id ? 'حفظ التعديلات' : 'أضف الدورة'}</button></div>
    </form>`,
    { wide: true }
  );
}

function pathForm(app, p = {}) {
  S.picked = [...(p.courses || [])];
  const aud = p.aud || ['teachers'];
  openModal(
    `<h2>${p.id ? 'تعديل مسار' : 'مسار جديد'}</h2>
    <form data-form="admin-path" data-id="${esc(p.id || '')}">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>اسم المسار</span><input name="title" value="${esc(p.title || '')}" maxlength="120" required></label>
      <label class="field"><span>وصف قصير</span><textarea name="summary" maxlength="600" style="min-height:70px">${esc(p.summary || '')}</textarea></label>
      <div class="row-2">
        <div class="field"><span class="field-label">مناسب لـ</span><div class="chips">
          <label class="check"><input type="checkbox" name="aud" value="teachers" data-multi ${aud.includes('teachers') ? 'checked' : ''}>المعلمين</label>
          <label class="check"><input type="checkbox" name="aud" value="admins" data-multi ${aud.includes('admins') ? 'checked' : ''}>الإداريين</label>
        </div></div>
        <div class="field"><span class="field-label">الأيقونة واللونان</span><div class="chips" style="align-items:center">
          <select class="input" name="icon" style="max-width:150px" aria-label="الأيقونة">${PATH_ICONS.map((i) => `<option value="${i}" ${p.icon === i ? 'selected' : ''}>${i}</option>`).join('')}</select>
          <input type="color" name="c1" value="${esc(p.c1 || '#24008A')}" aria-label="اللون الأول"><input type="color" name="c2" value="${esc(p.c2 || '#E5096F')}" aria-label="اللون الثاني">
        </div></div>
      </div>
      <div class="field"><span class="field-label">دورات المسار بالترتيب</span>
        <ul class="picked-list" id="picked"></ul>
        <div class="chips"><select class="input" id="pick-select" style="flex:1;min-width:220px" aria-label="اختر دورة لإضافتها">${app.catalog.courses.map((c) => `<option value="${esc(c.id)}">${esc(courseTitle(c))}</option>`).join('')}</select><button class="btn btn-sm btn-ghost" type="button" data-action="path-pick-add">${icon('plus', 16)}أضف</button></div>
      </div>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn btn-accent" type="submit">حفظ المسار</button></div>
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
          <button class="icon-btn" type="button" data-action="path-pick-move" data-i="${i}" data-dir="-1" aria-label="لأعلى" ${i === 0 ? 'disabled' : ''}>${icon('up', 16)}</button>
          <button class="icon-btn" type="button" data-action="path-pick-move" data-i="${i}" data-dir="1" aria-label="لأسفل" ${i === S.picked.length - 1 ? 'disabled' : ''}>${icon('down', 16)}</button>
          <button class="icon-btn" type="button" data-action="path-pick-remove" data-i="${i}" aria-label="إزالة">${icon('x', 16)}</button></li>`
        )
        .join('')
    : `<li><span class="hint">لم تضف دورات بعد.</span></li>`;
}

function annForm(a = {}) {
  openModal(`<h2>${a.id ? 'تعديل إعلان' : 'إعلان جديد'}</h2>
    <form data-form="admin-ann" data-id="${esc(a.id || '')}">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>العنوان</span><input name="title" value="${esc(a.title || '')}" maxlength="160" required></label>
      <label class="field"><span>النص</span><textarea name="body" maxlength="1500">${esc(a.body || '')}</textarea></label>
      <div class="row-2">
        <label class="field"><span>النوع</span><select name="kind"><option value="info" ${a.kind === 'info' ? 'selected' : ''}>معلومة</option><option value="event" ${a.kind === 'event' ? 'selected' : ''}>فعالية أو ورشة</option><option value="urgent" ${a.kind === 'urgent' ? 'selected' : ''}>مهم وعاجل</option></select></label>
        <label class="field"><span>يظهر حتى (اختياري)</span><input type="date" name="expires" value="${esc(a.expires || '')}"></label>
      </div>
      <label class="field"><span>رابط (اختياري)</span><input type="url" name="link" value="${esc(a.link || '')}" dir="ltr" placeholder="https://"></label>
      <label class="check"><input type="checkbox" name="pinned" ${a.pinned ? 'checked' : ''}>ثبّته أعلى الإعلانات</label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn btn-accent" type="submit">نشر الإعلان</button></div>
    </form>`);
}

async function userView(app, id) {
  const { user, progress } = await app.call('admin.users.get', { id });
  const st = computeStats(progress, app.courseMap, app.catalog.paths);
  const rows = progress
    .slice()
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .map((p) => {
      const c = app.courseMap.get(p.courseId);
      const status = { saved: 'في الخطة', in_progress: 'يتعلّمها', completed: 'أكملها' }[p.status];
      return `<tr><td>${esc(courseTitle(c) || p.courseId)}</td><td>${esc(status || '')}</td><td><small>${esc(fmtDate(p.completedAt || p.updatedAt))}</small></td><td>${p.certUrl ? `<a href="${safeHref(p.certUrl)}" target="_blank" rel="noopener noreferrer">${p.certVerified ? 'موثّقة' : 'مرفقة'}</a>` : ''}</td></tr>${
        p.reflection ? `<tr><td colspan="4"><small class="hint" style="white-space:pre-line">${esc(p.reflection)}</small></td></tr>` : ''
      }`;
    })
    .join('');
  openModal(
    `<div class="cell-main" style="display:flex;gap:12px;align-items:center;margin-bottom:12px">${avatar(user.name, 52)}<div><h2 style="margin:0">${esc(user.name)}</h2><small class="hint en" dir="ltr">${esc(user.email)}</small></div></div>
    <div class="stat-tiles"><div class="stat"><div class="stat-label">النقاط</div><div class="stat-value">${fmtNum(st.points)}</div><div class="stat-note">${esc(st.level.name)}</div></div><div class="stat"><div class="stat-label">مكتملة</div><div class="stat-value">${fmtNum(st.completed)}</div></div><div class="stat"><div class="stat-label">ساعات العام</div><div class="stat-value">${fmtNum(st.hoursThisYear)}</div></div><div class="stat"><div class="stat-label">شهادات</div><div class="stat-value">${fmtNum(st.certs)}</div></div></div>
    ${rows ? `<div class="table-wrap"><table class="data"><thead><tr><th>الدورة</th><th>الحالة</th><th>التاريخ</th><th>الشهادة</th></tr></thead><tbody>${rows}</tbody></table></div>` : emptyState('book', 'لم يبدأ بعد', 'لم يحفظ أو يبدأ أي دورة حتى الآن.')}`,
    { wide: true }
  );
}

function userEdit(app, u) {
  openModal(`<h2>تعديل ${esc(u.name)}</h2>
    <form data-form="admin-user" data-id="${esc(u.id)}">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>الاسم</span><input name="name" value="${esc(u.name)}" required maxlength="80"></label>
      <div class="row-2">
        <label class="field"><span>الدور</span><select name="track">${Object.entries(TRACKS).map(([k, v]) => `<option value="${k}" ${u.track === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field"><span>الصلاحية</span><select name="role"><option value="member" ${u.role !== 'admin' ? 'selected' : ''}>عضو</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>مسؤول (يرى لوحة الإدارة)</option></select></label>
      </div>
      <label class="field"><span>المسمى الوظيفي</span><input name="jobTitle" value="${esc(u.jobTitle || '')}" maxlength="80"></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn" type="submit">حفظ</button></div>
    </form>`);
}

function inviteModal(app) {
  const s = app.catalog.settings;
  const link = `${location.origin}${location.pathname}`;
  const text = `انضم إلى منصة ${s.platformName} للتطوير المهني في ${s.schoolName}: دورات مجانية من كامبريدج والمجلس الثقافي البريطاني وأعرق الجامعات بشهادات معتمدة.\n${link}${s.joinCode ? `\nرمز الانضمام: ${s.joinCode}` : ''}`;
  openModal(`<h2>دعوة الزملاء</h2>
    <p class="sub">أرسل هذه الرسالة في مجموعة المعلمين أو بالبريد.</p>
    ${app.store.mode === 'local' ? `<p class="form-error show">${icon('alert', 18)}<span>أنت في نسخة المعاينة: الحسابات محفوظة في متصفحك فقط. شغّل المنصة على الخادم قبل دعوة الزملاء.</span></p>` : ''}
    <label class="field"><span>نص الدعوة</span><textarea id="invite-text" readonly style="min-height:140px">${esc(text)}</textarea></label>
    ${s.joinCode ? '' : `<p class="hint">التسجيل مفتوح لأي شخص لديه الرابط. لتقصره على منسوبي المدرسة ضع <a href="#/admin/settings" data-action="modal-close-go">رمز انضمام</a>.</p>`}
    <div class="form-actions"><button class="btn" data-action="copy-invite">${icon('copy', 16)}انسخ النص</button></div>`);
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
    toast('نسخنا نص الدعوة');
  },
  'admin-user-view': (app, el) => userView(app, el.dataset.id),
  'admin-user-edit': (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (u) userEdit(app, u);
  },
  'admin-user-reset': (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (!u) return;
    openModal(`<h2>كلمة مرور جديدة</h2><p class="sub">لـ ${esc(u.name)}. أرسلها له، واطلب منه تغييرها من ملفه الشخصي.</p>
      <form data-form="admin-reset" data-id="${esc(u.id)}"><div class="form-error" role="alert"></div>
      <label class="field"><span>كلمة المرور الجديدة</span><input name="password" minlength="8" required value="${esc(suggestPassword())}" dir="ltr" autocomplete="off"></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn" type="submit">احفظ كلمة المرور</button></div></form>`);
  },
  'admin-user-del': async (app, el) => {
    const u = S.users.find((x) => x.id === el.dataset.id);
    if (!u || !confirm(`حذف حساب ${u.name} وكل تقدّمه نهائيًا؟`)) return;
    await app.call('admin.users.delete', { id: u.id });
    toast('حذفنا الحساب');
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
    toast(c.hidden ? 'أظهرنا الدورة للأعضاء' : 'أخفينا الدورة عن الأعضاء');
    await refreshCatalog(app);
  },
  'admin-course-del': async (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (!c || !confirm(`حذف «${courseTitle(c)}»؟ ستُزال من المسارات أيضًا. يمكنك إخفاؤها بدلًا من حذفها.`)) return;
    await app.call('admin.courses.delete', { id: c.id });
    toast('حذفنا الدورة');
    await refreshCatalog(app);
  },
  'admin-path-new': (app) => pathForm(app),
  'admin-path-edit': (app, el) => {
    const p = app.pathMap.get(el.dataset.id);
    if (p) pathForm(app, p);
  },
  'admin-path-del': async (app, el) => {
    const p = app.pathMap.get(el.dataset.id);
    if (!p || !confirm(`حذف مسار «${p.title}»؟ لن تُحذف دوراته.`)) return;
    await app.call('admin.paths.delete', { id: p.id });
    toast('حذفنا المسار');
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
    if (!confirm('حذف هذا التكليف؟')) return;
    await app.call('admin.assignments.delete', { id: el.dataset.id });
    toast('حذفنا التكليف');
    app.rerender();
  },
  'admin-cert-verify': async (app, el) => {
    await app.call('admin.progress.verify', { userId: el.dataset.user, courseId: el.dataset.course, verified: el.dataset.verified === '1' });
    toast(el.dataset.verified === '1' ? 'وثّقنا الشهادة' : 'ألغينا التوثيق');
    if (el.dataset.user === app.user.id) await app.reloadMe();
    app.rerender();
  },
  'admin-ann-new': () => annForm(),
  'admin-ann-edit': (app, el) => {
    const a = S.announcements.find((x) => x.id === el.dataset.id);
    if (a) annForm(a);
  },
  'admin-ann-del': async (app, el) => {
    if (!confirm('حذف هذا الإعلان؟')) return;
    await app.call('admin.announcements.delete', { id: el.dataset.id });
    toast('حذفنا الإعلان');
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
    downloadFile(`irtiqa-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2));
    toast('نزّلنا النسخة الاحتياطية');
  },
  'admin-csv-users': async (app) => {
    const { users } = await app.call('admin.users.list');
    const rows = [['الاسم', 'البريد', 'الدور', 'المادة', 'المسمى', 'دورات مكتملة', 'إجمالي الساعات', 'ساعات هذا العام', 'شهادات', 'شهادات موثّقة', 'النقاط', 'المستوى', 'آخر دخول']];
    for (const u of users) {
      const st = u.stats;
      rows.push([u.name, u.email, TRACKS[u.track] || '', app.catMap.get(u.subject)?.name || '', u.jobTitle || '', st.completed, st.hours, st.hoursThisYear, st.certs, st.verified, st.points, st.level.name, (u.lastSeen || '').slice(0, 10)]);
    }
    downloadFile(`irtiqa-members-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
  },
  'admin-csv-completions': async (app) => {
    const data = await app.call('admin.export');
    const names = new Map(data.users.map((u) => [u.id, u]));
    const rows = [['الاسم', 'البريد', 'الدورة', 'الجهة المانحة', 'الساعات', 'تاريخ الإتمام', 'رابط الشهادة', 'موثّقة', 'التأمل']];
    for (const p of data.progress.filter((x) => x.status === 'completed')) {
      const c = app.courseMap.get(p.courseId) || {};
      const u = names.get(p.userId) || {};
      rows.push([u.name || '', u.email || '', courseTitle(c) || p.courseId, c.provider || '', c.hours || '', (p.completedAt || '').slice(0, 10), p.certUrl || '', p.certVerified ? 'نعم' : 'لا', p.reflection || '']);
    }
    downloadFile(`irtiqa-completions-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
  },
  'admin-merge-seed': async (app) => {
    const { added } = await app.call('admin.mergeSeed');
    toast(added ? `استعدنا ${fmtNum(added)} عنصرًا` : 'لا شيء ناقص، القائمة الأصلية كاملة');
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
      hours: Number(d.hours),
      level: Number(d.level),
      lang: d.lang,
      aud: d.aud || [],
      cats: d.cats || [],
      summary: d.summary,
      outcomes: String(d.outcomes || '').split('\n').map((x) => x.trim()).filter(Boolean),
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
    toast(id ? 'حفظنا التعديلات' : 'أضفنا الدورة');
    await refreshCatalog(app);
  },
  'admin-path': async (app, d, form) => {
    const id = form.dataset.id;
    await app.call('admin.paths.save', { path: { id: id || undefined, title: d.title, summary: d.summary, aud: d.aud || [], icon: d.icon, c1: d.c1, c2: d.c2, courses: S.picked } });
    closeModal();
    toast('حفظنا المسار');
    await refreshCatalog(app);
  },
  'admin-user': async (app, d, form) => {
    await app.call('admin.users.update', { id: form.dataset.id, name: d.name, track: d.track, role: d.role, jobTitle: d.jobTitle });
    closeModal();
    toast('حفظنا التعديلات');
    if (form.dataset.id === app.user.id) await app.reloadMe();
    app.rerender();
  },
  'admin-reset': async (app, d, form) => {
    await app.call('admin.users.resetPassword', { id: form.dataset.id, password: d.password });
    closeModal();
    toast('غيّرنا كلمة المرور');
  },
  'admin-assign': async (app, d, form) => {
    const target = { type: d.targetType, value: d.targetType === 'all' ? '' : d.targetValue };
    await app.call('admin.assignments.save', { assignment: { courseId: d.kind === 'course' ? d.courseId : '', pathId: d.kind === 'path' ? d.pathId : '', target, due: d.due, note: d.note } });
    form.reset();
    toast('أرسلنا التكليف');
    await app.reloadMe();
    app.rerender();
  },
  'admin-ann': async (app, d, form) => {
    await app.call('admin.announcements.save', { announcement: { id: form.dataset.id || undefined, ...d } });
    closeModal();
    toast('نشرنا الإعلان');
    await refreshCatalog(app);
  },
  'admin-settings': async (app, d) => {
    await app.call('admin.settings.save', {
      settings: {
        platformName: d.platformName,
        platformTagline: d.platformTagline,
        schoolName: d.schoolName,
        schoolNameEn: d.schoolNameEn,
        ownerName: d.ownerName,
        ownerTitle: d.ownerTitle,
        ownerMessage: d.ownerMessage,
        designedBy: d.designedBy,
        joinCode: d.joinCode,
        requireLogin: d.requireLogin,
        showLeaderboard: d.showLeaderboard,
        cpdGoalHours: Number(d.cpdGoalHours),
        monthlyChallenge: { title: d.chTitle, body: d.chBody, category: d.chCategory },
      },
    });
    toast('حفظنا الإعدادات');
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
    box.querySelector('span').textContent = isCourse ? 'الدورة' : 'المسار';
    const [pathSel, courseSel] = box.querySelectorAll('select');
    pathSel.hidden = pathSel.disabled = isCourse;
    courseSel.hidden = courseSel.disabled = !isCourse;
  },
  'assign-target': (app, el) => {
    const box = document.getElementById('assign-target-value');
    const sel = box.querySelector('select');
    const t = el.value;
    box.hidden = t === 'all';
    if (t === 'track') sel.innerHTML = Object.entries(TRACKS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    if (t === 'subject') sel.innerHTML = app.cats.filter((c) => c.group === 'subjects').map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
    if (t === 'user') sel.innerHTML = S.users.map((u) => `<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('');
  },
  'admin-import': async (app, el) => {
    const file = el.files?.[0];
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error('الملف ليس JSON صالحًا.');
    }
    if (!confirm('استيراد الدورات والمسارات والإعدادات من هذا الملف؟')) return;
    const { added, updated } = await app.call('admin.import', { data });
    toast(`أضفنا ${fmtNum(added)} وحدّثنا ${fmtNum(updated)}`);
    el.value = '';
    await refreshCatalog(app);
  },
};

