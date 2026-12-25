import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark, Briefcase, Building2, Check, ChevronRight, GraduationCap, Home, Languages, Mic, Search, Stethoscope, Volume2, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import { REAL_LIFE_LESSONS } from '../../data/realLifeLessons.js';
import { REAL_LIFE_DE, SITUATIONS_DE } from '../../data/realLifeLessonsDe.js';
import {
  SITUATIONS, bandFor, findSituations, practiceLevel, readWordKeys, storeWordKeys, wordBank,
  practiceScreenOnOpen, rememberSpeakingReturn, readSpeakingReturn, clearSpeakingReturn,
} from '../../lib/realLifePractice.js';
import { speakGermanChecked } from '../../lib/lesson/speech.js';
import useUiText from '../../hooks/useUiText.js';

const icons = { job: Briefcase, doctor: Stethoscope, flat: Home, office: Building2, university: GraduationCap };
const heading = 'text-balance font-display text-2xl font-semibold leading-tight tracking-tight text-siegel-deep sm:text-3xl';
const eyebrow = 'text-xs font-extrabold uppercase tracking-widest text-siegel';
const link = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold text-siegel hover:bg-siegel-wash';
const stepTitles = [['Words & phrases', 'Wörter und Sätze'], ['Conversation', 'Gespräch'], ['Quick check', 'Kurze Frage'], ['Speaking', 'Sprechen']];
const bank = wordBank(REAL_LIFE_LESSONS);

