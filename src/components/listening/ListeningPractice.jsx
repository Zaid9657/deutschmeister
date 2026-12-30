import { useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import useUiText from '../../hooks/useUiText.js';
import { isQuestionCorrect } from '../../utils/listeningHelpers.js';
import Button from '../ui/Button.jsx';
import { dialogueNote } from './dialoguePractice.js';
import DialogueTranscript from './DialogueTranscript.jsx';
import QuestionCard from './QuestionCard.jsx';
import ListeningTransfer from './ListeningTransfer.jsx';

// Drafts survive changing dialogues. The entire dialogue must be checked
// together because an explanation can reveal the following answer.
export default function ListeningPractice({ questions, dialogues, groups, position, onMove, clips, exercise, onStart, onComplete, onTransfer }) {
  const { say, lang } = useUiText();
  const [checked, setChecked] = useState({});
  const [drafts, setDrafts] = useState({});
  const heading = useRef(null);
  const group = groups[position];
  if (!group) return null;
  const number = group.dialogue;
  const hasClip = clips.available(number);
  const shown = questions.slice(group.first, group.first + group.keys.length);
  const done = Boolean(checked[position]);
  const ready = group.keys.every(key => !!drafts[key]);
  const correct = shown.filter((q, i) => isQuestionCorrect(q, drafts[group.keys[i]])).length;
  const excerpt = dialogues.filter(d => d.dialogue_number === number);
  const note = exercise && lang === 'ar' && dialogueNote(exercise, number);
  const focusHeading = () => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start' });
  };
  const submit = () => {
    if (!ready || done) return;
    clips.stop();
    setChecked(previous => ({ ...previous, [position]: true }));
    onComplete(number);
    focusHeading();
  };
  const answer = (key, value) => {
    if (done) return;
    if (value) onStart();
    setDrafts(previous => ({ ...previous, [key]: value }));
  };
  const move = next => {
    if (next === position) return;
    clips.stop();
    onMove(next);
    focusHeading();
  };
  const retry = () => {
    clips.stop();
    setChecked(previous => ({ ...previous, [position]: false }));
    setDrafts(previous => ({ ...previous, ...Object.fromEntries(group.keys.map(key => [key, ''])) }));
    focusHeading();
  };
  const name = n => n == null ? say('Other questions', 'Weitere Fragen', 'أسئلة أخرى')
    : say('Dialogue', 'Dialog', 'الحوار') + ' ' + n;
  const complete = groups.every((_, i) => checked[i]);

  return (
    <div className="space-y-4">
      <section ref={heading} tabIndex={-1} className="scroll-mt-24 space-y-3 rounded-clay border border-rule bg-paper-sunk p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-ink">
            {name(number)} · <bdi dir="ltr">{position + 1}/{groups.length}</bdi>
          </h2>
          {groups.length > 1 && (
            <select className="min-h-11 max-w-full rounded-xl border border-rule bg-white px-3 text-base font-bold text-siegel-deep"
              value={position} aria-label={say('Choose a dialogue', 'Dialog wählen', 'اختر حوارًا')}
              onChange={event => move(Number(event.target.value))}>
              {groups.map((g, i) => <option key={i} value={i}>{name(g.dialogue)}{checked[i] ? ' ✓' : ''}</option>)}
            </select>
          )}
        </div>
        {hasClip && (
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => clips.play(number)} data-play-dialogue="">
              {clips.playing(number) ? <Square size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
              {clips.playing(number) ? say('Stop', 'Stopp', 'إيقاف')
                : say('Listen to this dialogue', 'Dialog hören', 'اسمع هذا الحوار')}
            </Button>
            <Button variant="secondary" size="sm" onClick={clips.toggleSlow} aria-pressed={clips.slow}
              className="aria-pressed:border-siegel aria-pressed:text-siegel-deep">
              {say('Slow', 'Langsam', 'بطيء')} <bdi dir="ltr">0.75×</bdi>{clips.slow && ' ✓'}
            </Button>
          </div>
        )}
        {clips.failed === number && <p role="alert">{say('Playback failed. Try again.', 'Wiedergabe fehlgeschlagen. Bitte erneut versuchen.', 'تعذّر التشغيل. حاول مرة أخرى.')}</p>}
        {done ? (
          <div role="status" className="space-y-2">
            <p className="font-bold text-siegel-deep">{say('Correct', 'Richtig', 'الإجابات الصحيحة')} · <bdi dir="ltr">{correct}/{shown.length}</bdi></p>
            {correct < shown.length && <p>{say('Replay the evidence and try again.', 'Hören Sie die Belege und versuchen Sie es erneut.', 'اسمع دليل الإجابة ثم حاول مرة أخرى.')}</p>}
            {note && <p className="text-sm leading-relaxed">{note}</p>}
          </div>
        ) : <p className="text-sm text-graphite">{say('Answer all questions in this dialogue before checking.', 'Beantworten Sie alle Fragen zu diesem Dialog vor der Kontrolle.', 'أجب عن أسئلة هذا الحوار كلها قبل التحقّق.')}</p>}
      </section>
      {shown.map((q, i) => (
        <QuestionCard key={group.keys[i] + (done ? '-review' : '-draft')} question={q}
          selectedAnswer={drafts[group.keys[i]]} onAnswer={answer}
          index={i} showResult={done} dialogues={dialogues} clips={clips} grouped exercise={exercise} />
      ))}
      {!done ? (
        <Button className="w-full" disabled={!ready} onClick={submit} data-check-dialogue="">
          {say('Check dialogue', 'Dialog prüfen', 'تحقّق من إجابات الحوار')}
        </Button>
      ) : (
        <>
          <DialogueTranscript dialogues={excerpt} excerpt={number} clips={clips} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="secondary" onClick={retry}>{say('Retry dialogue', 'Dialog wiederholen', 'أعد المحاولة')}</Button>
            {position + 1 < groups.length && (
              <Button onClick={() => move(position + 1)}>{say('Next dialogue', 'Nächster Dialog', 'الحوار التالي')}</Button>
            )}
          </div>
          {exercise && <ListeningTransfer exercise={exercise} onFirstChoice={onTransfer} />}
        </>
      )}
      {complete && (
        <div className="space-y-3">
          <p role="status" className="rounded-clay bg-siegel-wash p-4 font-bold text-siegel-deep">
            {say('Practice complete. No grade was saved.', 'Training beendet. Keine Bewertung gespeichert.', 'انتهى التدريب. لم تُسجّل أي درجة.')}
          </p>
          <DialogueTranscript dialogues={dialogues} clips={clips} />
        </div>
      )}
    </div>
  );
}
