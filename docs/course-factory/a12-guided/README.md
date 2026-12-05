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

The pilot continues A1.1 Lektion 12's Rathaus hook. At the pilot's completion only A1.2 Lektion 1 was guided; Lektionen 2–12 retained their legacy curriculum content and flow. The Lektion 2 continuation is documented below. No commit, publication, new picture or audio recording is part of this work.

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

### Lektion 2

Lektion 2, **Die Wohnungsanzeige**, now uses the guided flow beside Lektion 1. Lektionen 3–12 retain their legacy content and flow. Ana calls Herr Berg about the available flat, asks about rent and rooms, learns that it is on the third floor, and arranges to come on Monday. The two rooms are explicitly the living room and bedroom; kitchen and bathroom are additional rooms. The neighbour on the first floor can show the flat. The old question about whether stairs exist is replaced with useful access information. The fictional monthly amounts remain 480 Euro for the flat and 20 Euro for the cellar; no cold/warm-rent distinction is taught or assessed.

The new **35-word advertisement** describes another flat: 2 rooms, 54 Quadratmeter, 650 Euro monthly, first floor, balcony, cellar and garden. Its two questions check size and rent/floor together. The notice teaches cardinal compounds, the irregular first/third ordinals, fixed floor phrases, room naming with `Es gibt`, and three rent-question frames. The sound focus, open speaking task and writing task remain; the writing sample now asks the natural question `Was kostet die Wohnung?`. The new hook follows Ana and Lena into town for bread and a receipt in Lektion 3. The chapter story and Herr Berg's role remain true. Audio remains labelled **Computerstimme**; no recording or image was added.

| Authored piece | Measured count |
| --- | --- |
| Dialogue / chunks / hear–understand–say steps | 10 / 5 / 15 |
| Wortfeld | 20 entries: the original 17 plus Stock, Erdgeschoss and Quadratmeter; Wohnung and Zimmer are inherited from A1.1 |
| New reading / comprehension questions | 1 / 2 |
| Personal check | 7 turns covering all four original can-dos |
| Retakes | 14 variant records including the 7 base records; 7 alternatives, changing the advertised numbers, rental object, needed room set or resident’s floor |
| Arabic | 19 distinct source-linked instructions plus the revised notice: 20 lesson entries; native review pending |

The check is one phone call with Herr Berg. Turns 1–3 identify which of his two advertised flats the caller means, using rent, room count and size from Anzeige A (retake: B). Turn 4 asks the unknown rent of another property: a flat, or a house on the retake. Herr Berg answers that question with 480 Euro (house retake: 900 Euro) before turn 5 names the supplied rooms the caller needs; lists and the inherited `Ich brauche …` frame work. Turn 6 states the caller’s current floor in one sentence, after the flat’s third-floor cue or the house’s stairs cue. Turn 7 confirms the neighbour’s floor before the Monday visit; its resident fact is feminine, so `Sie wohnt …` and a fragment work, while `Er wohnt …` does not. Each cue has a conversational reason and no question repeats. The shown lines claim only those supplied-fact abilities. Only the learner’s own verified check answers earn can-do ticks. `guided.previousFlow` remains the frozen legacy shape and vocabulary identities.

`src/lib/lesson/housingMeaning.js` reads communicative facts, **never accepted sentence lists**: `{ act: 'number', subject, measure, value }`, `{ act: 'askRent', subject }`, `{ act: 'rooms', subject, rooms }`, and `{ act: 'floor', subject, floor, resident? }`, with `domain: 'housing'` and optional `oneSentence`. Amounts and floors are numbers; room names form a set. A retake supplies the complete meaning object because turn merging is shallow. `taskMeaning.js` exposes the domain; `finalCheck.js` uses the existing clause reader, order checks and one-repair diagnostics. The small clause additions preserve numeric ordinal adjectives and permit bare inventory nouns only in room tasks.

The rules accept pronouns by the lexicon's unambiguous noun gender, supplied units/floor nouns omitted or repeated, cardinal words or digits, EUR/Euro/€ typography, monthly units, room lists in any order with articles or `1/ein`, Bad/Badezimmer equivalence, expanded contractions, and grammatical `in`/`auf` floor phrases with the dative. A repeated `für die Wohnung` in a rent question is checked against the target. A wrong amount/member/floor keeps its named fault inside a fragment; only an otherwise verified fragment gets `missing` when a sentence is demanded. Du address and genuine case/ending errors get their own faults; spelling/case slips retain TYPO. Unknown words, unprovided qualifiers, cold/warm rent, and additional room counts the set task does not specify stay unverified. Future domains also stay unverified.

