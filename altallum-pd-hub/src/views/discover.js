// "Find your course in a minute": five quick questions, then a ranked plan and a suggested path.
import { esc, icon, fmtNum, nCourses, toast } from '../ui.js';
import { courseCard, isFreeCert, hasArabic, pathCard } from './components.js';

const quiz = { step: 0, role: '', interests: [], time: '', cert: '', lang: '' };

const ROLES = [
  { id: 'teacher', label: 'معلم/ة', hint: 'أدرّس مادة أو صفًا', icon: 'book', c1: '#24008A', c2: '#0A93E8' },
  { id: 'admin_staff', label: 'إداري/ة', hint: 'شؤون الطلاب، القبول، المالية، السكرتارية', icon: 'kanban', c1: '#8E1290', c2: '#24008A' },
  { id: 'leader', label: 'قيادة مدرسية', hint: 'منسق، رئيس قسم، وكيل، مدير', icon: 'compass', c1: '#E5096F', c2: '#F28A00' },
];

const TIMES = [
  { id: 'short', label: 'أقل من ساعة', hint: 'دورات قصيرة أنجزها في جلسة', icon: 'clock' },
  { id: 'mid', label: 'من ساعة إلى 3 ساعات', hint: 'دورة متوسطة خلال أسابيع', icon: 'calendar' },
  { id: 'long', label: 'أكثر من 3 ساعات', hint: 'مستعد لدورة جامعية كاملة', icon: 'trophy' },
];

function interestOptions(app) {
  const prefer = quiz.role === 'teacher' ? ['teach', 'subjects'] : ['admin', 'teach'];
  const cats = app.cats.filter((c) => prefer.includes(c.group));
  if (quiz.role !== 'teacher') return cats.filter((c) => c.group === 'admin' || ['ai', 'edtech', 'wellbeing', 'assessment'].includes(c.id));
  return cats;
}

function option(type, name, value, label, hint, ic, checked, colors = {}) {
  return `<label class="option" style="${colors.c1 ? `--c1:${colors.c1};--c2:${colors.c2}` : ''}">
    <input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''} data-change="quiz">
    <span class="opt-ic">${icon(ic, 22)}</span>
    <span>${esc(label)}${hint ? `<small>${esc(hint)}</small>` : ''}</span>
  </label>`;
}

const STEPS = [
  {
    title: 'ما دورك في المدرسة؟',
    sub: 'نرشّح لك دورات تناسب عملك اليومي.',
    body: () => ROLES.map((r) => option('radio', 'role', r.id, r.label, r.hint, r.icon, quiz.role === r.id, r)).join(''),
    ready: () => !!quiz.role,
  },
  {
    title: 'ما الذي تريد تطويره؟',
    sub: 'اختر مجالًا واحدًا أو أكثر.',
    body: (app) => interestOptions(app).map((c) => option('checkbox', 'interests', c.id, c.name, '', c.icon, quiz.interests.includes(c.id), c)).join(''),
    ready: () => quiz.interests.length > 0,
  },
  {
    title: 'كم من الوقت لديك أسبوعيًا للتعلّم؟',
    sub: 'كن واقعيًا، فالدورة القصيرة المكتملة أفضل من الطويلة المؤجلة.',
    body: () => TIMES.map((t) => option('radio', 'time', t.id, t.label, t.hint, t.icon, quiz.time === t.id)).join(''),
    ready: () => !!quiz.time,
  },
  {
    title: 'هل تحتاج شهادة مجانية؟',
    sub: 'بعض دورات الجامعات مجانية المحتوى لكن شهادتها برسوم.',
    body: () =>
      option('radio', 'cert', 'free', 'نعم، شهادة أو شارة مجانية فقط', 'نستبعد الدورات ذات الشهادة المدفوعة', 'award', quiz.cert === 'free') +
      option('radio', 'cert', 'any', 'المهم المحتوى', 'أقبل الدراسة المجانية دون شهادة', 'book', quiz.cert === 'any'),
    ready: () => !!quiz.cert,
  },
  {
    title: 'بأي لغة تفضّل أن تتعلم؟',
    sub: 'معظم الدورات العالمية بالإنجليزية، وبعضها له نسخة عربية.',
    body: () =>
      option('radio', 'lang', 'ar', 'العربية إن وُجدت', 'نقدّم الدورات المتاحة بالعربية', 'globe', quiz.lang === 'ar') +
      option('radio', 'lang', 'en', 'الإنجليزية مناسبة لي', 'كل الدورات متاحة لي', 'aa', quiz.lang === 'en'),
    ready: () => !!quiz.lang,
  },
];

function recommend(app) {
  const aud = quiz.role === 'teacher' ? 'teachers' : 'admins';
  const scored = app.catalog.courses.map((c) => {
    let s = 0;
    const cats = c.cats || [];
    const hits = cats.filter((k) => quiz.interests.includes(k)).length;
    s += hits * 6;
    if ((c.aud || []).includes(aud)) s += 3;
    const h = Number(c.hours) || 0;
    if (quiz.time === 'short') s += h <= 3 ? 3 : h <= 10 ? 0 : -4;
    if (quiz.time === 'mid') s += h <= 15 ? 2 : -1;
    if (quiz.time === 'long') s += h >= 5 ? 2 : 0;
    if (quiz.cert === 'free') s += isFreeCert(c) ? 4 : -6;
    if (quiz.lang === 'ar' && hasArabic(c)) s += 3;
    if (c.featured) s += 1;
    if (c.cambridge) s += 1;
    if (app.progress.get(c.id)?.status === 'completed') s -= 20;
    return { c, s, hits };
  });
  return scored
    .filter((x) => x.hits > 0 && x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 6)
    .map((x) => x.c);
}

