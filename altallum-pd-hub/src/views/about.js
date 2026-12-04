// About the platform: how it works, the certificate guide and the sources.
import { CERT_TYPES } from '../../shared/core.js';
import { esc, icon, certPill, fmtNum, designer } from '../ui.js';
import { pageHead } from './components.js';
import { certExplain } from './home.js';

export function render(app) {
  const s = app.catalog.settings;
  const courses = app.catalog.courses;
  const count = (k) => courses.filter((c) => c.cert === k).length;
  const providers = [...new Set(courses.map((c) => c.provider).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return `${pageHead(`عن ${s.platformName}`, s.platformTagline, [['#/', 'الرئيسية'], ['', 'عن المنصة']])}
  <section class="section"><div class="wrap">
    <div class="about-grid">
      <article><span class="cat-icon" style="--c1:#24008A;--c2:#0A93E8">${icon('search', 24)}</span><h3>نختار لك</h3><p>نجمع دورات مجانية من جامعات ومؤسسات عالمية، ونراجع روابطها وشروط شهاداتها، ونرتّبها حسب المجال والمادة.</p></article>
      <article><span class="cat-icon" style="--c1:#E5096F;--c2:#F28A00">${icon('external', 24)}</span><h3>تتعلّم على منصتها</h3><p>تفتح الدورة على موقع الجهة المانحة، وتسجّل فيها بنفسك، وتحصل على شهادتك منها مباشرة.</p></article>
      <article><span class="cat-icon" style="--c1:#B5179E;--c2:#24008A">${icon('award', 24)}</span><h3>نوثّق إنجازك</h3><p>تعود إلى هنا لتسجّل الإتمام وتضيف رابط شهادتك. يتحقق منها مسؤول التدريب وتُضاف الساعات إلى سجلك المهني.</p></article>
      <article><span class="cat-icon" style="--c1:#0A93E8;--c2:#F28A00">${icon('trophy', 24)}</span><h3>نحتفل معك</h3><p>نقاط وشارات ومستويات ومسارات بشهادات إتمام، وتحدٍّ شهري ولوحة شرف تجعل التطوير المهني عادة جماعية.</p></article>
    </div>
  </div></section>
  <section class="section section-alt"><div class="wrap">
    <div class="section-head"><div><h2>دليل أنواع الشهادات</h2><p>نكتب لكل دورة نوع شهادتها بوضوح. الشروط تضعها الجهة المانحة وقد تتغير، لذلك نذكر تاريخ آخر مراجعة في صفحة كل دورة.</p></div></div>
    <div class="cert-guide">${Object.keys(CERT_TYPES)
      .map((k) => `<div>${certPill(k)}<br><strong style="color:var(--ink)">${esc(CERT_TYPES[k].label)}</strong><br>${esc(certExplain[k])}<br><a href="#/explore?cert=${k}">${fmtNum(count(k))} في الكتالوج</a></div>`)
      .join('')}</div>
  </div></section>
  <section class="section"><div class="wrap prose">
    <h2>الجهات المانحة في الكتالوج</h2>
    <p>${providers.map((p) => `<span class="en" dir="auto">${esc(p)}</span>`).join('، ')}.</p>
    <h2 style="margin-top:28px">الخصوصية</h2>
    <p>تحفظ المنصة اسمك وبريدك ودورك وتقدّمك في الدورات فقط، ويطّلع عليها مسؤول التدريب لمتابعة خطة التطوير المهني في المدرسة. لا نرسل بياناتك إلى منصات الدورات، فالتسجيل فيها يتم منك مباشرة.</p>
    <p class="hint">${designer(s) ? `تصميم <bdi dir="ltr">${esc(designer(s))}</bdi>. ` : ''}يشرف عليها ${esc(s.ownerName)}، ${esc(s.ownerTitle)}، ${esc(s.schoolName)}.</p>
  </div></section>`;
}

export const actions = {};
export const forms = {};
