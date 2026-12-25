# Tracking links — which social post brought each customer

Since 2026-09-20 every signup carries the link that brought the visitor
(`profiles.acquisition_source` etc.), and every course sale can be joined to it.
The capture is `public/attribution.js`; the numbers land in the Monday weekly
truth mail ("Acquisition") and on the admin Marketing page.

## How to build a link

Append parameters to any page. Lowercase, no spaces (they are lowercased anyway).

```
https://deutsch-meister.de/?utm_source=telegram&utm_medium=social&utm_campaign=a11-free
https://deutsch-meister.de/courses/a1-1/?utm_source=instagram&utm_medium=social&utm_campaign=a11-free&utm_content=reel-1
https://deutsch-meister.de/pricing/?utm_source=telegram&utm_medium=social&utm_campaign=b1-launch
```

Short form when only the channel matters: `?ref=telegram` (medium defaults to `social`).

| Parameter | Meaning | Examples |
|---|---|---|
| `utm_source` / `ref` | the channel | `telegram`, `instagram`, `facebook`, `linkedin`, `tiktok`, `youtube`, `whatsapp` |
| `utm_medium` | the kind of placement | `social`, `post`, `story`, `bio`, `dm`, `email` |
| `utm_campaign` | the push | `a11-free`, `b1-launch`, `sep-2026` |
| `utm_content` | which creative, when A/B-ing | `reel-1`, `pin`, `carousel` |

Untagged clicks from Telegram, Instagram, Facebook, LinkedIn, TikTok, YouTube,
X, WhatsApp, Reddit, Threads and Pinterest are still attributed to the channel
by referrer — but a tag is the only way to tell posts apart, so tag them. That
includes the Android apps, which send `android-app://<package>` instead of a web
referrer: the package is read as a reversed domain (`org.telegram.messenger` →
telegram), and Google's own apps are told apart by package (the Google app →
`google`/organic, YouTube → `youtube`/social, Gmail → `gmail`/email).

Until this rule was deployed (written 2026-10-01; the merge date starts it) every Google app landed in source `android` with
medium `organic`, and the Telegram app in a referral named `org.telegram.messenger`.
Read an older `android` row as "Google app on Android" (3 of the 24 tracked last
touches from 2026-09-21 to 10-01, referrer `com.google.android.googlequicksearchbox`).

## Reading the result

- Weekly mail, line `Acquisition (first-touch source)`: signups 7d/30d by source,
  course sales 30d by the buyer's source, signups by `source / campaign`.
- Admin → Marketing → Übersicht: the same three tables for the chosen range.
- SQL: `select acquisition_source, acquisition_campaign, count(*) from profiles
  where created_at > now() - interval '30 days' group by 1,2 order by 3 desc;`

`untracked` = signed up before 2026-09-20, or came direct / from an unknown
referrer with no tag. It is not "direct traffic".

## On-site doors (`utm_medium = onsite`)

Some of the site's own signup links carry a tag too, so a signup can be traced to
the page that converted it even when the visitor arrived with no referrer. They
are pages, not channels.

| `ref` (source) | Where | `utm_content` |
|---|---|---|
| `xray` | the offer under an X-Ray result and at the anonymous limit (`src/lib/xray.js`) | — |
| `grammar` | every grammar lesson (both signup doors, the locked-exercise door, the signed-out finish line, the free-course door on A1 pages), the `/grammar/` hub, the nav trial button on `/grammar/**` | the topic slug, `index`, or `nav` |
| `leitfaden` | every guide's CTA (level test, account, prices) and the first button of the three B1 letter guides (`letterHref()`, to `/schreiben/telc-b1?task=…`), the `/leitfaden/` hub, the nav trial button on `/leitfaden/**`; since 2026-10-26 the exam long-tail guides lead with an offer door carrying `utm_campaign`: `telc-b1-offer` (to `/telc-b1-komplettvorbereitung/`), `dtz-waitlist` or `goethe-b1-waitlist` (to `/signup`) — `GUIDE_OFFERS` in `astro-site/src/data/guides/index.js` | the guide slug, `index`, or `nav` |
| `level-test` | "Sign up free — save my results" under a signed-out level-test result (`src/lib/placement.js`, 2026-09-28). The result itself travels in localStorage `dm_placement` and is written to `profiles.current_level` at the first sign-in on that browser | the placed sub-level (`b1.2`) |
| `save-progress-first` | "Save my progress — create a free account" on the A1.1 lesson player's save-progress ask, once per Lektion, on the screen after a signed-out learner's first checked answer (`src/lib/course/saveProgressAsk.js`, 2026-10-06) | level and Lektion (`a1.1-l1`) |
| `save-progress-recap` | "Save progress" on the same ask's recap card, after a signed-out learner finished a Lektion (`SaveProgressCard.jsx`, tagged 2026-10-06) | the level (`a1.1`) |
| `save-letter` | "Create account and assess my text" under a finished exam letter of somebody without an account (`WritingAccountAsk.jsx`, `letterSignupHref()` in `src/lib/taskReturn.js`, 2026-12-25). The text itself stays in localStorage `dm_letter_drafts` and is in no address | the exam slug (`telc-b1`) |
| `level-lock` | "Sign Up Free" on the signed-out level lock (`LockedContentOverlay.jsx`, every level that is not free; `src/lib/lockDoor.js`, 2026-10-08) | the locked level (`b1.1`) |
| `lesson-end-offer` | Buy on the recap of the last free Lektion (`CourseOfferCard.jsx`, shared `CourseBuyAction.jsx`; `src/lib/lockDoor.js`) | the course level (`a1.1`) |
| `ar-home` | Free-account step on `/ar/` and its shared menu signup link (`astro-site/src/lib/onsiteLinks.js`) | `steps` or `nav` |

