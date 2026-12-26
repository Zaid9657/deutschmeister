import { useEffect, useRef, useState } from 'react';
import { Volume2, Mic, Cpu } from 'lucide-react';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import StageShell from './StageShell.jsx';
import SituationScene from '../illustrations/SituationScene.jsx';
import GuideOtter from '../illustrations/GuideOtter.jsx';
import { AudioFailureNotice, SoundIcon } from './PlayButton.jsx';
import { audioFor, paceFor, playRecordingChecked, speakGermanChecked } from '../../lib/lesson/speech.js';
import { usePlayback } from '../../lib/lesson/usePlayback.js';
import { uiLanguage } from '../../lib/uiLanguage.js';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { WORTFELD_ICONS, WORTFELD_ICON_FALLBACK } from '../../data/curricula/meta.js';
import { CURRICULA } from '../../data/curricula/index.js';
import { WORTFELD_ICON_COMPONENTS } from './wortfeldIcons.js';
import { groupWords, lineFor } from '../../lib/lesson/wortfeldPacing.js';

/**
 * Stage 2b — the new words as picture cards: icon, article, plural, English
 * (behind a flip), audio.
 *
 * PACING (2026-10 review). The 18–25 words of a Lektion used to arrive on one
 * screen. They now come in balanced groups of at most six ("Words 1–5 of 20"),
 * paged by the primary button, and each card carries the dialogue line the
 * word was met in, so a word arrives with its context, not as a list entry.
 *
 * NOTE ON COLOUR. The design tokens name colours for the four grammatical
 * CASES and nothing else (design-tokens.js rule 1: "colour means case"), so
 * grammatical GENDER is rendered neutrally here — the article is spelled out
 * in a quiet chip instead of being encoded in a hue. Inventing der/die/das
 * colours would either collide with the case palette or add hexes outside the
 * token file; both are out of system. The article is text, and text is
 * unambiguous. Same rule for the icon circle: it is always `siegel`/
 * `siegel-wash`, never per-word colour — the icon is a memory hook, not a
 * category code.
 *
 * `words` carries the curriculum's own fields; anything fetched from the
 * `words` table (audio_url above all) is merged in by the player as `db`.
 * Every card flips independently (tap or Enter/Space on the card body) to
 * show its English side; "Show all English" is the way out for a learner
 * scanning the whole set, same shape as DialogStage's "Show all lines".
 * Flipped state is never colour-only: a text "EN" tag travels with it.
 *
 * The scene banner is `SituationScene` (src/components/illustrations/) keyed
 * by Lektion id — it renders the manifest's photo once `a11.art.js` carries
 * one, and a flat-vector placeholder until then (see that component's
 * header). `stage.words` alone carries no Lektion id by the time it reaches
 * this stage (buildLesson.js's wortfeld stage object has none, and the one
 * caller — LessonPlayerPage.jsx — does not pass a `lektionId` prop to this
 * stage the way it does for every sibling stage), so `lektionIdFromWords`
 * recovers it here, from the one file this component already reads for
 * everything else: it matches this stage's first word against each
 * Lektion's own `wortfeld[0]`, which is unique per Lektion in this course.
 */

/** Best-effort recovery of the Lektion id from Wortfeld content alone — see the note above. */
function lektionIdFromWords(words) {
  const first = words && words[0] && (words[0].de || words[0].word);
  if (!first) return null;
  const found = Object.values(CURRICULA).flatMap(c => c.lektionen).find((l) => {
    const w0 = l.wortfeld && l.wortfeld[0];
    return w0 && (w0.de || w0.word) === first;
  });
  return found ? found.id : null;
}

/** The recording of a word: the course's own, said in the voice of the word list, else the one in the words table. */
const wordUrl = (lektionId, w) => audioFor(lektionId, null, w.de || w.word) || (w.db && w.db.audioUrl) || w.audioUrl || '';

function iconFor(word) {
  const name = (word && WORTFELD_ICONS[word]) || WORTFELD_ICON_FALLBACK;
  return WORTFELD_ICON_COMPONENTS[name] || WORTFELD_ICON_COMPONENTS[WORTFELD_ICON_FALLBACK];
}

