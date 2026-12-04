// Course page and everything a learner does with a course: plan, start, complete, add certificate, reflect, report.
import { esc, icon, cover, fmtHours, fmtDate, levelName, langName, statusName, certLabel, catName, openModal, closeModal, toast, safeHref, ribbonMark, askConfirm } from '../ui.js';
import { courseTitle, pathTitle, altTitle, audLabel, kindLabel, hasArabic } from './components.js';
import { L, tx, locale, fwdIcon } from '../i18n.js';

function audNames(c) {
  const a = c.aud || [];
  if (a.includes('teachers') && a.includes('admins')) return L('Teachers and administrators', 'المعلمين والإداريين');
  return a.includes('admins') ? L('Administrators and leaders', 'الإداريين والقيادات') : L('Teachers', 'المعلمين');
}

const verifiedMonth = (v) => {
  if (!v) return '';
  const [y, m] = String(v).split('-').map(Number);
  try {
    return new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(new Date(y, (m || 1) - 1, 1));
  } catch {
    return v;
  }
};

export function render(app, route) {
  const c = app.courseMap.get(route.params[0]);
  if (!c) {
    return `<div class="wrap section"><div class="empty">${icon('search', 40)}<h3>${L('We could not find this course', 'لم نجد هذه الدورة')}</h3><p>${L('The admin may have removed it, or its link changed.', 'ربما حذفها مسؤول المنصة أو تغيّر رابطها.')}</p><a class="btn btn-sm" href="#/certificates">${L('Back to certificates', 'العودة إلى الشهادات')}</a></div></div>`;
  }
  const cat = app.catMap.get(c.cats?.[0]) || { c1: '#24008A', c2: '#B5179E', name: '' };
  const rec = app.progress.get(c.id);
  const title = courseTitle(c);
  const inPaths = app.catalog.paths.filter((p) => p.courses.includes(c.id));
  const kind = kindLabel(c);
  const outcomes = tx(c, 'outcomes') || [];

  return `
  <section class="course-hero" style="--c1:${cat.c1};--c2:${cat.c2}">
    ${ribbonMark('hero-ribbons')}
    <div class="wrap">
      <div>
        <nav class="crumbs" aria-label="${L('Breadcrumb', 'مسار التنقل')}"><a href="#/certificates">${L('Certificates', 'الشهادات')}</a>${icon(fwdIcon(), 14)}<a href="#/certificates?cat=${esc(cat.id || '')}">${esc(catName(cat))}</a></nav>
        <div class="chips" style="margin-bottom:12px">
          ${c.isNew ? `<span class="pill tag-new">${L('New', 'جديد')}</span>` : ''}
          ${c.cambridge ? `<span class="pill tag-cam">${L('Cambridge', 'كامبريدج')}</span>` : ''}
          ${kind ? `<span class="pill tag-cam">${kind}</span>` : ''}
          ${c.featured ? `<span class="pill tag-cam">${icon('star', 14)}${L('Picked by the training lead', 'من مختارات مسؤول التدريب')}</span>` : ''}
        </div>
        <h1>${esc(title)}</h1>
        ${altTitle(c)}
        <p class="lead">${esc(tx(c, 'summary'))}</p>
        <div class="meta">
          <span>${icon('award', 18)}${esc(c.provider)}</span>
          <span>${icon('clock', 18)}${fmtHours(c.hours)}</span>
          <span>${icon('bars', 18)}${levelName(c.level)}</span>
          <span>${icon('globe', 18)}${esc(langName(c.lang))}${c.lang === 'en' && hasArabic(c) ? L(', with an Arabic version', ' مع نسخة عربية') : ''}</span>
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
        outcomes.length
          ? `<section class="panel"><h2>${L('What you will learn', 'ماذا ستتعلّم')}</h2><ul class="outcomes">${outcomes.map((o) => `<li>${icon('check', 18)}<span>${esc(o)}</span></li>`).join('')}</ul></section>`
          : ''
      }
      <section class="panel">
        <h2>${L('Course details', 'تفاصيل الدورة')}</h2>
        <dl class="facts">
          <div><dt>${L('Provider', 'الجهة المانحة')}</dt><dd>${esc(c.provider)}</dd></div>
          <div><dt>${L('Platform', 'المنصة')}</dt><dd>${esc(c.platform || '')}</dd></div>
          <div><dt>${L('Approximate length', 'المدة التقريبية')}</dt><dd>${fmtHours(c.hours)}</dd></div>
          <div><dt>${L('Level', 'المستوى')}</dt><dd>${levelName(c.level)}</dd></div>
          <div><dt>${L('Language', 'اللغة')}</dt><dd>${esc(langName(c.lang))}</dd></div>
          <div><dt>${L('Certificate', 'الشهادة')}</dt><dd>${esc(certLabel(c.cert))}</dd></div>
          <div><dt>${L('Suitable for', 'مناسبة لـ')}</dt><dd>${audNames(c)}</dd></div>
          <div><dt>${L('Fields', 'المجالات')}</dt><dd>${(c.cats || []).map((k) => `<a href="#/certificates?cat=${esc(k)}">${esc(catName(app.catMap.get(k)) || k)}</a>`).join(L(', ', '، '))}</dd></div>
        </dl>
      </section>
      <section class="panel">
        <h2>${c.cert === 'none' ? L('How to get the hours', 'كيف تحصل على الساعات') : L('How to get the certificate', 'كيف تحصل على الشهادة')}</h2>
        <ol class="prose" style="padding-inline-start:20px;margin:0">
          <li>${L(
            `Open the course with the “Start the course” button and sign up on its platform${c.cert === 'paid' ? ', choosing free study (audit) if you do not want the paid certificate' : ''}. Your school email is best.`,
            `افتح الدورة من الزر «ابدأ الدورة» وسجّل في منصتها${c.cert === 'paid' ? ' واختر الدراسة المجانية (Audit) إن لم ترغب في الشهادة المدفوعة' : ''}. يُفضّل أن تستخدم بريد المدرسة.`
          )}</li>
          <li>${L('Complete the units and assessments on the course platform.', 'أكمل الوحدات والتقييمات المطلوبة على منصة الدورة.')}</li>
          <li>${L(
            `Come back here and press “I completed the course”${c.cert === 'none' ? '' : ', then paste the link to your certificate or badge so the training lead can check it'}. The hours are added to your professional record.`,
            `عُد إلى هنا واضغط «أكملتُ الدورة»${c.cert === 'none' ? '' : '، ثم الصق رابط شهادتك أو شارتك ليتحقق منها مسؤول التدريب'}. تُضاف الساعات إلى سجلك المهني.`
          )}</li>
        </ol>
      </section>
      ${
        (c.links || []).length
          ? `<section class="panel"><h2>${L('More links', 'روابط إضافية')}</h2><div class="links-list">${c.links
              .map((l) => `<a href="${safeHref(l.url)}" target="_blank" rel="noopener noreferrer">${icon('external', 18)}${esc(l.label)}</a>`)
              .join('')}</div></section>`
          : ''
      }
      ${
        inPaths.length
          ? `<section class="panel"><h2>${L('Part of these paths', 'ضمن المسارات')}</h2><div class="chips">${inPaths.map((p) => `<a class="chip" href="#/path/${esc(p.id)}">${icon(p.icon || 'route', 16)}${esc(pathTitle(p))}</a>`).join('')}</div></section>`
          : ''
      }
    </div>
    <aside class="course-side">${actionCard(app, c, rec)}</aside>
  </div>
  <div class="section-tight"></div>`;
}

