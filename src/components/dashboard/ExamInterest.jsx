import { useState } from 'react';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { LEMONSQUEEZY_CONFIG } from '../../config/lemonsqueezy.js';
import { OFFER_PRODUCTS, PRICE_TAX_NOTE, PRICE_TAX_NOTE_AR, PRICE_TAX_NOTE_DE, deEur, eur, isProductOnSale, ownsProduct } from '../../data/pricing.js';
import useUiText from '../../hooks/useUiText.js';

// Completion is established by the current course's own progress ledger.
// The optional offer is disclosed only on request, never added to a purchase.
export default function ExamInterest({ level, complete }) {
  const { lang, say } = useUiText();
  const { purchases, hasFullCourse, accountVerified, loading } = useSubscription();
  const [interested, setInterested] = useState(false);
  const pack = OFFER_PRODUCTS.a1_exam_pack;
  if (!complete || level !== 'a1.2' || loading || accountVerified !== true || !hasFullCourse(level)
    || !isProductOnSale(pack.key) || !LEMONSQUEEZY_CONFIG.offerProducts[pack.key]?.variantId
    || ownsProduct(pack.key, purchases)) return null;

  const ar = lang === 'ar';
  return <details onToggle={event => setInterested(event.currentTarget.open)}
    lang={lang} dir={ar ? 'rtl' : 'ltr'} className="mt-4 rounded-2xl border border-rule bg-siegel-wash px-5 text-siegel-deep">
    <summary className="cursor-pointer py-4 font-extrabold">
      {say('Preparing for an A1 exam?', 'Bereiten Sie sich auf die A1-Prüfung vor?', 'بتحضّر لامتحان A1؟')}
    </summary>
    {interested && <div className="border-t border-rule pb-3 pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xl font-bold">
        <h2>{say(pack.name, 'A1-Prüfungspaket', 'باقة امتحان A1')}</h2>
        <bdi dir="ltr">{(lang === 'de' ? deEur : eur)(pack.price)}</bdi>
      </div>
      <p className="mt-2 max-w-prose leading-relaxed">{say(
        `A separate, one-time purchase with a study plan, a short practice test and ${pack.proDays} days of AI Practice. No language course is included.`,
        `Separater Einmalkauf mit Lernplan, kurzem Übungstest und ${pack.proDays} Tagen KI-Übungen. Enthält keinen Sprachkurs.`,
        `بتشتري الباقة بشكل منفصل وبتدفع مرة واحدة. فيها خطة تحضير واختبار تدريبي قصير و${pack.proDays} يوم من تمارين الذكاء الاصطناعي. ما بتشمل دورة لغة.`
      )}</p>
      <p className="mt-2 text-xs text-graphite" data-price-tax-note>{say(PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR)}</p>
      <a className="mt-1 inline-flex min-h-11 items-center font-bold underline underline-offset-4" href={`${ar ? '/ar' : ''}/courses/${pack.slug}/`}>
        {say('Explore the exam pack', 'Prüfungspaket ansehen', 'شوف تفاصيل الباقة')}
      </a>
    </div>}
  </details>;
}
