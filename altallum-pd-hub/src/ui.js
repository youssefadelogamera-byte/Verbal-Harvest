// Small UI helpers shared by all views: escaping, icons, generated course covers, formatting.
import { CERT_TYPES, STATUS_LABELS, STATUS_LABELS_EN, TRACKS, TRACKS_EN, LEVELS } from '../shared/core.js';
import { L, isAr, locale, tx } from './i18n.js';

// The single-file preview build defines window.IRTIQA_LOGO (the logo as a data URI).
export const LOGO = (typeof window !== 'undefined' && window.IRTIQA_LOGO) || 'assets/logo.png';

export const DESIGNER = 'MR.Youssef Adel';

export const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function safeHref(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? esc(u.toString()) : '#';
  } catch {
    return '#';
  }
}

const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bars: '<path d="M6 20v-4M12 20v-9M18 20V5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="m8.6 13.4-1.6 7.6 5-2.8 5 2.8-1.6-7.6"/>',
  bookmark: '<path d="M6 3.5h12V21l-6-4-6 4z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.8L16.3 9"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  logout: '<path d="M9 4H5v16h4M14 8l4 4-4 4M18 12H9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
  star: '<path d="m12 3.5 2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.6-4.1 6.1-.6z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  pen: '<path d="m4 20 4-1 11-11-3-3L5 16z"/><path d="m14 6 3 3"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="m8 3 4 7 4-7"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16"/>',
  crown: '<path d="M4 18h16M4.5 18 3 8l5 4 4-7 4 7 5-4-1.5 10"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>',
  chevL: '<path d="m15 6-6 6 6 6"/>',
  chevR: '<path d="m9 6 6 6-6 6"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  home: '<path d="m4 11 8-7 8 7M6 9.5V20h12V9.5"/>',
  book: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/>',
  dashboard: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M17.5 14a6.5 6.5 0 0 1 4 6"/>',
  inbox: '<path d="m4 13 2-8h12l2 8v6H4zM4 13h5l1 2h4l1-2h5"/>',
  megaphone: '<path d="M4 10v4h3l9 4V6l-9 4zM19 9.5a3 3 0 0 1 0 5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 6A9.5 9.5 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a17 17 0 0 1-3 3.7M6.6 6.7C3.8 8.4 2 12 2 12s3.5 6.5 10 6.5a9.6 9.6 0 0 0 4.4-1"/>',
  print: '<path d="M7 9V4h10v5M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2M7 14h10v6H7z"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m18.5 15 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  hands: '<circle cx="8" cy="7.5" r="2.5"/><circle cx="16" cy="7.5" r="2.5"/><path d="M3 19.5a5 5 0 0 1 10 0M11 19.5a5 5 0 0 1 10 0"/>',
  shield: '<path d="M12 3 19 6v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  sigma: '<path d="M17 5H7l6 7-6 7h10"/>',
  flask: '<path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2s-.5-.7-.5-1.2c0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r=".6"/><circle cx="10" cy="7" r=".6"/><circle cx="15" cy="7" r=".6"/>',
  blocks: '<rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/><rect x="8.5" y="4" width="7" height="7" rx="1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  kanban: '<path d="M5 4h4v12H5zM10 4h4v8h-4zM15 4h4v15h-4z"/>',
  chat: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  sparkles: '<path d="m10 4 1.5 4.5L16 10l-4.5 1.5L10 16l-1.5-4.5L4 10l4.5-1.5zM18 14l.7 1.8 1.8.7-1.8.7L18 19l-.7-1.8-1.8-.7 1.8-.7z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
};