The first run froze **40 development pairs** before implementing/tuning the reader. Its pre-probe result was **40/40 right correct, 40/40 wrong with named faults**. It then authored 30 additional answers: the first grading gave **17/20 right correct, 3 unverified; 10/10 wrong with named faults; no wrong answer praised**. After general amount/unit/question rules, the same probes give **20/20 right correct and 10/10 wrong with named faults**. These are self-authored development material, not independent blind teacher validation; the original pairs and later answers remain unchanged in `a12-review/l02-pairs.json`. The continuation also reproduced and fixed repeated rental-target rejection, literal Bad/Badezimmer comparison and non-idempotent currency normalization; the housing regression suite covers those rules with other values.

The continuation kept the unfinished implementation and checked the actual failures. Missing accepted frames was rejected as a cause: housing bypasses them. Parsed constituents showed that the target and room synonym reached the semantic comparison; normalization order and an unguarded denial retry caused the false currency fault. A pre-existing drill defect also surfaced when `Es gibt` became taught input: negation about an earlier fact was selecting an unrelated later gap. `build-lesson-pool.mjs` now supplies an explicit `(nicht/kein)` condition and matching English instruction by rule, leaving valid Nein prompts alone. Source content in Lektionen 3–12 is unchanged. The existing independent negation/correct-alternative guards remain intact. The rebuilt A1.2 pool contains **426 items, 416 servable**, and the tense audit and determinacy walk cover **481 served items**.

The shared curriculum audit also caught two A1.1 vocabulary duplicates and an over-shortened ordinal notice. Wohnung and Zimmer are no longer taught again: housing combines the clause reader's noun readings with the existing A1.1 lexicon, preserving plural readings, genders and capitalisation, and uses the existing spelling-neighbour rule for TYPO retries. The 59-word notice explains units + und + tens, puts hundreds first, and again supplies Ordnungszahl and zwanzigste, required by a hand-written item. The measured untaught-token ratchet falls from 24 to 22; no teaching-horizon assertion is relaxed. Unprovided subject/target descriptions such as `die große Wohnung` stay unverified.

Evidence and interruption checkpoints live in the owner's notes: `L02-progress.md`, `L02-evidence.json`, the frozen/current corpus files, validator logs, LF test logs and ESLint log. The evidence script checks unchanged Lektion 1 and Lektionen 3–12 objects against HEAD, historical migration counts/word identities, real builder stages for attempts 1–3, all lesson Arabic instructions, the pairs/probes and Lektion 1 regression outcomes. Lektion 1's 80 pair answers and 43 probes retain their session-start outcomes. Three raw reviewer labels refer to turn 6's older stop question; replaying that original stop fact reproduces all 43 recorded probe outcomes, while using today's Apotheke question leaves those unrelated tram answers unverified. This distinction is retained in the evidence rather than changing the frozen answers.

The standard LF refresh is blocked by `spawnSync git EPERM`; the Git-manifest fallback refreshes `scratchpad/lfB` only. Normal Node test workers and Vite's esbuild subprocess are also blocked. Tests run with `--test-isolation=none`; JSX uses the installed esbuild executable's output for 188 modules, with exact equality checks against each current LF source. Playwright launch is rejected because approval is unavailable; no browser observation or playback acceptance is claimed. No server or browser was started. Native Arabic review and a learner/voice play-through remain human acceptance work. No proposed encouragement line is wired, and no commit was made.

For the next author: freeze the legacy shape and development pairs first; keep semantic facts complete on every retake; check **all** final-check words with the explicit A1.2 validator; and compare the frozen A1.1 corpus after the final pool build. New instructional vocabulary can enter the shared spelling dictionary and change an older lesson's diagnostic even when its content is untouched. During this continuation, an unnecessary `siebte` teaching example caused two such changes and was removed before the final comparison. Do not widen accepted lists or relax teaching-horizon, wrong-number, tense or leakage assertions to obtain green tests.


Pre-review Lektion 2 verification (2026-11-29): **457/457 tests pass across all 23 requested LF files**, with no skipped tests. Both pool builds and both curriculum validators exit 0, including RULE 35; the twins are byte-identical and direct ESLint has zero errors/warnings. The frozen/current A1.1 comparison has **18,310 answers and zero changed outcomes**; the final content fixes leave its spelling dictionary identical. Lektion 1's 80 pair answers and 43 probes match their session-start outcomes (40 right correct; 39 wrong named, 1 unverified; the older original-cue probe comparison is explained above). All 40 housing pairs and 30 later probes retain their final results. The housing suite has 12 regression groups. Full receipts: a12-review/L02-final-verification.json and L02-report.md.

