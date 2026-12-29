import Card from './ui/Card.jsx';
import { guidesFor, skillFor } from '../data/guideConnections.js';
import { byGuide } from '../data/guideDialogues.js';
import { locale, words } from '../data/guidePractice.js';
import { titles } from '../data/guideTitles.js';
import { guideHref } from '../lib/stepGuide.js';

export default function GuideCard({ level, nr, topics, lang: language, surface = 'lesson' }) {
  const lang = locale(language);
  const copy = words(lang);
  const list = topics ?? guidesFor(level, nr);
  const dashboard = surface === 'dashboard';
  const slugs = list.filter(slug => byGuide.has(slug) && titles[slug] && (!dashboard || !byGuide.get(slug).quiet));
  if (dashboard && !slugs.length) slugs.push('first-30-days-germany');
  const [first, ...others] = slugs;
  if (!first) return null;
  const task = slug => {
    if (surface !== 'lesson') return null;
    const prompt = skillFor(slug, level, nr);
    return prompt && <p className="mb-2 text-sm text-graphite">
      <strong>{copy.task}</strong> · <bdi dir="ltr" lang="de">{prompt}</bdi>
    </p>;
  };
  const href = slug => guideHref(lang, slug, surface, byGuide.get(slug).quiet);
  // The fragment of a sensitive dialogue deliberately does not identify a guide.
  // Show the whole neutral group, never presume a private concern or rank one first.
  if (topics && byGuide.get(first).quiet) return <Card data-guide-card={surface} translate="no" lang={lang}
    dir={lang === 'ar' ? 'rtl' : 'ltr'} className="my-4 px-5 py-3 text-start">
    <details>
      <summary className="cursor-pointer py-3 font-semibold"><bdi>Step1Germany</bdi> · {copy.more}</summary>
      <ul>{slugs.map(slug => <li key={slug}>
        <a target="_blank" rel="noopener noreferrer" href={href(slug)} className="block py-3 text-siegel-deep underline underline-offset-4">{titles[slug][lang]} <bdi>↗</bdi></a>
      </li>)}</ul>
    </details>
  </Card>;
  return <Card data-guide-card={surface} translate="no" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}
    className="mx-auto my-4 max-w-6xl px-4 py-3 text-start font-body text-ink sm:px-5">
    <a target="_blank" rel="noopener noreferrer" href={href(first)}
      className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1">
      <img alt="" width="38" height="38" src="/step1germany.png" />
      <span className="min-w-0 flex-[1_1_12rem]">
        <bdi dir="ltr" className="text-sm font-bold text-siegel-deep">Step1Germany</bdi>
        <span className="block text-sm leading-relaxed text-graphite [overflow-wrap:anywhere]">{titles[first][lang]}</span>
      </span>
      <span className="py-2 text-sm font-bold text-siegel underline underline-offset-4">{copy.guide} <bdi>↗</bdi></span>
    </a>
    {task(first)}
    {!dashboard && others.length > 0 && <details className="mt-2 border-t border-rule text-sm">
      <summary className="cursor-pointer py-3 font-semibold">{copy.more} ({others.length})</summary>
      <ul>{others.map(slug => <li key={slug}>
        <a target="_blank" rel="noopener noreferrer" href={href(slug)} className="block py-3 text-siegel-deep underline underline-offset-4">{titles[slug][lang]} <bdi>↗</bdi></a>
        {task(slug)}
      </li>)}</ul>
    </details>}
  </Card>;
}
