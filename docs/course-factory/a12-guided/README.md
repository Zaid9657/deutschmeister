# A1.2 guided rollout

The owner approved recommendation B from the A1.2 review: bring A1.2 onto the A1.1 guided standard. The legacy recap treated completion as ability evidence, final-test listening could earn marks without playback, a malformed taught number received slip credit, and Arabic task help was missing. Phase A addresses those trust and help gaps. The guided Lektion 1 pilot follows in the next phase.

## Phase A

1. **Ability evidence:** recap and course home require individual final-check evidence. Lessons without a check describe practice and point to the chapter checkpoint; course outcomes describe goals. Regression: `tests/a12-trust.test.mjs`, `lesson-screens.test.mjs`.
2. **Listening evidence:** the live curricula's `testSlug` identifies the course finals. New attempts carry a version marker; successful part playback persists in their answers. Unheard items are unassessed, with no listening or overall verdict, readiness, or course completion. Unmarked existing attempts retain their original scoring. Paid mocks retain their rule. Regression: `a12-trust.test.mjs`, `exam-resume-lookup.test.mjs`, `exams.test.mjs`.
3. **Taught number forms:** malformed compounds and irregular stems receive a named correction, never TYPO credit; genuine slips elsewhere retain it. Typed `zwei/zwo` and `ß/ss` remain valid by rule. Accepted lists are not widened. Regression: `checker-slips.test.mjs`.
4. **Arabic instructions:** source-linked translations cover writing instructions and points, speaking prompts, all legacy and guided stage kinds, and checkpoint retakes. Help remains closed, RTL, with Latin text isolated. Regression: `arabic-help*.test.mjs`, `course-player.test.mjs`.

Corpus measurements and the native-reader draft are in the owner's `a12-review/` notes. Native Arabic review remains pending. No A1.2 guided scenes, final-check content, or task meanings are changed.