Elapsed cost: approximately **2.2 hours for this continuation**, including test/tool waits, and **2.8 hours since the interrupted run's first recorded clock at 07:08:13 UTC**. The continuation's initial reading interval was approximately metered; active-only hours were not recorded. No encouragement/feelings line is proposed or wired. No owner question remains and no commit was made.


#### Lektion 2 review round (L02c)

The independent reviewer supplied 133 answers. The untouched probe reproduced **1 wrong praised, 1 right refused and 23 unverified**. Replaying its unchanged sentences against their frozen original turn facts after the rules gives **71 right correct, 2 right unverified; 57 wrong named, 3 wrong unverified; no wrong praised and no right refused**. Turn numbers in that file belong to the old eight-turn check: these are semantic regression results, not a claim that every old sentence answers the rebuilt call. The two right answers left unverified are `Wir wohnen im dritten Stock.` and `Ich wohne in der dritten Etage.`

The rules now recognize lowercase cardinal fragments, qm, size with haben, room counts with Es gibt, demonstrative money, room lists with an explicit supplied location or Da sind, need lists with Ich brauche, a possessed flat’s floor, a bare nominative ordinal floor and unten im Erdgeschoss. Rent questions accept Was kostet die Miete and Wie ist die Miete; understood questions about size/room count and declarative answers to an ask-rent task receive task. A zero ordinal cannot name the ground floor. Missing floor articles, cardinals used for ordinals and overgeneralized ordinal suffixes are diagnosed only when a corrected phrase has a complete fact-checked reading. Third-person residents take their pronoun from lexical gender; unsupported genders remain unverified. Accepted lists were not widened and no lesson-id exception was added.

The frozen learner sentences are unchanged. **35 pairs retain live turns and pass both sides; 5 pairs (l02-6-1 through l02-6-5) lost the removed second room inventory** and remain archived against their original facts. Of the 30 later probes, **27 retain live turns; unseen-16, unseen-17 and unseen-28 are archived** for that same removed inventory. All 40 pairs and all 30 later probes still pass as old-fact regressions. Old caller-floor pairs move to turn 6; the old first-floor full caller answer moves to its retake, and subject-free first-floor fragments move to the neighbour confirmation. No sentence was rewritten to improve the result. Six changed Arabic help entries replace the changed opening, other-property instruction, two room instructions and two neighbour instructions; the complete current list is in arabic-a12-for-native-reader.md.

Current proof and elapsed hours for this round are recorded in the final L02c verification paragraph below. No commit is part of this round.


Final L02c verification (2026-11-29): **483/483 tests green across all 23 requested LF files**, including the final 38-group housing suite and final housing/pilot, Arabic and curriculum reruns. Pool builds ran A1.2 then A1.1; both validators pass, including RULE 35. Twins are byte-identical; direct ESLint, explicitly including the ignored Astro twin with --no-ignore, reports zero warnings/errors. The final **18,310-answer A1.1 corpus has zero changed outcomes**, the 1,847-word spelling dictionary is identical, and all **123 Lektion 1 pair/probe outcomes and named faults are unchanged**. Lektion 1 and Lektionen 3–12 objects are unchanged. Elapsed: **0.97 hours since the first recorded clock (16:22:54 UTC), plus the unmetered initial reading interval**. Logs and full receipts: a12-review/L02c-verification.json and L02c-progress.md. No commits, new media, servers or browsers. All CLI jobs started for this round were awaited; pre-existing host processes were left alone.

#### Lektion 2 last fix round (L02d)

The number card now quotes the rebuilt Lektion's existing dialogue and notice. Its 21 correction uses the flat number already taught; the untaught achtundvierzig and liegt examples are removed. No lesson filler, accepted answers or teaching-horizon exceptions were added. The dictation regression finds the real L2 rent line by its number and checks digit, € and EUR renderings plus two wrong amounts. The help regression finds L2 by id and checks its open guided scene, then finds a real legacy dialogue by flow to retain the closed-default assertion. The removed books drill is replaced in the gern/gerne regression by the live A1.1 Frau Krause music task, retaining both word orders and wrong agreement. The room-count regression now pins the full accurate English line: “Two: a living room and a bedroom. There is also a kitchen and a bathroom.”

