import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { supabase } from '../../utils/supabase';
import { safeGetJSON, safeRemove, safeSetJSON } from '../../utils/safeStorage.js';
import { ownsExamProgramme, SELLABLE_LEVELS } from '../../data/pricing.js';
import { levelToSlug } from '../../data/courseContents.js';
import { planFor } from '../../lib/course/plan.js';
import useUiText from '../../hooks/useUiText.js';
import Button from '../ui/Button.jsx';

// "Your exam goal" on the start page: which exam, when it is, and what opens.
//
// The date is a plain preference on the learner's own profile row, the same write
// as ExamDatePlan.jsx and the profile page. "No date yet" is remembered on this
// device and leaves a small way back. A date that has passed is asked again.
// The courses are the ones at the exam's level the learner does not have. We say
// what level they teach, never that they lead to the exam: they do not claim to.
const NO_DATE_KEY = 'dm_exam_no_date';
const action = 'inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-siegel underline-offset-4 hover:underline';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** "8 weeks until your exam". The last two weeks are counted in days. */
export const examCountdown = ({ daysLeft, weeksLeft }, say = (en) => en) => {
  if (daysLeft === 0) return say('Exam day is today', 'Ihre Prüfung ist heute');
  if (daysLeft < 14) return say(`${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} until your exam`, `Noch ${daysLeft} ${daysLeft === 1 ? 'Tag' : 'Tage'} bis zu Ihrer Prüfung`);
  return say(`${weeksLeft} weeks until your exam`, `Noch ${weeksLeft} Wochen bis zu Ihrer Prüfung`);
};

function ExamDate({ userId }) {
  const { say } = useUiText();
  const { profile, refreshSubscription } = useSubscription();
  const date = profile?.exam_date || null;
  const plan = planFor({ examDate: date });
  const past = plan.status === 'past';
  const [later, setLater] = useState(() => safeGetJSON(NO_DATE_KEY)?.user === userId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [state, setState] = useState('idle'); // idle | saving | failed

  const save = async (event) => {
    event.preventDefault();
    if (!draft || state === 'saving') return;
    setState('saving');
    const { error } = await supabase.from('profiles').update({ exam_date: draft }).eq('id', userId);
    if (error) {
      console.error('[ExamGoal] exam_date save failed:', error.message);
      setState('failed');
      return;
    }
    safeRemove(NO_DATE_KEY);
    setLater(false);
    await refreshSubscription();
    setEditing(false);
    setState('idle');
  };
  const noDate = () => {
    safeSetJSON(NO_DATE_KEY, { user: userId });
    setLater(true);
    setEditing(false);
  };

  if (date && !past && !editing) return <p className="mt-1 flex flex-wrap items-center gap-x-5">
    <span>{examCountdown(plan, say)}</span>
    <button type="button" className={action} onClick={() => { setDraft(date); setEditing(true); }}>{say('Change date', 'Datum ändern')}</button>
  </p>;
  if (later && !editing) return <button type="button" className={action} onClick={() => setEditing(true)}>{say('Add your exam date', 'Prüfungsdatum eintragen')}</button>;
  return <form className="mt-3" onSubmit={save} data-exam-date>
    {past && <p className="text-graphite">{say('The date you saved has passed.', 'Das gespeicherte Datum ist vorbei.')}</p>}
    <label htmlFor="exam-goal-date" className="font-bold">{say('When is your exam?', 'Wann ist Ihre Prüfung?')}</label>
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
      <input id="exam-goal-date" type="date" min={today()} value={draft} onChange={(e) => setDraft(e.target.value)}
        className="min-h-11 rounded-clay border border-rule bg-white px-3 py-2 text-base text-ink focus:border-siegel focus:outline-none" />
      <Button type="submit" variant="secondary" disabled={!draft || state === 'saving'}>{state === 'saving' ? say('Saving…', 'Wird gespeichert …') : say('Save', 'Speichern')}</Button>
      <button type="button" className={action} onClick={noDate}>{say('No date yet', 'Noch kein Datum')}</button>
    </div>
    {state === 'failed' && <p role="alert" className="mt-2 text-sm text-graphite">{say('The date was not saved. Please try again.', 'Das Datum wurde nicht gespeichert. Bitte versuchen Sie es noch einmal.')}</p>}
  </form>;
}

export default function ExamGoal({ examTrack, userId, readiness }) {
  const { say } = useUiText();
  const { purchases, hasFullCourse } = useSubscription();
  const open = hasFullCourse(examTrack.sublevels.at(-1)) || ownsExamProgramme(purchases, examTrack.slug);
  const courses = examTrack.sublevels.filter((level) => SELLABLE_LEVELS.includes(level) && !hasFullCourse(level));
  return <section className="min-w-0">
    <h2 className="font-display text-2xl font-semibold tracking-tight text-siegel-deep sm:text-[1.625rem]">{say('Your exam goal', 'Ihr Prüfungsziel')}</h2>
    <p className="mt-4 font-bold" lang="de">{examTrack.nameDe}</p>
    <ExamDate userId={userId} />
    {!!readiness?.lastTwo.length && <p className="mt-2 text-graphite">
      {readiness.lastTwo.length === 1 ? say('Recent practice test', 'Letzter Übungstest') : say('Recent practice tests', 'Letzte Übungstests')}{' · '}{readiness.lastTwo.slice().reverse().map((a) => say(`${a.pct}%`, `${a.pct}\u00a0%`)).join(' → ')}
    </p>}
    <div className="flex flex-wrap gap-x-5">
      <a className={action} href={`/pruefung/${examTrack.slug}/`}>{say('Exam guide', 'Über die Prüfung')}</a>
      {examTrack.hasMock && open && <Link className={action} to={`/modelltest/${examTrack.slug}`}>{say('Practice test', 'Übungstest')}</Link>}
      {examTrack.hasWriting && <Link className={action} to={`/schreiben/${examTrack.slug}`}>{say('Writing practice', 'Schreibtraining')}</Link>}
    </div>
    {courses.length > 0 && <p data-level-courses className="border-t border-rule pt-2 text-graphite">
      <span>{courses.length === 1 ? say('Guided course at this level:', 'Kurs auf diesem Niveau:') : say('Guided courses at this level:', 'Kurse auf diesem Niveau:')}</span>{' '}
      {courses.map((level, i) => <span key={level}>{i > 0 && ' · '}
        <a className={action} href={`/courses/${levelToSlug(level)}/`}>{level.toUpperCase()}</a></span>)}{'. '}
      <span>{courses.length === 1 ? say('It is a one-time purchase.', 'Der Kurs ist ein Einmalkauf.') : say('Each is a one-time purchase.', 'Jeder Kurs ist ein Einmalkauf.')}</span>
    </p>}
  </section>;
}
