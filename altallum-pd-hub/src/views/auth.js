// Sign in / create account (as a dialog or as a full-page gate) and the celebration dialog.
import { TRACKS } from '../../shared/core.js';
import { esc, icon, openModal, closeModal, toast, fmtNum, LOGO, designCredit, trackName, userLevelName, st } from '../ui.js';
import { subjectOptions } from './me.js';
import { L, isAr, errText } from '../i18n.js';

function authForm(app, mode, message = '') {
  const s = app.catalog.settings;
  const local = app.store.mode === 'local';
  const owner = st(s, 'ownerName') || L('the platform admin', 'مسؤول المنصة');
  if (mode === 'login') {
    return `<div class="auth-head"><img src="${LOGO}" alt=""><h2>${L('Welcome back', 'أهلًا بعودتك')}</h2>${message ? `<p class="sub">${esc(message)}</p>` : ''}</div>
    <form data-form="login">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Email', 'البريد الإلكتروني')}</span><input name="email" type="email" dir="ltr" autocomplete="email" required></label>
      <label class="field"><span>${L('Password', 'كلمة المرور')}</span><input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn btn-block" type="submit">${L('Sign in', 'دخول')}</button>
      <p class="hint" style="text-align:center;margin:12px 0 0">${L(`Forgot your password? Ask ${esc(owner)} to set a new one.`, `نسيت كلمة المرور؟ اطلب من ${esc(owner)} تعيين كلمة جديدة.`)}</p>
    </form>
    <p class="auth-switch">${L('No account yet?', 'ليس لديك حساب؟')} <button class="link-btn" data-action="auth" data-mode="register">${L('Create an account', 'أنشئ حسابًا')}</button></p>${designCredit(s, 'centered')}`;
  }
  const first = app.catalog.community?.members === 0;
  return `<div class="auth-head"><img src="${LOGO}" alt=""><h2>${L(`Create your ${esc(st(s, 'platformName'))} account`, `أنشئ حسابك في ${esc(s.platformName)}`)}</h2><p class="sub">${esc(
    message || L('Save courses, follow your hours and certificates, and collect badges.', 'احفظ الدورات، وتابع ساعاتك وشهاداتك، واجمع الشارات.')
  )}</p></div>
    ${first ? `<p class="cert-box" style="margin-bottom:14px">${icon('crown', 18)} ${L('The first account created on the platform becomes the admin account that manages courses and users.', 'أول حساب يُنشأ على المنصة يصبح حساب المسؤول الذي يدير الدورات والمستخدمين.')}</p>` : ''}
    <form data-form="register">
      <div class="form-error" role="alert"></div>
      <label class="field"><span>${L('Full name', 'الاسم الكامل')}</span><input name="name" autocomplete="name" required maxlength="80" placeholder="${L('As it should appear on your certificates', 'كما تريد أن يظهر في شهاداتك')}"></label>
      <label class="field"><span>${L('Email', 'البريد الإلكتروني')}</span><input name="email" type="email" dir="ltr" autocomplete="email" required><small>${L(
        'Your school email is best. Use the same one when you enrol on course platforms.',
        'يفضّل بريد المدرسة، واستخدمه نفسه عند التسجيل في منصات الدورات.'
      )}</small></label>
      <label class="field"><span>${L('Password', 'كلمة المرور')}</span><input name="password" type="password" autocomplete="new-password" minlength="8" required><small>${L('At least 8 characters.', '8 أحرف على الأقل.')}</small></label>
      <div class="row-2">
        <label class="field"><span>${L('My role', 'دوري')}</span><select name="track">${Object.keys(TRACKS).map((k) => `<option value="${k}">${esc(trackName(k))}</option>`).join('')}</select></label>
        <label class="field"><span>${L('Subject', 'المادة')}</span><select name="subject">${subjectOptions(app)}</select></label>
      </div>
      ${
        s.hasJoinCode && !first
          ? `<label class="field"><span>${L('Join code', 'رمز الانضمام')}</span><input name="joinCode" required autocomplete="off"><small>${L('You get this code from the school’s training lead.', 'رمز تحصل عليه من مسؤول التدريب في المدرسة.')}</small></label>`
          : ''
      }
      ${
        s.requireApproval && !first
          ? `<p class="hint approval-note">${icon('shield', 18)}<span>${L(
              `${esc(owner)} checks every new account. You can use the platform once yours is approved.`,
              `يراجع ${esc(owner)} كل حساب جديد، وتستطيع استخدام المنصة بعد الموافقة على حسابك.`
            )}</span></p>`
          : ''
      }
      <button class="btn btn-accent btn-block" type="submit">${L('Create account', 'أنشئ الحساب')}</button>
      ${local ? `<p class="hint" style="text-align:center;margin:12px 0 0">${L('Preview copy: the account is kept in this browser only.', 'نسخة المعاينة: يُحفظ الحساب في هذا المتصفح فقط.')}</p>` : ''}
    </form>
    <p class="auth-switch">${L('Already have an account?', 'لديك حساب؟')} <button class="link-btn" data-action="auth" data-mode="login">${L('Sign in', 'سجّل الدخول')}</button></p>${designCredit(s, 'centered')}`;
}

export function openAuth(app, mode = 'login', message = '') {
  openModal(authForm(app, mode, message));
}

