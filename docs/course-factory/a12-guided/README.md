# A1.2 guided rollout

The owner approved recommendation B from the A1.2 review: bring A1.2 onto the A1.1 guided standard. The legacy recap treated completion as ability evidence, final-test listening could earn marks without playback, a malformed taught number received slip credit, and Arabic task help was missing. Phase A addresses those trust and help gaps. The guided Lektion 1 pilot follows in the next phase.

## Phase A

1. **Ability evidence:** recap and course home require individual final-check evidence. Lessons without a check describe practice and point to the chapter checkpoint; course outcomes describe goals. Regression: `tests/a12-trust.test.mjs`, `lesson-screens.test.mjs`.
2. **Listening evidence:** the live curricula's `testSlug` identifies the course finals. New attempts carry a version marker; successful part playback persists in their answers. Unheard items are unassessed, with no listening or overall verdict, readiness, or course completion. Unmarked existing attempts retain their original scoring. Paid mocks retain their rule. Regression: `a12-trust.test.mjs`, `exam-resume-lookup.test.mjs`, `exams.test.mjs`.
3. **Taught number forms:** malformed compounds and irregular stems receive a named correction, never TYPO credit; genuine slips elsewhere retain it. Typed `zwei/zwo` and `ß/ss` remain valid by rule. Accepted lists are not widened. Regression: `checker-slips.test.mjs`.
4. **Arabic instructions:** source-linked translations cover writing instructions and points, speaking prompts, all legacy and guided stage kinds, and checkpoint retakes. Help remains closed, RTL, with Latin text isolated. Regression: `arabic-help*.test.mjs`, `course-player.test.mjs`.

Corpus measurements and the native-reader draft are in the owner's `a12-review/` notes. Native Arabic review remains pending. No A1.2 guided scenes, final-check content, or task meanings are changed.

## Phase B: the Lektion 1 pilot

Round 5 fixes the pilot's RULE 35 failure: turn 6 locates the taught Apotheke using a meaning-supplied place subject, turn 7 omits „Jetzt“, and both curriculum validator commands belong to the release checks; this supersedes round 3's incorrect baseline classification.

The pilot continues A1.1 Lektion 12's Rathaus hook. Only A1.2 Lektion 1 is guided; Lektionen 2–12 retain their legacy curriculum content and flow. No commit, publication, new picture or audio recording is part of this work.

Round 4 adds four chapter stories and English/German roles for all eight A1.2 speakers, grounded in the twelve dialogues and settings. The intro omits its story separator when the story is absent or blank. Two cross-curriculum regressions in `course-meta.test.mjs` and `lesson-screens.test.mjs` require authored roles in both languages for every speaker in every registered meta module and render missing stories as the chapter title alone. Lektion 1's notice now uses complete request examples in German, English and Arabic, with the companion rule-card override matching them. The opening proposal is only in the owner's `a12-review/phaseB4-opening.txt`, pending their review; it is not wired. The Arabic review notes include the revised notice. Round 3's repository-local `.fablize/route-round3/` tracker has been removed; round 4 evidence stays in the owner's notes.

Round 4 passes all **194 tests in the twelve requested LF test files**, both pool builds and the default curriculum validator, with zero ESLint errors/warnings and byte-identical A1.2 source/Astro twins. Vite's esbuild subprocess returned `EPERM`; the screen tests ran through Node with an import hook supplying the installed esbuild executable's output, checked against the exact current LF source. Both new regressions failed before the changes and passed afterwards. Automatic approval review blocked the background browser preview launch; direct Chrome then failed with IPC access denied. No new phone screenshot was observed. Logs, the compiler workaround and the final assertions are in the owner's `a12-review/B4-*` notes.

### Shared rules

