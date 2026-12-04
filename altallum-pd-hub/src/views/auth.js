// Sign in / create account (as a dialog or as a full-page gate) and the celebration dialog.
import { TRACKS } from '../../shared/core.js';
import { esc, icon, openModal, closeModal, toast, fmtNum, LOGO, designCredit } from '../ui.js';
import { subjectOptions } from './me.js';

function authForm(app, mode, message = '') {
  const s = app.catalog.settings;
  const local = app.store.mode === 'local';
  if (mode === 'login') {
    return `<div class="auth-head"><img src="${LOGO}" alt=""><h2>أهلًا بعودتك</h2>${message ? `<p class="sub">${esc(message)}</p>` : ''}</div>
    <form data-form="login">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>البريد الإلكتروني</span><input name="email" type="email" dir="ltr" autocomplete="email" required></label>
      <label class="field"><span>كلمة المرور</span><input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn btn-block" type="submit">دخول</button>
      <p class="hint" style="text-align:center;margin:12px 0 0">نسيت كلمة المرور؟ اطلب من ${esc(s.ownerName || 'مسؤول المنصة')} تعيين كلمة جديدة.</p>
    </form>
    <p class="auth-switch">ليس لديك حساب؟ <button class="link-btn" data-action="auth" data-mode="register">أنشئ حسابًا</button></p>${designCredit(s, 'centered')}`;
  }
  const first = app.catalog.community?.members === 0;
  return `<div class="auth-head"><img src="${LOGO}" alt=""><h2>أنشئ حسابك في ${esc(s.platformName)}</h2><p class="sub">${esc(message || 'احفظ الدورات، وتابع ساعاتك وشهاداتك، واجمع الشارات.')}</p></div>
    ${first ? `<p class="cert-box" style="margin-bottom:14px">${icon('crown', 18)} أول حساب يُنشأ على المنصة يصبح حساب المسؤول الذي يدير الدورات والمستخدمين.</p>` : ''}
    <form data-form="register">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>الاسم الكامل</span><input name="name" autocomplete="name" required maxlength="80" placeholder="كما تريد أن يظهر في شهاداتك"></label>
      <label class="field"><span>البريد الإلكتروني</span><input name="email" type="email" dir="ltr" autocomplete="email" required><small>يفضّل بريد المدرسة، واستخدمه نفسه عند التسجيل في منصات الدورات.</small></label>
      <label class="field"><span>كلمة المرور</span><input name="password" type="password" autocomplete="new-password" minlength="8" required><small>8 أحرف على الأقل.</small></label>
      <div class="row-2">
        <label class="field"><span>دوري</span><select name="track">${Object.entries(TRACKS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label class="field"><span>المادة</span><select name="subject">${subjectOptions(app)}</select></label>
      </div>
      ${s.hasJoinCode && !first ? `<label class="field"><span>رمز الانضمام</span><input name="joinCode" required autocomplete="off"><small>رمز تحصل عليه من مسؤول التدريب في المدرسة.</small></label>` : ''}
      <button class="btn btn-accent btn-block" type="submit">أنشئ الحساب</button>
      ${local ? `<p class="hint" style="text-align:center;margin:12px 0 0">نسخة المعاينة: يُحفظ الحساب في هذا المتصفح فقط.</p>` : ''}
    </form>
    <p class="auth-switch">لديك حساب؟ <button class="link-btn" data-action="auth" data-mode="login">سجّل الدخول</button></p>${designCredit(s, 'centered')}`;
}

export function openAuth(app, mode = 'login', message = '') {
  openModal(authForm(app, mode, message));
}

export function renderGate(app, message = '') {
  const s = app.catalog.settings;
  return `<div class="gate"><div class="gate-card">${authForm(app, 'login', message || `منصة ${s.platformName || ''} خاصة بمنسوبي ${s.schoolName || 'المدرسة'}. سجّل الدخول للمتابعة.`)}</div></div>`;
}

export function openCelebration(app, { gained, badge, level, extraBadges }) {
  openModal(`<div class="celebrate">
    <div class="badge-medal">${icon(badge?.icon || 'trophy', 44)}</div>
    ${gained > 0 ? `<div class="points-pop">+${fmtNum(gained)} نقطة</div>` : ''}
    <h2 style="padding:0">${badge ? `حصلت على شارة «${esc(badge.name)}»` : `وصلت إلى مستوى «${esc(level.name)}»`}</h2>
    <p class="sub">${badge ? esc(badge.desc) : 'استمر، فكل دورة تكملها ترفع مستوى صفك ومدرستك.'}${level && badge ? ` وارتقيت إلى مستوى «${esc(level.name)}».` : ''}${extraBadges > 0 ? ` ومعها ${fmtNum(extraBadges)} شارة أخرى.` : ''}</p>
    <div class="form-actions" style="justify-content:center"><a class="btn btn-ghost" href="#/me?tab=badges" data-action="modal-close-go">شاراتي</a><button class="btn" data-action="modal-close">متابعة</button></div>
  </div>`);
}

async function afterSignIn(app, user, welcome) {
  closeModal();
  await app.onAuthChange();
  toast(welcome);
  const then = app.afterAuth;
  app.afterAuth = null;
  if (then) {
    try {
      await then();
    } catch (err) {
      toast(err?.message || 'حدث خطأ.', 'error');
    }
  }
}

export const actions = {
  auth: (app, el) => openAuth(app, el.dataset.mode || 'login'),
  'modal-close-go': (_app, el, ev) => {
    ev.preventDefault();
    closeModal();
    location.hash = el.getAttribute('href');
  },
};

export const forms = {
  login: async (app, data) => {
    const { user } = await app.call('auth.login', { email: data.email, password: data.password });
    await afterSignIn(app, user, `أهلًا ${user.name}`);
  },
  register: async (app, data) => {
    const { user } = await app.call('auth.register', data);
    await afterSignIn(app, user, user.role === 'admin' ? 'أنشأت حسابك، وأنت مسؤول المنصة. لوحة الإدارة في القائمة العلوية.' : `أهلًا بك يا ${user.name}! ابدأ بحفظ أول دورة في خطتك.`);
  },
};