function actionCard(app, c, rec) {
  const status = rec?.status;
  const platform = c.platform || c.provider;
  let controls = '';
  if (!status) {
    controls = `<button class="btn btn-ghost" data-action="toggle-save" data-id="${esc(c.id)}">${icon('bookmark', 18)}${L('Add to my plan', 'أضفها إلى خطتي')}</button>`;
  } else if (status === 'saved') {
    controls = `<div class="status-line">${icon('bookmark', 18)}${L('In your plan', 'في خطتك')}</div>
      <div class="status-actions">
        <button class="btn btn-sm btn-ghost" data-action="set-status" data-id="${esc(c.id)}" data-status="in_progress">${L('I started it', 'بدأتُ الدورة')}</button>
        <button class="btn btn-sm btn-ghost" data-action="remove-progress" data-id="${esc(c.id)}">${L('Remove from my plan', 'إزالة من خطتي')}</button>
      </div>`;
  } else if (status === 'in_progress') {
    controls = `<div class="status-line">${icon('play', 18)}${statusName('in_progress')}${rec.startedAt ? `<small class="hint">${L('since', 'منذ')} ${esc(fmtDate(rec.startedAt))}</small>` : ''}</div>
      <button class="btn btn-ghost" data-action="complete" data-id="${esc(c.id)}">${icon('checkCircle', 18)}${L('I completed the course', 'أكملتُ الدورة')}</button>
      <button class="link-btn" style="justify-self:center;font-size:.88rem" data-action="remove-progress" data-id="${esc(c.id)}">${L('Stop following', 'إلغاء المتابعة')}</button>`;
  } else {
    controls = `<div class="status-line" style="color:var(--ok)">${icon('checkCircle', 18)}${L('Completed', 'أكملتها')}${rec.completedAt ? ` ${L('on', 'في')} ${esc(fmtDate(rec.completedAt))}` : ''}</div>
      <button class="btn btn-ghost" data-action="complete" data-id="${esc(c.id)}">${icon('edit', 18)}${rec.certUrl ? L('Edit certificate and reflection', 'تعديل الشهادة والتأمل') : L('Add the certificate link', 'أضف رابط الشهادة')}</button>`;
  }
  return `<div class="action-card">
    <div class="cover">${cover(c, app.catMap, { size: 'hero' })}</div>
    <div class="action-body">
      <a class="btn btn-accent" href="${safeHref(c.url)}" target="_blank" rel="noopener noreferrer" data-action="open-course" data-id="${esc(c.id)}">${icon('external', 18)}${L('Start the course on', 'ابدأ الدورة على')} ${esc(platform)}</a>
      ${controls}
      <div class="cert-box">
        <strong>${icon('award', 18)}${esc(certLabel(c.cert))}</strong>
        ${esc(tx(c, 'certNote'))}
      </div>
      <p class="hint" style="margin:0">${L(
        `We checked the link and certificate terms in ${esc(verifiedMonth(c.verified))}. The provider sets the terms, and they may change.`,
        `راجعنا الرابط وشروط الشهادة في ${esc(verifiedMonth(c.verified))}. الشروط تحددها الجهة المانحة وقد تتغير.`
      )}
      <button class="link-btn" style="font-size:.84rem" data-action="report" data-id="${esc(c.id)}">${L('Report a broken link', 'أبلغ عن رابط لا يعمل')}</button></p>
    </div>
  </div>`;
}

