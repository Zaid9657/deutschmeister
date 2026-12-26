import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { arabicTranslator } from './helpers/arabicUi.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import { dashboardPath } from '../src/lib/dashboardPath.js';
import { lessonPreview } from '../src/data/dashboardPractice.js';
import { lessonPreviewDe } from '../src/data/dashboardPracticeDe.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const file = 'src/pages/DashboardPage.jsx';
async function render(lang, overrides = {}) {
  const imports = Object.fromEntries([...read(file).matchAll(/ from '([^']+)'/g)].map(([, name]) => [name, {}]));
  const { StudentProgress } = await loadJsxModule(file, {
    ...imports,
    '../hooks/useUiText.js': { default: () => ({ say: sayIn(lang) }) },
    '../data/dashboardPractice.js': { lessonPreview },
    '../data/dashboardPracticeDe.js': { lessonPreviewDe },
    'react-router-dom': { Link: 'Link' },
  });
  const level = 'a1.1';
  const path = dashboardPath(level, new Set(['a1.1-l01']), true);
  const tree = StudentProgress({ level, stats: { activitiesToday: 7 }, goal: 5, path, showReview: true, de: lang === 'de', ...overrides });
  function nodes(node) {
    if (Array.isArray(node)) return node.flatMap(nodes);
    return node?.props ? [node, ...nodes(node.props.children)] : [];
  }
  return nodes(tree);
}

test('the dashboard counts lessons, caps the goal meter and reopens the completed lesson', async () => {
  for (const [lang, title] of [['ar', 'الدروس المكتملة'], ['en', 'Lessons completed'], ['de', 'Abgeschlossene Lektionen']]) {
    const result = await render(lang);
    const [course, today] = result.filter(x => x.props.role === 'progressbar').map(x => x.props);
    const label = course['aria-label'];
    assert.equal(lang === 'ar' ? arabicTranslator()(label) : label, title);
    assert.equal(course['aria-valuenow'], 1);
    assert.equal(course['aria-valuemax'], 12);
    assert.equal(today['aria-valuenow'], 5);
    assert.equal(result.find(x => x.type === 'Link').props.to, '/course/a1.1/l/1');
  }
});

test('unknown progress, missing history and unpaid lessons never become invented progress or review links', async () => {
  assert.equal((await render('en', { path: null })).length, 0);
  const path = dashboardPath('a1.1', new Set(['a1.1-l02']), false);
  const result = await render('en', { path, stats: { incomplete: true, activitiesToday: 0 } });
  assert.equal(result.filter(x => x.props.role === 'progressbar').length, 1);
  assert.ok(!result.some(x => x.type === 'Link'));
});

test('A1.1 orientation respects resume and the existing exam plan, with Arabic copy', () => {
  const page = read('src/pages/CurriculumHomePage.jsx');
  assert.match(page, /firstScene = level === 'a1.1' && current\?\.kind === 'lektion' && current.nr === 1 && !resumeCurrent/);
  assert.match(page, /user && level === 'a1.1' && !profile\?\.exam_date \? \(\s*<details className/);
  const translations = JSON.parse(read('translations/student-journey.json'));
  for (const [en, ar] of Object.entries(translations)) {
    assert.ok(page.includes(en) || read(file).includes(en));
    assert.match(ar, /\p{Script=Arabic}/u);
  }
});
