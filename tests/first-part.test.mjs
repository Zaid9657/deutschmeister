// The free first part of the courses A2.1 to B2.2 (owner decision 2026-12-25): open without an account,
// with nothing of the paid course in reach, and a buyer goes on where the free part ended.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { courseRouter } from '../netlify/functions/course-edition.mjs';
import { firstPartHref, firstPartOf, firstParts } from '../src/data/firstParts.js';
import { SELLABLE_LEVELS, coursePriceLine } from '../src/data/pricing.js';
import { outlines } from '../src/data/courseOutlines.js';
import { bookmark, editionStore } from '../src/lib/course/edition.js';
import { carryFirstPart, clearFirstPart, finishFirstPart, FIRST_PART_PREFIX, keepFirstPart, readFirstPart } from '../src/lib/course/firstPart.js';
import { livePage } from './helpers/liveHooks.mjs';
import { arabicTranslator, leftInLatin } from './helpers/arabicUi.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const LEVELS = ['a2.1', 'a2.2', 'b1.1', 'b1.2', 'b2.1', 'b2.2'];
const runKey = (level) => `dm_lesson_run:dm-journey-v1-${level}:${level}-l01-ua`;
const place = (more = {}) => JSON.stringify({ v: 1, savedAt: 1000, stageKey: 'pretest', stageIndex: 1, itemIndex: 0, attempt: 1, flow: 'guided', ...more });

function device() {
  const map = new Map();
  globalThis.window = { localStorage: { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) } };
  return map;
}
const cleanUp = () => { delete globalThis.window; };

// ------------------------------------------------------------ the files
/** The lesson function with one invented course: a paid package and its free part, as they are stored. */
function lessonFiles() {
  const opened = Buffer.from('the free first part'); const sound = Buffer.from('0123456789'); const paid = Buffer.from('a paid lesson');
  const store = { free: opened, clip: sound, paid };
  const row = (part) => [part, 0, store[part].length, sha(store[part])];
  const freeIndex = gzipSync(JSON.stringify({ 'engine/main.js': row('free'), '__course_audio/a.m4a': row('clip') }));
  const paidIndex = gzipSync(JSON.stringify({ 'engine/main.js': row('paid'), 'engine/paid.js': row('paid') }));
  store[sha(freeIndex) + '.bin'] = freeIndex; store[sha(paidIndex) + '.bin'] = paidIndex;
  const reads = []; const never = () => { throw new Error('the free part never asks who somebody is'); };
  const router = courseRouter({ identify: never, permit: async () => false,
    read: async (name, at = 0, length) => { reads.push(name); const all = store[name]; return length === undefined ? all : all.subarray(at, at + length); },
  }, { a21: sha(paidIndex) }, { a21: sha(freeIndex) });
  const get = (path, { method = 'GET', headers = {} } = {}) => router({ httpMethod: method, path, headers });
  return { get, reads, store };
}

test('the free folder opens without an account and without a cookie, for everybody the same', async () => {
  const { get } = lessonFiles();
  const main = await get('/lesson-files/a21-first/engine/main.js');
  assert.equal(main.statusCode, 200);
  assert.equal(Buffer.from(main.body, 'base64').toString(), 'the free first part');
  assert.equal(main.headers['Content-Encoding'], 'gzip');
  assert.match(main.headers['Cache-Control'], /^public/);
  assert.match(main.headers['X-Robots-Tag'], /noindex/);
  assert.equal(main.headers['Set-Cookie'], undefined);
  const piece = await get('/lesson-files/a21-first/__course_audio/a.m4a', { headers: { Range: 'bytes=2-4' } });
  assert.equal(piece.statusCode, 206);
  assert.equal(Buffer.from(piece.body, 'base64').toString(), '234');
  assert.equal(piece.headers['Netlify-CDN-Cache-Control'], 'no-store', 'a piece is never kept as the whole recording');
  assert.equal((await get('/lesson-files/a21-first/engine/main.js', { method: 'HEAD' })).body, '');
});

