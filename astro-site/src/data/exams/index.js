// The exam-hub registry — the commercial/navigational layer of the exam-first
// IA (renovation Phase 3, docs/renovation-plan-2026-08-31.md).
//
// A hub (/pruefung/<slug>/) answers a different intent than its guide
// (/leitfaden/<slug>/): the guide explains the exam (informational); the hub
// maps a preparation path through DeutschMeister (navigational/commercial).
// Everything derivable is DERIVED, never retyped:
//   - identity from ../examTracks.js (the SPA-shared registry),
//   - exam facts (the definition answer, factsCheckedOn, sources) from the
//     sibling guide module — one source of truth for anything a Prüfungsamt
//     could disagree with,
//   - product counts from ../marketing.js.
// Only the per-exam positioning copy is authored here.
//
// Fact discipline is the guides' (see ../guides/index.js): no outcome
// promises, no fees, provenance rendered on the page.

import { EXAM_TRACKS, examTrackByKey } from '../examTracks.js';
import { WRITING_STAND_IN } from '../../../../src/lib/writingStandIn.js';
import { telcB1 } from '../guides/telc-b1.js';
import { goetheB1 } from '../guides/goethe-b1.js';
import { dtz } from '../guides/dtz.js';
import { telcB2 } from '../guides/telc-b2.js';
import { startDeutsch1 } from '../guides/start-deutsch-1.js';
import { goetheA2 } from '../guides/goethe-a2.js';
import {
  GRAMMAR_TOPIC_COUNT,
  LISTENING_EXERCISE_COUNT,
  READING_LESSON_COUNT,
  PLACEMENT_TEST_MINUTES,
} from '../marketing.js';

const GUIDES_BY_SLUG = {
  'telc-b1': telcB1,
  'goethe-b1': goetheB1,
  dtz,
  'telc-b2': telcB2,
  'start-deutsch-1': startDeutsch1,
  'goethe-a2': goetheA2,
};

