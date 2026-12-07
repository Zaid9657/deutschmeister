import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark, Briefcase, Building2, Check, ChevronRight, GraduationCap, Home, Mic, Search, Stethoscope, Volume2, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import { REAL_LIFE_LESSONS } from '../../data/realLifeLessons.js';
import {
  SITUATIONS, bandFor, findSituations, practiceLevel, readWordKeys, storeWordKeys, wordBank,
  practiceScreenOnOpen, rememberSpeakingReturn, readSpeakingReturn, clearSpeakingReturn,
} from '../../lib/realLifePractice.js';
import { speakGermanChecked } from '../../lib/lesson/speech.js';

const icons = { job: Briefcase, doctor: Stethoscope, flat: Home, office: Building2, university: GraduationCap };
const heading = 'text-balance font-display text-2xl font-semibold leading-tight tracking-tight text-siegel-deep sm:text-3xl';
const eyebrow = 'text-xs font-extrabold uppercase tracking-widest text-siegel';
const link = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold text-siegel hover:bg-siegel-wash';
const stepTitles = ['Words & phrases', 'Conversation', 'Quick check', 'Speaking'];
const bank = wordBank(REAL_LIFE_LESSONS);

function Listen({ text, play }) {
  return <button type="button" onClick={() => play(text)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-siegel-wash text-siegel hover:bg-paper-sunk"
    aria-label={'Listen to ' + text}><Volume2 size={19} aria-hidden="true" /></button>;
}

function Word({ word, saved, toggle, play }) {
  return <div className="flex items-center gap-3 border-b border-rule py-3">
    <Listen text={word.de} play={play} />
    <span className="min-w-0 flex-1"><strong className="block" lang="de">{word.de}</strong><span className="text-sm text-graphite">{word.en}</span></span>
    {toggle && <button type="button" aria-label={'Save ' + word.de} aria-pressed={saved} className={link + ' w-11'} onClick={toggle}>
      <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>}
  </div>;
}

function CheckAnswer({ question, choice, onChoose }) {
  const solved = choice === question.correct;
  return <>
    <h3 className={heading}>{question.prompt}</h3>
    <div className="mt-5 grid gap-2">
      {question.options.map((option, i) => <Button key={option} variant={solved && choice === i ? 'primary' : 'secondary'}
        className="w-full !justify-start !whitespace-normal text-left" aria-pressed={i === choice} onClick={() => !solved && onChoose(i)}>
        {solved && choice === i && <Check size={18} aria-hidden="true" />}{option}
      </Button>)}
    </div>
    <p role="status" className="mt-4 text-sm font-bold">{choice !== null && (solved ? 'Richtig! ' + question.explanation : 'Try again. Go back to the conversation for a clue.')}</p>
  </>;
}

export default function RealLifePractice({ userId, level, onAction, previewLesson }) {
  const modal = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function';
  const Panel = modal ? 'dialog' : 'div';
  const { key: entry } = useLocation();
  const [resume] = useState(() => previewLesson ? null : readSpeakingReturn(userId, entry));
  const [expanded, setExpanded] = useState(!!resume && !modal);
  const opener = useRef(null);
  const dialog = useRef(null);
  const title = useRef(null);
  const request = useRef(null);
  const [screen, setScreen] = useState(resume ? 'lesson' : 'choose');
  const [topic, setTopic] = useState(resume?.topic ?? null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(() => resume?.level ?? practiceLevel(level));
  const [step, setStep] = useState(resume?.step ?? 0);
  const [choice, setChoice] = useState(resume?.choice ?? null);
  const [keys, setKeys] = useState(() => readWordKeys(userId, bank));
  const [memoryOnly, setMemoryOnly] = useState(false);
  const [notice, setNotice] = useState('');
  const band = bandFor(selected);
  const lesson = topic && (previewLesson || REAL_LIFE_LESSONS[topic][band]);
  const matches = findSituations(query);
  const inLesson = screen === 'lesson';
  const canContinue = step !== 2 || choice === lesson?.question.correct;

  useEffect(() => {
    if (!resume) return;
    clearSpeakingReturn();
    if (modal && !dialog.current.open) {
      opener.current.focus({ preventScroll: true });
      dialog.current.showModal();
    }
  }, [resume, modal]);

  useEffect(() => {
    if (expanded || dialog.current.open) {
      title.current.focus({ preventScroll: true });
      dialog.current.scrollTop = 0;
      if (expanded) dialog.current.scrollIntoView({ block: 'center' });
    }
  }, [screen, step, expanded]);

  useEffect(() => () => {
    if (request.current) {
      request.current.abort();
      window.speechSynthesis?.cancel();
    }
  }, []);

  function stopAudio() {
    if (request.current) {
      request.current.abort();
      request.current = null;
      window.speechSynthesis?.cancel();
    }
    setNotice('');
  }
  async function play(text) {
    stopAudio();
    const controller = new AbortController();
    request.current = controller;
    const result = await speakGermanChecked(text, { signal: controller.signal });
    if (!controller.signal.aborted && !result.ok) setNotice('Audio unavailable. Check your device for a German text-to-speech voice.');
  }
  function toggle(word) {
    const exists = keys.includes(word.key);
    const updated = exists ? keys.filter(key => key !== word.key) : [...keys, word.key];
    setKeys(updated);
    const saved = storeWordKeys(userId, updated);
    setMemoryOnly(!saved);
    setNotice(saved
      ? (exists ? 'Removed from your saved words.' : 'Saved for review on this device.')
      : 'Storage is unavailable. Changes will last only while this page stays open.');
  }
  function choose(id) {
    stopAudio();
    setTopic(id);
    setChoice(null);
    setStep(0);
    setScreen('lesson');
    onAction('situation_start');
  }
  function move(to) {
    stopAudio();
    if (to < 0) setScreen('choose');
    else setStep(to);
  }
  function enter() {
    if (expanded) return closePractice();
    if (previewLesson) choose('job');
    else setScreen(practiceScreenOnOpen);
    if (modal) {
      dialog.current.showModal();
      title.current.focus({ preventScroll: true });
      dialog.current.scrollTop = 0;
    } else setExpanded(true);
    onAction('situation_open');
  }
  function resetPanel() {
    stopAudio();
    setQuery('');
  }
  function closePractice() {
    if (modal) return dialog.current.close();
    resetPanel();
    setExpanded(false);
    opener.current.focus();
  }
  return (
    <section className="mb-7 border-y border-rule py-5" aria-label="German for your life">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-siegel-deep">German for your life</h2>
          <p className="mt-1 text-graphite">{inLesson ? lesson.title : 'Rehearse an interview, a flat viewing or your next appointment.'}</p>
        </div>
        <Button ref={opener} variant="secondary" onClick={enter} aria-haspopup={modal ? 'dialog' : undefined}
          aria-controls="real-life-practice" aria-expanded={modal ? undefined : expanded}>
          {expanded ? 'Hide practice' : inLesson ? 'Resume practice' : 'Choose a situation'}<ArrowRight size={17} aria-hidden="true" />
        </Button>
      </div>
      <Panel id="real-life-practice" ref={dialog} aria-labelledby="real-life-title"
        className={'max-w-xl scroll-py-20 overscroll-contain rounded-2xl border border-rule bg-white p-0 font-body text-siegel-deep [overflow-wrap:anywhere] ' +
          (modal ? 'm-auto max-h-[90dvh] w-[calc(100%-1.25rem)] backdrop:bg-ink/50' : 'mx-auto mt-5 max-h-[75vh] w-full overflow-y-auto')}
        {...(modal ? { onClose: resetPanel } : { role: 'region', hidden: !expanded, onKeyDown: e => { if (e.key === 'Escape') closePractice(); } })}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-rule bg-white px-3 py-2 sm:px-5">
          {screen === 'choose' || previewLesson ? <span className={eyebrow + ' pl-2'}>German for your life</span> :
            <button type="button" className={link} onClick={() => move(-1)}><ArrowLeft size={17} aria-hidden="true" />Situations</button>}
          <button type="button" className={link + ' w-11'} aria-label="Close practice" onClick={closePractice}><X size={21} aria-hidden="true" /></button>
        </div>
        <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8">
          <h2 id="real-life-title" ref={title} tabIndex={-1} className={heading + ' outline-none focus:!ring-0'}>
            {inLesson ? lesson.title : screen === 'saved' ? 'Saved words' : 'What’s coming up?'}
          </h2>
          <p role="status" className={notice ? 'sticky top-16 z-10 mt-3 rounded-lg bg-siegel-wash p-3 text-sm font-bold' : ''}>{notice}</p>
          {screen === 'choose' && <>
            <div className="my-4 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-bold">Level
                <select className="min-h-11 rounded-lg border border-rule bg-white px-3" value={band}
                  onChange={e => setSelected(e.target.value === 'stretch' ? 'B1.1' : 'A1.1')}>
                  <option value="easy">A1–A2</option><option value="stretch">B1–B2</option>
                </select>
              </label>
              <button className={link} onClick={() => { stopAudio(); setScreen('saved'); }}><Bookmark size={16} aria-hidden="true" />Saved ({keys.length})</button>
            </div>
            <label className="flex min-h-12 items-center gap-3 rounded-xl border border-rule bg-paper-sunk px-4 focus-within:border-siegel">
              <Search className="shrink-0 text-graphite" size={18} aria-hidden="true" />
              <input aria-label="Find a situation" className="ph-no-capture min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-graphite" type="search"
                autoComplete="off" spellCheck={false} maxLength={160} placeholder="Try “job interview”" value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            <p className="mt-2 text-sm text-graphite">{matches.length ? 'Your search stays on this device.' : 'No direct match. Choose the closest situation below.'}</p>
            <div className="mt-3 divide-y divide-rule">
              {(matches.length ? matches : SITUATIONS).map(({ id, title: name, cue }) => {
                const Icon = icons[id];
                return <button type="button" className="flex w-full items-center gap-3 py-3 text-left hover:bg-paper-sunk" key={id} onClick={() => choose(id)}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-siegel-wash text-siegel"><Icon size={21} aria-hidden="true" /></span>
                  <span className="flex-1"><strong className="block">{name}</strong><span className="text-sm text-graphite">{cue}</span></span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>;
              })}
            </div>
          </>}
          {screen === 'saved' && <>
            <p className="mt-2 text-sm text-graphite">{memoryOnly ? 'Storage is unavailable. Changes will last only while this page stays open.' : keys.length ? 'Saved on this device for your account.' : 'Use the bookmark next to a word to save it here.'}</p>
            {bank.filter(word => keys.includes(word.key)).map(word => <Word key={word.key} word={word} play={play} saved toggle={() => toggle(word)} />)}
          </>}
          {inLesson && <>
            <div className="mb-4 mt-3 flex items-center gap-3">
              <p className={eyebrow}>{step + 1} / 4 · {stepTitles[step]}</p>
              <span className="text-sm text-graphite">{previewLesson ? 'Draft' : band === 'easy' ? 'A1–A2' : 'B1–B2'}</span>
            </div>
            {step === 0 && <>
              {lesson.words.map(word => {
                const key = [topic, band, word.de].join('/');
                return <Word key={key} word={word} play={play} saved={keys.includes(key)} toggle={previewLesson ? null : () => toggle({ key })} />;
              })}
              <h3 className="mt-5 font-extrabold">Useful phrases</h3>
              {lesson.phrases.map(word => <Word key={word.de} word={word} play={play} />)}
            </>}
            {step === 1 && <>
              {lesson.dialogue.map(({ de, en }, index) => <div key={index} className={'mb-3 rounded-xl p-3 ' + (index % 2 ? 'ml-5 bg-siegel-wash' : 'mr-5 bg-paper-sunk')}>
                <p className={eyebrow}>{index % 2 ? 'You' : 'Other speaker'}</p>
                <div className="flex items-center gap-3"><strong className="flex-1" lang="de">{de}</strong><Listen text={de} play={play} /></div>
                <p className="text-sm text-graphite">{en}</p>
              </div>)}
              <div className="mt-5 border-l-2 border-siegel pl-4"><h3 className="font-bold">Grammar tip</h3><p className="mt-1">{lesson.grammar.explanation}</p>
                <p lang="de" className="mt-1 font-bold">{lesson.grammar.example}</p></div>
            </>}
            {step === 2 && <CheckAnswer question={lesson.question} choice={choice} onChoose={i => {
              if (choice === null) onAction('situation_attempt');
              setChoice(i);
            }} />}
            {step === 3 && <div className="rounded-xl bg-siegel-wash p-5">
              <p lang="de" className="text-lg font-bold">{lesson.speaking.task}</p>
              <p lang="de" className="mt-2">{lesson.speaking.hints.join(' · ')}</p>
              <p className="mt-4 text-sm text-graphite">Rehearse aloud now. {previewLesson ? 'This local preview does not start a live session.' : 'For feedback, open AI speaking. You’ll check your microphone and available practice time before starting.'}</p>
              {!previewLesson && <Button className="mt-4" to={'/speaking/?level=' + selected.toLowerCase()} state={{ realLifeTopic: topic }}
                onClick={event => {
                  stopAudio();
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
                    rememberSpeakingReturn(userId, entry, topic, selected);
                  }
                  onAction('situation_speaking');
                }}><Mic size={18} aria-hidden="true" />Open AI speaking</Button>}
            </div>}
            <div className={'flex flex-wrap items-center justify-between gap-2 ' + (step < 2
              ? 'sticky bottom-0 -mx-5 -mb-6 mt-3 border-t border-rule bg-white px-5 py-3 sm:-mx-8 sm:-mb-8 sm:px-8'
              : 'mt-5')}>
              {step > 0 && <button type="button" className={link} onClick={() => move(step - 1)}><ArrowLeft size={16} aria-hidden="true" />Back</button>}
              {step < 3 ? <Button className="ml-auto" disabled={!canContinue} onClick={() => move(step + 1)}>{stepTitles[step + 1]}<ArrowRight size={16} aria-hidden="true" /></Button>
                : <Button variant="secondary" onClick={() => { onAction('situation_finish'); if (previewLesson) closePractice(); else move(-1); }}>Finish lesson</Button>}
            </div>
          </>}
        </div>
      </Panel>
    </section>
  );
}
