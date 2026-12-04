// About the platform: how it works, the certificate guide and the sources.
import { CERT_TYPES } from '../../shared/core.js';
import { esc, icon, certPill, certLabel, fmtNum, designer, st } from '../ui.js';
import { pageHead } from './components.js';
import { certExplain } from './home.js';
import { L, isAr } from '../i18n.js';

export function render(app) {
  const s = app.catalog.settings;
  const courses = app.catalog.courses;
  const count = (k) => courses.filter((c) => c.cert === k).length;
  const providers = [...new Set(courses.map((c) => c.provider).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const school = isAr() ? s.schoolName : s.schoolNameEn || s.schoolName;
  const name = st(s, 'platformName');
  return `${pageHead(L(`About ${name}`, `عن ${name}`), st(s, 'platformTagline'), [['#/', L('Home', 'الرئيسية')], ['', L('About', 'عن المنصة')]])}
  <section class="section"><div class="wrap">
    <div class="about-grid">
      <article><span class="cat-icon" style="--c1:#24008A;--c2:#0A93E8">${icon('search', 24)}</span><h3>${L('We choose for you', 'نختار لك')}</h3><p>${L(
        'We gather free courses from universities and organisations around the world, check their links and certificate terms, and sort them by field and subject.',
        'نجمع دورات مجانية من جامعات ومؤسسات عالمية، ونراجع روابطها وشروط شهاداتها، ونرتّبها حسب المجال والمادة.'
      )}</p></article>
      <article><span class="cat-icon" style="--c1:#E5096F;--c2:#F28A00">${icon('external', 24)}</span><h3>${L('You learn on their platform', 'تتعلّم على منصتها')}</h3><p>${L(
        'You open the course on the provider’s website, enrol yourself and get your certificate from them directly.',
        'تفتح الدورة على موقع الجهة المانحة، وتسجّل فيها بنفسك، وتحصل على شهادتك منها مباشرة.'
      )}</p></article>
      <article><span class="cat-icon" style="--c1:#B5179E;--c2:#24008A">${icon('award', 24)}</span><h3>${L('We record what you achieve', 'نوثّق إنجازك')}</h3><p>${L(
        'You come back here to mark the course complete and add your certificate link. The training lead checks it and the hours go into your development record.',
        'تعود إلى هنا لتسجّل الإتمام وتضيف رابط شهادتك. يتحقق منها مسؤول التدريب وتُضاف الساعات إلى سجلك المهني.'
      )}</p></article>
      <article><span class="cat-icon" style="--c1:#0A93E8;--c2:#F28A00">${icon('trophy', 24)}</span><h3>${L('We celebrate with you', 'نحتفل معك')}</h3><p>${L(
        'Points, badges, levels and paths with completion certificates, plus a monthly challenge and a leaderboard, make professional development a habit the whole school shares.',
        'نقاط وشارات ومستويات ومسارات بشهادات إتمام، وتحدٍّ شهري ولوحة شرف تجعل التطوير المهني عادة جماعية.'
      )}</p></article>
    </div>
  </div></section>
  <section class="section section-alt"><div class="wrap">
    <div class="section-head"><div><h2>${L('Guide to certificate types', 'دليل أنواع الشهادات')}</h2><p>${L(
      'Every course says clearly what kind of certificate it gives. Providers set the terms and can change them, so each course page shows when we last checked.',
      'نكتب لكل دورة نوع شهادتها بوضوح. الشروط تضعها الجهة المانحة وقد تتغير، لذلك نذكر تاريخ آخر مراجعة في صفحة كل دورة.'
    )}</p></div></div>
    <div class="cert-guide">${Object.keys(CERT_TYPES)
      .map(
        (k) =>
          `<div>${certPill(k)}<br><strong style="color:var(--ink)">${esc(certLabel(k))}</strong><br>${esc(certExplain(k))}<br><a href="#/certificates?type=${k}">${L(`${fmtNum(count(k))} in the catalogue`, `${fmtNum(count(k))} في الكتالوج`)}</a></div>`
      )
      .join('')}</div>
  </div></section>
  <section class="section"><div class="wrap prose">
    <h2>${L('Providers in the catalogue', 'الجهات المانحة في الكتالوج')}</h2>
    <p>${providers.map((p) => `<span class="en" dir="auto">${esc(p)}</span>`).join(L(', ', '، '))}.</p>
    <h2 style="margin-top:28px">${L('Privacy', 'الخصوصية')}</h2>
    <p>${L(
      'The platform keeps only your name, email, role and course progress. The training lead can see them to follow the school’s professional development plan. We do not send your data to course platforms; you enrol on them yourself.',
      'تحفظ المنصة اسمك وبريدك ودورك وتقدّمك في الدورات فقط، ويطّلع عليها مسؤول التدريب لمتابعة خطة التطوير المهني في المدرسة. لا نرسل بياناتك إلى منصات الدورات، فالتسجيل فيها يتم منك مباشرة.'
    )}</p>
    <p class="hint">${designer(s) ? `${L('Designed by', 'تصميم')} <bdi dir="ltr">${esc(designer(s))}</bdi>. ` : ''}${L(
      `Run by ${esc(st(s, 'ownerName'))}, ${esc(st(s, 'ownerTitle'))}, ${esc(school)}.`,
      `يشرف عليها ${esc(s.ownerName)}، ${esc(s.ownerTitle)}، ${esc(school)}.`
    )}</p>
  </div></section>`;
}

export const actions = {};
export const forms = {};