// Per-exam positioning copy — the only authored content in this module.
const HUB_COPY = {
  goethe_a1: {
    title: 'Start Deutsch 1 (A1) Vorbereitung online | DeutschMeister',
    description:
      'Start Deutsch 1 / Goethe-Zertifikat A1 online vorbereiten: Formular und Mitteilung schreiben, Grundwortschatz, KI-Sprechtraining — Einstufungstest kostenlos.',
    intro:
      'Start Deutsch 1 prüft vier feste Aufgabentypen, keine freie Deutschkonversation — wer Formular, Mitteilung, Wortkarten und Bildkarten im Original geübt hat, verliert dort keine Punkte durch Überraschung. Hier finden Sie passende Übungen und den Leitfaden zum Format.',
    focus:
      'Es gibt keine Module, aber auch keine Mindestpunktzahl pro Teil: 60 von 100 Punkten insgesamt entscheiden. Schreiben lohnt sich besonders, weil dort Anrede, Leitpunkte und Register über mehr Punkte entscheiden als einzelne Grammatikfehler.',
  },
  goethe_a2: {
    title: 'Goethe A2 Vorbereitung online | DeutschMeister',
    description:
      'Goethe-Zertifikat A2 online vorbereiten: A2.1- und A2.2-Grammatik, Hör- und Lesetraining, SMS und E-Mail üben, KI-Sprechtraining — Einstufungstest kostenlos.',
    intro:
      'Auf A2 reicht es nicht mehr, schriftlich gut zu sein: Zwei getrennte Hürden statt einer, und die zweite ist das Sprechen. Hier finden Sie passende Übungen und den Leitfaden zum Format.',
    focus:
      'Auf A2 entscheidet der Sprung von einzelnen Sätzen zu zusammenhängendem Alltagsdeutsch: Dativ, Wechselpräpositionen, Perfekt und Objektpronomen müssen sitzen, nicht nur wiedererkannt werden. Den Rest entscheidet freies Sprechen — der Teil, den man nicht anlesen kann.',
  },
  telc_b1: {
    title: 'telc B1 Vorbereitung online | DeutschMeister',
    description:
      'Bereiten Sie sich online auf telc Deutsch B1 vor: Grammatik B1.1–B1.2, Hörtraining, Lesetexte, KI-Sprechtraining für die Paarprüfung — und ein kostenloser Einstufungstest.',
    intro:
      'Die telc B1 Prüfung testet Lesen, Hören, Schreiben und Sprechen. Üben Sie die Aufgaben im passenden Format. Hier finden Sie passende Übungen und den Leitfaden zum Format.',
    focus:
      'Das Format entscheidet: Die Sprachbausteine testen Grammatik im Kontext (genau das, was das Sentence X-Ray sichtbar macht), und die mündliche Prüfung ist eine Paarprüfung — freies Sprechen lässt sich nicht anlesen, nur üben.',
  },
  goethe_b1: {
    title: 'Goethe B1 Vorbereitung online | DeutschMeister',
    description:
      'Goethe-Zertifikat B1 online vorbereiten: modulweises Training für Lesen, Hören, Schreiben und Sprechen mit der DeutschMeister-Bibliothek — Einstufungstest kostenlos.',
    intro:
      'Das Goethe-Zertifikat B1 besteht aus vier einzeln ablegbaren Modulen — Sie können also gezielt das Modul trainieren, das Ihnen fehlt. So decken Sie jedes Modul mit DeutschMeister ab.',
    focus:
      `Die Modulstruktur ist Ihre Chance: Wer weiß, welches Modul wackelt, übt effizienter. Der Einstufungstest zeigt Ihnen in etwa ${PLACEMENT_TEST_MINUTES} Minuten, wo Sie ungefähr stehen.`,
  },
  dtz: {
    title: 'DTZ Vorbereitung online | DeutschMeister',
    description:
      'DTZ (Deutsch-Test für Zuwanderer) online vorbereiten: Alltagsdeutsch A2–B1, Hörtraining mit Dialogen, Brieftraining und KI-Sprechen — Einstufungstest kostenlos.',
    intro:
      'Der DTZ prüft Alltagsdeutsch auf zwei Niveaus gleichzeitig (A2–B1) — Ihr Ergebnis hängt davon ab, wie sicher Sie auf B1 antworten. Dieser Weg durch DeutschMeister zielt genau darauf.',
    focus:
      'Der DTZ belohnt Alltagsroutine: Ansagen verstehen, Briefe schreiben, über den eigenen Alltag sprechen. Genau diese Situationen enthalten die Hör-Dialoge und Sprechmissionen.',
  },
  telc_b2: {
    title: 'telc B2 Vorbereitung online | DeutschMeister',
    description:
      'telc Deutsch B2 online vorbereiten: B2-Grammatik, anspruchsvolle Hör- und Lesetexte und KI-Sprechtraining auf B2-Niveau — Einstufungstest kostenlos.',
    intro:
      'B2 ist der Sprung von „verständigen" zu „argumentieren". Die telc B2 Prüfung erwartet, dass Sie Positionen begründen und komplexe Texte verarbeiten — dieser Weg baut genau das auf.',
    focus:
      'Auf B2 entscheidet Präzision: Konnektoren, Nominalisierung, indirekte Rede. Die B2.1/B2.2-Grammatikthemen decken die Strukturen ab, auf die die Prüfer achten.',
  },
};

