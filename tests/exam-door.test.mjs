// The payment box on an exam route names what the visitor chose and offers what opens it.
// Before: "/start-deutsch-1-kurs" showed "A1.2 course, €50.00, Buy A1.2" and nothing about the exam.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, words } from './helpers/screenText.mjs';
import { examDoor, packForExam, PLAN_DAYS } from '../src/lib/examDoor.js';
import * as doorCopy from '../src/lib/examDoorCopy.js';
import * as previewData from '../src/lib/skillPreview.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { PROGRAM as START_DEUTSCH } from '../src/data/programs/startDeutsch1.js';
import { PROGRAM as GOETHE_A2 } from '../src/data/programs/goetheA2Kurs.js';
import * as pricing from '../src/data/pricing.js';
import * as firstParts from '../src/data/firstParts.js';
import * as freeTier from '../src/config/freeTier.js';
import { curriculumFor } from '../src/data/curricula/index.js';
import { ownsExamProgramme, isProductOnSale, OFFER_PRODUCTS, courseForLevel, eur, deEur } from '../src/data/pricing.js';
import { productBuyDestination } from '../src/lib/course/buyDestination.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const PACK = OFFER_PRODUCTS.a1_exam_pack;
const daysOf = (program) => program.weeks.flatMap((week) => week.days).length;

test('the number of days the box names is the length of the plan behind it', () => {
  assert.equal(PLAN_DAYS.goethe_a1, daysOf(START_DEUTSCH));
  assert.equal(PLAN_DAYS.goethe_a2, daysOf(GOETHE_A2));
});

test('the address says what was chosen: plan, practice test or final test', () => {
  const plan = examDoor('/start-deutsch-1-kurs');
  assert.equal(plan.kind, 'plan');
  assert.equal(plan.exam, EXAM_TRACKS.find((t) => t.key === 'goethe_a1').nameDe);
  assert.equal(plan.examPage, '/pruefung/start-deutsch-1/');
  assert.equal(examDoor('/goethe-a2-kurs/').kind, 'plan');
  for (const track of EXAM_TRACKS.filter((t) => t.hasMock)) {
    const door = examDoor(`/modelltest/${track.slug}`);
    assert.equal(door.kind, 'mock', track.slug);
    assert.equal(door.exam, track.nameDe);
  }
  assert.deepEqual(examDoor('/modelltest/abschlusstest-a1-2'), { kind: 'courseTest', level: 'a1.2' });
  for (const path of ['/course/a1.2/l/3', '/level/b1.1', '/modelltest', '/modelltest/no-such-exam', '', null]) assert.equal(examDoor(path), null, String(path));
});

test('the exam pack is offered only where it really opens the page, and only while it is on sale', () => {
  assert.ok(isProductOnSale(PACK.key));
  for (const track of EXAM_TRACKS) {
    const pack = packForExam(track.slug);
    assert.equal(Boolean(pack), PACK.exams.includes(track.slug), track.slug);
    if (pack) assert.ok(ownsExamProgramme([{ product_key: pack.key, status: 'active' }], track.slug), 'the pack does not open what the box says it opens');
  }
});

test('every sentence of the box exists in three languages, with derived figures', () => {
  const door = examDoor('/start-deutsch-1-kurs');
  const seen = new Set();
  for (const lang of ['en', 'de', 'ar']) {
    const copy = doorCopy.packCopy(door, lang);
    const all = [doorCopy.doorTitle(door, lang), doorCopy.doorLead(door, 'a1.2', lang), ...Object.values(copy), doorCopy.courseContentsLine('a1.2', curriculumFor('a1.2'), lang)];
    assert.ok(all.every((line) => typeof line === 'string' && line.length > 0));
    if (lang === 'ar') for (const line of all) assert.match(line, /[\u0600-\u06ff]/, line);
    assert.ok(copy.contents.includes(String(PLAN_DAYS.goethe_a1)) && copy.contents.includes(String(PACK.proDays)), lang);
    assert.ok(copy.price.includes(lang === 'de' ? deEur(PACK.price) : eur(PACK.price)), lang);
    seen.add(doorCopy.doorTitle(door, lang));
  }
  assert.equal(seen.size, 3);
  assert.doesNotMatch(read('src/lib/examDoorCopy.js'), /€|\d\d EUR|guarantee|garantier|you will pass|Sie bestehen/i, 'no typed price and no promised result');
});