// MEMORY MODE (2026-11-17, from the partner's lesson picture): the card starts on its picture and
// English, and a tap shows the German — recalling a word beats re-reading it. The dialogue line
// waits for the tap too, because it spells the word.
function WordCard({ w, lang, flipped, onToggle, onListen, sound = 'idle', line, memory = false }) {
  const article = w.article || (w.db && w.db.article) || '';
  const plural = w.plural || (w.db && w.db.plural) || '';
  const spoken = w.de || w.word || '';
  const english = w.en || (w.db && w.db.english) || '';
  const Icon = iconFor(w.word || w.de);
  const german = memory ? flipped : !flipped;
  // On the Arabic page an open meaning names itself: the page's replacer turns the word on the card, not a joined label.
  const label = memory ? (flipped ? t('wortfeld.flipHint', lang, { word: spoken, en: english }) : english) : (flipped ? t('wortfeld.flipHint', lang, { word: spoken, en: english }) : spoken);

  return (
    <Card interactive as="div" className="flex h-full flex-col items-center gap-2.5 p-3.5 text-center">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={flipped}
        aria-label={uiLanguage(lang) === 'ar' && !german ? undefined : label}
        className="flex min-h-11 w-full flex-1 flex-col items-center gap-2 rounded-clay outline-none focus-visible:ring-2 focus-visible:ring-siegel"
      >
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel transition-transform duration-150 ease-snap motion-reduce:transition-none"
          aria-hidden="true"
        >
          <Icon className="h-6 w-6" />
        </span>

        {!german ? (
          <>
            <Chip tone="quiet">{uiLanguage(lang) === 'ar' ? 'المعنى' : t('wortfeld.en', lang)}</Chip>
            <p className="text-[0.9375rem] leading-snug text-ink">{english}</p>
          </>
        ) : (
          <>
            <p className="truncate font-display text-[1.0625rem] font-semibold text-ink" lang="de">
              {spoken}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {article && <Chip tone="quiet">{article}</Chip>}
              {plural && (
                <span className="font-data text-[0.6875rem] text-graphite">
                  {t('wortfeld.plural', lang)} {plural}
                </span>
              )}
            </div>
          </>
        )}
      </button>

      {/* Outside the flip button, so the button's name (the word) still matches what it shows. */}
      {line && german && (
        <p className="text-[0.8125rem] italic leading-snug text-graphite [overflow-wrap:anywhere]" lang="de">
          <span className="sr-only">{t('wortfeld.example', lang)}: </span>„{line}“
        </p>
      )}

      <button
        type="button"
        onClick={onListen}
        disabled={sound === 'loading'}
        aria-busy={sound === 'loading'}
        aria-label={sound === 'playing' ? t('audio.stop', lang) : t('wortfeld.listen', lang, { word: spoken })}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel transition-colors duration-100 hover:bg-siegel hover:text-white disabled:cursor-wait motion-reduce:transition-none"
      >
        <SoundIcon state={sound} idle={Volume2} />
      </button>
    </Card>
  );
}

/**
 * ONE badge for the whole stage, in the header, instead of the same
 * "Computer voice"/"Recording" badge repeated on all 20 cards — the
 * per-card speaker button still plays each word, this just states once
 * whether the set is recorded, synthetic, or a mix. Word AND icon, never
 * colour alone, same rule as the per-card badge it replaces. `device`: the
 * recording of the last word did not come and the computer voice said it.
 */
function WortfeldAudioBadge({ words, lektionId, device, lang }) {
  const total = words.length;
  if (total === 0) return null;
  const recordedCount = words.filter((w) => wordUrl(lektionId, w)).length;
  const state = recordedCount === 0 || device ? 'synthetic' : recordedCount === total ? 'recorded' : 'mixed';
  const key = state === 'synthetic' ? 'wortfeld.audioBadge.computer' : state === 'recorded' ? 'wortfeld.audioBadge.recordings' : 'wortfeld.audioBadge.mixed';

  return (
    <span className="inline-flex items-center gap-1 font-data text-[0.6875rem] font-bold uppercase tracking-[0.11em] text-graphite">
      {state !== 'synthetic' && <Mic className="h-3 w-3" aria-hidden="true" />}
      {state !== 'recorded' && <Cpu className="h-3 w-3" aria-hidden="true" />}
      {t(key, lang)}
    </span>
  );
}