- `src/data/curricula/meta.js` selects orientation and existing art by level. A1.1 keeps its original metadata object and count-based timing functions. `a12.meta.js` derives four chapters and the cast from the actual curriculum and supplies **48 faithful English can-do lines** (four for each of twelve Lektionen). Intro, home and recap resolve the correct module. A1.2's partial orientation does not enable A1.1's separately authored welcome/offer copy.
- Existing people keep their portraits through the shared name-based manifest. Frau Fischer and other new people use the components' neutral fallback. There is no A1.2 scene image.
- `taskMeaning.js` exposes the route domain in `routeMeaning.js`. `finalCheck.js` passes those turns through the existing clause reader, order checks and one-repair diagnostics. `clause.js` now treats **nach links / nach rechts** as adverb phrases. No A1.1 accepted answers are widened. `clauseOrder.js` and `oneRepair.js` already handle the required order and case repairs and are reused unchanged.
- A route is verified only after a complete grammatical reading with no unknown words. Facts come from the turn's meaning specification: destination, direction sequence, stop location and vehicle. A transport request can use nehmen with an accusative vehicle or fahren mit plus a dative vehicle; an unsupported paraphrase remains unverified. A known fault is named; a reading outside that domain remains `beyond`. An unregistered future domain is also unverified, including the jacket prototype; it cannot inherit praise or a refusal from an unrelated A1.1 frame. Sentence-only capitalisation errors retain the same TYPO retry.
- `runState.js` retains an unexpired different-flow snapshot for migration. The player rebuilds the old and new shapes from its saved draw/cards, compares stage keys and item counts, and checks actual screen bounds. `guided.previousFlow` records the frozen legacy shape where content changed. Its vocabulary identities also prevent a coincidental equal card count from mapping to different words. Safe practice/dictation/writing positions resume; an absent or changed stage restarts at the pretest with one honest German/English line and closed Arabic help. Check evidence is never manufactured. **The lifetime remains seven days.**
- Old completion records remain completed. A converted lesson's recap without personal check evidence says practised; the course home gives it no ability ticks. Existing A1.1 recap states keep their presentation. A subsequent guided check determines each tick.

### Content contract and the actual pilot

A conversion supplies `flow: 'guided'`, `guided.chunks`, `guided.read`, `guided.check`, `nextHook`, and historical flow counts for old snapshots. Use `buildGuided.js` as the consumer of these fields.

| Piece | Lektion 1 |
| --- | --- |
| Scene | 10 dialogue lines, 5 contiguous chunks, 15 hear/understand/say steps; 5 meaning questions with 3 English choices and parallel German glosses; source-line hashes |
| Words | Original 16 entries plus the fixed request **Nehmen Sie**; 17 total. The builder teaches 16 in scene cards and **rechts** with the reading |
| Sound | Original 3 phonetics items; computer voice is labelled as such |
| Reading | One new 55-word message, 2 questions, German choices and German/English reasons |
| Rule/practice | Sentence frame and fixed route chunks; 7 practice items, 3 derived items, 2 dictations; hint before the second try |
| From memory | 5 fluency lines, original 2 read-aloud lines and original open speaking prompt |
| Writing | The original library registration form |
| Personal check | 8 turns: 1 polite question, 3 heard-direction answers, 2 stop-location statements, 2 route/transport instructions |
| Retakes | 21 variant records including the 8 base records: **13 alternatives**; finite banks of 2 or 3 per turn |
| Arabic | **27 new source-linked help entries**: 24 tasks/opening instructions, the notice, and 2 migration messages; native review pending |
| Orientation | **48 English can-dos** across all 12 Lektionen |
| Time shown to learners | **30–70 minutes**, split into 3 saved parts of about **10–24 minutes**; a count-based estimate, not a learner timing result |
| Next story | Lektion 2's flat advertisement |

The original four can-dos are retained. Their input, guided use and personal evidence are:

| Can-do | Input and guided use | Independent check |
| --- | --- | --- |
| Ask politely | Ana's opening, first scene chunk, memory turn, open speaking prompt | Turn 1: a polite route question to Frau Fischer; destination varies |
| Understand directions | Straight ahead/left in the scene; right in the new message; checked scene and reading questions | Turns 2–4: audio-only direction cues, with changed directions on retakes |
| Say where the stop is | Dialogue at the square, message at the corner, scene meaning and reading question | Turns 5–6: answer Frau Fischer’s questions using supplied location fragments; the German model is hidden |
| Explain the route | Directions in scene/message, sentence-frame notice, dictation and fluency | Turns 7–8: answer Frau Fischer’s route and transport questions with a full Sie route statement/request and a tram instruction; the Kirche retake asks about the church |

The second shown line claims recognition of the three directions in short heard instructions, and the third explicitly says the location facts were supplied. These are narrower than the broad course goals. Typing and recognised speech use the same meaning rules. An unheard answer is practice, never a listening tick; playback evidence survives a check resume. There is no microphone requirement.

### How to add a Lektion's meanings

1. Write a task's communicative facts before its model answers. Reuse an existing domain where its rules really apply. For another destination, for example:
   `meaning: { domain: 'route', act: 'askWay', target: 'Bibliothek' }`.