Turn 6 keeps Herr Berg's cue: “Die Wohnung ist im dritten Stock. In welchem Stock wohnen Sie?” Its task is now “Ihre Angabe: Erdgeschoss. Antworten Sie in einem Satz.” (English: “Your fact: ground floor. Answer in one sentence.”; Arabic: “المعلومة المطلوبة: الطابق الأرضي. أجيبوا في جملة واحدة.”). The model is “Ich wohne im Erdgeschoss.” and the meaning fact is floor 0. This matches Ana's current home in the dialogue and differs from the advertised flat. Turn 6's retake still asks for the first floor; turn 7's ground-floor neighbour retake is unchanged. Source and Astro twin and the native-reader Arabic notes are updated.

Frozen learner sentences are unchanged. Five old third-floor caller pairs (l02-7-1 through l02-7-5) and three probes (unseen-18, unseen-19, unseen-29) have no matching live caller fact and are explicitly archived against their original meaning. Alongside the earlier inventory archives, 30 pairs and 24 probes remain live; 10 pairs and 6 probes are archival semantic regressions. These archived answers do not prove the new live turn. The housing test exercises the new ground-floor model, rejects copying the flat's third floor, retains the sentence requirement and verifies the different first-floor retake.


Final L02d verification: all **335 flat test files** ran in refreshed lfB, at most **3 at once**: **326 green**, **9 failing only in the owner's exact environmental exception list**, **zero other failing files**. Repaired files (pass/fail): course-value.test.mjs 10/0; dictation-numbers.test.mjs 3/0; live-course-acceptance.test.mjs 5/0; live-course-batch1.test.mjs 8/0; rule-card-overrides.test.mjs 35/0. Both pool builds (A1.2 then A1.1) and both validators pass; twins are byte-identical; whole-repository ESLint has zero warnings/errors. The complete restarted A1.1 comparison covers **18,310 answers with zero changed outcomes**; all **123 Lektion 1 outcomes/faults are unchanged**. Frozen L2 learner sentences, the spelling dictionary and other lesson objects are unchanged. Complete receipts: a12-review/L02d-final-verification.json and L02d-test-summary.json. Elapsed for this round: **1.48 hours**, including tool waits and the excluded interrupted corpus run. No commit.


### Lektion 3

Lektion 3, **In der Stadt unterwegs**, is the third guided development lesson. The owner decided that all twelve Lektionen go live together. At this checkpoint, Lektionen 4–12 retain their legacy curriculum objects and flow.

Ana and Lena go to the market for bread, cake and a receipt, keeping Lektion 2’s hook. The checkout conversation between the friends now has a reason: Lena points out the till, Ana pays, and Lena has the receipt Ana asks for. The original four can-dos, open speaking task and library form remain. The first phonetics marking is normalized to a supported guided marking and the short -en focus remains. Lena’s message includes the quantities, shop and public-place vocabulary, and an explicit model exchange at the till. The library form gives the day of Ana’s visit. The notice has two exact dialogue examples, with a matching companion card. The hook leads to Ana’s hotel complaint in Lektion 4. Audio remains **Computerstimme**.

Measured authored counts: **10 dialogue lines; 5 chunks / 15 scene steps; 21 Wortfeld entries; 3 sound items; 1 new reading / 2 questions; 7 check turns; 14 variant records including the 7 base records; 23 distinct Arabic instructions plus the notice**. All check tasks and retakes have source-linked Arabic; native review remains pending. Historical legacy stage counts and all 18 vocabulary identities were captured before conversion.

The check is one purchase at a market stall. The learner requests bread, gives its quantity, adds cake and gives that quantity, offers 20 Euro against a 12-Euro bill, requests a receipt for the bread after receiving 8 Euro change, and tells the newcomer at the till which shops are listed. The retake buys 2 Stück cake and 1 Kilo bread, offers a 10-Euro note against a 9-Euro bill, receives 1 Euro change, asks for the cake receipt and names a different set of shops. The shown lines describe the supplied facts, and only verified personal answers earn ticks.

**Reader reused:** `housingMeaning.js` now also reads `domain: 'shopping'` on the same clause/order/one-repair pipeline. Existing set and measured-fact rules are reused; the turn supplies `need { goods }`, `quantity { goods, unit, value }`, `payment { value }`, `receipt { subject, goods }` and `inventory { subject, members }`. No new domain file, sentence whitelist or lesson-id exception was added. Local lexical/morphological equivalences cover unit typography, plural Stücke, receipt nouns and inflected kriegen/bekommen without changing A1.1’s noun readings or verb table. Signed quantities, article/case/agreement, address and task faults are checked; correct fragments starting with small number words are accepted. A question task answered with a statement or another understood question gets task; a verified fragment where a sentence is requested gets missing. Unsupported meanings stay unverified. The shared cardinal-form repair is reused without changing its existing answer checker behavior.

