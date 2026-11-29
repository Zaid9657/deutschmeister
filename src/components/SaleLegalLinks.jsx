import { useTranslation } from 'react-i18next';
import { isLegalReleaseReady, SALE_LEGAL_LINKS } from '../data/legal.js';

export default function SaleLegalLinks() {
  const { i18n } = useTranslation();
  if (!isLegalReleaseReady) return null;
  return <nav aria-label={i18n.language === 'de' ? 'Kaufbedingungen' : 'Purchase information'} className="my-4 flex flex-wrap gap-4 text-sm">
    {SALE_LEGAL_LINKS.map((item) => <a key={item.href} href={item.href} className="font-bold text-siegel underline underline-offset-2">{i18n.language === 'de' ? item.labelDe : item.labelEn}</a>)}
  </nav>;
}