The grammar and guide doors are built only with `onsiteHref()` in
`astro-site/src/lib/onsiteLinks.js`; `tests/onsite-attribution.test.mjs` fails on a
bare door on those pages. The level-test door is `placementSignupHref()`, pinned by
`tests/placement.test.mjs`; the two save-progress doors are `saveProgressSignupHref()`, pinned by
`tests/save-progress-ask.test.mjs`; the level-lock door is `levelLockSignupHref()`, pinned by
`tests/lock-signup-door.test.mjs`. A visitor who follows a guide's level-test link and then
signs up under the result is filed `level-test` in `acquisition_last_source` (last
touch wins); the guide shows only if it was the first touch.

The Arabic start page uses `onsiteHref('signup', 'ar-home', 'steps')`:
`/signup?ref=ar-home&utm_medium=onsite&utm_content=steps`, as a plain href.
`tests/arabic-start.test.mjs` and `tests/onsite-attribution.test.mjs` cover it.

The recap purchase door is `lessonEndOfferSignupHref()` (`ref=lesson-end-offer`),
also pinned by `tests/lock-signup-door.test.mjs`. Both purchase surfaces use
`CourseBuyAction`; guest clicks remember the course purchase and return path.

How to read them: when `acquisition_source` is an on-site source, the visitor
had no earlier touch, i.e. arrived untracked and converted on that page. When
the first touch is a channel (say `google`), the channel stays in
`acquisition_source` and the page shows in `acquisition_last_source`. Leave
`medium = 'onsite'` out of any channel share (the scorecard's non-brand share):

```sql
select acquisition_last_source, acquisition_content, count(*) from profiles
where created_at > now() - interval '30 days'
  and acquisition_last_source in ('grammar', 'leitfaden', 'xray', 'level-test', 'save-progress-first', 'save-progress-recap', 'save-letter', 'level-lock', 'lesson-end-offer', 'ar-home')
group by 1, 2 order by 3 desc;
```

`acquisition_content` is the FIRST touch's `utm_content`, so it names the page
only when the on-site door was the first touch.

## Our own email (`utm_source = email`)

Mail clients strip the referrer or send their own host, so an untagged click from
our mail is filed as untracked or as a source named after the webmail. Before the
tags shipped, link-started X-Ray analyses from the daily sentence showed up as
`none`, `outlook.live.com`, `ui-deref.de`, `android`, and `co` (for
`mail.yahoo.co.jp`). Every link from a mail we send into the site therefore
carries four tags:

| Parameter | Holds | Daily sentence |
|---|---|---|
| `utm_source` | always `email` | `email` |
| `utm_medium` | the mailer family | `daily` (later `lifecycle`, `launch`) |
| `utm_campaign` | the mail | `daily-sentence` |
| `utm_content` | the link inside the mail | `xray` (the X-Ray button), `footer` (the home link) |

In our own mail `email` is the source, not the medium. `utm_medium=email` (table
above) stays for a link placed in someone else's newsletter, whose name is then the
source.

**Daily sentence** (shipped 2026-10-02 in #176; the course link 2026-10-25):
`DAILY_UTM` in `netlify/functions/daily-sentence.mjs` builds all three links.

```
https://deutsch-meister.de/analyze/?s=<sentence>&utm_source=email&utm_medium=daily&utm_campaign=daily-sentence&utm_content=xray
https://deutsch-meister.de/course/a1.1?utm_source=email&utm_medium=daily&utm_campaign=daily-sentence&utm_content=course
https://deutsch-meister.de/?utm_source=email&utm_medium=daily&utm_campaign=daily-sentence&utm_content=footer
```

`tests/daily-sentence-links.test.mjs` pins them: every site link is tagged with its
own `utm_content`, the tags are fixed strings, and `public/attribution.js` reads
them back. It also checks that the unsubscribe link is untagged and byte-identical.
**Lifecycle** (2026-10-04; the welcome mail, the confirmation nudge's footer and
the course reminder since): every site link is tagged through `tagEmailLink()` in
`netlify/functions/_shared/emailLinks.mjs`. The medium is `lifecycle`, the
campaign is the mail kind with hyphens, and the content names the link: `cta`
(the button), `footer` (the home link), or a secondary text link's own label.

| Mail | `utm_campaign` | `cta` lands on | Other links (`utm_content` → page) |
|---|---|---|---|
| welcome | `welcome` | `/course/a1.1/l/1` (since 2026-10-25; `/analyze/` before) | `xray` → `/analyze/` |
| trial day 3 | `trial-day3` | the learner's next step, signed in (continue link, since 2026-11-15; `/analyze/` before) | |
| trial day 6 | `trial-day6` | `/pricing/` | |
| trial ended | `trial-ended` | the learner's next step, signed in (continue link, since 2026-11-15; `/pricing/` before) | |
| activation day 1 | `activation-d1` | `/course/a1.1/l/1` (since 2026-10-25; `/level-test/` before) | `level-test` → `/level-test/` |
| activation day 4 | `activation-d4` | the learner's next step, signed in (continue link, since 2026-11-15; `/analyze/` before) | |
| course reminder | `course-reminder` | the step it names: `/course/<level>/l/<nr>`, `/course/<level>/checkpoint/<nr>`, the final test `/modelltest/<testSlug>`, or `/course/<level>` (since 2026-10-25) | |
| confirmation nudge | `confirm-nudge` | (a signed function URL, never tagged) | |

Lektion 1, the course pages and `/modelltest/<slug>` are SPA routes, so they carry no trailing slash;
`/analyze/`, `/pricing/` and `/level-test/` are prerendered and keep theirs.

The continue link (`netlify/functions/continue.mjs`) is the one function URL that
carries the tags: `tagEmailLink()` puts them on
`/.netlify/functions/continue?uid=…&dest=<step>&exp=…&token=…`, and the function
forwards them (valid labels with `utm_source=email` only, never the token) onto the
page it lands on, `/login?next=<step>`, where `public/attribution.js` reads them.

```
https://deutsch-meister.de/pricing/?utm_source=email&utm_medium=lifecycle&utm_campaign=trial-day6&utm_content=cta
https://deutsch-meister.de/?utm_source=email&utm_medium=lifecycle&utm_campaign=trial-day6&utm_content=footer
https://deutsch-meister.de/course/a1.1/l/4?utm_source=email&utm_medium=lifecycle&utm_campaign=course-reminder&utm_content=cta
```

`tests/lifecycle-links.test.mjs`, `tests/welcome-links.test.mjs` and
`tests/course-reminder.test.mjs` pin them the same way, unsubscribe link included.
`send-campaign` still tags nothing: its body is the operator's HTML. Every
customer mail's unsubscribe link (never tagged) is built by
`netlify/functions/_shared/unsubscribe.mjs` and also travels as the
`List-Unsubscribe` header (`tests/unsubscribe-headers.test.mjs`). The unsent launch draft
`drafts/launch-sublevel-1.mjs` already follows the scheme
(`utm_medium=launch&utm_campaign=sublevel-2026-09`).

### Where a click lands

1. **`dm_attribution`** (localStorage). `public/attribution.js` runs on both
   landings: `/analyze/` (SPA) and `/` (Astro). It records the touch
   `{source: 'email', medium: 'daily', campaign: 'daily-sentence', content:
   'xray' | 'footer', referrer: <host or null>, landing: '/analyze/' | '/'}`. The
   touch always becomes `last`. It becomes `first` only on a browser with no
   earlier touch.
2. **`profiles.acquisition_*`** is written once, at signup. Daily-sentence
   recipients already have an account, so their clicks never change their own
   row. A signup is filed under `email` only when the mail was a touch on the
   browser that signs up (a forwarded mail, say). If the mail was the first touch,
   the row gets `acquisition_source = 'email'`, `_medium = 'daily'`,
   `_campaign = 'daily-sentence'` and `_content = 'xray' | 'footer'`. If it was the
   last touch, `acquisition_last_source = 'email'`.
3. **PostHog** runs only in the SPA, and only after analytics consent
   (`dm_cookie_consent`). At init, `src/lib/analytics.js` registers `dm_source`,
   `dm_medium` and `dm_campaign` from the FIRST touch. There is no `dm_content`.
   A subscriber whose browser already had a first touch keeps it in `dm_*`.
   posthog-js also has its own campaign-parameter capture, whose list includes
   all five `utm_*` (checked in 1.376.3). The X-Ray click lands in the SPA with
   its tags in the URL. The footer click lands on the Astro homepage, where
   PostHog does not run.
4. **`xray_usage.source`** (the X-Ray button only). The SPA sends
   `{ref, first, last, entry}` and the function adds `ua`. A click from the mail
   gives `entry = 'link'` (arrived with `?s=`) and `last = 'email'`. `first` is
   the browser's first-touch source. `ref` is the referrer host, or `none` when
   the mail client stripped it. Only the source label travels; campaign and
   content do not. Since 2026-10-04 a second mailer tags with `utm_source=email`:
   the `/analyze/` buttons in `trial-day3` and `activation-d4` also give
   `last = 'email'`, so `xray_usage` cannot tell the mails apart. Those links carry
   no `?s=`, so `entry = 'link'` (the query below) still means the daily sentence.
   Use `dm_attribution` or PostHog to split the rest.

```sql
select source->>'last' last_touch, source->>'ref' ref, count(*)
from xray_usage
where used_at > now() - interval '7 days' and source->>'entry' = 'link'
group by 1, 2 order by 3 desc;
```

### Naming rule for mailer links

- `utm_source=email` on every mail we send. `utm_medium` is the mailer family,
  `utm_campaign` the mail, `utm_content` the link inside it.
- Labels are lowercase and use only `a-z`, `0-9`, `.` and `-`, with hyphens
  between words (`daily-sentence`, `activation-d1`, `sublevel-2026-09`). Keep
  them under 60 characters. This is a **convention, not something the code
  enforces**: `_` is kept as typed (see the table below). Prefer hyphens because
  every label in use is hyphenated, and `activation_d1` and `activation-d1` would
  be two rows in every `group by`. No spaces and no `:`, because the cleaners
  disagree on those two characters.
- Fixed strings only. No user id, email address, token or send date goes in a
  tag. A tag is copied into whoever clicks: their `profiles` row, their PostHog
  properties, their `xray_usage` row. For a forwarded mail that is someone else.
  The cleaners do not strip personal data: `attribution.js` stores
  `learner1@example.test` as `learner1example.test`, and a user UUID unchanged.
  Fixed strings also let a Netlify retry rebuild byte-identical batches (the
  daily-sentence idempotency note).
- The unsubscribe link is never tagged. It is a function URL
  (`/.netlify/functions/unsubscribe?uid=…&token=…`) that carries the user id and a
  signed token, not a page, so `attribution.js` never runs there.
- Links to prerendered routes keep their trailing slash (`/analyze/`,
  `/level-test/`), as everywhere else (CLAUDE.md, trailing slashes, case 2).

### What each cleaner does with a label (verified 2026-10-02)

Run against the files themselves (`attribution.js` under `node:vm`, the other two
imported), not read off the regex:

| Code | Rule | `activation_d1` | `Daily-Sentence` | `daily sentence` | `kurs_ä1` | `x:y` |
|---|---|---|---|---|---|---|
| `clean()` in `public/attribution.js`: every `utm_*` and `ref` | trim, lowercase, delete each character outside `a-z 0-9 . _ / space -`, cut at 100 | `activation_d1` | `daily-sentence` | `daily sentence` | `kurs_1` | `xy` |
| `label()` in `src/lib/xray.js`: the source labels the SPA sends to X-Ray | trim, lowercase, delete each character outside `a-z 0-9 . _ : / -` (no space), cut at 60 | `activation_d1` | `daily-sentence` | `dailysentence` | `kurs_1` | `x:y` |
| `clean()` in `netlify/functions/_shared/xraySource.mjs`: server-side re-check | trim, lowercase, then keep the label only if all of it matches `^[a-z0-9._:/-]{1,60}$`, else `null`. It rejects; it never strips or cuts | `activation_d1` | `daily-sentence` | `null` | `null` | `x:y` |

None of the three drops `_`. A `+` or `%20` in a URL decodes to a space, so
`daily+sentence` is stored as `daily sentence` in `dm_attribution` and as
`dailysentence` in `xray_usage`. The server's `null` only appears for a caller
that bypasses the SPA, because `label()` has already stripped the label by then.

## What is deliberately not stored

Click ids (`gclid`, `fbclid`, …) and full referrer URLs. Only the labels typed
into the link and the referrer host. First touch is never overwritten by a later
visit; the last source is kept separately.