The **40 development pairs** were frozen before reader work and reached **40/40 right correct and 40/40 wrong named**. Thirty additional answers were then frozen: first grading gave **15/20 right correct, 5 unverified; 10/10 wrong named; no wrong praised and no right refused**. General label, unit, receipt-noun/adverb and local verb rules give **20/20 right correct and 10/10 wrong named**. These are self-authored development material. Answers remain unchanged; exact final diagnostics are recorded separately. The original pair fault field is a broad family: the checker’s specific agreement fault belongs to several verb-family pairs.

Additional directed checks reproduced signs lost by tokenisation, receipt-pronoun/request faults and formal-address capitalization errors. General fact and one-repair rules fix these without widening accepted models. Missing model variants was rejected because domain checks bypass accepted; missing generic measure parsing was rejected because the clause reader already reads measured goods; a missing Beleg reading was rejected when the same question with bekommen verified. The kriegen synonym had no registered verb reading, so its equivalent present/infinitive forms are normalized locally while preserving agreement.

Final L03 verification: all **336 flat test files** ran in refreshed **lfB**, at most **3 at once**: **327 green**, **9 failing files only in the owner’s exact environmental exception list**, **zero other failing files**. Each native node exit has a separate receipt. Repaired/new files (pass/fail): a12-finish-pass2.test.mjs 8/0; a12-rebuild.test.mjs 60/0; final-check-shopping.test.mjs 23/0; live-course-batch2.test.mjs 4/0; rule-card-overrides.test.mjs 35/0. Both pool builds (A1.2 then A1.1), both validators including RULE 35, determinacy and whole-repository ESLint with --max-warnings=0 pass; the Astro twin is byte-identical and separately linted. All **233 earlier live/archival outcomes and faults** and **43 original historical Lektion 1 probe checks** are preserved. A fresh complete A1.1 comparison, joined with unchanged source/input fingerprints, covers **18,310 answers, zero changes**. The 40 pairs retain all 80 expected classifications with named wrong faults; all 30 later probes pass. Other lesson objects and later legacy builds are unchanged. Required regeneration changes the spelling dictionary from 1847 to 1863 entries; the exact delta is recorded, including technical previousFlow identity fragments traversed by the existing extractor. Earlier answer outcomes, rather than dictionary identity, are the preservation gate. Native preview bundling succeeded; Chrome exited at launch with access denied and no screenshot, so no rendered observation is claimed. All 22 distinct Arabic instructions and the notice are present; independent native review remains pending. No proposed praise lines or owner questions. Recorded wall time: **7.55 hours**, including tool waits and the model-service interruption; the initial reading interval precedes the stored clock. No commit or publication. Full receipts: a12-review/L03-final-verification.json and L03-proof.json. Evidence and interruption checkpoints live in the owner’s notes: L03-progress.md, l03-pairs.json, L03-proof.json, the corpus comparison and per-file test logs. For the next author: reuse this fact reader for measured amounts and inventories; keep complete meanings on shallow retake overrides; use real card lines; test task acts, signs, pronouns, case-only retries and quantity labels; rerun every earlier live/archival pair and probe, the A1.1 corpus and every flat test file in lfB.


#### Lektion 3 fix round 1

Payment facts now require the learner-to-cashier transfer; formal recipient-subject descriptions are equivalent. Polite receipt questions may be elliptical. Current-day and exact-amount modifiers, comma-separated tender and omitted monetary recipients use reader rules; derived polite verb forms receive agreement diagnostics. Sound spelling includes inherited A1.1 nouns. Mixed article-family choices receive an explicit family cue. The full word-order instruction has Arabic help. Three new word cards and the reading exchange teach bill, tender and change before the check. Vocabulary coverage uses actual finite verb forms, including short and irregular verbs. Reviewer-withdrawn plural and genitive readings remain credited. Fix-round receipts are in the owner’s a12-review folder under L03f-.


