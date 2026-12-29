import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { GRADE_BUTTONS, WordExample, WordSound } from './SrsTrainer.jsx';
import { gradeLevelWord, levelSchedule } from '../../services/srsService.js';
import { review } from '../../services/srsScheduler.js';
import { levelQueue, guestSchedule, keepGuestSchedule } from '../../lib/levelDeck.js';
import { displayGerman } from '../../utils/wordDisplay.js';
import { withTimeout } from '../../utils/withTimeout.js';
import useUiText from '../../hooks/useUiText.js';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import Button from '../ui/Button.jsx';

function Prompt({ word, saving, onGrade, error, reload }) {
  const { say } = useUiText();
  const [back, flip] = useState(false);
  const ratings = useRef(null);
  // On touch screens the fixed student bar can cover the grade buttons.
  // Only scroll in response to a flip, never on entry or when audio starts.
  useEffect(() => {
    if (back) ratings.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [back]);
  const headword = displayGerman(word.article, word.word);
  const face = 'col-start-1 row-start-1 flex min-h-36 min-w-0 flex-col items-center justify-center gap-2 rounded-xl p-4 [backface-visibility:hidden] [overflow-wrap:anywhere]';
  const label = back ? say('Hide meaning', 'Bedeutung ausblenden', 'إخفاء المعنى') : say('Show meaning', 'Aufdecken', 'إظهار المعنى');
  return (
    <>
      <button type="button" className="block w-full rounded-xl [perspective:1000px]" disabled={saving}
        aria-expanded={back} onClick={() => flip(!back)}>
        <span className={`grid transition-transform duration-section ease-snap motion-reduce:transition-none [transform-style:preserve-3d] ${back ? '[transform:rotateY(180deg)]' : ''}`}>
          <span className={`${face} bg-siegel-deep text-white`} aria-hidden={back}>
            <span lang="de" dir="ltr" className="font-display text-3xl font-bold sm:text-4xl">{headword}</span>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-accent-aprikose-wash">
              <RotateCcw size={16} aria-hidden="true" />{!back && label}
            </span>
          </span>
          <span className={`${face} bg-siegel-wash text-siegel-deep [transform:rotateY(180deg)]`} aria-hidden={!back}>
            {back && <>
              <span lang="de" dir="ltr" className="font-bold">{headword}</span>
              <span lang="en" dir="ltr" className="font-display text-3xl font-bold">{word.translation}</span>
              {word.plural && <span className="text-sm">{say('Plural', 'Plural', 'الجمع')} · <bdi>{word.plural}</bdi></span>}
              <span className="text-sm underline">{label}</span>
            </>}
          </span>
        </span>
      </button>
      <div className="my-3 flex flex-wrap items-center justify-center gap-2">
        <WordSound url={word.audioUrl} text={headword} />
        <WordExample text={word.example} />
      </div>
      {back && (
        <fieldset ref={ratings} className="scroll-mb-28" disabled={saving || error}>
          <legend className="mb-2 w-full text-center text-sm font-bold text-ink">
            {say('When do you want to review it?', 'Wann möchten Sie das Wort wiederholen?', 'متى تريد مراجعة الكلمة؟')}
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GRADE_BUTTONS.map(b => (
              <Chip key={b.grade} tone={b.tone} raised size="md" className="min-h-14 justify-center" onClick={() => onGrade(b.grade)}>
                <span className="flex flex-col items-center gap-1 leading-tight">
                  {say(...b.label)}<span className="text-xs font-medium">{say(...b.time)}</span>
                </span>
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      {error && <div role="alert" className="mt-3 text-center">
        <p>{say('Could not confirm your review. Check the saved cards before retrying.', 'Speichern nicht bestätigt. Bitte Karten erneut laden.', 'لم نتمكن من تأكيد الحفظ. تحقّق من البطاقات قبل إعادة المحاولة.')}</p>
        <Button variant="secondary" onClick={reload}>{say('Reload cards', 'Karten neu laden', 'إعادة تحميل البطاقات')}</Button>
      </div>}
    </>
  );
}

// Parent keys a deck by account, level and category. Guests keep a separate,
// tab-only schedule. A signed-in review uses the same table as the trainer.
export default function LevelDeck({ words, userId, level }) {
  const { say, lang } = useUiText();
  const key = 'dm-guest-words-v1:' + level;
  const [cards, setCards] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [temporary, setTemporary] = useState(false);
  const [clock, tick] = useState(Date.now);
  const [last, setLast] = useState(null);
  const inFlight = useRef(false);
  const reload = () => setAttempt(n => n + 1);
  useEffect(() => {
    let current = true;
    setError('');
    setCards(null);
    const read = async () => {
      try {
        const schedule = userId ? await withTimeout(levelSchedule(userId, words)) : guestSchedule(key);
        if (current) { setCards(schedule); tick(Date.now()); }
      } catch {
        if (current) setError('load');
      }
    };
    read();
    return () => { current = false; };
  }, [attempt, userId, key, words]);

  const { queue, next } = levelQueue(words, cards || new Map(), clock);
  const word = queue[0];
  useEffect(() => {
    if (word || !Number.isFinite(next)) return;
    const timer = setTimeout(() => tick(Date.now()), Math.min(86400000, Math.max(1, next - Date.now())));
    return () => clearTimeout(timer);
  }, [word, next, clock]);

  const grade = async value => {
    if (inFlight.current || error) return;
    inFlight.current = true;
    setSaving(true);
    const previous = cards.get(word.id);
    try {
      const saved = userId ? await withTimeout(gradeLevelWord(userId, word.id, previous, value))
        : review(previous || {}, value, new Date(), 'fixed');
      if (!saved) throw new Error('Unconfirmed grade');
      const updated = new Map(cards).set(word.id, saved);
      if (!userId && !keepGuestSchedule(key, [[word.id, saved]])) setTemporary(true);
      setLast({ word: displayGerman(word.article, word.word), grade: value });
      setCards(updated);
      tick(Date.now());
    } catch {
      setError('save');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  if (error === 'load') return <div role="alert" className="text-center">
    <p>{say('Could not load your reviews.', 'Karten nicht geladen.', 'تعذّر تحميل مواعيد المراجعة.')}</p>
    <Button onClick={reload}>{say('Retry', 'Erneut laden', 'أعد المحاولة')}</Button>
  </div>;
  if (!cards) return <p role="status">{say('Loading cards…', 'Karten werden geladen…', 'جارٍ تحميل البطاقات…')}</p>;
  return (
    <Card className="mx-auto max-w-2xl p-3 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-siegel">
        <span>{say('Ready now', 'Jetzt bereit', 'جاهزة الآن')} <bdi dir="ltr">{queue.length} / {words.length}</bdi></span>
        <span role="status">{saving ? say('Saving…', 'Speichern…', 'جارٍ الحفظ…') : last &&
          <><bdi lang="de">{last.word}</bdi> · {say(...GRADE_BUTTONS[last.grade].time)}</>}</span>
      </div>
      {word ? <Prompt key={word.id} word={word} saving={saving} onGrade={grade} error={error === 'save'} reload={reload} />
        : <div className="rounded-xl bg-siegel-wash p-6 text-center text-siegel-deep">
          <h2 className="text-xl font-bold">{say('All caught up', 'Alles wiederholt', 'أتممت مراجعة هذه المجموعة')}</h2>
          {Number.isFinite(next) && <p>{say('Next review', 'Nächste Wiederholung', 'المراجعة القادمة')} · <bdi>{new Date(next).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })}</bdi></p>}
        </div>}
      <p className="mt-3 text-center text-sm text-graphite">{userId
        ? say('Reviews are saved to your account.', 'Wiederholungen werden im Konto gespeichert.', 'تُحفظ مواعيد المراجعة في حسابك.')
        : temporary ? say('This page only. Storage is unavailable.', 'Nur auf dieser Seite. Speicher nicht verfügbar.', 'الحفظ غير متاح. التدريب مستمر في هذه الصفحة فقط.')
          : say('Guest reviews last until you close this tab.', 'Als Gast üben Sie bis zum Schließen dieses Tabs.', 'للزائر، تبقى مواعيد المراجعة حتى إغلاق علامة التبويب.')}</p>
    </Card>
  );
}
