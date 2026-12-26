import { useEffect } from 'react';
import { ArrowRight, GraduationCap, Gift, Mic, Headphones } from 'lucide-react';
import SEO from '../components/SEO';
import { trackAboutViewed } from '../lib/funnelTracking';
import { seoProps } from '../data/seoRoutes.js';
import { ORGANIZATION_FULL } from '../data/organization.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import SectionHeading from '../components/ui/SectionHeading.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { FOUNDER_LINE_EN, FOUNDER_LINE_DE } from '../data/marketing.js';
import { ABOUT } from '../data/aboutPage.js';
import useUiText from '../hooks/useUiText.js';

const ICONS = { courses: GraduationCap, free: Gift, practice: Mic, recordings: Headphones };
const BODY = 'text-[1rem] leading-relaxed text-graphite';

/** Who makes DeutschMeister, what exists and how it is paid. The words are src/data/aboutPage.js. */
const UeberUnsPage = () => {
  const { lang, say } = useUiText();
  const t = (text) => say(text.en, text.de);
  const { actions, facts, why, what, pay, honesty, sister, contact, start } = ABOUT;
  useEffect(() => { trackAboutViewed(); }, []);

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      <SEO
        {...seoProps('/ueber-uns')}
        // The prerendered page carries the same constant: one organisation, one @id.
        structuredData={{ '@context': 'https://schema.org', ...ORGANIZATION_FULL }}
      />

      <section className="px-4 pb-10 pt-24 text-center sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h1 className="hero-line font-display text-[2.25rem] font-semibold leading-[1.05] tracking-[-0.025em] text-ink sm:text-[3rem] lg:text-[3.5rem]">
            {t(ABOUT.title)}
          </h1>
          <p className="hero-line mx-auto mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-graphite sm:text-[1.1875rem]" style={{ '--d': '120ms' }}>
            {lang === 'de' ? FOUNDER_LINE_DE : <>{FOUNDER_LINE_EN}</>}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button href={actions.free.href}>{t(actions.free)}</Button>
            <Button href={actions.courses.href} variant="secondary">{t(actions.courses)}</Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 pb-12 sm:px-6">
        <dl className="grid gap-px overflow-hidden rounded-xl border border-rule bg-rule sm:grid-cols-3" aria-label={t(ABOUT.factsLabel)}>
          {facts.map((fact) => (
            <div key={fact.en} className="flex items-baseline gap-3 bg-white px-5 py-4 sm:block sm:p-5">
              <dt className="font-display text-[2rem] font-semibold leading-none text-siegel-deep">{fact.figure}</dt>
              <dd className="text-[0.9375rem] text-graphite sm:mt-2">{t(fact)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="border-y border-nacht-rule bg-nacht py-12 text-nacht-text" data-ground="nacht">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <SectionHeading title={t(why.title)} className="mb-5" />
          <div className="max-w-2xl space-y-4 text-[1rem] leading-relaxed text-nacht-muted sm:text-[1.0625rem]">
            {why.body.map((text) => <Reveal as="p" key={text.en}>{t(text)}</Reveal>)}
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <SectionHeading title={t(what.title)} className="mb-6" />
          <div className="grid gap-4 sm:grid-cols-2">
            {what.items.map((item) => {
              const Icon = ICONS[item.key];
              return (
                <Card key={item.key} className="p-5 sm:p-6">
                  <h3 className="flex items-center gap-3 font-display text-[1.25rem] font-semibold leading-snug text-ink">
                    <Icon className="h-5 w-5 flex-shrink-0 text-siegel" aria-hidden="true" />
                    {t(item.title)}
                  </h3>
                  <p className={`mt-2 ${BODY}`}>{t(item.body)}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-white py-12">
        <div className="mx-auto grid max-w-4xl gap-10 px-4 sm:grid-cols-2 sm:px-6">
          <div>
            <SectionHeading title={t(pay.title)} className="mb-4" />
            <p className={BODY}>{t(pay.body)}</p>
            <Button href={actions.prices.href} variant="secondary" className="mt-5">{t(actions.prices)}</Button>
          </div>
          <div>
            <SectionHeading title={t(contact.title)} className="mb-4" />
            <p className={BODY}>{t(contact.body)}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button href={actions.help.href} variant="secondary">{t(actions.help)}</Button>
              <Button href={actions.story.href} variant="ghost">{t(actions.story)}</Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <SectionHeading title={t(honesty.title)} className="mb-5" />
          <ul className="max-w-2xl space-y-3">
            {honesty.items.map((text) => (
              <li key={text.en} className={`border-s-2 border-siegel ps-4 ${BODY}`}>{t(text)}</li>
            ))}
          </ul>
          <SectionHeading title={t(sister.title)} className="mb-3 mt-12" />
          <p className={`max-w-2xl ${BODY}`}>{t(sister.body)}</p>
          <Button href={lang === 'ar' ? actions.sister.hrefAr : actions.sister.href} target="_blank" rel="noopener" variant="secondary" className="mt-5">{t(actions.sister)}</Button>
        </div>
      </section>

      <section className="border-t border-rule bg-white px-4 py-14 text-center sm:px-6">
        <SectionHeading title={t(start.title)} align="center" className="mb-6" />
        <Button href={actions.free.href}>
          {t(actions.free)}
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
      </section>
    </div>
  );
};

export default UeberUnsPage;
