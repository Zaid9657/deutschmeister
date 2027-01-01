import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { introductionHit } from '../src/lib/lesson/pretest.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const nodes = el => Array.isArray(el) ? el.flatMap(nodes) : el?.props ? [el, ...nodes(el.props.children)] : [];

test('guided intro reserves room on short screens and labels the course return link visibly', () => {
  const source = read('src/components/lesson/IntroStage.jsx');
  assert.match(source, /quickStart \? 'max-h-\[23svh\] sm:max-h-\[32svh\]'/);
  assert.match(source, /min-h-11[\s\S]*quickStart \? '' : 'sr-only'[\s\S]*intro\.backToCourse/);
});

test('short-break recall can show the existing welcome without revealing the model', () => {
  const player = read('src/pages/lesson/LessonPlayerPage.jsx');
  assert.match(player, /const \[awayAt\][\s\S]*?resumed\.pretestRecall === true \|\| Date\.now\(\) - resumed\.savedAt/);
  assert.match(player, /awayAt === [^\n]*otter.back/);
});

async function resumedPretest(globals = {}, overrides = {}) {
  let cursor = 0;
  const slots = [], reports = [], effects = [];
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], next => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
    },
    useRef(initial) { return slots[cursor++] ??= { current: initial }; },
    useEffect(effect) { effects.push(effect); },
  };
  const { default: Pretest } = await loadJsxModule('src/components/lesson/PretestStage.jsx', {
    react, 'lucide-react': {}, '../ui/Card.jsx': {}, './StageShell.jsx': {},
    './DialogStage.jsx': {}, './PlayButton.jsx': {}, './UmlautKeys.jsx': {}, '../../utils/answerMatch.js': {},
    '../../lib/lesson/speech.js': { audioFor: () => null, speechAvailable: () => false },
    '../../lib/lesson/strings.js': { t: key => key, useLessonLang: () => ['en'] },
    '../../lib/lesson/scene.js': { nameFromIntroduction: () => '' },
    '../../lib/lesson/pretest.js': { introductionHit },
    '../../lib/funnelTracking.js': { trackFirstSentence: (_, hit) => reports.push(hit) },
  }, globals);
  const pretest = { model: 'Ich heiße Ana.', modelFirst: { openings: ['Ich heiße'] } };
  const component = Pretest({ stage: { pretest }, resumeRecall: true, ...overrides });
  const render = () => {
    cursor = 0;
    const shell = component.type(component.props);
    const all = nodes(shell);
    return {
      replay: all.find(el => el.props['data-replay-example'])?.props,
      audio: all.find(el => el.props.audioKey === 'pretest')?.props,
      field: all.find(el => el.type === 'textarea').props,
      label: all.find(el => el.type === 'label').props,
      keys: all.find(el => el.props.forId)?.props,
      feedback: all.find(el => el.props.role === 'status')?.props,
      retry: all.find(el => el.type === 'button' && el.props.children.includes('action.again')),
      ...shell.props,
    };
  };
  return { render, reports, effects };
}

test('only an empty supported answer shows the starter, never recall or a resumed draft', async () => {
  for (const language of ['ar', 'en']) {
    const globals = { window: { dmReviewLanguage: language } };
    const { render } = await resumedPretest(globals, { resumeRecall: false });
    const { field, label, primaryDisabled } = render();
    assert.equal(field.placeholder, 'Ich heiße …');
    assert.equal(field.value, '');
    assert.equal(field.autoComplete, 'off');
    assert.equal(field.autoFocus, undefined);
    assert.equal(primaryDisabled, true);
    assert.equal(label.htmlFor, field.id);
    assert.match(label.children.join(''), language === 'ar' ? /بالألمانية.*اسمك.*آنا/ : /German.*your name.*Ana/);
    field.onChange({ target: { value: 'Ich heiße Noor.' } });
    assert.equal(render().field.placeholder, undefined);
    assert.equal(render().label.children.join(''), label.children.join(''));
    render().onPrimary();
    render().onPrimary();
    for (const recall of [render, (await resumedPretest(globals)).render]) {
      assert.equal(recall().field.id, 'pretest-recall');
      assert.equal(recall().field.placeholder, undefined);
      assert.equal(recall().field.value, '');
      assert.equal(recall().audio, undefined);
      assert.doesNotMatch(recall().label.children.join(''), /Ana|آنا|Ich heiße/);
      recall().replay.onClick();
      assert.equal(recall().field.placeholder, undefined);
    }
  }
});

test('only the model-first task receives the compact layout, including recall', async () => {
  const { default: Shell } = await loadJsxModule('src/components/lesson/StageShell.jsx', {
    'lucide-react': {}, '../ui/Button.jsx': {}, './CommandHelp.jsx': {},
    '../../lib/lesson/strings.js': { useLessonLang: () => ['en'] },
  });
  const layout = stage => Shell({ stage, primaryLabel: 'Check' }).props['data-first-sentence'];
  assert.equal(layout({ kind: 'pretest', pretest: { modelFirst: {} } }), '');
  assert.equal(layout({ kind: 'pretest', pretest: {} }), undefined);
  assert.equal(layout({ kind: 'practice' }), undefined);
});