function myNotes(app, c, rec) {
  const stars = rec.rating
    ? `<span class="stars" aria-label="${L(`Your rating: ${rec.rating} of 5`, `تقييمك ${rec.rating} من 5`)}">${[1, 2, 3, 4, 5].map((i) => icon('star', 18, i <= rec.rating ? '' : 'off')).join('')}</span>`
    : '';
  return `<section class="panel my-notes">
    <h2>${L('Your achievement in this course', 'إنجازك في هذه الدورة')}</h2>
    <p style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
      ${rec.certUrl ? `<a class="btn btn-sm btn-ghost" href="${safeHref(rec.certUrl)}" target="_blank" rel="noopener noreferrer">${icon('award', 16)}${L('My certificate', 'شهادتي')}</a>` : ''}
      ${rec.certUrl ? (rec.certVerified ? `<span class="status-dot ok">${L('Checked by the training lead', 'تحقّق منها مسؤول التدريب')}</span>` : `<span class="status-dot warn">${L('Waiting to be checked', 'بانتظار التحقق')}</span>`) : ''}
      ${stars}
    </p>
    ${
      rec.reflection
        ? `<p style="white-space:pre-line;margin:0">${esc(rec.reflection)}</p>`
        : `<p class="hint" style="margin:0">${L('You have not written a reflection yet. Write one idea you applied with your students or at work to earn 15 points.', 'لم تكتب تأملًا بعد. اكتب فكرة واحدة طبّقتها مع طلابك أو في عملك لتحصل على 15 نقطة.')}</p>`
    }
  </section>`;
}