const previewModule = await loadJsxModule('src/components/SkillPreview.jsx', {
  'react-router-dom': { Link: 'Link' }, 'lucide-react': { Lock: 'Lock' }, './ui/Button': { default: 'Button' }, './ui/Card.jsx': { default: 'Card' },
});

async function lock(path, level, { lang = 'en', user = null } = {}) {
  const { default: Lock } = await loadJsxModule('src/components/LockedContentOverlay.jsx', {
    react: { useEffect: () => {} },
    'react-router-dom': { Link: 'Link', useLocation: () => ({ pathname: path }) },
    'react-i18next': { useTranslation: () => ({ i18n: { language: lang === 'de' ? 'de' : 'en' } }) },
    '../contexts/AuthContext': { useAuth: () => ({ user }) },
    '../data/pricing.js': pricing, '../data/firstParts.js': firstParts, '../lib/funnelTracking': { trackPaywallShown: () => {} },
    '../config/freeTier.js': freeTier, '../data/curricula/index.js': { curriculumFor },
    '../lib/courseFlow.js': { courseHome: (l) => `/course/${l}` },
    '../lib/examDoor.js': { examDoor }, '../lib/examDoorCopy.js': doorCopy,
    '../data/navigation.js': { SUPPORT_LINK: { href: '/support', labelEn: 'Contact support', labelDe: 'Support kontaktieren' } },
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    './course/KeepProgressLink.jsx': { default: 'KeepProgressLink' }, './course/LessonGoals.jsx': { default: 'LessonGoals' },
    './course/CourseBuyAction.jsx': { default: 'CourseBuyAction' }, './course/ExamPackAction.jsx': { default: 'ExamPackAction' },
    './SkillPreview.jsx': previewModule, '../lib/skillPreview.js': previewData,
    './CoursePrice.jsx': { default: 'CoursePrice' }, './ui/Button': { default: 'Button' }, './ui/Card.jsx': { default: 'Card' },
  });
  return Lock({ level });
}

test('the Start Deutsch 1 plan: names the exam, the pack first, the course second, and two ways back', async () => {
  for (const lang of ['en', 'de', 'ar']) {
    const tree = await lock('/start-deutsch-1-kurs', 'a1.2', { lang });
    const all = elements(tree);
    assert.ok(words(all.find((e) => e.type === 'h1')).includes('Start Deutsch 1'), lang);
    assert.deepEqual(all.map((e) => e.props['data-lock-offer']).filter(Boolean), [PACK.key, courseForLevel('a1.2').key]);
    const order = all.map((e) => e.type);
    assert.ok(order.indexOf('ExamPackAction') < order.indexOf('CourseBuyAction'));
    assert.equal(all.filter((e) => e.props['data-price-tax-note'] !== undefined).length, 1, 'the tax note once for both prices');
    const hrefs = all.filter((e) => e.type === 'a').map((e) => e.props.href);
    assert.deepEqual(hrefs, [examDoor('/start-deutsch-1-kurs').examPage, examDoor('/start-deutsch-1-kurs').guide]);
  }
});

test('an exam without a pack names the test and offers its course; a course lock stays as it was', async () => {
  const mock = await lock('/modelltest/goethe-b1', 'b1.2', { lang: 'de' });
  assert.match(words(mock), /Übungstest: .*Goethe/);
  assert.ok(!elements(mock).some((e) => e.type === 'ExamPackAction'));
  assert.equal(elements(mock).filter((e) => e.type === 'CourseBuyAction').length, 1);
  const course = await lock('/course/a1.1/l/2', 'a1.1');
  assert.match(words(course), /^A1\.1 course/);
  assert.match(words(course), /Lesson 1 stays free to revisit/);
  assert.ok(elements(course).some((e) => e.props.to === '/course/a1.1'));
  // The course lock names the lesson somebody chose and offers the free account to keep what is done (2026-12-26).
  assert.deepEqual(elements(course).filter((e) => e.type === 'LessonGoals').map((e) => [e.props.level, e.props.nr]), [['a1.1', '2']]);
  assert.deepEqual(elements(course).filter((e) => e.type === 'KeepProgressLink').map((e) => e.props.door), ['lock']);
  assert.ok(!elements(mock).some((e) => ['LessonGoals', 'KeepProgressLink'].includes(e.type)), 'an exam lock has neither');
});