test('showing the example keeps the German keys and accessible feedback bound to recall', async () => {
  const { render } = await resumedPretest();
  render().replay.onClick();
  const { field, keys, feedback } = render();
  assert.equal(keys.forId, 'pretest-recall');
  assert.equal(keys.forId, field.id);
  assert.equal(field['aria-describedby'], feedback.id);
  keys.onChange('Ich heiß');
  assert.equal(render().field.value, 'Ich heiß');
  render().replay.onClick();
  assert.equal(render().field.value, 'Ich heiß');
});

test('a short viewport reserves space for the fixed nav, banner and keyboard without stealing focus', async () => {
  const events = new Map(), shifts = [];
  const listeners = {
    addEventListener: (key, fn) => events.set(key, fn),
    removeEventListener: key => events.delete(key),
  };
  const rect = values => ({ getBoundingClientRect: () => values });
  const space = new Map();
  const desk = {
    querySelector: key => key === '.desk-side' ? rect({ height: 64 }) : rect({ top: 680 }),
    style: { setProperty: (key, value) => space.set(key, value), removeProperty: key => space.delete(key) },
  };
  const section = { ...rect({ bottom: 740 }), closest: () => desk };
  const field = { ...listeners, ...rect({ top: 510 }), closest: () => section };
  const visualViewport = { ...listeners, height: 844, offsetTop: 0, scale: 1 };
  const { render, effects } = await resumedPretest({
    window: { visualViewport, matchMedia: query => ({ matches: !query.includes('max-height') }), scrollBy: ({ top }) => shifts.push(top) },
    document: { activeElement: field, documentElement: { clientHeight: 844 }, getElementById: () => rect({ top: 740 }) },
    requestAnimationFrame: fn => fn(), cancelAnimationFrame() {},
  });
  render().field.ref.current = field;
  const cleanup = effects.map(fn => fn());
  assert.deepEqual(shifts, [68]);
  // With the keyboard open the visible viewport can pan within the layout.
  visualViewport.height = 400;
  visualViewport.offsetTop = 90;
  events.get('resize')();
  assert.deepEqual(shifts, [68, 258]);
  assert.equal(space.get('--sentence-keyboard-h'), '444px');
  visualViewport.scale = 2;
  events.get('resize')();
  assert.equal(shifts.length, 2, 'respect pinch zoom');
  cleanup.forEach(fn => fn?.());
  assert.equal(events.size, 0);
  assert.equal(space.size, 0);
});

test('retry edits the same sentence and never counts a correction as an unaided answer', async () => {
  const { render, reports } = await resumedPretest();
  assert.equal(render().field.value, '');
  assert.equal(render().field.id, 'pretest-recall');
  render().field.onChange({ target: { value: 'Lina' } });
  render().onPrimary();
  assert.equal(render().primaryLabel, 'action.next');
  render().retry.props.onClick();
  assert.equal(render().field.value, 'Lina');
  assert.equal(render().field.disabled, false);
  render().field.onChange({ target: { value: 'Ich heiße Lina.' } });
  render().onPrimary();
  assert.equal(render().retry, undefined);
  assert.deepEqual(reports, [false]);
});

test('replaying the example keeps the recall draft and excludes assisted answers from first attempts', async () => {
  const { render, reports } = await resumedPretest();
  const draft = 'Ich heiße Lina.';
  assert.equal(render().audio, undefined);
  assert.equal(render().field.dir, 'ltr');
  render().field.onChange({ target: { value: draft } });
  render().replay.onClick();
  assert.equal(render().replay['aria-expanded'], true);
  assert.equal(render().audio.text, 'Ich heiße Ana.');
  assert.equal(render().field.value, draft);
  render().replay.onClick();
  assert.equal(render().audio, undefined);
  assert.equal(render().field.value, draft);
  render().onPrimary();
  assert.equal(render().primaryLabel, 'action.next');
  assert.equal(render().replay, undefined);
  assert.deepEqual(reports, []);
});

test('a guest can leave after a supported hit without a repeated model or an invented recall', async () => {
  const calls = [];
  const { render, reports } = await resumedPretest({}, { resumeRecall:false, onSupportedHit:(...args) => calls.push(args) });
  render().field.onChange({ target: { value: 'Lina' } });
  render().onPrimary();
  assert.equal(calls.length, 0);
  render().retry.props.onClick();
  render().field.onChange({ target: { value: 'Ich heiße Lina.' } });
  render().onPrimary();
  assert.deepEqual(calls, [[]]);
  assert.equal(render().field.id, 'pretest-supported');
  assert.equal(render().field.disabled, true);
  assert.deepEqual(reports, []);
  render().onPrimary();
  assert.equal(render().field.id, 'pretest-recall');
});
