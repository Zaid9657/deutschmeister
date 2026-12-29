import useUiText from '../../hooks/useUiText.js';
import { useEffect, useState, useCallback, useRef } from 'react';
import { Brain, Loader2, Plus, RotateCcw, Volume2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { FREE_LEVELS, isLevelFree } from '../../config/freeTier';
import { fetchDueCards, fetchDeckCounts, recordReview, enqueueWords } from '../../services/srsService';
import { fetchWordsForLevel } from '../../services/vocabularyService';
import { GRADES, queueAfterGrade } from '../../services/srsScheduler';
import { displayGerman } from '../../utils/wordDisplay';
import { playWord, recordingOf } from '../../lib/lesson/speech.js';
import { usePlayback } from '../../lib/lesson/usePlayback.js';
import { AudioFailureNotice, SoundIcon } from '../lesson/PlayButton.jsx';
import CompletionMoment from '../CompletionMoment';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import Stat from '../ui/Stat.jsx';

// The vocabulary trainer (renovation Phase 6) — the persisted practice mode
// the 1,935-word list never had. Flashcards over the user's own deck
// (vocab_srs_cards): German side first, reveal, grade, and a fixed interval
// or the adaptive SM-2-lite scheduler sets the next review. Both sides can be heard:
// the word's recording where it has one (most A1.1 words do), else the
// browser's German voice, labelled "Computerstimme" as in the course.
//
// A session is one batch (fetchDueCards: the due reviews first, then a few new
// words). When it runs out the deck is counted again, and "Nichts mehr fällig"
// is said only for a freshly read zero; otherwise "Weiter üben" loads the next
// batch. A grade is saved before the card moves on, one grade at a time, and
// the headline counts the distinct words saved, not the "Nochmal" repeats.
//
// Grades are pressable raised chips in the accent tones (tokens rule 2:
// accents are energy, never a CTA) — again → himbeer, hard → aprikose,
// good → limette, easy → the siegel-wash label.
export const GRADE_BUTTONS = [
  { grade: GRADES.AGAIN, label: ['Again', 'Nochmal', 'مجدّدًا'], time: ['10 min', '10 Min.', '١٠ دقائق'], hint: ['This round', 'gleich wieder', 'في هذه الجولة'], tone: 'himbeer' },
  { grade: GRADES.HARD, label: ['Hard', 'Schwer', 'صعب'], time: ['1 day', '1 Tag', 'يوم'], hint: ['Soon', 'kurzer Abstand', 'قريبًا'], tone: 'aprikose' },
  { grade: GRADES.GOOD, label: ['Good', 'Gut', 'جيّد'], time: ['3 days', '3 Tage', '٣ أيام'], hint: ['Standard', 'normaler Abstand', 'فترة عادية'], tone: 'limette' },
  { grade: GRADES.EASY, label: ['Easy', 'Leicht', 'سهل'], time: ['1 week', '1 Woche', 'أسبوع'], hint: ['Later', 'langer Abstand', 'لاحقًا'], tone: 'label' },
];

// The two faces of the flashcard share one grid cell so the card is as tall
// as its taller side; the flip is a pure CSS 3D rotate (reduced motion
// collapses the transition to an instant swap via the global gate).
const FACE = 'col-start-1 row-start-1 flex min-h-36 min-w-0 flex-col items-center justify-center px-4 py-5 text-center [overflow-wrap:anywhere] [backface-visibility:hidden]';

// Only real DB ids: the word mapper falls back to `word-${index}` for a row
// without one, and those cannot reference public.words (as LevelPage.jsx).
const isWordId = (id) => /^[0-9a-f-]{36}$/.test(String(id));

// The empty deck's one-click start: the words of the learner's placed level
// when the level page would open it for them (free, or hasLevelAccess — the
// LevelSubscriptionGuard rule), else the free level. profiles.current_level is
// UPPERCASE in the DB and 'a1' (a band, not a placement) by default.
function starterLevel(currentLevel, hasLevelAccess) {
  const level = String(currentLevel || '').trim().toLowerCase();
  if (/^[ab][12]\.[12]$/.test(level) && (isLevelFree(level) || hasLevelAccess?.(level))) return level;
  return FREE_LEVELS[0];
}

const SrsTrainer = () => {
  const { say } = useUiText();
  const [fixed, setFixed] = useState(true);
  const { user } = useAuth();
  const userId = user?.id;
  const { profile, hasLevelAccess } = useSubscription();
  const [queue, setQueue] = useState([]);
  const [counts, setCounts] = useState({ total: 0, due: 0, ok: true });
  const [revealed, setRevealed] = useState(false);
  const [savedWords, setSavedWords] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  // null while a batch runs; 'checking' while the deck is counted again after it ran out; then 'done'.
  const [batchEnd, setBatchEnd] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addFailed, setAddFailed] = useState(false);
  // One grade at a time, for the card on screen: a second tap used to grade the same card again and
  // drop the next card unseen. Refs, because two taps can land before React re-renders: savingRef
  // while a grade is in flight, queueRef for the queue as it is NOW (a tap from a render that still
  // shows an already-graded card is ignored).
  const savingRef = useRef(false);
  const queueRef = useRef([]);
  // Bumped by every load, so an answer that lands after a newer load cannot overwrite it.
  const loadRef = useRef(0);

  const setSessionQueue = (next) => {
    queueRef.current = next;
    setQueue(next);
  };

  // Keyed on the user ID, not the auth user object: that object is replaced on every tab return and
  // token refresh, and each reload threw away this session's "Nochmal" cards (due 10 minutes later)
  // and could open the next card on its answer side.
  const reload = useCallback(async () => {
    if (!userId) return;
    const load = ++loadRef.current;
    setLoading(true);
    const [cards, deckCounts] = await Promise.all([
      fetchDueCards(userId),
      fetchDeckCounts(userId),
    ]);
    if (load !== loadRef.current) return;
    queueRef.current = cards;
    setQueue(cards);
    setCounts(deckCounts);
    setRevealed(false);
    setSaveFailed(false);
    setBatchEnd(null);
    setLoading(false);
  }, [userId]);

  useEffect(() => { reload(); }, [reload]);

  const card = queue[0];

  const grade = async (g) => {
    if (!card || savingRef.current || queueRef.current[0] !== card) return;
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    const load = loadRef.current;
    let next = null;
    try {
      next = await recordReview(userId, card, g, fixed ? 'fixed' : 'adaptive');
    } catch {
      next = null;
    }
    savingRef.current = false;
    setSaving(false);
    if (load !== loadRef.current) return;
    if (!next) {
      // Not saved: the card stays at the front, still revealed, so the learner can grade it again.
      setSaveFailed(true);
      return;
    }
    setRevealed(false);
    setSavedWords((ids) => new Set(ids).add(card.word_id));
    // Fixed reviews wait until due. Adaptive practice repeats a lapse in this round.
    const rest = fixed ? queueRef.current.slice(1) : queueAfterGrade(queueRef.current, card, g, next);
    setSessionQueue(rest);
    if (rest.length === 0) {
      // The batch ran out — count the deck again before anything says "nothing due".
      setBatchEnd('checking');
      const fresh = await fetchDeckCounts(userId);
      if (load !== loadRef.current) return;
      setCounts(fresh);
      setBatchEnd('done');
    }
  };

  const addLevel = starterLevel(profile?.current_level, hasLevelAccess);
  const addStarterWords = async () => {
    if (!userId || adding) return;
    setAdding(true);
    setAddFailed(false);
    const words = await fetchWordsForLevel(addLevel);
    const added = await enqueueWords(userId, words.map((w) => w.id).filter(isWordId));
    setAdding(false);
    if (added > 0) reload();
    else setAddFailed(true);
  };

  if (!user) return null;

  const word = card?.words;
  const savedCount = savedWords.size;
  const savedHeadline = say(`Words reviewed · ${savedCount}`, `${savedCount} ${savedCount === 1 ? 'Wort' : 'Wörter'} wiederholt!`, `كلمات راجعتها · ${savedCount}`);

  if (loading) {
    return (
      <Card className="p-6 flex items-center gap-2 text-sm text-graphite">
        <Loader2 className="w-4 h-4 animate-spin" /> {say('Loading your cards…', 'Dein Wörter-Deck wird geladen…', 'جارٍ تحميل بطاقاتك…')}
      </Card>
    );
  }

  if (!card) {
    if (batchEnd === 'checking') {
      return (
        <Card className="p-6 flex items-center gap-2 text-sm text-graphite">
          <Loader2 className="w-4 h-4 animate-spin" /> {savedHeadline} {say('Checking your progress…', 'Der Stand wird geprüft…', 'جارٍ التحقق من تقدمك…')}
        </Card>
      );
    }

    // A count that could not be read is not a zero: no "nothing due", no empty-deck invite.
    if (!counts.ok) {
      return (
        <Card className="p-6 flex items-center justify-between gap-3">
          <p className="text-sm text-graphite">{say('Unable to load your progress.', 'Der Stand des Decks konnte nicht geladen werden.', 'تعذّر تحميل تقدّمك.')}</p>
          <Button variant="ghost" size="sm" onClick={reload}>
            <RotateCcw className="w-4 h-4" /> {say('Reload', 'Laden', 'إعادة التحميل')}
          </Button>
        </Card>
      );
    }

    // Empty deck → invite, with a one-click start from the learner's level.
    if (counts.total === 0) {
      return (
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-clay bg-siegel-wash text-siegel flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <p className="font-display font-semibold text-ink">{say('Vocabulary trainer', 'Dein Wörter-Trainer', 'مراجعة المفردات')}</p>
          </div>
          <p className="text-sm text-graphite leading-relaxed">
            {say('Choose a level or topic below. Reveal each meaning, then choose when to review it.',
              'Wähle unten ein Niveau oder Thema. Decke die Bedeutung auf und wähle den nächsten Termin.',
              'اختر مستوى أو موضوعًا أدناه. اكشف المعنى ثم اختر موعد المراجعة التالية.')}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={addStarterWords} disabled={adding}>
              <Plus className="w-4 h-4" />
              {adding ? say('Adding…', 'Wird hinzugefügt…', 'جارٍ الإضافة…') : say(`Add ${addLevel.toUpperCase()} words`, `Wörter aus ${addLevel.toUpperCase()} hinzufügen`, `أضف كلمات ${addLevel.toUpperCase()}`)}
            </Button>
            {addFailed && (
              <p role="alert" className="text-[0.8125rem] font-bold text-accent-aprikose-ink">
                {say('Could not add words. Try again.', 'Nicht hinzugefügt — bitte nochmal versuchen.', 'تعذّرت إضافة الكلمات. حاول مجدّدًا.')}
              </p>
            )}
          </div>
        </Card>
      );
    }

    if (counts.due > 0) {
      // The batch ran out but the deck has more: say how much and offer the next batch.
      if (batchEnd === 'done') {
        return (
          <CompletionMoment
            headline={savedHeadline}
            detail={say(`${counts.due} due · ${counts.total} words in deck`, `Noch ${counts.due} fällig · Deck: ${counts.total} Wörter.`, `للمراجعة ${counts.due} من أصل ${counts.total}`)}
            nextLabel={say('Continue', 'Weiter üben', 'متابعة المراجعة')}
            onNext={reload}
            celebrate={savedCount > 0}
          />
        );
      }
      return (
        <Card className="p-6 flex items-center justify-between gap-3">
          <p className="text-sm text-graphite">
            {say(`${counts.due} due · ${counts.total} words in deck`, `${counts.due} Wörter fällig · Deck: ${counts.total}`, `للمراجعة ${counts.due} من أصل ${counts.total}`)}
          </p>
          <Button variant="ghost" size="sm" onClick={reload}>
            <RotateCcw className="w-4 h-4" /> {say('Reload', 'Laden', 'إعادة التحميل')}
          </Button>
        </Card>
      );
    }

    // A freshly read zero: now "nothing due" is true.
    return (
      <div className="text-center">
        <CompletionMoment
          headline={savedCount > 0 ? savedHeadline : say('All caught up!', 'Alles wiederholt!', 'أكملت المراجعة!')}
          detail={say(`${counts.total} words in deck. Nothing due right now.`, `Dein Deck: ${counts.total} Wörter. Nichts mehr fällig.`, `لديك ${counts.total} كلمة. لا توجد بطاقات مستحقة الآن.`)}
          nextLabel={say('Dashboard', 'Zum Dashboard', 'لوحة الطالب')}
          nextHref="/dashboard"
          celebrate={batchEnd === 'done' && savedCount > 0}
        />
        <Button variant="ghost" size="sm" className="mt-3" onClick={reload}>
          <RotateCcw className="w-4 h-4" />
          {say('Check for due cards', 'Fällige Karten abrufen', 'تحقّق من البطاقات المستحقّة')}
        </Button>
      </div>
    );
  }

  return (
    <Card raised className="p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="flex items-center gap-2 text-[0.75rem] font-extrabold uppercase tracking-[0.025em] text-siegel">
            <Brain className="w-3.5 h-3.5" /> {say('Review today', 'Heute üben', 'مراجعة اليوم')}
          </p>
          <Stat value={counts.due} label={say('due at start', 'zu Beginn fällig', 'عند بدء المراجعة')} size="sm" className="mt-2" />
        </div>
        <Chip tone="quiet" className="tabular-nums">
          {say(`${queue.length} left`, `Noch ${queue.length} fällig`, `المتبقي ${queue.length}`)}
        </Chip>
      </div>

      {/* The flashcard: front = German, back = meaning. Flips on reveal. */}
      <div key={`${card.word_id}:${card.reps}`} className="animate-pop-in [perspective:1000px]">
        <div
          className={`grid grid-cols-1 transition-transform duration-section ease-snap motion-reduce:transition-none [transform-style:preserve-3d] ${revealed ? '[transform:rotateY(180deg)]' : ''}`}
          aria-live="polite"
        >
          <Card tone="sunk" className={FACE} aria-hidden={revealed}>
            <p lang="de" dir="ltr" className="break-words font-display text-3xl font-semibold text-ink">
              {displayGerman(word.article, word.german)}
            </p>
          </Card>
          <Card tone="wash" className={`${FACE} [transform:rotateY(180deg)]`} aria-hidden={!revealed}>
            <p lang="de" dir="ltr" className="break-words font-display text-2xl font-semibold text-ink">
              {displayGerman(word.article, word.german)}
            </p>
            {revealed && (
              <>
                <p lang="en" dir="ltr" className="mt-3 text-lg text-graphite">{word.english}</p>
                {word.plural && word.plural !== 'null' && (
                  <p className="mt-1 text-[0.8125rem] text-graphite">{say('Plural', 'Plural', 'الجمع')} · <bdi>{word.plural}</bdi></p>
                )}
              </>
            )}
          </Card>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <WordSound url={word.audio_url} text={displayGerman(word.article, word.german)} />
          <WordExample text={word.example_sentence} />
        </div>
      </div>

      <div className="mt-5">
        <Button variant={revealed ? 'secondary' : 'primary'} className="w-full" disabled={saving}
          aria-expanded={revealed} onClick={() => setRevealed(!revealed)}>
          {revealed ? say('Hide meaning', 'Bedeutung ausblenden', 'إخفاء المعنى')
            : say('Show meaning', 'Aufdecken', 'إظهار المعنى')}
        </Button>
        {revealed && (
          <>
            <label className="my-1 flex min-h-11 cursor-pointer items-center justify-center gap-2 text-sm font-bold text-siegel">
              <input type="checkbox" checked={!fixed} disabled={saving} onChange={event => setFixed(!event.target.checked)} />
              {say('Use adaptive intervals', 'Adaptive Abstände nutzen', 'تعديل المواعيد حسب أدائي')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {GRADE_BUTTONS.map((b) => (
                <Chip
                  key={b.grade}
                  raised
                  size="md"
                  tone={b.tone}
                  className="min-h-11 w-full justify-center py-2.5 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => grade(b.grade)}
                  disabled={saving}
                >
                  <span className="flex flex-col items-center leading-tight">
                    {say(...b.label)}
                    <span className="font-normal text-[0.6875rem] opacity-70">{say(...(fixed ? b.time : b.hint))}</span>
                  </span>
                </Chip>
              ))}
            </div>
            {saveFailed && (
              <p role="alert" className="mt-3 text-center text-[0.8125rem] font-bold text-accent-aprikose-ink">
                {say('Save failed. Try again.', 'Nicht gespeichert — bitte nochmal versuchen.', 'تعذّر الحفظ. حاول مجدّدًا.')}
                <Button className="ms-2" size="sm" variant="secondary" onClick={reload}>
                  {say('Reload cards', 'Karten neu laden', 'إعادة تحميل البطاقات')}
                </Button>
              </p>
            )}
          </>
        )}
      </div>
    </Card>
  );
};

export default SrsTrainer;

/** Key the parent by card so a new prompt starts without a hint, even after an adaptive repeat. */
export function WordExample({ text }) {
  const { say } = useUiText();
  const [open, setOpen] = useState(false);
  const sentence = text?.trim();
  if (!sentence || sentence === 'null') return null;
  return (
    <>
      <Button size="sm" variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? say('Hide example', 'Beispiel ausblenden', 'إخفاء المثال')
          : say('Show example', 'Beispiel anzeigen', 'إظهار المثال')}
      </Button>
      {open && (
        <div className="flex w-full flex-wrap items-center justify-center gap-2 rounded-xl bg-paper-sunk p-3">
          <p lang="de" dir="ltr" className="min-w-0 flex-auto text-center font-medium text-ink [overflow-wrap:anywhere]">{sentence}</p>
          <WordSound example text={sentence} />
        </div>
      )}
    </>
  );
}

/** Hear the word: its recording, else the computer voice, and the card says which one spoke. */
export function WordSound({ url = null, text, example = false }) {
  const { say } = useUiText();
  const { state, reason, device, play, stop, locked } = usePlayback({ item: text });
  const listen = example ? say('Listen to example', 'Beispiel anhören', 'استمع للمثال')
    : say('Listen', 'Aussprache anhören', 'استمع للنطق');
  return (
    <div>
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={state === 'playing' ? stop : () => play(() => playWord(url, text))}
          disabled={locked || state === 'loading'}
          aria-label={state === 'playing' ? say('Stop', 'Stopp', 'إيقاف') : listen}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill border border-rule bg-white text-siegel hover:bg-siegel hover:text-white"
        >
          <SoundIcon state={state} idle={Volume2} />
        </button>
        {(!(url || recordingOf(text)) || device) && <span className="text-[0.75rem] text-graphite">{say('Device voice', 'Computerstimme', 'صوت الجهاز')}</span>}
      </div>
      <AudioFailureNotice reason={reason} />
    </div>
  );
}
