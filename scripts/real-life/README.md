# German for your life

The pilot tests whether a short lesson about a familiar situation helps more learners try speaking and buy. The initial target is one additional paying learner per 100 new signups. It is a hypothesis. No sales effect has been measured.

## What runs in the site

On the dashboard choose **German for your life**. The search matches a situation locally. It does not create an arbitrary lesson or transmit the search string. The five situations each have a beginner and an intermediate version. A learner can play German examples with a device voice, save word references on this device, study a dialogue and grammar point, then answer a comprehension question. The existing speaking setup accepts the selected catalog item at the chosen level. It keeps the microphone check, session limits and pricing intact. Selecting a mission takes priority.

The production data path has no Google credentials or new API requests. The Google comparisons below are development tools. Neither tool accepts learner search queries, uploads recordings or changes the site's active models. Analytics uses the existing consent-aware dashboard action with fixed labels only. Check starts, attempts, speaking handoffs and completions alongside purchases. A handoff is not a completed voice session.

## Review a lesson offline

Run these commands from the repository root after installing project dependencies.

```sh
node scripts/real-life/preview.mjs
node scripts/real-life/lessons.mjs
node scripts/real-life/voices.mjs
node --test tests/real-life*.test.mjs
```

Open `.cache/real-life/practice.html` for a self-contained preview. Its speaking handoff is a local simulation. Use a browser with a German voice to hear the examples. The app keeps saved words separate by account. Blocked storage falls back to memory.

To review a generated candidate, save the UTF-8 JSON from the text benchmark locally. Run `node scripts/real-life/preview.mjs .cache/real-life/report.json 1 1` for the first situation and first candidate. Both numbers start at 1. You can also supply a single `samples[].candidates[].lesson` object in a JSON file and omit both numbers. The preview validates the data and writes `.cache/real-life/draft.html`. A draft cannot start an AI call or save generated vocabulary. Keep raw drafts out of the catalog until a German speaker has checked the language and the task.

## Comparing providers

Live runs are optional and billable. Keep credentials in the shell environment, never in client variables or checked-in files. Only run with authorised provider accounts and an approved budget. With the defaults, no credentials or network are needed.

- Text compares Claude Haiku and Gemini Flash-Lite using the same synthetic situations. Set `ANTHROPIC_API_KEY` and `GEMINI_API_KEY` for `node scripts/real-life/lessons.mjs --live`. Review the anonymous pairs before revealing the providers. Compare usefulness, natural German, CEFR fit, accuracy, register and unambiguous questions. The schema checks structure only.
- Voice compares Google Cloud Text-to-Speech and OpenAI on three prewritten German phrases. For `node scripts/real-life/voices.mjs --live`, set `OPENAI_API_KEY`, a short-lived `GOOGLE_TTS_ACCESS_TOKEN` and a `GOOGLE_CLOUD_PROJECT` with the service enabled. Use the blind audio pairs and manifest in `.cache/real-life/` before opening the separate reveal file. Listen for comprehensibility at beginner speed, sentence stress, names and numbers. Record poor pronunciations as well as the preferred clip. Compare cost per usable output and latency on comparable inputs.

- The speaking partner's replacement voice and the two transcription models are tested with the code the site runs: `node scripts/real-life/partner.mjs` shows the plan, `--live` makes ten fixed teacher sentences with each voice that is set up (Google, Microsoft), has them transcribed by OpenAI's old and new model, and writes a page with the clips, the times and the words that were understood to `.cache/real-life/`. Set `GOOGLE_TTS_KEY_FILE` (a service account's JSON file) or `GOOGLE_TTS_API_KEY`, or `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, and `OPENAI_API_KEY` for the transcription half.

Do not replace an active provider on cost alone. Compare with the existing experience using the same inputs. An API or parsing error is a failed sample, not a quality score.

Before considering a learner-facing Gemini integration, review the [Gemini API terms](https://ai.google.dev/gemini-api/terms), including the under-18 audience restriction and paid-service requirement in the EEA, Switzerland and UK. Confirm audience eligibility, data handling and privacy disclosures before any rollout. A paid key by itself does not resolve the audience restriction. No automatic switch, billing change or deployment is part of this pilot.
