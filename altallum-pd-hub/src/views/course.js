// Course page and everything a learner does with a course: plan, start, complete, add certificate, reflect, report.
import { CERT_TYPES } from '../../shared/core.js';
import { esc, icon, cover, certPill, fmtHours, fmtDate, fmtNum, LEVEL_NAMES, LANG_NAMES, STATUS_LABELS, openModal, closeModal, toast, safeHref, ribbonMark } from '../ui.js';
import { courseRow, courseTitle, audLabel, kindLabel, hasArabic } from './components.js';

function audNames(c) {
  const a = c.aud || [];
  if (a.includes('teachers') && a.includes('admins')) return 'المعلمين والإداريين';
  return a.includes('admins') ? 'الإداريين والقيادات' : 'المعلمين';
}

const VERIFIED_MONTH = (v) => {
  if (!v) return '';
  const [y, m] = String(v).split('-').map(Number);
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' }).format(new Date(y, (m || 1) - 1, 1));
  } catch {
    return v;
  }
};

export function render(app, route) {
  const c = app.courseMap.get(route.params[0]);
  if (!c) {
    return `<div class="wrap section"><div class="empty">${icon('search', 40)}<h3>لم نجد هذه الدورة</h3><p>ربما حذفها مسؤول المنصة أو تغيّر رابطها.</p><a class="btn btn-sm" href="#/explore">العودة إلى الدورات</a></div></div>`;
  }
  const cat = app.catMap.get(c.cats?.[0]) || { c1: '#24008A', c2: '#B5179E', name: '' };
  const rec = app.progress.get(c.id);
  const title = courseTitle(c);
  const inPaths = app.catalog.paths.filter((p) => p.courses.includes(c.id));
  const related = app.catalog.courses.filter((x) => x.id !== c.id && (x.cats || []).some((k) => (c.cats || []).includes(k))).slice(0, 10);
  const kind = kindLabel(c);

  return `
  <section class="course-hero" style="--c1:${cat.c1};--c2:${cat.c2}">
    ${ribbonMark('hero-ribbons')}
    <div class="wrap">
      <div>
        <nav class="crumbs" aria-label="مسار التنقل"><a href="#/explore">الدورات</a>${icon('chevL', 14)}<a href="#/explore?cat=${esc(cat.id || '')}">${esc(cat.name)}</a></nav>
        <div class="chips" style="margin-bottom:12px">
          ${c.isNew ? '<span class="pill tag-new">جديد</span>' : ''}
          ${c.cambridge ? '<span class="pill tag-cam">كامبريدج</span>' : ''}
          ${kind ? `<span class="pill tag-cam">${kind}</span>` : ''}
          ${c.featured ? `<span class="pill tag-cam">${icon('star', 14)}من مختارات مسؤول التدريب</span>` : ''}
        </div>
        <h1>${esc(title)}</h1>
        ${c.titleAr && c.title ? `<p class="title-en" dir="ltr" lang="en">${esc(c.title)}</p>` : ''}
        <p class="lead">${esc(c.summary)}</p>
        <div class="meta">
          <span>${icon('award', 18)}${esc(c.provider)}</span>
          <span>${icon('clock', 18)}${fmtHours(c.hours)}</span>
          <span>${icon('bars', 18)}${LEVEL_NAMES[c.level] || ''}</span>
          <span>${icon('globe', 18)}${esc(LANG_NAMES[c.lang] || '')}${c.lang === 'en' && hasArabic(c) ? ' مع نسخة عربية' : ''}</span>
          <span>${icon('users', 18)}${audLabel(c)}</span>
        </div>
      </div>
      <div aria-hidden="true"></div>
    </div>
  </section>
  <div class="wrap course-main">
    <div>
      ${rec?.status === 'completed' ? myNotes(app, c, rec) : ''}
      ${
        (c.outcomes || []).length
          ? `<section class="panel"><h2>ماذا ستتعلّم</h2><ul class="outcomes">${c.outcomes.map((o) => `<li>${icon('check', 18)}<span>${esc(o)}</span></li>`).join('')}</ul></section>`
          : ''
      }
      <section class="panel">
        <h2>تفاصيل الدورة</h2>
        <dl class="facts">
          <div><dt>الجهة المانحة</dt><dd>${esc(c.provider)}</dd></div>
          <div><dt>المنصة</dt><dd>${esc(c.platform || '')}</dd></div>
          <div><dt>المدة التقريبية</dt><dd>${fmtHours(c.hours)}</dd></div>
          <div><dt>المستوى</dt><dd>${LEVEL_NAMES[c.level] || ''}</dd></div>
          <div><dt>اللغة</dt><dd>${esc(LANG_NAMES[c.lang] || '')}</dd></div>
          <div><dt>الشهادة</dt><dd>${esc(CERT_TYPES[c.cert]?.label || '')}</dd></div>
          <div><dt>مناسبة لـ</dt><dd>${audNames(c)}</dd></div>
          <div><dt>المجالات</dt><dd>${(c.cats || []).map((k) => esc(app.catMap.get(k)?.name || k)).join('، ')}</dd></div>
        </dl>
      </section>
      <section class="panel">
        <h2>كيف تحصل على ${c.cert === 'none' ? 'الساعات' : 'الشهادة'}</h2>
        <ol class="prose" style="padding-inline-start:20px;margin:0">
          <li>افتح الدورة من الزر «ابدأ الدورة» وسجّل في منصتها${c.cert === 'paid' ? ' واختر الدراسة المجانية (Audit) إن لم ترغب في الشهادة المدفوعة' : ''}. يُفضّل أن تستخدم بريد المدرسة.</li>
          <li>أكمل الوحدات والتقييمات المطلوبة على منصة الدورة.</li>
          <li>عُد إلى هنا واضغط «أكملتُ الدورة»${c.cert === 'none' ? '' : '، ثم الصق رابط شهادتك أو شارتك ليتحقق منها مسؤول التدريب'}. تُضاف الساعات إلى سجلك المهني.</li>
        </ol>
      </section>
      ${
        (c.links || []).length
          ? `<section class="panel"><h2>روابط إضافية</h2><div class="links-list">${c.links
              .map((l) => `<a href="${safeHref(l.url)}" target="_blank" rel="noopener noreferrer">${icon('external', 18)}${esc(l.label)}</a>`)
              .join('')}</div></section>`
          : ''
      }
      ${
        inPaths.length
          ? `<section class="panel"><h2>ضمن المسارات</h2><div class="chips">${inPaths.map((p) => `<a class="chip" href="#/path/${esc(p.id)}">${icon(p.icon || 'route', 16)}${esc(p.title)}</a>`).join('')}</div></section>`
          : ''
      }
    </div>
    <aside class="course-side">${actionCard(app, c, rec)}</aside>
  </div>
  ${courseRow(app, { title: 'دورات قريبة من هذه', courses: related, more: `#/explore?cat=${esc(c.cats?.[0] || '')}` })}
  <div class="section-tight"></div>`;
}

function actionCard(app, c, rec) {
  const status = rec?.status;
  const platform = c.platform || c.provider;
  let controls = '';
  if (!status) {
    controls = `<button class="btn btn-ghost" data-action="toggle-save" data-id="${esc(c.id)}">${icon('bookmark', 18)}أضفها إلى خطتي</button>`;
  } else if (status === 'saved') {
    controls = `<div class="status-line">${icon('bookmark', 18)}في خطتك</div>
      <div class="status-actions">
        <button class="btn btn-sm btn-ghost" data-action="set-status" data-id="${esc(c.id)}" data-status="in_progress">بدأتُ الدورة</button>
        <button class="btn btn-sm btn-ghost" data-action="remove-progress" data-id="${esc(c.id)}">إزالة من خطتي</button>
      </div>`;
  } else if (status === 'in_progress') {
    controls = `<div class="status-line">${icon('play', 18)}${STATUS_LABELS.in_progress}${rec.startedAt ? `<small class="hint">منذ ${esc(fmtDate(rec.startedAt))}</small>` : ''}</div>
      <button class="btn btn-ghost" data-action="complete" data-id="${esc(c.id)}">${icon('checkCircle', 18)}أكملتُ الدورة</button>
      <button class="link-btn" style="justify-self:center;font-size:.88rem" data-action="remove-progress" data-id="${esc(c.id)}">إلغاء المتابعة</button>`;
  } else {
    controls = `<div class="status-line" style="color:var(--ok)">${icon('checkCircle', 18)}أكملتها${rec.completedAt ? ` في ${esc(fmtDate(rec.completedAt))}` : ''}</div>
      <button class="btn btn-ghost" data-action="complete" data-id="${esc(c.id)}">${icon('edit', 18)}${rec.certUrl ? 'تعديل الشهادة والتأمل' : 'أضف رابط الشهادة'}</button>`;
  }
  return `<div class="action-card">
    <div class="cover">${cover(c, app.catMap, { size: 'hero' })}</div>
    <div class="action-body">
      <a class="btn btn-accent" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" data-action="open-course" data-id="${esc(c.id)}">${icon('external', 18)}ابدأ الدورة على ${esc(platform)}</a>
      ${controls}
      <div class="cert-box">
        <strong>${icon('award', 18)}${esc(CERT_TYPES[c.cert]?.label || '')}</strong>
        ${esc(c.certNote || '')}
      </div>
      <p class="hint" style="margin:0">راجعنا الرابط وشروط الشهادة في ${esc(VERIFIED_MONTH(c.verified))}. الشروط تحددها الجهة المانحة وقد تتغير.
      <button class="link-btn" style="font-size:.84rem" data-action="report" data-id="${esc(c.id)}">أبلغ عن رابط لا يعمل</button></p>
    </div>
  </div>`;
}

function myNotes(app, c, rec) {
  const stars = rec.rating ? `<span class="stars" aria-label="تقييمك ${rec.rating} من 5">${[1, 2, 3, 4, 5].map((i) => icon('star', 18, i <= rec.rating ? '' : 'off')).join('')}</span>` : '';
  return `<section class="panel my-notes">
    <h2>إنجازك في هذه الدورة</h2>
    <p style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
      ${rec.certUrl ? `<a class="btn btn-sm btn-ghost" href="${safeHref(rec.certUrl)}" target="_blank" rel="noopener noreferrer">${icon('award', 16)}شهادتي</a>` : ''}
      ${rec.certUrl ? (rec.certVerified ? `<span class="status-dot ok">تحقّق منها مسؤول التدريب</span>` : `<span class="status-dot warn">بانتظار التحقق</span>`) : ''}
      ${stars}
    </p>
    ${rec.reflection ? `<p style="white-space:pre-line;margin:0">${esc(rec.reflection)}</p>` : `<p class="hint" style="margin:0">لم تكتب تأملًا بعد. اكتب فكرة واحدة طبّقتها مع طلابك أو في عملك لتحصل على 15 نقطة.</p>`}
  </section>`;
}

// ───────────── modals ─────────────
function completeModal(app, c) {
  const rec = app.progress.get(c.id) || {};
  const hint = {
    free: 'انسخ رابط الشهادة من صفحة إنجازاتك على منصة الدورة.',
    badge: 'الصق رابط الشارة الرقمية (مثل Credly) أو صفحة الإنجاز.',
    exam: 'إن اجتزت اختبار الاعتماد فالصق رابط الشهادة. يمكنك تركه فارغًا إن اكتفيت بالتدريب المجاني.',
    paid: 'إن درستها مجانًا دون شهادة فاترك الحقل فارغًا، وستُحسب لك الساعات.',
    none: 'هذا مورد بلا شهادة، يمكنك ترك الحقل فارغًا.',
  }[c.cert];
  const done = rec.status === 'completed';
  openModal(`
    <h2>${done ? 'إنجازك في' : 'رائع! أكملت'} «${esc(courseTitle(c))}»</h2>
    <p class="sub">${done ? 'حدّث رابط الشهادة أو ما كتبته.' : 'سجّل إنجازك لتُضاف الساعات والنقاط إلى ملفك.'}</p>
    <form data-form="complete" data-id="${esc(c.id)}">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>رابط الشهادة أو الشارة (اختياري)</span>
        <input name="certUrl" type="url" dir="ltr" inputmode="url" placeholder="https://" value="${esc(rec.certUrl || '')}">
        <small>${esc(hint || '')}</small>
      </label>
      <label class="field"><span>ماذا ستطبّق مما تعلّمته؟</span>
        <textarea name="reflection" maxlength="3000" placeholder="مثال: سأبدأ حصة العلوم القادمة بسؤال تشخيصي سريع، وأعدّل خطة الدرس حسب إجابات الطلاب.">${esc(rec.reflection || '')}</textarea>
        <small>تأمل من سطر واحد على الأقل يمنحك 15 نقطة، ويظهر في سجلك المهني.</small>
      </label>
      <div class="field"><span class="field-label" id="rate-l">قيّم الدورة لزملائك</span>
        <div class="star-input" role="radiogroup" aria-labelledby="rate-l">
          ${[5, 4, 3, 2, 1]
            .map((i) => `<input type="radio" id="r${i}" name="rating" value="${i}" ${Number(rec.rating) === i ? 'checked' : ''}><label for="r${i}" title="${i} من 5">${icon('star', 30)}<span class="sr-only">${i} من 5</span></label>`)
            .join('')}
        </div>
      </div>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn btn-accent" type="submit">${done ? 'حفظ التعديلات' : 'سجّل إنجازي'}</button></div>
    </form>`);
}

export function suggestModal() {
  openModal(`
    <h2>اقترح دورة</h2>
    <p class="sub">تعرف دورة مجانية مفيدة بشهادة معتمدة؟ أرسلها لمسؤول التدريب ليراجعها ويضيفها.</p>
    <form data-form="suggest">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>اسم الدورة</span><input name="title" required maxlength="200"></label>
      <label class="field"><span>رابط الدورة</span><input name="url" type="url" dir="ltr" placeholder="https://" required></label>
      <label class="field"><span>الجهة المانحة (اختياري)</span><input name="provider" maxlength="120" placeholder="مثل: University of Cambridge"></label>
      <label class="field"><span>لماذا تنصح بها؟ (اختياري)</span><textarea name="note" maxlength="1000"></textarea></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn" type="submit">أرسل الاقتراح</button></div>
    </form>`);
}

function reportModal(c) {
  openModal(`
    <h2>أبلغ عن مشكلة</h2>
    <p class="sub">«${esc(courseTitle(c))}»</p>
    <form data-form="report" data-id="${esc(c.id)}">
      <div class="form-error" role="alert"></div>
      <div class="field"><span class="field-label">ما المشكلة؟</span>
        <label class="check"><input type="radio" name="kind" value="broken" checked>الرابط لا يعمل</label>
        <label class="check"><input type="radio" name="kind" value="changed">تغيّرت شروط الشهادة أو أصبحت مدفوعة</label>
        <label class="check"><input type="radio" name="kind" value="other">ملاحظة أخرى</label>
      </div>
      <label class="field"><span>تفاصيل (اختياري)</span><textarea name="message" maxlength="1000"></textarea></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">إلغاء</button><button class="btn" type="submit">أرسل البلاغ</button></div>
    </form>`);
}

// ───────────── actions ─────────────
export const actions = {
  'toggle-save': async (app, el) => {
    const id = el.dataset.id;
    const c = app.courseMap.get(id);
    if (!app.requireUser('أنشئ حسابك لتحفظ الدورات في خطتك وتتابع تقدّمك.', () => actions['toggle-save'](app, el))) return;
    const rec = app.progress.get(id);
    if (rec && rec.status !== 'saved') {
      app.go(`#/course/${id}`);
      return;
    }
    if (rec) {
      await app.setProgress(id, { status: 'remove' }, { quiet: true });
      toast('أزلناها من خطتك');
    } else {
      await app.setProgress(id, { status: 'saved' }, { quiet: true });
      toast(`أضفنا «${courseTitle(c)}» إلى خطتك`);
    }
    app.rerender();
  },
  'open-course': async (app, el) => {
    // The link opens the provider's page in a new tab; we only note that the learner started.
    const id = el.dataset.id;
    if (!app.user) return;
    const rec = app.progress.get(id);
    if (!rec || rec.status === 'saved') {
      await app.setProgress(id, { status: 'in_progress' }, { quiet: true });
      toast('بالتوفيق! نقلنا الدورة إلى «أتعلّمها الآن». عُد إلى هنا عندما تكملها.');
      app.rerender();
    }
  },
  'set-status': async (app, el) => {
    if (!app.requireUser('سجّل الدخول لتتابع تقدّمك.')) return;
    await app.setProgress(el.dataset.id, { status: el.dataset.status });
    app.rerender();
  },
  'remove-progress': async (app, el) => {
    const rec = app.progress.get(el.dataset.id);
    if (rec?.status === 'completed' && !confirm('ستُحذف الدورة من سجل إنجازاتك مع شهادتها وتأملك. هل أنت متأكد؟')) return;
    await app.setProgress(el.dataset.id, { status: 'remove' }, { quiet: true });
    toast('أزلنا الدورة من خطتك');
    app.rerender();
  },
  complete: (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (!c) return;
    if (!app.requireUser('سجّل الدخول لتسجّل إنجازك وتحصل على النقاط.', () => completeModal(app, c))) return;
    completeModal(app, c);
  },
  report: (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (!c) return;
    if (!app.requireUser('سجّل الدخول لترسل البلاغ.', () => reportModal(c))) return;
    reportModal(c);
  },
  suggest: (app) => {
    if (!app.requireUser('سجّل الدخول لتقترح دورة.', () => suggestModal())) return;
    suggestModal();
  },
};

export const forms = {
  complete: async (app, data, form) => {
    const id = form.dataset.id;
    const certUrl = String(data.certUrl || '').trim();
    if (certUrl && !/^https?:\/\//i.test(certUrl)) throw new Error('رابط الشهادة يجب أن يبدأ بـ https://');
    const before = app.stats();
    await app.setProgress(id, { status: 'completed', certUrl, reflection: data.reflection || '', rating: Number(data.rating) || 0 }, { quiet: true });
    closeModal();
    app.celebrate(before, app.stats());
    app.rerender();
  },
  report: async (app, data, form) => {
    await app.call('reports.create', { courseId: form.dataset.id, kind: data.kind, message: data.message });
    closeModal();
    toast('وصل بلاغك. شكرًا لأنك تساعدنا في إبقاء الروابط سليمة.');
  },
  suggest: async (app, data) => {
    await app.call('suggestions.create', data);
    closeModal();
    toast('وصل اقتراحك إلى مسؤول التدريب. شكرًا لك!');
  },
};