Final fix-round verification: all **337 flat test files** ran in refreshed **lfB**, at most **3 at once**: **328 green**, **9 failing only in the previously recorded Windows baseline list**, **zero other failing files**. Eleven JSX suites ran with a source/output-hash-checked native esbuild compiler cache; test sources, helper sources and assertions were unchanged. Both pool builds, both validators, duplicate checking and whole-repository ESLint (zero warnings/errors, plus the Astro twin) pass. All **18,310 A1.1 outcomes are exactly unchanged**, including unverified results; all **233 earlier recorded results/faults** and **43 historical checks** are unchanged. Frozen learner sentences and final-check models remain unchanged. Reviewed blind outcomes: **0 wrong praised, 0 right refused, 10 unverified**; all 12 follow-up answers agree. The first closeout caught seven extra A1.1 diagnoses; restricting derived finite candidates to the full domain verifier restored them, with a regression test and a fresh complete corpus run. Chrome rendering remained blocked by spawn EPERM. All started CLI jobs have been awaited; no commit. Timed elapsed: **2.31 hours**, plus the initial reading interval before the stored clock. Full proof, every test filename and the nine failures: a12-review/L03f-final-proof.json and L03f-final-report.md.

#### Lektion 3 closeout, 2026-12-03

The shopping check matches inherited A1.1 plurals to the requested goods and uses explicit lexical membership for receipt nouns. It verifies formal seller requests, buyer recipients, partitive amounts, equivalent metric weights, and banknote denominations. Courtesy formulas leave the substantive sentence count intact. The check continues to diagnose wrong facts and case, and leaves unsupported readings unverified. Lena introduces the till dialogue as a model, and the library form now states the actual visit day.

Both pool generators and curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. The Windows suite ran 3,500 tests with 3,240 passes and the same 260 failing names as main at `7abf5c23`. Local Chrome at 390 px completed both seven-turn checks, with four earned claims and right-to-left Arabic help.

The third fresh blind review passed after 140 answers, with 0 wrong answers praised, 0 valid answers refused and 8 unverified. The raw sample retained two acceptable everyday fragments that the reviewer had labelled right before accounting for the explicit sentence requirement. The adjudications and unchanged corpora are in the private A1.2 review notes.

### Lektion 4

**Im Hotel reklamieren** continues Ana’s stay before her move. The guided lesson has ten dialogue lines, five chunks, nineteen vocabulary entries, three sound exercises and two reading questions about Ana’s message after changing rooms. Both six-turn reception checks cover reporting a fault, saying what is missing, requesting a new bill and using *kein* and *nicht*. The original writing mission remains a message with three required details. The legacy snapshot preserves all twelve stage counts and seventeen vocabulary identities.

The check evaluates the learner’s own reply against each conversational fact. The task controls when a complete sentence is required. Room details supplied in the exchange can remain implicit, and an explicitly wrong room or device fails. The hotel reader accepts contextual references to the light and distinguishes the noun’s determiner from verb agreement when giving feedback. The next hook follows Tim and Lena to the Cologne timetable.

Both pool generators and curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The Windows suite ran 3,510 tests with 3,250 passes and the same 260 failing names as main at `7abf5c23`. The separate replay matched all 18,310 frozen A1.1 outcomes.

A fresh independent Codex review passed on 120 blind answers, with zero wrong answers praised, zero valid answers refused and three unverified after one documented plural adjudication. With 58 follow-ups and twelve conversation responses the totals were zero wrong praise, zero valid refusal and five unverified across 190 answers. The course uses labelled computer speech. The verification covered typed and recognised-text paths and Arabic help, with native Arabic review and audio intelligibility still unverified. Evidence is in the private A1.2 review notes under `L04-codex-gates-15` and `L04-codex-blind-15`.



### Lektion 5

**Pläne für das Wochenende** follows Tim and Lena to the timetable and into a weekend plan. The guided lesson uses ten dialogue lines, five chunks, seventeen vocabulary entries, three sound exercises and two reading questions. The original form-writing task remains. Its two six-turn checks assess four claims about departures, exact times, travel habits and shared plans. The retake changes the vehicle context, time, place, frequency or activity where each fact matters. The next hook follows Ana to the medical practice.

The timetable grader uses the facts established by the partner when a learner speaks from the traveler’s perspective or gives a conventional short reply. It checks the named vehicle, destination, exact clock time and activity. A missing determiner after *mit* receives the article hint. The frequency question tests *wie oft* and *wie häufig* and appears in the first practice draw. The checkpoint applies its grammar horizon to listening word choices and options.

Both pool generators and curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The browser also showed article and contradictory-frequency feedback followed by successful corrections. The Windows suite ran 3,529 tests with 3,269 passes and the same 260 failing names as main at `7abf5c23`. The separate replays matched 18,310 frozen A1.1 outcomes and 438 earlier A1.2 outcomes and hints.