test('nothing of the paid course is in reach of the free folder, and the paid folder stays closed', async () => {
  const { get, reads } = lessonFiles();
  for (const [path, status, options] of [
    ['/lesson-files/a21/engine/main.js', 403], ['/lesson-files/a21/engine/paid.js', 403],
    ['/lesson-files/a21-first/engine/paid.js', 404], ['/lesson-files/a21-first/engine/../../a21/engine/paid.js', 404],
    ['/lesson-files/a21-first/session', 404], ['/lesson-files/a21-first/session', 405, { method: 'POST' }],
    ['/lesson-files/a21-first/engine/main.js', 405, { method: 'PUT' }], ['/lesson-files/a21-first', 404],
    ['/lesson-files/a21-first/constructor', 404], ['/lesson-files/a21-first/engine/constructor.js', 404],
  ]) assert.equal((await get(path, options)).statusCode, status, path);
  assert.ok(!reads.includes('paid'), 'no byte of a paid file was read');
  const closed = await get('/lesson-files/a21/engine/main.js');
  assert.match(closed.headers['Cache-Control'], /no-store/);
});

test('a changed or missing file is refused, never shown', async () => {
  const { get, store } = lessonFiles();
  store.free = Buffer.from('the free first pArt');
  assert.equal((await get('/lesson-files/a21-first/engine/main.js')).statusCode, 503);
});

test('six free parts, one for each course from A2.1: each with a package of its own', () => {
  assert.deepEqual(Object.keys(firstParts), LEVELS);
  assert.deepEqual(SELLABLE_LEVELS.filter((level) => !level.startsWith('a1.')), LEVELS);
  const code = read('netlify/functions/course-edition.mjs');
  const block = (name) => [...code.match(new RegExp(`const ${name} = Object\\.freeze\\(\\{([\\s\\S]*?)\\}\\)`))[1].matchAll(/'?([ab]\d\d)'?:\s*'([a-f0-9]{64})'/g)];
  const free = block('firstParts'); const paid = block('releases').map(([, , version]) => version);
  assert.deepEqual(free.map(([, slug]) => slug), LEVELS.map((level) => level.replace('.', '')));
  assert.equal(paid.length, 6);
  assert.equal(new Set([...free.map(([, , version]) => version), ...paid]).size, 12, 'no free folder points at a paid package');
  for (const level of LEVELS) {
    const part = firstPartOf(level);
    assert.equal(part.units, outlines[level].units, level);
    assert.equal(part.chapters, outlines[level].lessons.length, level);
    assert.ok(part.minutes >= 10 && part.minutes <= 20, level);
    assert.equal(typeof bookmark(runKey(level), place({ ...part.next })), 'string', `${level}: the course may save this step`);
  }
  for (const none of ['a1.1', 'a1.2', '', null, 'constructor', 'c1.1']) assert.equal(firstPartOf(none), null);
});

// ------------------------------------------------------------ the place
test('the device keeps the place and nothing else', (t) => {
  t.after(cleanUp); const phone = device();
  assert.equal(keepFirstPart('a2.1', runKey('a2.1'), place({ answers: ['private'], blocks: { a: 1 } })), true);
  for (const [key, value] of [['my-note', 'private'], ['voice', 'data:audio/x'], [runKey('a2.1'), 'no json']]) assert.equal(keepFirstPart('a2.1', key, value), false);
  assert.doesNotMatch([...phone.values()].join(), /private|audio/);
  assert.deepEqual(JSON.parse(readFirstPart('a2.1').places[runKey('a2.1')]), JSON.parse(place()));
  assert.equal(keepFirstPart('a1.1', runKey('a2.1'), place()), false, 'there is no free part of this kind for A1.1');
  phone.set(FIRST_PART_PREFIX + 'b1.1', '{"places":{"recent":"javascript:alert(1)","x":3},"done":"yes"}');
  assert.deepEqual(readFirstPart('b1.1'), { places: {}, done: false });
});

test('a buyer goes on where the free part ended, or where they stopped in it', (t) => {
  t.after(cleanUp);
  for (const level of LEVELS) {
    device();
    assert.deepEqual(carryFirstPart(level, {}), {}, 'nothing was done, nothing is taken over');
    keepFirstPart(level, runKey(level), place());
    const begun = carryFirstPart(level, {}, 5000);
    assert.deepEqual([JSON.parse(begun[runKey(level)]).stageKey, JSON.parse(begun[runKey(level)]).savedAt], ['pretest', 5000]);
    finishFirstPart(level);
    const after = carryFirstPart(level, {}, 5000); const run = JSON.parse(after[runKey(level)]); const { next } = firstPartOf(level);
    assert.deepEqual([run.stageKey, run.stageIndex, run.itemIndex, run.flow], [next.stageKey, next.stageIndex, 0, next.flow], level);
    assert.equal(after.recent, `/learn/${level.replace('.', '')}/01/a`);
    for (const [key, value] of Object.entries(after)) assert.equal(bookmark(key, value), value, 'the account accepts every value');
  }
});

