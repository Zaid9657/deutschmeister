// One line on what a course or the exam pack holds, for the sign-up and log-in
// pages of a buyer. Every figure is derived (pricing.js, the curricula).
import { OFFER_PRODUCTS, coursePriceLine, deEur } from '../data/pricing.js';
import { EXAM_TRACKS } from '../data/examTracks.js';
import { curriculumFor } from '../data/curricula/index.js';
import { courseContentsLine, packCopy } from './examDoorCopy.js';
import { sayIn } from './uiLanguage.js';

export function purchaseContents(purchase, lang) {
  const level = purchase?.levels?.[0];
  if (level) return courseContentsLine(level, curriculumFor(level), lang);
  const pack = OFFER_PRODUCTS[purchase?.key];
  const track = EXAM_TRACKS.find((exam) => pack?.exams?.includes(exam.slug));
  if (!pack || !track) return '';
  const copy = packCopy({ pack, track }, lang);
  return `${copy.contents} ${copy.fit}`;
}

/** The product's name in the language of the page. English is the shop's own name; the Arabic course names are in the catalogue. */
export function purchaseName(purchase, lang) {
  const level = purchase.levels?.[0];
  if (level) return lang === 'de' ? `Kurs ${level.toUpperCase()}` : purchase.name;
  const pack = OFFER_PRODUCTS[purchase.key];
  const track = EXAM_TRACKS.find((exam) => pack?.exams?.includes(exam.slug));
  return pack && track ? packCopy({ pack, track }, lang).name : purchase.name;
}

/** The exam pack is not a course: its own words where the pages say "this course". Null for a course. */
export function packWords(purchase, lang) {
  const pack = OFFER_PRODUCTS[purchase?.key];
  if (!pack || pack.levels.length > 0) return null;
  const say = sayIn(lang);
  return {
    signup: say('Create your account to buy this exam pack', 'Erstellen Sie Ihr Konto, um dieses Prüfungspaket zu kaufen', 'أنشئ حسابك لشراء باقة الامتحان هذه'),
    confirm: say('Confirm your email to buy this exam pack', 'Bestätigen Sie Ihre E-Mail, um dieses Prüfungspaket zu kaufen', 'أكّد بريدك الإلكتروني لشراء باقة الامتحان هذه'),
    login: say('Log in to buy this exam pack', 'Melden Sie sich an, um dieses Prüfungspaket zu kaufen', 'سجّل الدخول لشراء باقة الامتحان هذه'),
    pay: say('Your account is free. You pay for the exam pack at checkout.', 'Ihr Konto ist kostenlos. Das Prüfungspaket bezahlen Sie auf der Bezahlseite.', 'حسابك مجاني. تدفع ثمن باقة الامتحان عند إتمام الشراء.'),
    once: say('Lemon Squeezy handles your payment. You buy this exam pack once, with no subscription.', 'Lemon Squeezy wickelt Ihre Zahlung ab. Sie kaufen dieses Prüfungspaket einmalig, ohne Abonnement.', 'تتولّى Lemon Squeezy معالجة الدفع؛ تشتري باقة الامتحان دفعة واحدة، دون اشتراك.'),
  };
}

/** The price in the language of the page; the English line is the one the page already computed. */
export function purchasePrice(purchase, lang, now = Date.now()) {
  if (lang === 'en') return purchase.priceLine;
  const level = purchase.levels?.[0];
  if (level) return coursePriceLine(level, now, lang);
  return lang === 'de' ? deEur(purchase.price) : `\u2066${purchase.priceLine}\u2069`;
}
