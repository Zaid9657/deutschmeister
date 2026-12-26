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

async function resumedPretest() {
  let cursor = 0;
  const slots = [], reports = [];
  const react = {
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], next => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
    },
    useRef(initial) { return slots[cursor++] ??= { current: initial }; },
    useEffect() {},
  };
  const { default: Pretest } = await loadJsxModule('src/components/lesson/PretestStage.jsx', {
    react, 'lucide-react': {}, '../ui/Card.jsx': {}, './StageShell.jsx': {},
    './DialogStage.jsx': {}, './PlayButton.jsx': {}, './UmlautKeys.jsx': {}, '../../utils/answerMatch.js': {},
    '../../lib/lesson/speech.js': { audioFor: () => null, speechAvailable: () => false },
    '../../lib/lesson/strings.js': { t: key => key, useLessonLang: () => ['en'] },
    '../../lib/lesson/scene.js': { nameFromIntroduction: () => '' },
    '../../lib/lesson/pretest.js': { introductionHit },
    '../../lib/funnelTracking.js': { trackFirstSentence: (_, hit) => reports.push(hit) },
  });
  const pretest = { model: 'Ich heiße Ana.', modelFirst: { openings: ['Ich heiße'] } };
  const component = Pretest({ stage: { pretest }, resumeRecall: true });
  const render = () => {
    cursor = 0;
    const shell = component.type(component.props);
    const all = nodes(shell);
    return {
      replay: all.find(el => el.props['data-replay-example'])?.props,
      audio: all.find(el => el.props.audioKey === 'pretest')?.props,
      field: all.find(el => el.type === 'textarea').props,
      retry: all.find(el => el.type === 'button' && el.props.children.includes('action.again')),
      ...shell.props,
    };
  };
  return { render, reports };
}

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