test('an address that names no exam and no course still has a way on', async () => {
  const tree = await lock('/modelltest/no-such-exam', undefined);
  assert.match(words(tree), /This page is not open/);
  assert.ok(elements(tree).some((e) => e.type === 'a' && e.props.href === '/pruefung/'));
});

test('the pack button never opens a dead checkout', () => {
  const location = { pathname: '/start-deutsch-1-kurs' };
  assert.deepEqual(productBuyDestination({ product: PACK, variantId: undefined, user: null, location }), { href: `/courses/${PACK.slug}/` });
  assert.equal(productBuyDestination({ product: PACK, variantId: 'x', user: { id: 1 }, location }).to, `/subscription?buy=${PACK.key}`);
  const guest = productBuyDestination({ product: PACK, variantId: 'x', user: null, location });
  assert.match(guest.href, /^\/signup\?ref=level-lock&utm_medium=onsite&utm_content=/);
  assert.equal(typeof guest.onClick, 'function');
});

test('somebody signed in without access meets the same box, not the subscription page', () => {
  const guard = read('src/components/ExamSubscriptionGuard.jsx');
  assert.match(guard, /LockedContentOverlay/);
  assert.doesNotMatch(guard, /to="\/subscription"|Navigate to=\{?["']\/subscription/);
});

test('locked skill pages show public topics, a course and a way back, with no exercise links', async () => {
  for (const skill of ['reading', 'listening']) {
    const arabic = JSON.parse(read(`translations/${skill}.json`));
    for (const level of ['a1.2', 'a2.1', 'a2.2', 'b1.1', 'b1.2', 'b2.1', 'b2.2']) {
      const path = `/${skill}/${level}`;
      const preview = previewData.skillPreview(path, level);
      assert.deepEqual(previewData.skillPreview(`${path}/1`, level), preview);
      assert.ok(preview.titles.length > 0);
      for (const lang of ['en', 'ar']) {
        const tree = await lock(path, level, { lang });
        const all = elements(tree);
        assert.equal(all.filter(e => e.type === 'h1').length, 1);
        assert.ok(words(tree).includes(skill === 'reading' ? (lang === 'ar' ? 'القراءة' : 'Reading') : (lang === 'ar' ? 'الاستماع' : 'Listening')));
        assert.equal(all.filter(e => e.type === 'Lock').length, preview.titles.length);
        assert.ok(!all.some(e => ['audio', 'video', 'source'].includes(e.type)));
        for (const row of all.filter(e => e.type === 'li')) {
          assert.ok(!elements(row).some(e => e.props.href || e.props.to || e.props.onClick), 'titles cannot open a paid lesson');
        }
        assert.deepEqual(all.filter(e => e.props.href && e.props.href.startsWith('/courses/')).map(e => e.props.href), [`/courses/${level.replace('.', '-')}/`]);
        assert.deepEqual(all.filter(e => e.type === 'Link').map(e => e.props.to), [`/${skill}`]);
        assert.equal(all.filter(e => e.type === 'CourseBuyAction').length, 1);
        assert.ok(all.some(e => e.props.to === '/login' && e.props.state.from.pathname === path));
        for (const title of preview.titles) {
          assert.ok(words(tree).includes(title), title);
          assert.match(arabic[title], /[\u0600-\u06ff]/, title);
        }
      }
    }
  }
  const signedIn = elements(await lock('/reading/b2.1/2', 'b2.1', { user: { id: 'fixture' } }));
  assert.ok(signedIn.some(e => e.props['data-skill-preview'] === 'reading'));
  assert.ok(!signedIn.some(e => e.props.to === '/login'));
  assert.equal(previewData.skillPreview('/reading/b2.1', 'b1.2'), null);
  assert.equal(previewData.skillPreview('/course/b2.1', 'b2.1'), null);
});
