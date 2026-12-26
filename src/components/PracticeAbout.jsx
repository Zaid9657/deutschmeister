import Card from './ui/Card.jsx';
import { practiceAbout } from '../data/practiceAbout.js';

// The explanatory section below a practice tool: what it is, how to use it and
// three questions. Reference material, so the cards are flat (design rule 3).
// The same text is prerendered by scripts/prerender-spa-routes.mjs.
export default function PracticeAbout({ page, lang = 'en', className = '' }) {
  const about = practiceAbout(page, lang);
  return (
    <section className={`mt-12 text-start ${className}`} aria-labelledby={`about-${page}`}>
      <Card className="p-6 sm:p-8">
        <h2 id={`about-${page}`} className="font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] text-ink">
          {about.title}
        </h2>
        {about.paragraphs.map((text) => (
          <p key={text} className="mt-4 text-[0.9375rem] leading-relaxed text-graphite sm:text-base">{text}</p>
        ))}
        <h3 className="mt-6 font-display text-[1.0625rem] font-semibold leading-snug text-ink sm:text-[1.125rem]">
          {about.pointsTitle}
        </h3>
        <ul className="mt-3 flex flex-col gap-2">
          {about.points.map((text) => (
            <li key={text} className="border-s-2 border-siegel ps-3 text-[0.9375rem] leading-relaxed text-graphite sm:text-base">{text}</li>
          ))}
        </ul>
      </Card>
      <Card className="mt-6 p-6 sm:p-8">
        <h2 className="font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] text-ink">
          {about.faqTitle}
        </h2>
        <div className="mt-6 flex flex-col gap-5">
          {about.faq.map(({ q, a }) => (
            <div key={q} className="border-t border-rule pt-5 first:border-t-0 first:pt-0">
              <h3 className="font-display text-[1.0625rem] font-semibold leading-snug text-ink sm:text-[1.125rem]">{q}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-graphite sm:text-base">{a}</p>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
