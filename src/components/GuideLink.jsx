import { guideNav } from '../lib/stepGuide.js';

export function GuideLink({ lang }) {
  const { label, name, href } = guideNav(lang);
  return <a className="guide-switch" data-guide-nav="" href={href} title={name} aria-label={name}
    lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} translate="no" rel="noreferrer">
    <img alt="" width="29" height="29" src="/step1germany.png" />
    <span>{label}</span><bdi aria-hidden="true">↗</bdi>
  </a>;
}