export function icon(name, size = 20, cls = '') {
  if (name === 'aa') return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-size="14" font-weight="700" font-family="Readex Pro, sans-serif" fill="currentColor">Aa</text></svg>`;
  if (name === 'dad') return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="18" text-anchor="middle" font-size="17" font-weight="700" font-family="Baloo Bhaijaan 2, Readex Pro, sans-serif" fill="currentColor">ض</text></svg>`;
  const body = P[name] || P.book;
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// Deterministic small hash so a course always gets the same cover arrangement.
export function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

let coverSeq = 0;
// The "ribbon stack": layered bowls like the open book in the school's logo.
function ribbons(x, y, w, gap, colors, strokeW, opacity = 1) {
  return colors
    .map((c, i) => {
      const ww = w - i * (w * 0.12);
      const x0 = x + (w - ww) / 2;
      const y0 = y + i * gap;
      const d = `M${x0} ${y0} C ${x0} ${y0 + ww * 0.32}, ${x0 + ww * 0.32} ${y0 + ww * 0.42}, ${x0 + ww / 2} ${y0 + ww * 0.42} C ${x0 + ww * 0.68} ${y0 + ww * 0.42}, ${x0 + ww} ${y0 + ww * 0.32}, ${x0 + ww} ${y0}`;
      return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${strokeW}" stroke-linecap="round" opacity="${opacity}"/>`;
    })
    .join('');
}

export function cover(course, catMap, { size = 'card' } = {}) {
  if (course.image) {
    return `<img class="cover-img" src="${safeHref(course.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  }
  const cat = catMap.get(course.cats?.[0]) || { c1: '#24008A', c2: '#B5179E', icon: 'book' };
  const h = hash(course.id);
  const id = `cg${++coverSeq}`;
  const flip = h % 2 === 0;
  const rx = flip ? 130 + (h % 50) : 20 + (h % 40);
  const ry = 8 + ((h >> 3) % 30);
  const w = 150 + ((h >> 5) % 50);
  const raw = String(course.provider || '');
  const provider = esc(raw.length > 34 ? raw.slice(0, 32).trim() + '…' : raw);
  return `<svg class="cover-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(tx(course, 'title'))}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cat.c1}"/><stop offset="1" stop-color="${cat.c2}"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#${id})"/>
    ${ribbons(rx, ry, w, 17, ['#fff', '#fff', '#fff', '#fff'], 9, 0.16)}
    <circle cx="${flip ? 40 : 280}" cy="${150 - (h % 12)}" r="70" fill="#fff" opacity=".06"/>
    <g transform="translate(22 ${size === 'hero' ? 104 : 108})"><rect width="50" height="50" rx="15" fill="#fff" opacity=".96"/><g transform="translate(13 13)" color="${cat.c1}">${icon(cat.icon, 24)}</g></g>
    <text x="298" y="160" text-anchor="end" direction="ltr" font-family="Readex Pro, sans-serif" font-size="13" font-weight="600" fill="#fff">${provider}</text>
  </svg>`;
}

export function ribbonMark(cls = 'ribbons', colors = ['#fff', '#fff', '#fff', '#fff']) {
  return `<svg class="${cls}" viewBox="0 0 240 200" aria-hidden="true">${ribbons(20, 20, 200, 30, colors, 16, 1)}</svg>`;
}

export function heroArt() {
  // Large ribbon stack with the logo colours. Each layer rises in once on page load.
  const colors = ['#0A93E8', '#24008A', '#B5179E', '#E5096F', '#F28A00'];
  const layers = colors
    .map((c, i) => {
      const w = 300 - i * 30;
      const x0 = 40 + (300 - w) / 2;
      const y0 = 150 + i * 34;
      const d = `M${x0} ${y0} C ${x0} ${y0 + w * 0.32}, ${x0 + w * 0.32} ${y0 + w * 0.42}, ${x0 + w / 2} ${y0 + w * 0.42} C ${x0 + w * 0.68} ${y0 + w * 0.42}, ${x0 + w} ${y0 + w * 0.32}, ${x0 + w} ${y0}`;
      return `<path class="rib" style="--i:${i}" d="${d}" fill="none" stroke="${c}" stroke-width="26" stroke-linecap="round"/>`;
    })
    .join('');
  return `<svg class="hero-art" viewBox="0 0 380 420" aria-hidden="true">
    <path class="rib" style="--i:5" d="M190 66 L222 98 L190 130 L158 98 Z" fill="#0A93E8" stroke="#0A93E8" stroke-width="10" stroke-linejoin="round"/>
    ${layers}
  </svg>`;
}

export const fmtHours = (h) => {
  const n = Number(h) || 0;
  if (!isAr()) {
    if (n < 1) return `${Math.round(n * 60)} min`;
    return n === 1 ? '1 hour' : `${fmtNum(n)} hours`;
  }
  if (n < 1) return `${Math.round(n * 60)} دقيقة`;
  if (n === 1) return 'ساعة واحدة';
  if (n === 2) return 'ساعتان';
  if (n <= 10) return `${fmtNum(n)} ساعات`;
  return `${fmtNum(n)} ساعة`;
};

export const fmtNum = (n) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(Number(n) || 0);

export const fmtDate = (iso) => {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
};

export const fmtMonth = (key) => {
  try {
    const [y, m] = key.split('-').map(Number);
    return new Intl.DateTimeFormat(locale(), { month: 'short' }).format(new Date(y, m - 1, 1));
  } catch {
    return key;
  }
};

export { CERT_TYPES, STATUS_LABELS, TRACKS };

// Labels in the interface language.
export const levelName = (n) => ({ 1: L('Beginner', 'مبتدئ'), 2: L('Intermediate', 'متوسط'), 3: L('Advanced', 'متقدم') })[n] || L('Beginner', 'مبتدئ');
export const langName = (k) => ({ en: L('English', 'الإنجليزية'), ar: L('Arabic', 'العربية'), multi: L('Several languages', 'لغات متعددة') })[k] || k;
export const audName = (k) => ({ teachers: L('For teachers', 'للمعلمين'), admins: L('For administrators', 'للإداريين') })[k] || k;
export const trackName = (k) => (isAr() ? TRACKS[k] : TRACKS_EN[k]) || k || '';
export const statusName = (k) => (isAr() ? STATUS_LABELS[k] : STATUS_LABELS_EN[k]) || '';
export const certLabel = (k) => {
  const t = CERT_TYPES[k] || CERT_TYPES.free;
  return isAr() ? t.label : t.labelEn;
};
export const certShort = (k) => {
  const t = CERT_TYPES[k] || CERT_TYPES.free;
  return isAr() ? t.short : t.shortEn;
};
export const userLevelName = (level) => (level ? (isAr() ? level.name : level.nameEn || level.name) : '');
export const levelByIndex = (i) => userLevelName(LEVELS[i] || LEVELS[0]);
export const catName = (cat) => (cat ? tx(cat, 'name') || cat.en || '' : '');

export function certPill(cert) {
  return `<span class="pill cert-${esc(cert)}">${icon(cert === 'none' ? 'book' : 'award', 15)}${esc(certShort(cert))}</span>`;
}

export function initials(name) {
  const parts = String(name || '').replace(/^(أ\.|د\.|م\.|mr\.?|mrs\.?|ms\.?|dr\.?)\s*/i, '').trim().split(/\s+/);
  return esc((parts[0]?.[0] || '') + (parts[1]?.[0] || ''));
}

export function avatar(name, size = 40) {
  const palette = ['#24008A', '#B5179E', '#0A7FD0', '#E5096F', '#F28A00', '#8E1290'];
  const c = palette[hash(name) % palette.length];
  return `<span class="avatar" style="--av:${c};--sz:${size}px">${initials(name)}</span>`;
}

export function ring(value, max, size = 120, label = '') {
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--mist-2)" stroke-width="12"/>
    <circle class="ring-val" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#ringGrad)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

let toastTimer;
export function toast(message, kind = 'ok') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.className = `toast show toast-${kind}`;
  el.innerHTML = `${icon(kind === 'error' ? 'alert' : 'checkCircle', 20)}<span>${esc(message)}</span>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = 'toast'), 3600);
}

