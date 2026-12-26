import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { curriculumFor } from '../../data/curricula/index.js';
import { fetchDueCards, gradeCard, fetchNextDueAt, fetchReviewCounts, buildCardIndex, parseCardKey } from '../../services/reviewService.js';
import { fetchWordsByIds } from '../../services/lessonService.js';
import { playChecked, playRecordingChecked, speakGermanChecked, stopSound } from '../../lib/lesson/speech.js';
import { cardClip } from '../../lib/review/cardSound.js';
import { LADDER_DAYS } from '../../lib/review/ladder.js';
import { gradeTypedReview } from '../../lib/checkpoint/reviewGrading.js';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import LangToggle from '../../components/lesson/LangToggle.jsx';
import { DeskNav } from '../../components/lesson/StudentDesk.jsx';
import { sayIn, uiLanguage } from '../../lib/uiLanguage.js';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { readCourseCursor } from '../../services/courseCursor.js';
import { getProgramProgress } from '../../services/programProgress.js';
import { programKeyForCourse } from '../../lib/courseNext.js';
import { guidedResume } from '../../lib/course/resume.js';
import ReviewCard, { modeForCard } from '../../components/lesson/ReviewCard.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { useScreenTitle } from '../../hooks/useScreenTitle.js';

// The Wiederholen screen (standard §3, "Spaced review"): the cards that are due
// today, in four modes — flashcard reveal, listening, typed, and "say it"
// self-confirm — so the same word is not always met the same way. The schedule
// is the Babbel ladder; the card content comes from the curriculum, never from
// the database row (see reviewService.buildCardIndex). Chrome labels come from
// src/lib/lesson/strings.js in the chrome language (header toggle).

// Audio, in the order the standard wants it (plan P1): the course's own
// recording (cardClip: a dialogue line, or the word as its Lektion says it),
// then `words.audio_url` for a word the course has none for, and browser speech
// only as the fallback.
// The card's text is on screen either way; sound is never the only channel.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const formatDue = (iso, lang) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar' : lang === 'de' ? 'de-DE' : 'en-GB', { day: '2-digit', month: 'long' });
  } catch {
    return null;
  }
};

/**
 * The owner boundary of a review session (2026-10-25): the deck, its position and the batch-end counts
 * belong to ONE account. A grade still being saved when another account signed in (another tab) used to
 * land on the new account's deck — its late continuation set that deck's index from the old one, so
 * three unanswered cards showed the finished-batch screen. So the session mounts once auth has settled,
 * keyed by its owner (as CheckpointPage keys a paper): a new owner is a new session.
 */
export default function ReviewPage() {
  const { user, loading } = useAuth();
  const [lang] = useLessonLang();
  if (loading) {
    return (
      <div className="min-h-screen bg-paper font-body text-graphite">
        <p className="mx-auto max-w-2xl px-4 py-16 text-sm">{uiLanguage(lang) === 'ar' ? 'جارٍ تحميل البطاقات…' : t('review.loading', lang)}</p>
      </div>
    );
  }
  return <ReviewSession key={user?.id || 'guest'} />;
}