/** `group`/`onGroup`: the page of words is the player's saved position, so a refresh reopens the same page. */
export default function WortfeldStage({ stage, lektionId, group: savedGroup = 0, onGroup, onBack, onDone }) {
  const [open, setOpen] = useState(() => new Set());
  const [allOpen, setAllOpen] = useState(false);
  const [memory, setMemory] = useState(false);
  const words = stage.words || [];
  const [lang] = useLessonLang();
  const id = lektionId || stage.lektionId || lektionIdFromWords(words);
  const headingRef = useRef(null);
  const sound = usePlayback({ item: savedGroup });
  const soundOf = (i) => (sound.which === i ? sound.state : 'idle');
  const listen = (w, i) => {
    if (soundOf(i) === 'playing') { sound.stop(); return; }
    const url = wordUrl(id, w);
    const spoken = w.de || w.word || '';
    sound.play(() => (url ? playRecordingChecked(url, spoken, { rate: paceFor(id, null, spoken) }) : speakGermanChecked(spoken)), i);
  };

  // Index-keyed so the flip state survives paging. Every word stays in a group: each one can come
  // up in the match exercise, the checkpoints and review, so none may be presented as optional.
  const groups = groupWords(words.map((w, i) => ({ w, i })));
  const group = Math.min(savedGroup, Math.max(groups.length - 1, 0));
  const shown = groups[group] || [];
  const last = group >= groups.length - 1;
  const from = groups.slice(0, group).reduce((n, g) => n + g.length, 0) + 1;

  // A new group is a new screen: the learner hears where they are.
  // Paging (forward OR back to group one) moves focus to the group heading; the first render does not.
  const paged = useRef(false);
  const goGroup = (n) => { paged.current = true; onGroup?.(n); };
  useEffect(() => {
    if (paged.current && headingRef.current) headingRef.current.focus({ preventScroll: false });
  }, [group]);

  const toggle = (i) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });

  const toggleMemory = () => { setMemory((m) => !m); setAllOpen(false); setOpen(new Set()); };

  const toggleAll = () => {
    setAllOpen((prev) => {
      const next = !prev;
      setOpen(next ? new Set(words.map((_, i) => i)) : new Set());
      return next;
    });
  };

  const card = ({ w, i }) => {
    const spoken = w.de || w.word || '';
    return (
      <li key={`${spoken}-${i}`} className="flex flex-col">
        <WordCard w={w} lang={lang} memory={memory} flipped={open.has(i)} onToggle={() => toggle(i)} onListen={() => listen(w, i)} sound={soundOf(i)} line={w.exampleDe || lineFor(spoken, stage.lines)} />
        {/* At the word that stayed silent: under the whole list it stood below the edge of a phone's screen. */}
        {soundOf(i) === 'failed' && <AudioFailureNotice reason={sound.reason} />}
      </li>
    );
  };

  return (
    <StageShell stage={stage}
      eyebrow={t('stage.wortfeld.eyebrow', lang)}
      part={stage.part}
      title={stage.titleEn ? (lang === 'de' ? stage.title : stage.titleEn) : t('stage.wortfeld.title', lang, { n: words.length })}
      lead={t(memory ? 'wortfeld.memoryLead' : 'stage.wortfeld.lead', lang)}
      onBack={group > 0 ? () => goGroup(group - 1) : onBack}
      primaryLabel={last ? t('action.next', lang) : t('wortfeld.nextGroup', lang)}
      onPrimary={last ? onDone : () => goGroup(group + 1)}
    >
      {id && group === 0 && (
        // The strip is cut high, where the people's heads are in all twelve pictures (Lektion 9 lost Paul's).
        <SituationScene lektionId={id} className="mb-4 h-32 w-full rounded-clay border border-rule object-cover object-[center_20%] sm:h-40" />
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 ref={headingRef} tabIndex={-1} className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite outline-none">
          {t('wortfeld.group', lang, { from, to: from + shown.length - 1, n: words.length })}
        </h3>
        <WortfeldAudioBadge words={words} lektionId={id} device={sound.device} lang={lang} />
        <button
          type="button"
          onClick={toggleMemory}
          aria-pressed={memory}
          className={`min-h-11 rounded-pill border px-3 text-sm font-bold ${memory ? 'border-siegel bg-siegel text-white' : 'border-rule text-siegel-deep hover:border-siegel'}`}
        >
          {t('wortfeld.memory', lang)}
        </button>
        {!memory && <button
          type="button"
          onClick={toggleAll}
          aria-pressed={allOpen}
          className="min-h-11 rounded-clay px-2 text-sm font-bold text-siegel-deep hover:underline"
        >
          {t(allOpen ? 'wortfeld.hideAllEnglish' : 'wortfeld.showAllEnglish', lang)}
        </button>}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shown.map(card)}
      </ul>
      <GuideOtter lektionId={id} pose="thinking" size={96} className="mx-auto mt-4 h-24 w-24" />
    </StageShell>
  );
}
