// The two exam plans (/start-deutsch-1-kurs, /goethe-a2-kurs) in three languages,
// without losing a tick.
//
// A tick is one row in program_progress: the plan's key and the task's id. People
// have paid for these plans and have ticks saved. tests/fixtures/exam-plan-tasks.json
// is a copy of every task as it was on 2026-12-25, before the page was rebuilt:
// id → [day, type, minutes, link, German title]. An id that disappears loses a tick;
// an id that means another task makes a tick say something untrue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as sd1 from '../src/data/programs/startDeutsch1.js';
import * as ga2 from '../src/data/programs/goetheA2Kurs.js';
import { WORDS as SD1_WORDS } from '../src/data/programs/words/startDeutsch1.js';
import { WORDS as GA2_WORDS } from '../src/data/programs/words/goetheA2Kurs.js';
import { TOPICS_AR } from '../src/data/programs/words/topicsAr.js';
import { currentDay, kindLabel, minutesShort, openItems, planDays, rowKind, rowTitle, tasksText } from '../src/lib/planWords.js';

const frozen = JSON.parse(readFileSync(new URL('./fixtures/exam-plan-tasks.json', import.meta.url), 'utf8'));
const PLANS = [
  { path: '/start-deutsch-1-kurs', ...sd1, words: SD1_WORDS },
  { path: '/goethe-a2-kurs', ...ga2, words: GA2_WORDS },
];

// The only German titles that changed: from du to Sie, the same task.
const NOW_SIE = {
  'd25-review': 'Wiederholen Sie Ihre zwei schwächsten Grammatikthemen',
  'd1-xray': 'X-Ray: Ihr erster Satz zur Aufwärmung',
  'd7-review': 'Wiederholen: Ihre A2.1-Grammatik aus Woche 1',
  'd11-xray': 'X-Ray: fünf Sätze aus Ihrer zweiten SMS',
  'd14-review': 'Wiederholen: Ihre A2.2-Grammatik aus Woche 2',
  'd16-xray': 'X-Ray: fünf indirekte Fragen aus Ihrer E-Mail',
  'd27-review-a21': 'Wiederholen: Ihre schwächsten Themen aus A2.1',
  'd27-review-a22': 'Wiederholen: Ihre schwächsten Themen aus A2.2',
};
const withoutAddress = (title) => title
  .replace(/\bWiederhole deine\b/, 'Wiederholen Sie Ihre')
  .replace(/\bdein(e|er)?\b/, (_, end = '') => `Ihr${end}`);