export function renderGate(app, message = '') {
  const s = app.catalog.settings;
  const school = isAr() ? s.schoolName : s.schoolNameEn || s.schoolName;
  const def = L(
    `${st(s, 'platformName') || 'This platform'} is for the staff of ${school || 'the school'}. Sign in to continue.`,
    `منصة ${s.platformName || ''} خاصة بمنسوبي ${s.schoolName || 'المدرسة'}. سجّل الدخول للمتابعة.`
  );
  return `<div class="gate"><div class="gate-card">${authForm(app, 'login', message || def)}</div></div>`;
}

// Shown instead of every page while an admin has not approved the account yet.
export function renderPending(app) {
  const s = app.catalog.settings;
  const u = app.user;
  const owner = st(s, 'ownerName') || L('the platform admin', 'مسؤول المنصة');
  const school = isAr() ? s.schoolName : s.schoolNameEn || s.schoolName;
  return `<div class="gate"><div class="gate-card pending-card">
    <div class="auth-head"><img src="${LOGO}" alt=""><h2>${L('Your account is waiting for approval', 'حسابك بانتظار الموافقة')}</h2></div>
    <p>${L(
      `Thank you, ${esc(u.name)}. ${esc(owner)} checks every new account so that everyone here works at ${esc(school || 'the school')}. Once yours is approved, sign in as usual and start learning.`,
      `شكرًا يا ${esc(u.name)}. يراجع ${esc(owner)} كل حساب جديد حتى يكون كل الأعضاء من منسوبي ${esc(s.schoolName || 'المدرسة')}. بعد الموافقة على حسابك ادخل كالمعتاد وابدأ التعلّم.`
    )}</p>
    <dl class="pending-facts">
      <div><dt>${L('Name', 'الاسم')}</dt><dd>${esc(u.name)}</dd></div>
      <div><dt>${L('Email', 'البريد')}</dt><dd class="en" dir="ltr">${esc(u.email)}</dd></div>
    </dl>
    <p class="hint">${L('If you used the wrong name or email, tell the training lead so they can decline this account, then sign up again.', 'إن كتبت الاسم أو البريد خطأً فأخبر مسؤول التدريب ليرفض هذا الحساب، ثم سجّل من جديد.')}</p>
    <div class="form-actions" style="justify-content:center"><button class="btn btn-ghost" data-action="logout">${L('Sign out', 'تسجيل الخروج')}</button><button class="btn" data-action="pending-check">${icon('refresh', 16)}${L('Check again', 'تحقّق مرة أخرى')}</button></div>
    ${designCredit(s, 'centered')}
  </div></div>`;
}

export function openCelebration(app, { gained, badge, level, extraBadges }) {
  const bName = badge ? (isAr() ? badge.name : badge.nameEn || badge.name) : '';
  const bDesc = badge ? (isAr() ? badge.desc : badge.descEn || badge.desc) : '';
  const lName = level ? userLevelName(level) : '';
  openModal(`<div class="celebrate">
    <div class="badge-medal">${icon(badge?.icon || 'trophy', 44)}</div>
    ${gained > 0 ? `<div class="points-pop">${L(`+${fmtNum(gained)} points`, `+${fmtNum(gained)} نقطة`)}</div>` : ''}
    <h2 style="padding:0">${badge ? L(`You earned the “${esc(bName)}” badge`, `حصلت على شارة «${esc(bName)}»`) : L(`You reached the “${esc(lName)}” level`, `وصلت إلى مستوى «${esc(lName)}»`)}</h2>
    <p class="sub">${badge ? esc(bDesc) : L('Keep going: every course you complete lifts your class and your school.', 'استمر، فكل دورة تكملها ترفع مستوى صفك ومدرستك.')}${
      level && badge ? L(` You also moved up to the “${esc(lName)}” level.`, ` وارتقيت إلى مستوى «${esc(lName)}».`) : ''
    }${extraBadges > 0 ? L(` Plus ${fmtNum(extraBadges)} more badge${extraBadges > 1 ? 's' : ''}.`, ` ومعها ${fmtNum(extraBadges)} شارة أخرى.`) : ''}</p>
    <div class="form-actions" style="justify-content:center"><a class="btn btn-ghost" href="#/me?tab=badges" data-action="modal-close-go">${L('My badges', 'شاراتي')}</a><button class="btn" data-action="modal-close">${L('Continue', 'متابعة')}</button></div>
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
      toast(errText(err), 'error');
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
    await afterSignIn(app, user, L(`Welcome, ${user.name}`, `أهلًا ${user.name}`));
  },
  register: async (app, data) => {
    const { user } = await app.call('auth.register', data);
    await afterSignIn(
      app,
      user,
      user.role === 'admin'
        ? L('Your account is ready and you are the platform admin. Admin is in the top menu.', 'أنشأت حسابك، وأنت مسؤول المنصة. لوحة الإدارة في القائمة العلوية.')
        : user.status === 'pending'
        ? L('Account created. It is waiting for approval.', 'أنشأنا حسابك، وهو بانتظار الموافقة.')
        : L(`Welcome, ${user.name}! Start by saving your first course to your plan.`, `أهلًا بك يا ${user.name}! ابدأ بحفظ أول دورة في خطتك.`)
    );
  },
};