function ReviewSession() {
  const { level } = useParams();
  const { user } = useAuth();
  const [lang] = useLessonLang();
  const curriculum = curriculumFor(level);
  const language = uiLanguage(lang);
  const ar = language === 'ar';
  const title = ar ? 'مراجعتي' : t('review.title', lang);
  useScreenTitle(curriculum && `${title} · ${curriculum.code}`, language);
  // Resolve the same owner-scoped bookmark as the dashboard, without
  // delaying the review deck. Until progress is known the map stays usable.
  const { hasFullCourse } = useSubscription();
  const owner = user?.id;
  const [resume, setResume] = useState(null);
  useEffect(() => {
    if (!owner || !curriculum) return;
    let live = true;
    Promise.all([
      readCourseCursor(owner, curriculum.level),
      getProgramProgress(owner, programKeyForCourse(curriculum.level), { unknownOnError: true }),
    ]).then(([cursor, doneIds]) => {
      if (live) setResume({ curriculum, cursor, doneIds });
    }).catch(() => {});
    return () => { live = false; };
  }, [owner, curriculum]);
  const fullCourse = Boolean(curriculum && hasFullCourse?.(curriculum.level));
  const lesson = useMemo(() => resume && resume.curriculum === curriculum && guidedResume({
    owner, level: curriculum.level, doneIds: resume.doneIds, fullCourse, evidence: resume,
  }), [resume, curriculum, owner, fullCourse]);

  const [cards, setCards] = useState(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState(null);
  const [nextDueAt, setNextDueAt] = useState(null);
  const [stillDue, setStillDue] = useState(0);
  const [batch, setBatch] = useState(0);

  const [wordAudio, setWordAudio] = useState(() => new Map());

  const cardIndex = useMemo(() => buildCardIndex(curriculum), [curriculum]);

  // Which deck is on screen: counted up whenever one loads (another level, the next round). A grade or a
  // batch-end count that resolves after the deck changed belongs to the old deck and is dropped.
  const deck = useRef(0);
  useEffect(() => {
    if (!curriculum) return;
    deck.current += 1;
    let cancelled = false;
    if (!user) {
      setCards([]);
      return () => { cancelled = true; };
    }
    fetchDueCards(user.id, curriculum.level, 12).then((rows) => {
      if (cancelled) return;
      const due = rows.filter((row) => cardIndex.has(row.card_key));
      setCards(due);
      setIndex(0);
      // Nothing due: say when the next card comes back — the reason to return. Only grading the last
      // card of a batch used to fetch it, so an empty deck never named a date.
      if (!due.length) {
        fetchNextDueAt(user.id, curriculum.level).then((at) => { if (!cancelled) setNextDueAt(at); });
      }
      // A word the course has no recording for: ask its words row once.
      const ids = due
        .filter((row) => !cardClip(curriculum.level, row.card_key, cardIndex.get(row.card_key)))
        .map((row) => parseCardKey(row.card_key))
        .filter((p) => p && p.kind === 'word' && UUID.test(p.ref))
        .map((p) => p.ref);
      if (ids.length) {
        fetchWordsByIds(ids).then((map) => {
          if (cancelled) return;
          setWordAudio(new Map([...map].map(([id, row]) => [id, row.audioUrl || ''])));
        });
      }
    });
    return () => { cancelled = true; };
  }, [user, curriculum, cardIndex, batch]);

  const card = cards?.[index] || null;
  const content = card ? cardIndex.get(card.card_key) : null;

  const play = useCallback((row, face) => {
    const text = (face && (face.speak || face.front)) || '';
    // Checked playback: each path resolves to { ok, reason } once sound has started (or why not).
    const clip = row && cardClip(curriculum?.level, row.card_key, face);
    if (clip) return playChecked(clip.lektionId, clip.key, clip.text);
    const parsed = row && parseCardKey(row.card_key);
    const wordUrl = parsed && parsed.kind === 'word' ? wordAudio.get(parsed.ref) : '';
    if (wordUrl) return playRecordingChecked(wordUrl, text);
    return speakGermanChecked(text);
  }, [curriculum, wordAudio]);

  const hasRecording = (() => {
    if (!card) return false;
    if (cardClip(curriculum?.level, card.card_key, content)) return true;
    const parsed = parseCardKey(card.card_key);
    return !!(parsed && parsed.kind === 'word' && wordAudio.get(parsed.ref));
  })();
  // The mode follows the card's own history (its ladder step), not its seat in today's batch.
  const mode = card ? modeForCard(card.kind, card.step ?? index) : null;

  useEffect(() => stopSound, [card]); // the next card, or the way out, ends this card's voice
  useEffect(() => {
    setRevealed(false);
    setTyped('');
    setVerdict(null);
  }, [card]);

  const finish = useCallback(() => {
    if (!user || !curriculum) return;
    const shown = deck.current;
    fetchNextDueAt(user.id, curriculum.level).then((at) => { if (deck.current === shown) setNextDueAt(at); });
    // A batch is 12; a learner with 25 due used to read „Done for today" after the first 12.
    fetchReviewCounts(user.id, curriculum.level).then((c) => { if (deck.current === shown) setStillDue(c.due || 0); });
  }, [user, curriculum]);

  const grade = async (correct) => {
    if (!card) return;
    const shown = deck.current;
    await gradeCard(user?.id, card.card_key, correct);
    if (deck.current !== shown) return;
    if (index + 1 >= (cards?.length || 0)) {
      setIndex(index + 1);
      finish();
    } else {
      setIndex(index + 1);
    }
  };

  if (!curriculum) return <Navigate to={`/course/${level || ''}`} replace />;

  // Done means a batch was worked through. An empty fetch is the "nothing due" card alone: with
  // `cards = []`, 0 >= 0 rendered "Done for today" under "Nothing is due today" (and under the
  // sign-in card for a visitor).
  const done = cards && cards.length > 0 && index >= cards.length;
  const nextOn = formatDue(nextDueAt, language);
  const nextReview = nextOn
    ? ar ? `المراجعة التالية في ${nextOn}.` : t('review.nextOn', lang, { date: nextOn })
    : ar ? 'تظهر بطاقات جديدة عند إكمال درس.' : t('review.newCards', lang);
  const course = `/course/${curriculum.level}`;
  const lessonHref = (lesson?.href || course) + (ar ? '?ui=ar' : '');
  const nr = lesson?.lesson?.nr;
  const backLabel = nr
    ? sayIn(language)(`Resume lesson ${nr}`, `Lektion ${nr} fortsetzen`, `متابعة الدرس ${nr}`)
    : ar ? 'خريطة الدروس' : t('action.toCoursePlan', lang);

  const checkTyped = () => {
    const { ok } = gradeTypedReview(card.card_key, content.accepted, typed, { caseSensitive: content.caseSensitive });
    setVerdict(ok);
    setRevealed(true);
  };

  return (
    <div className="min-h-screen bg-paper-sunk font-body text-ink" lang={language}>
      <DeskNav level={curriculum.level} active="review" lessonHref={lessonHref} language={<LangToggle />} />
      <div className="mx-auto max-w-2xl px-4 pb-32 pt-6 sm:pt-10">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold text-siegel-deep sm:text-3xl">{title}</h1>
          <bdi className="rounded-lg bg-siegel-deep px-3 py-1 font-data text-sm font-bold text-white">{curriculum.code}</bdi>
        </div>
        <p className="mt-2 text-sm text-graphite">
          {ar ? `تعود الكلمات والجمل والتراكيب للمراجعة بعد ${LADDER_DAYS.join('، ')} يومًا.` : t('review.lead', lang, { days: LADDER_DAYS.join(', ') })}
        </p>
        {cards && cards.length > 0 && !done && (
          <div className="mt-5 flex items-center gap-4">
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {cards.map((row, i) => <span key={row.card_key} className={`h-2 flex-1 rounded-pill ${i < index ? 'bg-siegel' : i === index ? 'bg-gold' : 'bg-rule'}`} />)}
            </div>
            <bdi className="font-data text-sm font-bold text-siegel-deep" aria-live="polite">{index + 1} / {cards.length}</bdi>
          </div>
        )}

        {cards === null && <p className="mt-8 text-sm text-graphite">{ar ? 'جارٍ تحميل البطاقات…' : t('review.loading', lang)}</p>}

        {cards !== null && cards.length === 0 && (
          <Card className="mt-6 p-6">
            <p className="text-[0.9375rem] text-ink">
              {/* Deutsch-Modus: „Melden Sie sich an, damit Ihre Wiederholungen gespeichert werden."
                  — the Sie-register line tests/checkpoint.test.mjs §6 pins; in the string table now. */}
              {ar ? (user ? 'لا توجد بطاقات للمراجعة اليوم.' : 'سجّل دخولك لحفظ مراجعاتك.') : t(user ? 'review.nothingDue' : 'review.signIn', lang)}
            </p>
            {user && (
              <p className="mt-2 text-sm text-graphite">
                {nextReview}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              {!user && <Button to="/login" state={{ from: { pathname: `/course/${curriculum.level}/review` } }}>{ar ? 'تسجيل الدخول' : t('review.signInLink', lang)}</Button>}
              <Button variant={user ? 'primary' : 'secondary'} to={lessonHref}>{backLabel}</Button>
            </div>
          </Card>
        )}

        {card && content && !done && (
          <ReviewCard
            content={content}
            mode={mode}
            lang={lang}
            revealed={revealed}
            onReveal={() => setRevealed(true)}
            typed={typed}
            onTypedChange={setTyped}
            onCheckTyped={checkTyped}
            verdict={verdict}
            onPlay={() => play(card, content)}
            hasRecording={hasRecording}
            onGrade={grade}
          />
        )}

        {done && (
          <Card raised edge="limette" className="mt-6 p-6">
            <p className="flex items-center gap-2 font-display text-xl text-ink">
              <Check className="h-5 w-5 text-accent-limette-ink" aria-hidden="true" /> {ar ? (stillDue > 0 ? 'اكتملت هذه الجولة' : 'اكتملت مراجعة اليوم') : t(stillDue > 0 ? 'review.roundDone' : 'review.doneToday', lang)}
            </p>
            {stillDue > 0 && (
              <>
                <p className="mt-2 text-sm text-graphite">{ar ? `البطاقات المتبقية اليوم: ${stillDue}` : t('review.moreDue', lang, { n: stillDue })}</p>
                <Button className="mt-4" onClick={() => { setStillDue(0); setBatch((b) => b + 1); }}>
                  {ar ? 'الجولة التالية' : t('review.nextRound', lang)} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            )}
            <p className="mt-2 text-sm text-graphite">
              {/* Deutsch-Modus: „Neue Karten kommen, sobald Sie eine Lektion abschließen." (same test). */}
              {nextReview}
            </p>
            <Button className="mt-4" variant={stillDue > 0 ? 'secondary' : 'primary'} to={lessonHref}>
              {backLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