for (const plan of PLANS) {
  const { program, days, tasks } = { program: plan.PROGRAM, days: planDays(plan.PROGRAM), tasks: plan.PROGRAM.weeks.flatMap((w) => w.days.flatMap((d) => d.items)) };
  const { programKey, rows } = frozen[plan.path];

  test(`${plan.path}: every saved tick still finds its task`, () => {
    assert.equal(plan.PROGRAM_KEY, programKey, 'ticks are stored under this key');
    const now = new Map(days.flatMap((day) => day.items.map((item) => [item.id, { ...item, day: day.n }])));
    assert.equal(now.size, tasks.length, 'no id twice');
    for (const [id, [day, type, minutes, href, title]] of Object.entries(rows)) {
      const item = now.get(id);
      assert.ok(item, `${id}: the task is gone, and with it a learner's tick`);
      assert.deepEqual([item.day, item.type, item.minutes], [day, type, minutes], id);
      assert.equal(item.type === 'speaking' ? item.href.split('?')[0] : item.href, href, `${id}: the same page`);
      if (item.title !== title) {
        assert.equal(item.title, NOW_SIE[id], `${id}: another German title`);
        assert.equal(item.title, withoutAddress(title), `${id}: only the form of address may differ`);
      }
    }
    assert.deepEqual([...now.keys()], Object.keys(rows), 'the same tasks in the same order');
  });

  test(`${plan.path}: every row, week and heading has English and Arabic`, () => {
    const arabic = /[\u0600-\u06ff]/;
    const texts = [
      ['title', plan.words.title], ['lead', plan.words.lead],
      ...plan.words.weeks.flatMap((week, i) => [[`week ${i + 1}`, week.title], [`week ${i + 1} intro`, week.intro]]),
      ...tasks.map((item) => [item.id, { en: rowTitle(item, 'en', plan.words), ar: rowTitle(item, 'ar', plan.words) }]),
    ];
    assert.equal(plan.words.weeks.length, program.weeks.length);
    for (const [name, text] of texts) {
      assert.ok(text.en, `${name}: no English`);
      assert.doesNotMatch(text.en, arabic, name);
      assert.match(text.ar || '', arabic, `${name}: no Arabic`);
    }
    for (const item of tasks) {
      assert.equal(rowTitle(item, 'de', plan.words), item.title, 'German readers read the plan itself');
      for (const lang of ['en', 'ar']) assert.ok(kindLabel(item, lang), `${item.id}: which skill? (${lang})`);
    }
    const german = new Set(tasks.map((item) => item.title));
    for (const key of Object.keys(plan.words.rows)) assert.ok(german.has(key), `no row is called "${key}" any more`);
  });

  test(`${plan.path}: a beginner can read the English`, () => {
    // German exam words stay, always with their English beside them. Everything else is English.
    const EXPLAINED = [/\((Formular|Mitteilung|Modellsatz|Übungssatz( \d)?|Abschlusstest|SMS)\)/g, /\b(Hören|Lesen|Schreiben|Sprechen) \((listening|reading|writing|speaking)\)/g];
    const NAMES = /Start Deutsch 1|Goethe-Zertifikat|Goethe-Institut/g;
    // Grammar topics carry their own German examples: "Verb "sein" (to be)", "with mir, dir and ihm".
    const isTopic = (item) => /^\/grammar\/[^/]+\/[^/]+\/$/.test(item.href);
    const GERMAN_WORD = /\b(und|der|die|das|mit|ein|eine|aus|dem|den|zur|zum|Woche|Tag|Übung|Text|Prüfung|Aufgabe|Hören|Lesen|Schreiben|Sprechen|Formular|Mitteilung|Modelltest|Wiederhol\w*)\b|[äöüß]/;
    const read = [
      plan.words.title.en, plan.words.lead.en, ...plan.words.weeks.flatMap((week) => [week.title.en, week.intro.en]),
      ...tasks.filter((item) => !isTopic(item)).flatMap((item) => [rowTitle(item, 'en', plan.words), kindLabel(item, 'en')]),
    ];
    for (const text of read) {
      const rest = [...EXPLAINED, NAMES, /with würde and könnte/g].reduce((s, re) => s.replace(re, ''), text);
      assert.doesNotMatch(rest, GERMAN_WORD, text);
      assert.doesNotMatch(text, /[—;]/, `short sentences: ${text}`);
    }
  });

  test(`${plan.path}: the translations state the plan's own numbers and promise nothing`, () => {
    const digits = (text) => [...text.replace(/Start Deutsch 1|A\d(\.\d)?|A2-/g, '').matchAll(/\d+/g)].map((m) => m[0]).sort();
    const german = [[program.subtitle, plan.words.lead], ...program.weeks.map((week, i) => [week.intro, plan.words.weeks[i].intro])];
    for (const [de, { en, ar }] of german) {
      for (const n of digits(de).filter((x) => !['1', '2', '3', '4'].includes(x))) assert.ok(digits(en).includes(n), `${n} is missing in: ${en}`);
      for (const text of [en, ar]) for (const n of digits(text)) assert.ok(['2', '3', '4'].includes(n) || digits(de).includes(n), `${n} is not in the German: ${text}`);
    }
    const all = JSON.stringify([plan.words, program.subtitle, program.weeks.map((week) => week.intro)]);
    assert.doesNotMatch(all, /guarantee|you will pass|pass the exam|bestehen Sie|garantiert|نضمن|ستنجح/i);
    assert.doesNotMatch(JSON.stringify([program.title, program.subtitle, program.weeks.map((w) => [w.title, w.intro]), tasks.filter((i) => i.id !== 'd4-xray').map((i) => i.title)]), /\b([Dd]u|[Dd]ein\w*|[Dd]ir|[Dd]ich)\b/, 'the plan says Sie');
  });
}

