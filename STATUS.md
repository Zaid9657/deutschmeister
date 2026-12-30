# DeutschMeister · Handoff

Use docs/agents/TEAM.md and docs/agents/PROTOCOL.md for the current roles and handoffs. The approved private role records remain authoritative. Keep this public index limited to non-sensitive engineering references.

## 2026-12-21 · Documentation baseline

- Reference revision 5575666676. Added project instructions and this index. No application code changed.
- Guest regression target: course A1.1 → Start → first lesson → first answer and feedback. Recheck after changes to the lesson or routing. Record verification against the tested revision in the private handoff.
- For future entries include date, safe revision reference, changed area and corresponding public test. Do not infer deployment from a commit.

## 2026-12-29 · Private review based on ddf2362af1

- Added the Step1Germany header switch, dashboard and lesson guide cards, and a public, noindex dialogue route. The route uses the existing access decisions for optional course links.
- Verified locally with the cached bilingual build, lint, duplicate checks and 4,644 passing tests. Browser checks used simulated session and protected player state. No live accounts or releases.
- A second editorial pass connects the 96 chapters to guides. There are 194 primary matches and 62 secondary matches. The 17 neutral topics stay free of course links. Tested every chapter return list and all six dialogue locales locally.
- Next verify the paired route on the intended release revision before enabling incoming links.

## 2026-12-29 · Launch pricing review based on 5b0184feb5

- Private implementation of dated, script-independent pricing on the English and Arabic comparison pages. The guest lesson, placement and speaking entry points and consent-gated events are covered by regression tests.
- Check both pricing routes with scripts disabled, a tab crossing Berlin midnight, guest lesson 1 and its first answer, and a return from speaking signup. Verify the edge response and authorized provider flows on a deployment before release. No change to course material, prices, limits or entitlements.

## 2026-12-30 · Private learning library review based on 5b0184feb5

- Added 84 in-page grammar tasks, explicit instructions and a formal-address retry. Reading includes passage evidence, situational writing and separate completion and review states. Listening offers dialogue practice, replay by turn and a separate full test. The market activity connects all three skills.
- Check as a guest at /library/market/, /grammar/a1.1/personal-pronouns/#quick-practice, /reading/a1.1 and /listening/a1.1/1. Repeat in Arabic, including a price typed with Arabic digits. Public test fixtures stay outside this repository.
- The recording intervals were generated automatically. Check the audio boundaries with a German speaker and verify signed-in access before release. Local review only.
