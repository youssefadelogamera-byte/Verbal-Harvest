// Interface language. English is the default; the choice is remembered in this browser.
// Views write both versions side by side with L('English', 'العربية').

const KEY = 'irtiqa-lang';

function stored() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

let current = stored() === 'ar' ? 'ar' : 'en';

export const lang = () => current;
export const isAr = () => current === 'ar';
export const L = (en, ar) => (current === 'ar' ? ar : en);
export const locale = () => (current === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB');

export function applyLang() {
  const html = document.documentElement;
  html.lang = current;
  html.dir = current === 'ar' ? 'rtl' : 'ltr';
  // The static parts of index.html that the views do not redraw.
  const skip = document.querySelector('.skip-link');
  if (skip) skip.textContent = L('Skip to content', 'انتقل إلى المحتوى');
  document.getElementById('tabbar')?.setAttribute('aria-label', L('Quick navigation', 'التنقل السريع'));
  const loading = document.querySelector('.boot p');
  if (loading) loading.textContent = L('Loading the platform…', 'جارٍ تحميل المنصة…');
}

export function setLang(next) {
  current = next === 'ar' ? 'ar' : 'en';
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* the choice then lasts until the page is closed */
  }
  applyLang();
}

// Content carries both languages: the English version in `<field>En`, the Arabic in `<field>Ar`,
// and the base field in whichever language it was first written. Pick the right one, falling back
// to the base field when the translation is missing.
export function tx(obj, field) {
  if (!obj) return '';
  const v = current === 'ar' ? obj[field + 'Ar'] : obj[field + 'En'];
  if (Array.isArray(v) ? v.length : v) return v;
  return obj[field] ?? '';
}

// The message of an error from the core, in the interface language.
export function errText(err) {
  if (!err) return L('Something went wrong.', 'حدث خطأ غير متوقع.');
  return (current === 'ar' ? err.message : err.messageEn || err.message) || L('Something went wrong.', 'حدث خطأ غير متوقع.');
}

// "Next" in reading order: right in English, left in Arabic.
export const fwdIcon = () => (current === 'ar' ? 'chevL' : 'chevR');
export const backIcon = () => (current === 'ar' ? 'chevR' : 'chevL');