// The preparation path, derived from the track's library sublevels + counts.
// The two exam tools appear only where their content exists (hasMock /
// hasWriting on the shared registry, drift-pinned by tests/exams.test.mjs).
// Both are SPA routes behind a login — full-load links, no trailing slash —
// and both carry the hub's own exam: the bare /schreiben falls back to the
// profile's exam or telc B1, and the bare /modelltest asks for the exam again
// (2026-10-25: a Start Deutsch 1 visitor was handed a B1 complaint letter).
function buildPath(track) {
  const levelLinks = track.sublevels
    .map((s) => `<a href="/grammar/${s}/">${s.toUpperCase()}</a>`)
    .join(' und ');
  return [
    {
      eyebrow: 'Schritt 1 · Einstufung',
      title: 'Wo stehen Sie gerade?',
      body: `Der kostenlose Einstufungstest mit schriftlichen Fragen und einer Hörübung zeigt Ihnen Ihr ungefähres Niveau in etwa ${PLACEMENT_TEST_MINUTES} Minuten, ohne Konto. So wissen Sie, wo Sie anfangen.`,
      href: '/level-test/',
      linkLabel: 'Einstufungstest starten',
    },
    {
      eyebrow: 'Schritt 2 · Grammatik',
      title: `Die Strukturen auf ${track.level}`,
      body: `Die Grammatikthemen auf ${levelLinks} — jedes Thema mit Erklärung, Beispielen und Übungen (${GRAMMAR_TOPIC_COUNT} Themen insgesamt, A1.1–B2.2).`,
      href: `/grammar/${track.sublevels[0]}/`,
      linkLabel: 'Grammatik öffnen',
    },
    {
      eyebrow: 'Schritt 3 · Hören & Lesen',
      title: 'Das Ohr und das Auge trainieren',
      body: `${LISTENING_EXERCISE_COUNT} Hörübungen mit Dialogen und ${READING_LESSON_COUNT} Lesetexte, nach Niveau gestaffelt — täglich eine Einheit reicht.`,
      href: `/listening/${track.sublevels[0]}`,
      linkLabel: 'Hörtraining öffnen',
    },
    {
      eyebrow: 'Schritt 4 · Sprechen',
      title: 'Frei sprechen, bevor es zählt',
      body: 'Das KI-Sprechtraining simuliert Gesprächssituationen auf Ihrem Niveau und wertet nach dem Gespräch Grammatik, Wortschatz und Verständlichkeit aus — der Teil, den die meisten zu spät üben.',
      href: '/speaking/',
      linkLabel: 'Sprechtraining öffnen',
    },
    ...(track.hasWriting
      ? [{
          eyebrow: 'Schritt 5 · Schreiben',
          title: 'Der Brief, den die Prüfung will',
          body: 'Schreiben Sie einen Text zu einer Aufgabe im Prüfungsstil (Brief oder E-Mail mit Leitpunkten). Die KI bewertet nach vier Kriterien — Aufgabe, Aufbau, Korrektheit, Wortschatz — mit konkreten Korrekturen.',
          href: `/schreiben/${track.slug}`,
          linkLabel: 'Schreibtraining öffnen',
        }]
      : WRITING_STAND_IN[track.key]
        // No letters of its own yet: the page behind the link opens another exam's and says so.
        ? [{
            eyebrow: 'Schritt 5 · Schreiben',
            title: 'Briefe und E-Mails üben',
            body: `Eigene Aufgaben für ${track.nameDe} haben wir noch nicht. Sie üben mit Briefen im Stil von ${examTrackByKey(WRITING_STAND_IN[track.key]).nameDe}; das Format Ihrer Prüfung ist anders. Die KI bewertet nach vier Kriterien und zeigt, was Sie verbessern können.`,
            href: `/schreiben/${track.slug}`,
            linkLabel: 'Schreibtraining öffnen',
          }]
        : []),
    ...(track.hasMock
      ? [{
          eyebrow: 'Ernstfall-Check',
          title: 'Der Ernstfall vor dem Ernstfall',
          body: 'Ein Übungstest im Stil der Prüfung, mit Zeitlimit und automatischer Auswertung gegen die dokumentierte Bestehensgrenze — damit Ihr erster Testlauf nicht der Prüfungstag ist.',
          href: `/modelltest/${track.slug}`,
          linkLabel: 'Übungstest ansehen',
        }]
      : []),
    {
      eyebrow: 'Format verstehen',
      title: 'Die Prüfung selbst verstehen',
      body: 'Aufbau, Punkte, Bestehensgrenzen und die häufigsten Fehler — im kostenlosen Leitfaden, mit geprüften Fakten und Quellen.',
      href: `/leitfaden/${track.guideSlug}/`,
      linkLabel: 'Leitfaden lesen',
    },
  ];
}

export const EXAM_HUBS = EXAM_TRACKS.map((track) => {
  const guide = GUIDES_BY_SLUG[track.guideSlug];
  const copy = HUB_COPY[track.key];
  return {
    ...track,
    title: copy.title,
    description: copy.description,
    h1: `${track.nameDe}: Ihre Vorbereitung mit DeutschMeister`,
    intro: copy.intro,
    focus: copy.focus,
    // Exam facts, from the guide — one source of truth.
    answer: guide.answer,
    factsCheckedOn: guide.factsCheckedOn,
    sources: guide.sources,
    path: buildPath(track),
  };
});

export const examHubUrl = (hub) => `https://deutsch-meister.de/pruefung/${hub.slug}/`;