The fresh independent Codex review passed on 120 blind answers. Thirty-three new contrasts and twelve conversation responses brought the total to 165, with zero wrong answers praised, zero valid answers refused and two unverified. Both engine conversations earned all four can-dos. The browser and local checks covered typed and recognised-text paths and Arabic help. Live coaching, heard audio and a native Arabic learner test were outside these observations. Evidence is in the private A1.2 review notes under `L05-codex-gates-14` and `L05-codex-blind-10`.


### Lektion 6

**In der Arztpraxis** follows Ana as she explains what hurts and asks about an appointment. The guided lesson uses ten dialogue lines, five chunks, nineteen vocabulary entries, sound practice and two guided reading questions. The original writing mission remains. Two six-turn conversations check four claims about symptoms, the insurance card and appointment, and repeating the given tablet times. The retake changes the body parts, the symptom, the date and how the card is requested. The next hook follows Ana to her family photos.

The grader verifies the patient, relevant symptom, card holder and appointment day in a natural reply. It matches the tablet to Ana and keeps all stated day parts in the schedule. The dialogue schedule is fictional and the can-do describes repeating the given times. The source-linked German, English and Arabic notice describes the stem-vowel change in the second and third person singular.

Both pool generators and curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The browser also verified both friend prompts in Arabic, the formal Ihr tile after moving it, and spelling-only retries before credit. The Windows suite ran 3545 tests with 3285 passes and the same 260 failing names as main at `7abf5c23`. The replays matched 18,310 frozen A1.1 outcomes and 549 earlier A1.2 outcomes and hints.

Fresh independent review 9 passed 120 blind answers with zero wrong answers praised, zero valid answers refused and five unverified. In separate follow-up evidence and both full conversations, it found no false praise, no refusal of correctly spelled German, one additional unique unverified reply and no content blocker. The review verified the friend and informal du in Arabic for both actual practice draws. Two spelling variations remain outside the dedicated typo feedback.


### Lektion 7

**Wer ist das?**

Ana shows Lena her family photos. The two check rounds cover identifying the people in the photo, height, feelings and hair length. The retake changes the person and each description. The next hook brings Lena home.

The check keeps each reference tied to the person in the photo. A pointing phrase can use the scene, and a description of hair still checks whose hair it is. The check distinguishes one person from two, verifies each linked description, and checks nominative and accusative in the role each requires. The lesson keeps the original writing task. The grammar card uses the same notice and recalls the taught example den Kuchen from Lektion 3.

Both curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The player gave article hints for a wrong possessive after sein and sehen. Word recognition, stress and melody each showed the appropriate Arabic instruction. The Windows suite ran 3556 tests with 3296 passes and the same 260 failing names as main at 7abf5c23. The replays matched 18,310 frozen A1.1 outcomes and 669 earlier A1.2 outcomes and hints.

Fresh independent review 6 passed. The blind sample had 120 answers, with zero wrong answers praised, zero valid answers refused and four unverified. Across 150 total observed replies, the reviewer found seven unverified and no blocker. The two conversations confirmed all four abilities. The independent review observed the builder and grader. Mobile checks observed the rendered player. Audio intelligibility, live microphone and external scoring were outside the local observations.


### Lektion 8

**Im Haushalt helfen**

Lena asks for help with a household task. The two check rounds cover the request, an appliance, the location of furniture and a time for helping. The retake changes the rooms, items and appointment facts. The next hook takes Ana outside to ask about public rules and the bus.

The check distinguishes a request from a statement, matches the requested item and its named origin, and separates giving the current clock time from proposing a time. The previous writing task remains.

Both curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The Windows suite ran 3,567 tests with 3,307 passes and the same 260 failing names as main at 7abf5c23. The replays matched 18,310 frozen A1.1 outcomes and 991 earlier A1.2 outcomes and hints.

Fresh independent review 6 passed 120 blind answers with zero wrong answers praised, zero valid answers refused and three unverified. It ran 12 additional probes and both six-turn conversations. Across the review, six reply events remained unverified, covering five distinct answers. The review noted a fridge spelling transposition that received another try with generic feedback and two stylistic points in the inherited dialogue. The built mobile result also showed the Arabic completion summary, the four assessed skills and the section to repeat.


### Lektion 9

**Regeln unterwegs**

Ana asks what she can do near a stop and where to take the bus. The two rounds cover permission, prohibition, an obligation, boarding or leaving the bus, rubbish and the stated service times. The next hook sends Ana to buy clothing.

