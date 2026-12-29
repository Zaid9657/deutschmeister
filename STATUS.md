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