test('the exam skills are named in German and explained', () => {
  const item = (type, href) => ({ type, href });
  assert.equal(kindLabel(item('listening', '/listening/a1.1/1'), 'en'), 'Hören (listening)');
  assert.equal(kindLabel(item('reading', '/reading/a1.1'), 'en'), 'Lesen (reading)');
  assert.equal(kindLabel(item('exam', '/schreiben/start-deutsch-1'), 'en'), 'Schreiben (writing)');
  assert.equal(kindLabel(item('speaking', '/speaking/'), 'en'), 'Sprechen (speaking)');
  for (const [type, href, word] of [['listening', '/listening/a1.1/1', 'Hören'], ['exam', '/schreiben/x', 'Schreiben']]) assert.match(kindLabel(item(type, href), 'ar'), new RegExp(`\\(${word}\\)`));
  assert.deepEqual(['/schreiben/x', '/leitfaden/x/', 'https://www.goethe.de/x.pdf', '/modelltest/x'].map((href) => rowKind(item('exam', href))), ['writing', 'overview', 'official', 'test']);
});

test('the grammar topics have one Arabic name each', () => {
  for (const [key, name] of Object.entries(TOPICS_AR)) assert.match(name, /[\u0600-\u06ff]/, key);
});

test('a row opens the page it names', () => {
  const byId = new Map(sd1.PROGRAM.weeks.flatMap((w) => w.days.flatMap((d) => d.items)).map((item) => [item.id, item]));
  // The plan's last four missions are numbers 9 to 12 of level A1.2 (migrations/2026-09-05-sd1-sprechen-missions.sql).
  for (const [id, n] of [['d16-speaking', 9], ['d19-speaking', 10], ['d21-speaking', 11], ['d27-speaking', 12]]) {
    assert.match(byId.get(id).title, new RegExp(`Mission ${n} `));
    assert.equal(byId.get(id).href, `/speaking/?level=a1.2&mission=${n}`);
  }
  for (const plan of PLANS) for (const item of plan.PROGRAM.weeks.flatMap((w) => w.days.flatMap((d) => d.items))) {
    if (/^\/(grammar|leitfaden)\//.test(item.href)) assert.equal(item.external, true, `${item.id}: a static page needs a full page load, or the app shows "Page Not Found"`);
  }
});

test('the day on top: first day without a tick, or the one begun before it', () => {
  const days = planDays(sd1.PROGRAM);
  const all = (...n) => n.flatMap((x) => days[x - 1].items.map((item) => item.id));
  const at = (ids) => currentDay(days, new Set(ids))?.n ?? null;
  assert.equal(at([]), 1);
  assert.equal(at([days[0].items[1].id]), 1, 'begun, not finished');
  assert.equal(at(all(1)), 2);
  assert.equal(at([days[0].items[0].id, ...all(2)]), 3, 'one skipped task does not hold the plan back');
  assert.equal(at(['d26-modelltest-1']), 1, 'an early practice test does not jump over 25 days');
  assert.equal(at(days.flatMap((day) => day.items.map((item) => item.id)).filter((id) => id !== days[4].items[2].id)), 5, 'the last open task');
  assert.equal(at(days.flatMap((day) => day.items.map((item) => item.id))), null);
  assert.equal(at(['an-old-id-of-another-plan']), 1);
  assert.equal(openItems(days[0], new Set(all(1))).length, 0);
  assert.deepEqual([days.length, days[0].minutes, days[29].minutes, days[29].week], [30, 50, 60, 4]);
});

test('counts and minutes are written the way each language writes them', () => {
  assert.deepEqual([minutesShort(15, 'en'), minutesShort(15, 'de'), minutesShort(15, 'ar'), minutesShort(10, 'ar')], ['15 min', '15 Min.', '15 دقيقة', '10 دقائق']);
  assert.deepEqual([1, 2, 3, 11].map((n) => tasksText(n, 'ar')), ['مهمّة واحدة', 'مهمّتان', '3 مهمّات', '11 مهمّة']);
  assert.deepEqual([tasksText(1, 'en'), tasksText(3, 'en'), tasksText(1, 'de'), tasksText(3, 'de')], ['1 task', '3 tasks', '1 Aufgabe', '3 Aufgaben']);
});