// ───────────── modals ─────────────
function completeModal(app, c) {
  const rec = app.progress.get(c.id) || {};
  const hint = {
    free: L('Copy the certificate link from your achievements page on the course platform.', 'انسخ رابط الشهادة من صفحة إنجازاتك على منصة الدورة.'),
    badge: L('Paste the link to the digital badge (for example on Credly) or the achievement page.', 'الصق رابط الشارة الرقمية (مثل Credly) أو صفحة الإنجاز.'),
    exam: L('If you passed the certification exam, paste the certificate link. Leave it empty if you only did the free training.', 'إن اجتزت اختبار الاعتماد فالصق رابط الشهادة. يمكنك تركه فارغًا إن اكتفيت بالتدريب المجاني.'),
    paid: L('If you studied it for free without a certificate, leave this empty; the hours still count.', 'إن درستها مجانًا دون شهادة فاترك الحقل فارغًا، وستُحسب لك الساعات.'),
    none: L('This resource has no certificate, so you can leave this empty.', 'هذا مورد بلا شهادة، يمكنك ترك الحقل فارغًا.'),
  }[c.cert];
  const done = rec.status === 'completed';
  const of5 = (i) => L(`${i} of 5`, `${i} من 5`);
  openModal(`
    <h2>${done ? L('Your achievement in', 'إنجازك في') : L('Well done! You completed', 'رائع! أكملت')} “${esc(courseTitle(c))}”</h2>
    <p class="sub">${done ? L('Update the certificate link or what you wrote.', 'حدّث رابط الشهادة أو ما كتبته.') : L('Record it so the hours and points are added to your profile.', 'سجّل إنجازك لتُضاف الساعات والنقاط إلى ملفك.')}</p>
    <form data-form="complete" data-id="${esc(c.id)}">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Certificate or badge link (optional)', 'رابط الشهادة أو الشارة (اختياري)')}</span>
        <input name="certUrl" type="url" dir="ltr" inputmode="url" placeholder="https://" value="${esc(rec.certUrl || '')}">
        <small>${esc(hint || '')}</small>
      </label>
      <label class="field"><span>${L('What will you apply from what you learned?', 'ماذا ستطبّق مما تعلّمته؟')}</span>
        <textarea name="reflection" maxlength="3000" placeholder="${L('For example: I will open my next science lesson with a quick diagnostic question and adjust the plan to the answers.', 'مثال: سأبدأ حصة العلوم القادمة بسؤال تشخيصي سريع، وأعدّل خطة الدرس حسب إجابات الطلاب.')}">${esc(rec.reflection || '')}</textarea>
        <small>${L('A reflection of at least one line gives you 15 points and appears in your professional record.', 'تأمل من سطر واحد على الأقل يمنحك 15 نقطة، ويظهر في سجلك المهني.')}</small>
      </label>
      <div class="field"><span class="field-label" id="rate-l">${L('Rate the course for your colleagues', 'قيّم الدورة لزملائك')}</span>
        <div class="star-input" role="radiogroup" aria-labelledby="rate-l">
          ${[5, 4, 3, 2, 1]
            .map((i) => `<input type="radio" id="r${i}" name="rating" value="${i}" ${Number(rec.rating) === i ? 'checked' : ''}><label for="r${i}" title="${of5(i)}">${icon('star', 30)}<span class="sr-only">${of5(i)}</span></label>`)
            .join('')}
        </div>
      </div>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn btn-accent" type="submit">${done ? L('Save changes', 'حفظ التعديلات') : L('Record my achievement', 'سجّل إنجازي')}</button></div>
    </form>`);
}

export function suggestModal() {
  openModal(`
    <h2>${L('Suggest a course', 'اقترح دورة')}</h2>
    <p class="sub">${L('Know a useful free course with an accredited certificate? Send it to the training lead to review and add.', 'تعرف دورة مجانية مفيدة بشهادة معتمدة؟ أرسلها لمسؤول التدريب ليراجعها ويضيفها.')}</p>
    <form data-form="suggest">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Course name', 'اسم الدورة')}</span><input name="title" required maxlength="200"></label>
      <label class="field"><span>${L('Course link', 'رابط الدورة')}</span><input name="url" type="url" dir="ltr" placeholder="https://" required></label>
      <label class="field"><span>${L('Provider (optional)', 'الجهة المانحة (اختياري)')}</span><input name="provider" maxlength="120" placeholder="${L('For example: University of Cambridge', 'مثل: University of Cambridge')}"></label>
      <label class="field"><span>${L('Why do you recommend it? (optional)', 'لماذا تنصح بها؟ (اختياري)')}</span><textarea name="note" maxlength="1000"></textarea></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn" type="submit">${L('Send suggestion', 'أرسل الاقتراح')}</button></div>
    </form>`);
}

function reportModal(c) {
  openModal(`
    <h2>${L('Report a problem', 'أبلغ عن مشكلة')}</h2>
    <p class="sub">“${esc(courseTitle(c))}”</p>
    <form data-form="report" data-id="${esc(c.id)}">
      <div class="form-error" role="alert"></div>
      <div class="field"><span class="field-label">${L('What is the problem?', 'ما المشكلة؟')}</span>
        <label class="check"><input type="radio" name="kind" value="broken" checked>${L('The link does not work', 'الرابط لا يعمل')}</label>
        <label class="check"><input type="radio" name="kind" value="changed">${L('The certificate terms changed or it is now paid', 'تغيّرت شروط الشهادة أو أصبحت مدفوعة')}</label>
        <label class="check"><input type="radio" name="kind" value="other">${L('Something else', 'ملاحظة أخرى')}</label>
      </div>
      <label class="field"><span>${L('Details (optional)', 'تفاصيل (اختياري)')}</span><textarea name="message" maxlength="1000"></textarea></label>
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-action="modal-close">${L('Cancel', 'إلغاء')}</button><button class="btn" type="submit">${L('Send report', 'أرسل البلاغ')}</button></div>
    </form>`);
}