test('an account that has a place of its own is never overwritten', (t) => {
  t.after(cleanUp); const phone = device();
  keepFirstPart('b2.1', runKey('b2.1'), place()); finishFirstPart('b2.1');
  assert.deepEqual(carryFirstPart('b2.1', { recent: '/learn/b21/04/a' }), {});
  assert.equal(phone.size, 0, 'and the old place leaves the device');
  finishFirstPart('b2.1'); clearFirstPart('b2.1');
  assert.deepEqual(readFirstPart('b2.1'), { places: {}, done: false });
});

// ------------------------------------------------------------ the pages
const words = (lang) => ({ default: () => ({ lang, say: (en, de, ar) => ({ de, ar })[lang] ?? en }) });
const Named = (name) => ({ default: Object.defineProperty(() => null, 'name', { value: name }) });

async function page({ level, user = null, owns = false, loading = false, lang = 'en' }) {
  const win = { ...globalThis.window, location: { search: '?level=' + level, hash: '', assign: (to) => { win.went = to; } } };
  const added = [];
  const live = await livePage('src/pages/FirstPartPage.jsx', {
    'react-router-dom': { Navigate: 'navigate' },
    '../contexts/AuthContext': { useAuth: () => ({ user, loading: false }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ loading, courseSeat: false, hasFullCourse: () => owns }) },
    '../lib/course/edition': { editionStore },
    '../lib/funnelTracking.js': { trackFirstPart() {} },
    '../hooks/useUiText.js': words(lang),
    '../components/SEO': { default: 'SEO' },
    '../components/course/FirstPartOver.jsx': Named('Over'),
    // The files are asked for and never arrive: the page stays at "opening", with the lesson's store in place.
    '../lib/course/lessonFiles.js': { loadResource: (type, path) => { added.push(path); return new Promise(() => {}); } },
  }, { globals: { window: win, queueMicrotask } });
  live.render(); for (let i = 0; i < 3; i += 1) await live.settle();
  return { live, win, added };
}

test('Arabic help in the preview starts only for a signed-in learner using Arabic', async t => {
  t.after(cleanUp);
  device();
  for (const lang of ['ar', 'en', 'de']) {
    for (const user of [null, { id: 'test' }]) {
      const { win } = await page({ level: 'b1.1', lang, user });
      assert.equal(win.__dmEdition.local.getItem('dm_ar_help'), lang === 'ar' && user ? '1' : '0');
    }
  }
});

test('both preview exits return to the Arabic course guide on the Arabic site', async t => {
  t.after(cleanUp);
  device();
  const { win, live } = await page({ level: 'a2.2', lang: 'ar' });
  assert.ok(live.nodes(n => n.type === 'a' && n.props.href === '/ar/courses/a2-2/').length);
  win.__dmEdition.leave();
  assert.equal(win.went, '/ar/courses/a2-2/');
});

test('a visitor without an account gets the lesson, an owner gets the course itself', async (t) => {
  t.after(cleanUp); device();
  const guest = await page({ level: 'b1.1' });
  assert.match(guest.live.text(), /First part, free · about 15 minutes/);
  assert.deepEqual(guest.added, ['/lesson-files/b11-first/engine/recordings.js', '/lesson-files/b11-first/engine/entry.css']);
  guest.win.__dmEdition.leave('/learn/b11/00/plan');
  assert.equal(guest.win.went, '/courses/b1-1/', 'a link to the plan leads to the page of the course');
  guest.win.__dmEdition.local.setItem(runKey('b1.1'), place());
  assert.ok(readFirstPart('b1.1').places[runKey('b1.1')]);
  const owner = await page({ level: 'b1.1', user: { id: 'u' }, owns: true });
  assert.equal(owner.live.nodes((n) => n.type === 'navigate')[0].props.to, '/course/edition?level=b1.1');
  assert.equal(owner.added.length, 0);
  const waiting = await page({ level: 'b1.1', user: { id: 'u' }, loading: true });
  assert.equal(waiting.added.length, 0, 'nothing opens before it is known whether the course is theirs');
  for (const none of ['a1.1', 'x']) {
    const missing = await page({ level: none });
    assert.match(missing.live.text(), /There is no free part here/);
    assert.equal(missing.added.length, 0);
  }
});