2. A direction turn carries `steps`; heard turns also carry `heardSteps` and the asked step’s zero-based `focus`, so either that direction or the complete heard sequence can answer. A location in the heard instruction is supplied as `at: { prep: 'an', noun: 'Ecke' }`, including every retake override. Sequencing words must agree with the focus; unsupported grammatical qualifiers remain unverified rather than being repaired into the model. A stop turn carries `place: { prep: 'an', noun: 'Ecke' }`; another place uses `act: 'place'` with `subject: 'Apotheke'` and the same `place` fact. A transport instruction carries `vehicle` and `target`, with the destination optional in the answer. Sentence tasks carry `oneSentence: true`: verified fragments receive `missing`, while wrong fragments keep their own fault. Retake overrides supply the complete meaning object because turn merging is shallow.
3. Keep `accepted` as model frames, `slot` as the intended answer kind, and `example` as the complete model shown after the retry. The route verifier does not learn a whitelist from those sentences. Put given facts in fragments, not complete German answers a learner can copy.
4. For a genuinely new situation, add a domain reader beside `routeMeaning.js`, expose it through `taskMeaning.js` and wire the shared final-check entry points. Reuse the grammatical reader/order/repair rules; add a constituent or valency rule only when the existing reader lacks it. Return yes, a certain named fault, or null. Unknown meanings/words stay unverified. Do not add lesson-id exceptions or long lists of acceptable sentences.
5. Before tuning frames, freeze task-valid right/wrong answer pairs. Then test unseen substitutions, negation, reversed facts, wrong case/order/register, typing, speech transcripts and unsupported German. Re-run the frozen A1.1 corpus comparison.
6. Capture the old flow's item counts and changed card identities before conversion, translate every new actual instruction (all retakes), renew each scene's source-line hash, rebuild both pools, run `node scripts/validate-curriculum.mjs` and `node scripts/validate-curriculum.mjs a1.2`, and run the shared guided/Arabic/check/resume tests in the new LF copy.

### A1.1 assumption audit

The requested search covered `src/lib/lesson`, `src/components/lesson`, `src/pages/lesson` and `src/lib/course`; the home page was checked as an additional consumer.

| Place | Pilot decision / later work |
| --- | --- |
| IntroStage, canDo, CurriculumHomePage | Replaced A1.1-only metadata selection with the provider |
| WortfeldStage / wortfeldIcons | Pass the actual Lektion id in both flows; fallback lookup walks the registry. Existing word icons remain a generic table with the neutral fallback |
| buildLesson (default level; historical comments) | Real guided callers already pass their curriculum. Retain the compatibility default; later callers must pass it too |
| ExplainAnswer (fallback level) | Guided player already passes the actual level. Retain the fallback for old callers |
| CheckpointPage (pool loader and LANDESKUNDE) | A1.2 pool already registered. A1.1 cultural notes remain intentionally A1.1-only; later A1.2 culture content is a separate authorship task |
| LessonPlayerPage pool loaders | Both live levels already registered; no level assumption to remove |
| lesson/speech manifest | Only A1.1 has recording data. A1.2 uses labelled computer speech; later recording manifests need actual assets and playback review. Speech code and PlayButton are untouched |
| finalCheck's a11.answers comment | Historical source attribution; the route domain is separate. Later clothing/health/housing meanings need their own verified rules |
| gloss examples | Lesson-id parsing is already level-agnostic |
| check.js, runState history, localProgress/saveProgressAsk comments | Examples/history, not a level restriction; no access or sign-up change |
| CharacterAvatar / SituationScene (outside the searched directories) | Intentional existing-art registry and neutral fallbacks; no artwork changes |

### Evidence and cost

The owner's `a12-review/l01-pairs.json` froze **40 pairs before the A1.2 frames/rules**. Before extension, prototype turns marked 8 intended-right answers correct, refused 2 and left 30 unverified; no wrong answer was credited. The final measurement in `l01-after.json` is 40/40 right answers correct and 40/40 wrong answers rejected with a named fault. These are self-authored development pairs, not an independent blind teacher sample; they became the tuning set. Retake models and grammatical substitutions have separate regressions.

Round 3 uses **43 additional answers authored by the reviewer**, unseen before this round. The actual pre-change probe reports 24 labelled right: **14 CORRECT, 1 TYPO, 2 WRONG, 7 unverified**; 19 labelled wrong: **14 WRONG, 5 unverified, none praised**. After the six constituent rules, the same labels give **18 CORRECT, 1 TYPO, 2 WRONG, 3 unverified** on the right side and **16 WRONG, 3 unverified, none praised** on the wrong side. Both final right-labelled refusals are now sentence-required fragments (`Am Platz.` and `Zuerst geradeaus, dann links.`), each with `missing`, as requested in this review. The former refusal of `Die Haltestelle ist auf dem Platz.` is now unverified. A subordinate way question, `Gerade aus.`, and that alternative place relation remain unverified on the right-labelled side. The final results retain the reviewer's original labels under `blindProbes` in `a12-review/l01-pairs.json`; these are now regression material, not a fresh blind validation set. The original 40 pairs remain **40/40 right correct and 40/40 wrong refused** (`B3-pairs.json`).