// ───────────── actions ─────────────
export const actions = {
  'toggle-save': async (app, el) => {
    const id = el.dataset.id;
    const c = app.courseMap.get(id);
    if (!app.requireUser(L('Create your account to save courses to your plan and track your progress.', 'أنشئ حسابك لتحفظ الدورات في خطتك وتتابع تقدّمك.'), () => actions['toggle-save'](app, el))) return;
    const rec = app.progress.get(id);
    if (rec && rec.status !== 'saved') {
      app.go(`#/course/${id}`);
      return;
    }
    if (rec) {
      await app.setProgress(id, { status: 'remove' }, { quiet: true });
      toast(L('Removed from your plan', 'أزلناها من خطتك'));
    } else {
      await app.setProgress(id, { status: 'saved' }, { quiet: true });
      toast(L(`Added “${courseTitle(c)}” to your plan`, `أضفنا «${courseTitle(c)}» إلى خطتك`));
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
      toast(L('Good luck! We moved the course to “Learning now”. Come back here when you finish it.', 'بالتوفيق! نقلنا الدورة إلى «أتعلّمها الآن». عُد إلى هنا عندما تكملها.'));
      app.rerender();
    }
  },
  'set-status': async (app, el) => {
    if (!app.requireUser(L('Sign in to track your progress.', 'سجّل الدخول لتتابع تقدّمك.'))) return;
    await app.setProgress(el.dataset.id, { status: el.dataset.status });
    app.rerender();
  },
  'remove-progress': async (app, el) => {
    const rec = app.progress.get(el.dataset.id);
    if (
      rec?.status === 'completed' &&
      !(await askConfirm(
        L('Remove this completed course?', 'إزالة هذه الدورة المكتملة؟'),
        L('It will be removed from your achievements, with its certificate and reflection.', 'ستُحذف من سجل إنجازاتك مع شهادتها وتأملك.'),
        L('Remove', 'إزالة')
      ))
    )
      return;
    await app.setProgress(el.dataset.id, { status: 'remove' }, { quiet: true });
    toast(L('Removed the course from your plan', 'أزلنا الدورة من خطتك'));
    app.rerender();
  },
  complete: (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (!c) return;
    if (!app.requireUser(L('Sign in to record your achievement and earn points.', 'سجّل الدخول لتسجّل إنجازك وتحصل على النقاط.'), () => completeModal(app, c))) return;
    completeModal(app, c);
  },
  report: (app, el) => {
    const c = app.courseMap.get(el.dataset.id);
    if (!c) return;
    if (!app.requireUser(L('Sign in to send the report.', 'سجّل الدخول لترسل البلاغ.'), () => reportModal(c))) return;
    reportModal(c);
  },
  suggest: (app) => {
    if (!app.requireUser(L('Sign in to suggest a course.', 'سجّل الدخول لتقترح دورة.'), () => suggestModal())) return;
    suggestModal();
  },
};

export const forms = {
  complete: async (app, data, form) => {
    const id = form.dataset.id;
    const certUrl = String(data.certUrl || '').trim();
    if (certUrl && !/^https?:\/\//i.test(certUrl)) throw new Error(L('The certificate link must start with https://', 'رابط الشهادة يجب أن يبدأ بـ https://'));
    const before = app.stats();
    await app.setProgress(id, { status: 'completed', certUrl, reflection: data.reflection || '', rating: Number(data.rating) || 0 }, { quiet: true });
    closeModal();
    app.celebrate(before, app.stats());
    app.rerender();
  },
  report: async (app, data, form) => {
    await app.call('reports.create', { courseId: form.dataset.id, kind: data.kind, message: data.message });
    closeModal();
    toast(L('Report received. Thank you for helping us keep the links working.', 'وصل بلاغك. شكرًا لأنك تساعدنا في إبقاء الروابط سليمة.'));
  },
  suggest: async (app, data) => {
    await app.call('suggestions.create', data);
    closeModal();
    toast(L('Your suggestion reached the training lead. Thank you!', 'وصل اقتراحك إلى مسؤول التدريب. شكرًا لك!'));
  },
};
