// The main button is never under the open cookie bar (first-session finding 1, design finding 8, 26 December 2026):
// on a phone the bar covered „Check" and „Continue" on almost every screen of the free lesson. One rule repairs it: the
// row that holds a screen's main button carries .dm-action-row and stands above the bar, whose height
// public/consent.js already publishes. This suite fails when a lesson screen gets a main button outside such a row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAst, transformWithEsbuild } from 'vite';
import { loadJsxModule } from './helpers/renderJsx.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = read('src/index.css').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (selector) => {
  const at = css.indexOf(`${selector} {`);
  assert.ok(at >= 0, `${selector} has no rule`);
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at)).replace(/\s+/g, ' ').trim();
};

/** Every shared <Button> of a component file: its variant as written and whether a row or sheet of the rule holds it. */
async function buttons(path) {
  const { code } = await transformWithEsbuild(read(path), path, { loader: 'jsx', jsx: 'transform', jsxFactory: 'h', jsxFragment: 'Fragment', format: 'esm', target: 'es2022' });
  const found = [];
  const visit = (node, inRow) => {
    if (Array.isArray(node)) { node.forEach((n) => visit(n, inRow)); return; }
    if (!node || typeof node !== 'object') return;
    if (node.type === 'CallExpression' && node.callee.name === 'h') {
      const [type, props, ...children] = node.arguments;
      const prop = (name) => { const p = (props?.properties || []).find((x) => (x.key?.name ?? x.key?.value) === name); return p ? code.slice(p.value.start, p.value.end) : ''; };
      if (type.name === 'Button') found.push({ variant: prop('variant'), inRow, text: code.slice(node.start, node.end).replace(/\s+/g, ' ') });
      visit(props, inRow);
      visit(children, inRow || /\bdm-action-(row|sheet)\b/.test(prop('className')));
      return;
    }
    for (const [key, value] of Object.entries(node)) if (key !== 'type' && typeof value === 'object') visit(value, inRow);
  };
  visit(parseAst(code), false);
  return found;
}
const isMain = (b) => !/^"(secondary|ghost)"$/.test(b.variant);

// Every screen of the lesson player that answers, checks or goes on.
const SCREENS = ['CheckedChoice', 'DictationItem', 'FeedbackSheet', 'GradedWriting', 'ListenSelectItem', 'MatchItem', 'PracticeItem', 'SceneStage', 'StageShell', 'WordOrderItem'];

test('while the bar is open the row with the main button stays on screen, directly above it', () => {
  const consent = read('public/consent.js');
  assert.match(consent, /setProperty\('--dm-consent-h'/, 'the bar publishes its height');
  assert.match(consent, /toggle\('dm-cookie-open', open\)/, 'and says that it is open');
  const row = rule('html.dm-cookie-open .dm-action-row');
  assert.match(row, /position: sticky;/);
  assert.match(row, /bottom: var\(--dm-consent-h, 0px\);/);
  assert.match(row, /background: /, 'the text passes behind the row, not through it');
  assert.match(css, /\nhtml \{ scroll-padding-bottom: calc\(var\(--dm-consent-h, 0px\) \+ 1rem\); \}/, 'keyboard focus stops above the bar');
  assert.match(css, /html\.dm-cookie-open \[data-course-player\] :is\([^)]*\.j-foot[^)]*\) \{\s*bottom: var\(--dm-consent-h, 0px\);/, 'the first part of A2.1 to B2.2 too');
  for (const [, selector] of css.matchAll(/([^{}]*\bdm-action-(?:row|sheet)\b[^{}]*)\{/g)) {
    assert.match(selector.trim(), /^html\.dm-cookie-open /, 'without the bar the rows stay where they are');
  }
});

test('every main button of a lesson screen stands in such a row', async () => {
  for (const name of SCREENS) {
    const main = (await buttons(`src/components/lesson/${name}.jsx`)).filter(isMain);
    assert.ok(main.length, `${name}: the reader found its main button`);
    for (const b of main) assert.ok(b.inRow, `${name}: this main button can lie under the cookie bar: ${b.text.slice(0, 160)}`);
  }
});

test('a stage has one row above the bar: the frame gives its own up while its main button cannot be pressed', async () => {
  const { default: StageShell } = await loadJsxModule('src/components/lesson/StageShell.jsx', {
    'lucide-react': { ArrowLeft: 'ArrowLeft' }, '../ui/Button.jsx': { default: 'Button' }, './CommandHelp.jsx': { default: 'CommandHelp' },
    '../../lib/lesson/strings.js': { t: (key) => key, useLessonLang: () => ['en'], partEyebrow: (_p, name) => name },
  });
  const footer = (props) => {
    const find = (n) => (Array.isArray(n) ? n.map(find).find(Boolean) : n?.type === 'footer' ? n : n?.props ? find(n.props.children) : null);
    return find(StageShell({ onBack() {}, ...props })).props.className.split(' ').includes('dm-action-row');
  };
  assert.equal(footer({ onPrimary() {} }), true);
  assert.equal(footer({ onPrimary() {}, primaryDisabled: true }), false, 'a row with a dead button would lie over the answer');
  assert.equal(footer({}), false, 'so would a row with nothing but Back');
});

test('the feedback sheet, the podcast player and the reading question open above the bar', () => {
  assert.match(read('src/components/lesson/FeedbackSheet.jsx'), /dm-action-sheet fixed inset-x-0 bottom-\[var\(--dm-consent-h,0px\)\]/);
  assert.match(read('src/components/level/PodcastsTab.jsx'), /fixed inset-x-0 top-0 bottom-\[var\(--dm-consent-h,0px\)\]/);
  // The question comes below its text; on a small phone „Continue" seemed to do nothing, for the question began under the bar.
  assert.match(read('src/components/lesson/ReadStage.jsx'), /<CheckedChoice hintFirst startsHere /);
  assert.match(read('src/pages/lesson/LessonPlayerPage.jsx'), /if \(below\) below\.scrollIntoView\(\{ block: 'nearest' \}\)/);
});