function bestPath(app) {
  const aud = quiz.role === 'teacher' ? 'teachers' : 'admins';
  let best = null;
  let bestScore = 0;
  for (const p of app.catalog.paths) {
    if (!(p.aud || []).includes(aud)) continue;
    const score = p.courses.reduce((s, id) => s + (app.courseMap.get(id)?.cats || []).filter((k) => quiz.interests.includes(k)).length, 0);
    if (score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return best;
}

export function render(app) {
  if (quiz.step === 0 && !quiz.role && app.user?.track) quiz.role = app.user.track;
  if (quiz.step >= STEPS.length) return results(app);
  const step = STEPS[quiz.step];
  return `<div class="wrap quiz">
    <div class="quiz-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${quiz.step + 1}" aria-label="السؤال ${quiz.step + 1} من ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i <= quiz.step ? 'on' : ''}"></i>`).join('')}</div>
    <p class="hint" style="margin:0">السؤال ${fmtNum(quiz.step + 1)} من ${fmtNum(STEPS.length)}</p>
    <h1>${esc(step.title)}</h1>
    <p style="color:var(--muted)">${esc(step.sub)}</p>
    <div class="options">${step.body(app)}</div>
    <div class="quiz-nav">
      ${quiz.step > 0 ? `<button class="btn btn-ghost" data-action="quiz-back">${icon('chevR', 18)}السابق</button>` : '<span></span>'}
      <button class="btn btn-accent" data-action="quiz-next" ${step.ready() ? '' : 'disabled'}>${quiz.step === STEPS.length - 1 ? 'اعرض خطتي' : 'التالي'}${icon('chevL', 18)}</button>
    </div>
  </div>`;
}

function results(app) {
  const list = recommend(app);
  const path = bestPath(app);
  return `<div class="wrap quiz" style="max-width:1100px">
    <div class="quiz-progress">${STEPS.map(() => '<i class="on"></i>').join('')}</div>
    <h1>خطتك المقترحة</h1>
    <p style="color:var(--muted)">${list.length ? `اخترنا لك ${nCourses(list.length)} حسب إجاباتك. ابدأ بالأولى هذا الأسبوع.` : 'لم نجد تطابقًا كاملًا. جرّب اختيار مجالات أكثر أو قبول الدورات ذات الشهادة المدفوعة.'}</p>
    <div class="chips" style="margin:16px 0 22px">
      ${list.length ? `<button class="btn btn-accent" data-action="quiz-save">${icon('bookmark', 18)}أضفها كلها إلى خطتي</button>` : ''}
      <button class="btn btn-ghost" data-action="quiz-restart">${icon('refresh', 18)}أعد الإجابة</button>
    </div>
    ${list.length ? `<div class="grid-cards">${list.map((c) => courseCard(app, c)).join('')}</div>` : ''}
    ${path ? `<h2 style="margin-top:36px">ومسار يناسبك</h2><div class="path-grid" style="max-width:420px">${pathCard(app, path)}</div>` : ''}
  </div>`;
}

export const changes = {
  quiz: (app, el) => {
    const form = el.closest('.options');
    const name = el.name;
    if (el.type === 'checkbox') quiz[name] = [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value);
    else quiz[name] = el.value;
    if (name === 'role') quiz.interests = [];
    const next = document.querySelector('[data-action="quiz-next"]');
    if (next) next.disabled = !STEPS[quiz.step].ready();
  },
};

export const actions = {
  'quiz-next': (app) => {
    if (!STEPS[quiz.step]?.ready()) return;
    quiz.step++;
    app.rerender();
    window.scrollTo(0, 0);
  },
  'quiz-back': (app) => {
    quiz.step = Math.max(0, quiz.step - 1);
    app.rerender();
  },
  'quiz-restart': (app) => {
    Object.assign(quiz, { step: 0, role: '', interests: [], time: '', cert: '', lang: '' });
    app.rerender();
  },
  'quiz-save': async (app) => {
    if (!app.requireUser('أنشئ حسابك لتحفظ خطتك وتتابعها.', () => actions['quiz-save'](app))) return;
    let added = 0;
    for (const c of recommend(app)) {
      if (!app.progress.has(c.id)) {
        await app.setProgress(c.id, { status: 'saved' }, { quiet: true });
        added++;
      }
    }
    try {
      await app.call('me.update', { interests: quiz.interests, track: quiz.role });
      app.user.interests = quiz.interests;
      app.user.track = quiz.role;
    } catch {
      /* saving interests is a bonus */
    }
    toast(added ? `أضفنا ${nCourses(added)} إلى خطتك` : 'هذه الدورات في خطتك بالفعل');
    app.go('#/me?tab=saved');
  },
};
export const forms = {};