function Listen({ text, play }) {
  const { say } = useUiText();
  return <button type="button" onClick={() => play(text)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-siegel-wash text-siegel hover:bg-paper-sunk"
    aria-label={say('Listen to ' + text, 'Anhören: ' + text)}><Volume2 size={19} aria-hidden="true" /></button>;
}

// In German the English meaning is a choice (`english`), in English and Arabic it is always there.
function Word({ word, saved, toggle, play, english }) {
  const { lang, say } = useUiText();
  return <div className="flex items-center gap-3 border-b border-rule py-3">
    <Listen text={word.de} play={play} />
    <span className="min-w-0 flex-1"><strong className="block" lang="de">{word.de}</strong>{english && <span className="text-sm text-graphite" lang={lang === 'de' ? 'en' : undefined}>{word.en}</span>}</span>
    {toggle && <button type="button" aria-label={say('Save ' + word.de, 'Speichern: ' + word.de)} aria-pressed={saved} className={link + ' w-11'} onClick={toggle}>
      <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>}
  </div>;
}

function CheckAnswer({ question, choice, onChoose }) {
  const { say } = useUiText();
  const solved = choice === question.correct;
  return <>
    <h3 className={heading}>{question.prompt}</h3>
    <div className="mt-5 grid gap-2">
      {question.options.map((option, i) => <Button key={option} variant={solved && choice === i ? 'primary' : 'secondary'}
        className="w-full !justify-start !whitespace-normal text-left" aria-pressed={i === choice} onClick={() => !solved && onChoose(i)}>
        {solved && choice === i && <Check size={18} aria-hidden="true" />}{option}
      </Button>)}
    </div>
    <p role="status" className="mt-4 text-sm font-bold">{choice !== null && (solved ? 'Richtig! ' + question.explanation : say('Try again. Go back to the conversation for a clue.', 'Versuchen Sie es noch einmal. Im Gespräch finden Sie einen Hinweis.'))}</p>
  </>;
}

export default function RealLifePractice({ userId, level, onAction, previewLesson }) {
  const { lang, say } = useUiText();
  const de = lang === 'de';
  const [shown, setShown] = useState(false);
  const english = !de || shown;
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
  const authored = topic && (previewLesson || REAL_LIFE_LESSONS[topic][band]);
  const lesson = de && authored && !previewLesson ? { ...authored, ...REAL_LIFE_DE[topic][band] } : authored;
  const situations = SITUATIONS.map(item => de ? { ...item, ...SITUATIONS_DE[item.id] } : item);
  const found = findSituations(query).map(({ id }) => id);
  const typed = query.trim().toLowerCase();
  const matches = situations.filter(item => found.length ? found.includes(item.id) : de && item.title.toLowerCase().includes(typed));
  const inLesson = screen === 'lesson';
  const canContinue = step !== 2 || choice === lesson?.question.correct;
  const notStored = say('Storage is unavailable. Changes will last only while this page stays open.', 'Der Speicher ist nicht verfügbar. Änderungen bleiben nur, solange diese Seite geöffnet ist.');
  const stepTitle = index => say(...stepTitles[index]);
  const translations = de && <button type="button" className={link + ' -ml-2'} onClick={() => setShown(!shown)}>
    <Languages size={17} aria-hidden="true" />{shown ? 'Englische Übersetzung ausblenden' : 'Englische Übersetzung zeigen'}</button>;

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
    if (!controller.signal.aborted && !result.ok) setNotice(say('Audio unavailable. Check your device for a German text-to-speech voice.', 'Die Sprachausgabe ist nicht verfügbar. Prüfen Sie, ob Ihr Gerät eine deutsche Stimme hat.'));
  }
  function toggle(word) {
    const exists = keys.includes(word.key);
    const updated = exists ? keys.filter(key => key !== word.key) : [...keys, word.key];
    setKeys(updated);
    const saved = storeWordKeys(userId, updated);
    setMemoryOnly(!saved);
    setNotice(saved
      ? (exists ? say('Removed from your saved words.', 'Aus Ihren gespeicherten Wörtern entfernt.') : say('Saved for review on this device.', 'Zum Wiederholen auf diesem Gerät gespeichert.'))
      : notStored);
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
    <section className="mb-7 border-y border-rule py-5" aria-label={say('German for your life', 'Deutsch für Ihren Alltag')}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-siegel-deep">{say('German for your life', 'Deutsch für Ihren Alltag')}</h2>
          <p className="mt-1 text-graphite">{inLesson ? lesson.title : say('Rehearse an interview, a flat viewing or your next appointment.', 'Üben Sie ein Vorstellungsgespräch, eine Wohnungsbesichtigung oder Ihren nächsten Termin.')}</p>
        </div>
        <Button ref={opener} variant="secondary" onClick={enter} aria-haspopup={modal ? 'dialog' : undefined}
          aria-controls="real-life-practice" aria-expanded={modal ? undefined : expanded}>
          {expanded ? say('Hide practice', 'Übung ausblenden') : inLesson ? say('Resume practice', 'Übung fortsetzen') : say('Choose a situation', 'Situation auswählen')}<ArrowRight size={17} aria-hidden="true" />
        </Button>
      </div>
      <Panel id="real-life-practice" ref={dialog} aria-labelledby="real-life-title"
        className={'max-w-xl scroll-py-20 overscroll-contain rounded-2xl border border-rule bg-white p-0 font-body text-siegel-deep [overflow-wrap:anywhere] ' +
          (modal ? 'm-auto max-h-[90dvh] w-[calc(100%-1.25rem)] backdrop:bg-ink/50' : 'mx-auto mt-5 max-h-[75vh] w-full overflow-y-auto')}
        {...(modal ? { onClose: resetPanel } : { role: 'region', hidden: !expanded, onKeyDown: e => { if (e.key === 'Escape') closePractice(); } })}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-rule bg-white px-3 py-2 sm:px-5">
          {screen === 'choose' || previewLesson ? <span className={eyebrow + ' pl-2'}>{say('German for your life', 'Deutsch für Ihren Alltag')}</span> :
            <button type="button" className={link} onClick={() => move(-1)}><ArrowLeft size={17} aria-hidden="true" />{say('Situations', 'Situationen')}</button>}
          <button type="button" className={link + ' w-11'} aria-label={say('Close practice', 'Übung schließen')} onClick={closePractice}><X size={21} aria-hidden="true" /></button>
        </div>
        <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8">
          <h2 id="real-life-title" ref={title} tabIndex={-1} className={heading + ' outline-none focus:!ring-0'}>
            {inLesson ? lesson.title : screen === 'saved' ? say('Saved words', 'Gespeicherte Wörter') : say('What’s coming up?', 'Was steht bei Ihnen an?')}
          </h2>
          <p role="status" className={notice ? 'sticky top-16 z-10 mt-3 rounded-lg bg-siegel-wash p-3 text-sm font-bold' : ''}>{notice}</p>
          {screen === 'choose' && <>
            <div className="my-4 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-bold">{say('Level', 'Niveau')}
                <select className="min-h-11 rounded-lg border border-rule bg-white px-3 text-base" value={band}
                  onChange={e => setSelected(e.target.value === 'stretch' ? 'B1.1' : 'A1.1')}>
                  <option value="easy">A1–A2</option><option value="stretch">B1–B2</option>
                </select>
              </label>
              <button className={link} onClick={() => { stopAudio(); setScreen('saved'); }}><Bookmark size={16} aria-hidden="true" />{say(<>Saved ({keys.length})</>, <>Gespeichert ({keys.length})</>)}</button>
            </div>
            <label className="flex min-h-12 items-center gap-3 rounded-xl border border-rule bg-paper-sunk px-4 focus-within:border-siegel">
              <Search className="shrink-0 text-graphite" size={18} aria-hidden="true" />
              <input aria-label={say('Find a situation', 'Situation suchen')} className="ph-no-capture min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-graphite" type="search"
                autoComplete="off" spellCheck={false} maxLength={160} placeholder={say('Try “job interview”', 'Zum Beispiel „Arzttermin“')} value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            <p className="mt-2 text-sm text-graphite">{matches.length ? say('Your search stays on this device.', 'Ihre Suche bleibt auf diesem Gerät.') : say('No direct match. Choose the closest situation below.', 'Kein direkter Treffer. Wählen Sie unten die Situation, die am besten passt.')}</p>
            <div className="mt-3 divide-y divide-rule">
              {(matches.length ? matches : situations).map(({ id, title: name, cue }) => {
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
            <p className="mt-2 text-sm text-graphite">{memoryOnly ? notStored : keys.length ? say('Saved on this device for your account.', 'Auf diesem Gerät für Ihr Konto gespeichert.') : say('Use the bookmark next to a word to save it here.', 'Mit dem Lesezeichen neben einem Wort speichern Sie es hier.')}</p>
            {keys.length > 0 && translations}
            {bank.filter(word => keys.includes(word.key)).map(word => <Word key={word.key} word={word} play={play} english={english} saved toggle={() => toggle(word)} />)}
          </>}
          {inLesson && <>
            <div className="mb-4 mt-3 flex items-center gap-3">
              <p className={eyebrow}>{step + 1} / 4 · {stepTitle(step)}</p>
              <span className="text-sm text-graphite">{previewLesson ? say('Draft', 'Entwurf') : band === 'easy' ? 'A1–A2' : 'B1–B2'}</span>
            </div>
            {step === 0 && <>
              {translations}
              {lesson.words.map(word => {
                const key = [topic, band, word.de].join('/');
                return <Word key={key} word={word} play={play} english={english} saved={keys.includes(key)} toggle={previewLesson ? null : () => toggle({ key })} />;
              })}
              <h3 className="mt-5 font-extrabold">{say('Useful phrases', 'Nützliche Sätze')}</h3>
              {lesson.phrases.map(word => <Word key={word.de} word={word} play={play} english={english} />)}
            </>}
            {step === 1 && <>
              {translations && <div className="mb-2">{translations}</div>}
              {lesson.dialogue.map(({ de, en }, index) => <div key={index} className={'mb-3 rounded-xl p-3 ' + (index % 2 ? 'ml-5 bg-siegel-wash' : 'mr-5 bg-paper-sunk')}>
                <p className={eyebrow}>{index % 2 ? say('You', 'Sie') : say('Other speaker', 'Andere Person')}</p>
                <div className="flex items-center gap-3"><strong className="flex-1" lang="de">{de}</strong><Listen text={de} play={play} /></div>
                {english && <p className="text-sm text-graphite" lang={lang === 'de' ? 'en' : undefined}>{en}</p>}
              </div>)}
              <div className="mt-5 border-l-2 border-siegel pl-4"><h3 className="font-bold">{say('Grammar tip', 'Grammatiktipp')}</h3><p className="mt-1">{lesson.grammar.explanation}</p>
                <p lang="de" className="mt-1 font-bold">{lesson.grammar.example}</p></div>
            </>}
            {step === 2 && <CheckAnswer question={lesson.question} choice={choice} onChoose={i => {
              if (choice === null) onAction('situation_attempt');
              setChoice(i);
            }} />}
            {step === 3 && <div className="rounded-xl bg-siegel-wash p-5">
              <p lang="de" className="text-lg font-bold">{lesson.speaking.task}</p>
              <p lang="de" className="mt-2">{lesson.speaking.hints.join(' · ')}</p>
              <p className="mt-4 text-sm text-graphite">{say('Rehearse aloud now. ', 'Üben Sie jetzt laut. ')}{previewLesson ? say('This local preview does not start a live session.', 'Diese lokale Vorschau startet kein echtes Gespräch.') : say('For feedback, open AI speaking. You’ll check your microphone and available practice time before starting.', 'Für eine Rückmeldung öffnen Sie das KI-Sprechtraining. Vor dem Start prüfen Sie Ihr Mikrofon und Ihre verfügbare Übungszeit.')}</p>
              {!previewLesson && <Button className="mt-4" to={'/speaking/?level=' + selected.toLowerCase()} state={{ realLifeTopic: topic }}
                onClick={event => {
                  stopAudio();
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
                    rememberSpeakingReturn(userId, entry, topic, selected);
                  }
                  onAction('situation_speaking');
                }}><Mic size={18} aria-hidden="true" />{say('Open AI speaking', 'KI-Sprechtraining öffnen')}</Button>}
            </div>}
            <div className={'flex flex-wrap items-center justify-between gap-2 ' + (step < 2
              ? 'sticky bottom-0 -mx-5 -mb-6 mt-3 border-t border-rule bg-white px-5 py-3 sm:-mx-8 sm:-mb-8 sm:px-8'
              : 'mt-5')}>
              {step > 0 && <button type="button" className={link} onClick={() => move(step - 1)}><ArrowLeft size={16} aria-hidden="true" />{say('Back', 'Zurück')}</button>}
              {step < 3 ? <Button className="ml-auto" disabled={!canContinue} onClick={() => move(step + 1)}>{stepTitle(step + 1)}<ArrowRight size={16} aria-hidden="true" /></Button>
                : <Button variant="secondary" onClick={() => { onAction('situation_finish'); if (previewLesson) closePractice(); else move(-1); }}>{say('Finish lesson', 'Übung beenden')}</Button>}
            </div>
          </>}
        </div>
      </Panel>
    </section>
  );
}