The check accepts direct and embedded questions about the correct stop, keeps boarding and leaving separate, and verifies both ends of a time window or the earliest stated time. The learner uses the supplied rule and timetable, alongside the original writing task.

Both curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The Windows suite ran 3,573 tests with 3,313 passes and the same 260 failing names as main at 7abf5c23. The replays matched 18,310 frozen A1.1 outcomes and 1,385 earlier A1.2 outcomes and hints.

The sixth independent blind review passed after 120 replies, with no wrong answers praised, no valid answers refused and five unverified. It also checked 18 additional probes and both six-turn conversations. Across 154 responses it found nine unverified, and both conversations earned all four abilities after correcting wrong replies. The review found no content blocker. The ungraded rehearsal could supply a specific place for its example.


### Lektion 10

**Kleidung kaufen**

Ana looks for clothes for herself and her family. The six-turn rounds cover asking for a size, naming the recipient, describing fit, comparing prices and choosing an item with or without another. The retake changes the garments, the person and the comparison. The next hook leads into the weather.

The check validates the named garment, comparison direction, recipient and the fit after a change of size. The paired cases preserve the learner's task wording for billiger als and ohne. The original writing task remains.

Both curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The Windows suite ran 3,584 tests with 3,324 passes and the same 260 failing names as main at 7abf5c23. The replays matched 18,310 frozen A1.1 outcomes and 1,683 earlier A1.2 outcomes and hints.

The fourth independent review passed after 120 blind replies. It found no wrong answers praised and no valid answers refused. Five replies stayed unverified, including two natural replies beginning with Dann. Additional probes introduced no new unverified forms and both complete conversations earned all four abilities after correcting wrong replies. The review found no content blocker. The second practice draw showed the informal coat question and its Arabic help in Chrome. The mobile check displayed separate feedback for an article error, a verb agreement error and a spelling retry.


### Lektion 11

**Wie ist das Wetter?**

Ana and Tim talk about current weather, the seasons and what happens after rain. The six-turn checks cover a current description, the temperature, both seasons, the duration of rain and the learner's destination. The next hook leads into a conversation about a party.

The grader matches the temperature, unit and sign, the stated seasonal facts and both the rain boundary and the destination. The seasonal prompts explicitly ask the learner to use both stated facts. The original writing task remains.

Both curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The Windows suite ran 3,591 tests with 3,331 passes and the same 260 failing names as main at 7abf5c23. The replays matched 18,310 frozen A1.1 outcomes and 1,988 earlier A1.2 outcomes and hints.

The second independent review passed after 120 blind replies, with no wrong answers praised or valid answers refused and four unverified. It counted nine unverified events across 147 replies, including repeated probes. It documented why seit einem Montag is grammatically possible and retained the original sample labels. Both conversations earned all four abilities after correcting wrong replies. The review found no content blocker. The sound model, correct answer and explanation agree on Ge-WIT-ter, and the Arabic rule distinguishes a continuing week from a week ago.


### Lektion 12

**Das Fest war schön**

Ana and Lena talk about what happened at a party. Each check round covers what the learner ate, drank and bought, who cooked, how something tasted and who left early. The closing hook leads to review and the final A1.2 course test.

The check follows the speaker or named actor, both foods where the task supplies a pair, and the intended Perfekt auxiliary. A related taste comment, a meal phrase or a follow-up sentence can add context to the requested answer. It distinguishes a negative taste opinion from a negated negative description. A message about a different party uses the same Perfekt pattern with an independent set of facts. The completion credits the answers given. The original writing task remains.

Both curriculum validators, duplicate checking, lint, and the complete SPA and offline Astro build passed. Built HTML verification checked 149 pages. Both 390 px check rounds earned four abilities and opened right-to-left Arabic help. The Windows suite ran 3,603 tests with 3,343 passes and the same 260 failing names as main at 7abf5c23. The replays matched 18,310 frozen A1.1 outcomes and 2,175 earlier A1.2 outcomes and hints.

The fourth independent review passed. It judged 120 fresh blind answers and found zero wrong answers praised, zero right answers refused and four unverified. The original expected and raw labels remain preserved. One raw flag was adjudicated as an uncredited spelling retry for geessen, with gegessen accepted on correction. Both full conversations earned all four abilities and six supplemental probes matched. The lesson leads to Checkpoint 4 before the final test. Mobile verification covered typed replies and the Arabic help. Live audio and microphone recognition remain unverified.