export function openModal(html, { wide = false } = {}) {
  const dlg = document.getElementById('modal');
  dlg.className = wide ? 'modal wide' : 'modal';
  dlg.innerHTML = `<div class="modal-inner"><button class="icon-btn modal-close" data-action="modal-close" aria-label="${L('Close', 'إغلاق')}">${icon('x', 20)}</button>${html}</div>`;
  if (!dlg.open) dlg.showModal();
  const first = dlg.querySelector('input:not([type=hidden]), select, textarea');
  if (first) setTimeout(() => first.focus(), 30);
}

// A confirmation dialog in the page (window.confirm is blocked in some embeds). Resolves true or false.
export function askConfirm(title, text = '', okLabel = L('Delete', 'حذف'), danger = true) {
  return new Promise((resolve) => {
    openModal(`<h2>${esc(title)}</h2>${text ? `<p class="sub">${esc(text)}</p>` : ''}
      <div class="form-actions"><button class="btn btn-ghost" type="button" data-confirm="no">${L('Cancel', 'إلغاء')}</button><button class="btn ${danger ? 'btn-danger' : ''}" type="button" data-confirm="yes">${esc(okLabel)}</button></div>`);
    const dlg = document.getElementById('modal');
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      dlg.removeEventListener('close', onClose);
      resolve(value);
    };
    const onClose = () => finish(false);
    dlg.addEventListener('close', onClose);
    dlg.querySelectorAll('[data-confirm]').forEach((b) =>
      b.addEventListener('click', () => {
        finish(b.dataset.confirm === 'yes');
        closeModal();
      })
    );
    setTimeout(() => dlg.querySelector('[data-confirm="no"]')?.focus(), 40);
  });
}

