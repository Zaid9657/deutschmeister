import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRICULA } from '../src/data/curricula/index.js';
import * as strings from '../src/lib/lesson/strings.js';
import * as metadata from '../src/data/curricula/meta.js';
import { loadJsxModule } from './helpers/renderJsx.mjs';

test('the next step precedes the purchase panel and the current saved lesson has one resume action', () => {
  const home = readFileSync(new URL('../src/pages/CurriculumHomePage.jsx', import.meta.url), 'utf8');
  assert.match(home, /const resumeCurrent = loaded && current && unfinished\?\.id === current\.id;/);
  assert.match(home, /<Button to=\{hrefFor\(level, current\)\}[\s\S]*?resumeCurrent \? say\('Resume', 'Fortsetzen', 'تابع الدرس'\)[\s\S]*?data-lektion-gate/);
  assert.match(home, /loaded && unfinished && !resumeCurrent && !done\.has\(unfinished\.id\)/);
});

const flatten = (node) => Array.isArray(node) ? node.flatMap(flatten)
  : node?.props ? [node, ...flatten(node.props.children)] : [];

test('guided lesson Start precedes the map and cast but remains disabled while loading', async () => {
  const shared = {
    'lucide-react': {},
    '../../lib/lesson/strings.js': { ...strings, useLessonLang: () => ['en'] },
  };
  const { default: Intro } = await loadJsxModule('src/components/lesson/IntroStage.jsx', {
    ...shared,
    'react-router-dom': { Link: 'Link' },
    './StageShell.jsx': { default: 'StageShell' },
    '../illustrations/OtterSays.jsx': {}, '../illustrations/CharacterAvatar.jsx': {},
    '../illustrations/SituationScene.jsx': {}, '../../data/curricula/meta.js': metadata,
    '../../lib/courseFlow.js': { courseHome: (level) => '/course/' + level },
  });
  const { default: Shell } = await loadJsxModule('src/components/lesson/StageShell.jsx', {
    ...shared, '../ui/Button.jsx': { default: 'Button' }, './CommandHelp.jsx': {},
  });
  for (const curriculum of [CURRICULA['a1.1'], CURRICULA['a1.2']]) {
    const lektion = curriculum.lektionen[0];
    const onStart = () => {};
    for (const ready of [false, true]) {
      const intro = Intro({ curriculum, lektion, ready, onStart });
      const shell = flatten(intro).find((el) => el.type === 'StageShell');
      const nodes = flatten(Shell(shell.props));
      const buttons = nodes.filter((el) => el.type === 'Button');
      assert.equal(buttons.length, 1);
      const button = buttons[0];
      assert.equal(button.props.disabled, !ready);
      assert.equal(button.props.onClick, onStart);
      for (const id of ['dm-intro-map', 'dm-intro-cast']) {
        assert.ok(nodes.findIndex((el) => el.props.id === id) > nodes.indexOf(button), curriculum.code + ' ' + id);
      }
    }
  }
});
