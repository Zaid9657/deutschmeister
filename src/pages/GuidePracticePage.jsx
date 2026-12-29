import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useSubscription } from '../contexts/SubscriptionContext';
import { choices, readPractice, words } from '../data/guidePractice.js';
import { lessonsFor } from '../data/guideConnections.js';
import { byGuide } from '../data/guideDialogues.js';
import { curriculumFor } from '../data/curricula/index.js';
import { outlines } from '../data/courseOutlines.js';
import { relatedLesson } from '../lib/guideLesson.js';
import GuideCard from '../components/GuideCard.jsx';
import SEO from '../components/SEO.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import useUiText from '../hooks/useUiText.js';

function Extension({ slug, lang, copy }) {
  const { hasFullCourse, courseSeat, loading } = useSubscription();
  const [main, ...more] = lessonsFor(slug);
  if (loading || !main) return null;
  function link(lesson) {
    const { level, nr, task } = lesson;
    const target = relatedLesson(lesson, lang, { hasFullCourse, courseSeat });
    if (!target) return null;
    const title = curriculumFor(level)?.lektionen.find(l => l.nr === nr)?.title ?? outlines[level].lessons[nr - 1];
    return <div data-chapter={level + '/' + nr} className="border-t border-rule py-4">
      <strong>{copy.course} · <bdi>{level.toUpperCase()} / {nr}</bdi></strong>
      <p className="my-2 font-semibold" dir="ltr" lang="de">{title}</p>
      {task && <p className="text-sm text-graphite">
        <strong>{copy.task}</strong> · <bdi dir="ltr" lang="de">{task}</bdi>
      </p>}
      <a className="inline-block py-2 font-bold text-siegel underline underline-offset-4" href={target.href}
        aria-label={(target.kind === 'course' ? copy.course : copy[target.kind]) + ' · ' + level.toUpperCase() + ' / ' + nr + ' · ' + title}>
        {target.kind === 'course' ? copy.course : copy[target.kind]}
      </a>
      {copy.english && <small className="block text-graphite">{copy.english}</small>}
    </div>;
  }
  return <div className="mt-6" data-related-lessons="">
    {link(main)}
    {more.length > 0 && <details>
      <summary className="cursor-pointer py-3 font-semibold text-siegel-deep">{copy.moreLessons} ({more.length})</summary>
      <ul>{more.map(l => <li key={l.level + '/' + l.nr}>{link(l)}</li>)}</ul>
    </details>}
  </div>;
}

function Dialogue({ entry }) {
  const { lang, dialogue, topics } = entry;
  const copy = words(lang);
  const title = useRef(null);
  const [index, setIndex] = useState(entry.index);
  const [answer, setAnswer] = useState('');
  const turn = dialogue.turns[index];
  const right = !!turn && answer === turn.answer;
  function show(n) {
    setIndex(n);
    setAnswer('');
    title.current?.focus();
  }
  return <div translate="no" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}
    className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-24 text-start font-body text-ink">
    <SEO title={copy.practice + ' · DeutschMeister'} path="/germany-practice" noindex description={copy.choose} />
    <p className="font-bold text-siegel-deep">DeutschMeister · {copy.free}</p>
    <h1 ref={title} tabIndex={-1} className="mb-6 mt-2 scroll-mt-24 font-display text-3xl font-semibold sm:text-4xl">{turn ? copy.practice : copy.done}</h1>
    <Card className="p-5 sm:p-8" data-dialogue={dialogue.key} data-turn={turn ? index + 1 : 'done'}>
      {turn ? <>
        <div className="mb-5 flex items-center justify-between gap-3 text-sm font-bold">
          <span>{copy.choose}</span><bdi dir="ltr">{index + 1} / 3</bdi>
        </div>
        <div className="mb-5 flex gap-1" aria-hidden="true">
          {dialogue.turns.map((t, i) => <span key={t.question} className={'h-1 flex-1 rounded-full ' + (i <= index ? 'bg-siegel' : 'bg-rule')} />)}
        </div>
        <h2 key={index} className="mb-5 text-xl font-bold" dir="ltr" lang="de" aria-live="polite">{turn.question}</h2>
        <div className="grid gap-3" dir="ltr" lang="de">
          {choices(turn).map(value => <Button key={value} variant="secondary" shape="clay"
            className={'!justify-start !whitespace-normal py-4 text-start ' + (value === answer ? '!border-siegel !bg-siegel-wash' : '')}
            aria-pressed={value === answer} aria-disabled={right} onClick={() => { if (!right) setAnswer(value); }}>
            {value}{right && value === answer && <CheckCircle2 size={18} aria-hidden="true" />}
          </Button>)}
        </div>
        <p role="status" className="mt-4 leading-relaxed">
          {answer && <><strong>{right ? copy.correct : copy.retry}</strong> {copy.hints[turn.cue]}</>}
        </p>
        {answer && !right && <details className="mt-2 text-sm">
          <summary className="cursor-pointer py-3 font-semibold text-siegel-deep underline">{copy.model}</summary>
          <p dir="ltr" lang="de" className="text-base">{turn.answer}</p>
        </details>}
        {right && <Button className="mt-4" onClick={() => show(index + 1)}>{index === 2 ? copy.summary : copy.next}</Button>}
      </> : <>
        <ol dir="ltr" lang="de">{dialogue.turns.map(t => <li className="mb-4" key={t.question}>
          <p>{t.question}</p><p className="font-bold text-siegel-deep">{t.answer}</p>
        </li>)}</ol>
        <Button variant="secondary" onClick={() => show(0)}>{copy.again}</Button>
        <Extension slug={topics[0]} lang={lang} copy={copy} />
      </>}
    </Card>
    <GuideCard topics={topics} lang={lang} surface="dialogue" />
  </div>;
}

export default function GuidePracticePage() {
  const { hash } = useLocation();
  const { lang } = useUiText();
  const entry = readPractice(hash);
  // A direct visit with no valid fragment starts a sample, never a later turn.
  return <Dialogue key={hash} entry={entry || { lang, dialogue: byGuide.get('anmeldung'), index: 0, topics: ['anmeldung'] }} />;
}