The causal checks distinguish three possibilities: missing accepted sentences, missing vocabulary/parser support, and overly restrictive task semantics or diagnostic ordering. The first is rejected because route turns bypass frame matching. The second is rejected for the requested full sentences because the shared reader parses their constituents, including du imperatives with an explicit single-person `du` reading. The rules had excluded the supplied corner, the `ich suchen` act, and an omitted transport destination; the stop rule had collapsed a different relation into a wrong place; the early route-fragment check hid wrong facts. The fixes stay in the route domain and its meaning facts, with six regression groups in `final-check-route.test.mjs`. The route-only repair integration in `finalCheck.js` also recognises a fact-verified fragment that needs a sentence, so `An die Ecke.` retains its case fault rather than becoming unverified. Accepted lists and the shared clause reader are unchanged.

Round 3 reran the frozen/current comparison on **18,310 A1.1 answers** (11,665 distinct inputs), using the frozen task specifications and independent grading runs. An exact row-by-row outcome comparison found **zero changed outcomes** (`B3-corpus-baseline.json`, `B3-corpus-final.json`, and the empty `B3-changes-final.json` in the owner’s notes): 10,667 right answers correct and 273 returned for a TYPO retry in both; 38 existing wrong answers marked correct and 77 marked TYPO in both. There is no newly refused right answer and no newly praised wrong answer. This does not claim that A1.1's existing grading is perfect.

Round 3’s refreshed LF copy passes **114 tests across all eight required files**: `final-check-route.test.mjs` (15), `a12-guided-pilot.test.mjs` (7), `final-check.test.mjs` (53), `final-check-natural.test.mjs` (11), `final-check-negation.test.mjs` (6), `guided-lesson.test.mjs` (9), `arabic-help.test.mjs` (8), and `arabic-help-curricula.test.mjs` (5). Both pool builds pass, the source/Astro curriculum twins are byte-identical, and ESLint reports **zero errors and zero warnings** on the touched JavaScript. The standard LF refresh hit `spawnSync git EPERM`; the Git-manifest refresh fallback copied the same changed files with LF line endings. The full final evidence is in `a12-review/B3-verification.json`.

Round 3 passed the default validator (A1.1) but left A1.2's RULE 35 failures for **hält** and **Jetzt** unresolved. Their presence in the pilot commit `0196838f` did not make them an acceptable main-branch baseline; that classification was incorrect. Round 5 fixes the pilot content and requires the explicit A1.2 validator as well.

Required A1.2 regeneration also exposes the previously recorded Phase A generator drift (425 to 427 pool items). The two recovered number-choice items and the normalised answer/constraint forms are reviewed as generator output; no L2–12 curriculum text is edited. Coverage totals in tests must reflect the rebuilt pool while all incorrect-number, tense, leakage and teaching-horizon assertions remain in place.

The pilot shows that the guided engine itself is reusable. Recurring work is authoring the scene questions/reading/checks, translating actual instructions, extending a new communicative domain, testing alternatives and reviewing checkpoint interactions. Plan **5–8 hours per further Lektion**, plus a chapter acceptance pass; this is a planning range from one pilot, not a measured average. Native Arabic review, a learner/voice play-through and human audio production are separate. The own work session took 3.6 elapsed hours including tool/test waits; active-only hours were not separately metered. Session timestamps and every test/command result are in the Phase B report in the owner's notes.

The source companion card in `scripts/rule-card-overrides.mjs` matches the pilot and its tram example. Round 3 retains `netlify/functions/_shared/ruleCards.mjs` exactly as the required pool generator writes it, superseding the earlier Phase B restoration and prepared patch. No endpoint code is changed.

Browser execution was attempted with Chrome/CDP, direct headless Chrome and Edge. Chrome exited at launch and Edge timed out; no new screenshot was observed. Component rendering tests do not substitute for a real phone browser observation. This visual/playback acceptance evidence remains outstanding.

Reserved scope remains unchanged: prices, access/freeTier, payment, sign-up, mail, SEO, analytics, legal, brand, security/auth/RLS, public endpoints, CLAUDE.md, offers, netlify/functions except the required generated rule-card data, speech.js, PlayButton, program `a12Phase.js`'s exam label, L2–12 curriculum content (apart from the round 4 metadata), and new image/audio assets. The pre-existing unrelated goal plan is preserved.

Phase B round 6: place answers accept er/sie/es only for an unambiguous subject gender from the turn lexicon and a third-person singular reading; stop pronouns keep their existing rule.