test('after the free part: how it goes on, the price of today, and the part can be done again', async (t) => {
  t.after(cleanUp);
  for (const lang of ['en', 'de', 'ar']) {
    const phone = device(); finishFirstPart('a2.1'); const shown = []; const win = { ...globalThis.window, scrollTo() {}, location: { assign: (to) => { win.went = to; } } };
    const live = await livePage('src/components/course/FirstPartOver.jsx', {
      '../../lib/funnelTracking.js': { trackPaywallShown: (...args) => shown.push(args) },
      './CourseBuyAction.jsx': Named('Buy'),
      '../CoursePrice.jsx': { default: ({ level, language }) => coursePriceLine(level, Date.parse('2026-12-25'), language) },
    }, { globals: { window: win }, props: { level: 'a2.1', part: firstPartOf('a2.1'), lang, say: words(lang).default().say } });
    live.render(); await live.settle();
    const text = live.text();
    assert.ok(text.includes({ en: 'with part 2 of this unit', de: 'mit Teil 2 dieser Einheit', ar: 'بالجزء الثاني' }[lang]), text);
    assert.ok(text.includes('22') && text.includes('55'), 'the size of the course and its price');
    assert.equal(JSON.stringify(shown), '[["a2.1",{"surface":"first_part_end"}]]');
    if (lang === 'ar') assert.deepEqual(leftInLatin(live.tree, arabicTranslator('/course/first')).filter((x) => !/^A2\.1$/.test(x)), []);
    live.nodes((n) => n.type === 'button')[0].props.onClick();
    assert.equal(win.went, firstPartHref('a2.1') + (lang === 'ar' ? '&ui=ar' : ''));
    assert.equal(phone.size, 0);
  }
});

test('the paid course takes the place over when it opens', async (t) => {
  t.after(cleanUp); device(); keepFirstPart('b1.2', runKey('b1.2'), place()); finishFirstPart('b1.2');
  const source = read('src/pages/EditionPage.jsx');
  assert.match(source, /const carried = level \? carryFirstPart\(level, saved\) : \{\};/);
  assert.match(source, /editionStore\(\{ \.\.\.saved, \.\.\.carried \}, changed\)/);
  assert.match(source, /player\.mount\(node\.current, carried\.recent \|\| saved\.recent\);\s*for \(const \[key, value\] of Object\.entries\(carried\)\) changed\(key, value\);/);
});

// ------------------------------------------------------------ the doors
test('every place that offers the free part asks the one list, so closing a part closes its doors', () => {
  for (const [file, uses] of [
    ['astro-site/src/components/concept/FreePart.astro', /part && <div data-buyer-only/],
    ['astro-site/src/components/concept/CourseStory.astro', /firstPartOf\(level\) && <div class="go-on"/],
    ['astro-site/src/pages/courses/index.astro', /r\.buyable && firstPartOf\(r\.level\) &&/],
    ['src/components/LockedContentOverlay.jsx', /firstPartOf\(level\) && <Button/],
    ['src/components/LevelTest/LevelTestResults.jsx', /firstPartOf\(station\.level\) \? firstPartHref/],
    ['src/pages/EditionPage.jsx', /!owned && firstPartOf\(level\) &&/],
    ['scripts/build-llms.mjs', /filter\(firstPartOf\)/],
  ]) assert.match(read(file), uses, file);
  const course = read('astro-site/src/pages/courses/[level].astro');
  // At the first price and in the closing box, on both kinds of course page; and beside every price on /pricing/.
  assert.equal(course.match(/<FreePart level=\{level\} /g).length, 4);
  assert.equal(read('astro-site/src/components/concept/Ladder.astro').match(/<FreePart level=\{level\} /g).length, 1);
  assert.match(read('astro-site/src/pages/pruefung/[slug].astro'), /\{firstPartOf\(course\.level\) && <a href=\{firstPartHref\(course\.level\)\}/);
  assert.match(read('src/App.jsx'), /<Route path="\/course\/first" element=\{<FirstPartPage \/>\} \/>/);
  // Somebody who owns the course is not asked to try it.
  assert.match(read('astro-site/src/components/CourseCheckout.astro'), /\[data-free-first=/);
  // The page is for people, not for search engines.
  assert.doesNotMatch(read('public/sitemap-spa.xml'), /course\/first/);
  assert.match(read('src/pages/FirstPartPage.jsx'), /path="\/course\/first" noindex/);
});

test('the privacy page names what stays on the device', () => {
  const text = read('astro-site/src/pages/privacy.astro');
  assert.match(text, /What stays on your own device/);
  for (const key of ['dm_letter_drafts', 'dm_first_part', 'dm_attribution', 'dm_xray_anon_id']) assert.ok(text.includes(key), key);
  assert.ok(FIRST_PART_PREFIX.startsWith('dm_first_part'));
});