export function closeModal() {
  const dlg = document.getElementById('modal');
  if (dlg.open) dlg.close();
}

export function formData(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'checkbox') {
      if (el.dataset.multi !== undefined) {
        out[el.name] = out[el.name] || [];
        if (el.checked) out[el.name].push(el.value);
      } else out[el.name] = el.checked;
    } else if (el.type === 'radio') {
      if (el.checked) out[el.name] = el.value;
    } else out[el.name] = el.value;
  }
  return out;
}

export function emptyState(iconName, title, text, actionHtml = '') {
  return `<div class="empty">${icon(iconName, 40)}<h3>${esc(title)}</h3><p>${esc(text)}</p>${actionHtml}</div>`;
}

export function downloadFile(name, content, type = 'application/json') {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

export function toCsv(rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // avoid spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

// Counted nouns. English: 1 course, 2 courses. Arabic: 1 دورة واحدة، 2 دورتان، 3-10 دورات، 11+ دورة
export function counted(n, [one, two, few, many], [enOne, enMany] = []) {
  const v = Number(n) || 0;
  if (!isAr() && enOne) return v === 0 ? `no ${enMany}` : `${fmtNum(v)} ${v === 1 ? enOne : enMany}`;
  if (v === 0) return `لا ${many}`;
  if (v === 1) return one;
  if (v === 2) return two;
  if (v >= 3 && v <= 10) return `${fmtNum(v)} ${few}`;
  return `${fmtNum(v)} ${many}`;
}
export const nCourses = (n) => counted(n, ['دورة واحدة', 'دورتان', 'دورات', 'دورة'], ['course', 'courses']);
export const nCerts = (n) => counted(n, ['شهادة واحدة', 'شهادتان', 'شهادات', 'شهادة'], ['certificate', 'certificates']);

// "Designed by" credit shown on the interface. Older databases have no designedBy yet: use the default.
export function designer(settings) {
  const v = settings && typeof settings.designedBy === 'string' ? settings.designedBy : DESIGNER;
  return v.trim();
}

export function designCredit(settings, cls = '') {
  const name = designer(settings);
  if (!name) return '';
  return `<p class="design-credit ${cls}">${icon('pen', 16)}<span>${L('Designed by', 'تصميم')}</span><bdi class="design-name" dir="ltr">${esc(name)}</bdi></p>`;
}

// Settings that have an English version (platformNameEn, ownerTitleEn…): pick by language.
export function st(settings, field) {
  return tx(settings || {}, field);
}
