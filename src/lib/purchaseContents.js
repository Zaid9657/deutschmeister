// One line on what a course or the exam pack holds, for the sign-up and log-in
// pages of a buyer. Every figure is derived (pricing.js, the curricula).
import { A1_LAUNCH_PRODUCTS, OFFER_PRODUCTS, coursePriceLine, deEur } from '../data/pricing.js';
import { EXAM_TRACKS } from '../data/examTracks.js';
import { curriculumFor } from '../data/curricula/index.js';
import { courseContentsLine, packCopy } from './examDoorCopy.js';
import { sayIn } from './uiLanguage.js';

export function purchaseContents(purchase, lang) {
  if (purchase?.key === 'a1_launch_pair') {
    const days = A1_LAUNCH_PRODUCTS.a1_launch_pair.proDays;
    return sayIn(lang)(
      'Keep both courses. One ' + days + '-day AI Practice window with usage limits. Review the price before paying.',
      'Beide Kurse bleiben. Einmal ' + days + ' Tage KI-Übungen mit Nutzungslimits. Prüfen Sie vor der Zahlung den Preis.',
      'بتحتفظ بالدورتين، ومعك فترة تدريب واحدة بالذكاء الاصطناعي لمدة ' + days + ' يوم بحدود استخدام. راجع السعر قبل الدفع.'
    );
  }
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
  if (purchase.key === 'a1_launch_pair') return sayIn(lang)(purchase.name, 'Deutsch A1.1 + A1.2', 'باقة الألمانية ⁦A1.1 + A1.2⁩');
  const level = purchase.levels?.[0];
  if (level) return lang === 'de' ? `Kurs ${level.toUpperCase()}` : purchase.name;
  const pack = OFFER_PRODUCTS[purchase.key];
  const track = EXAM_TRACKS.find((exam) => pack?.exams?.includes(exam.slug));
  return pack && track ? packCopy({ pack, track }, lang).name : purchase.name;
}

/** The two-course offer and exam pack have their own purchase wording. */
export function packWords(purchase, lang) {
  if (purchase?.key === 'a1_launch_pair') {
    const say = sayIn(lang);
    return {
      signup: say('Create an account to review the bundle', 'Konto erstellen und Paket prüfen', 'أنشئ حسابك لمراجعة الباقة'),
      login: say('Log in to review the bundle', 'Anmelden und Paket prüfen', 'سجّل دخولك لمراجعة الباقة'),
      confirm: say('Confirm your email to review the bundle', 'E-Mail bestätigen und Paket prüfen', 'أكّد بريدك لمراجعة الباقة'),
      pay: say('Your account is free. Review your order before you pay.', 'Das Konto ist kostenlos. Prüfen Sie Ihre Bestellung vor der Zahlung.', 'الحساب مجاني. بتراجع طلبك قبل الدفع.'),
      once: say('One payment through Lemon Squeezy, no renewal.', 'Einmalige Zahlung über Lemon Squeezy, keine Verlängerung.', 'دفعة واحدة عبر Lemon Squeezy بدون تجديد تلقائي.'),
    };
  }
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
  if (purchase.key === 'a1_launch_pair') return lang === 'de' ? deEur(purchase.price) : '\u2066' + purchase.priceLine + '\u2069';
  const level = purchase.levels?.[0];
  if (level) return coursePriceLine(level, now, lang);
  return lang === 'de' ? deEur(purchase.price) : `\u2066${purchase.priceLine}\u2069`;
}
