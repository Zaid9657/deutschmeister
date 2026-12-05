import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { curriculumFor } from '../src/data/curricula/index.js';
import { lessonPreview, practiceForLesson } from '../src/data/dashboardPractice.js';

for (const level of ['a1.1', 'a1.2']) {
  test(`dashboard gives each ${level} lesson its own skill and answerable practice`, () => {
    const { lektionen } = curriculumFor(level);
    const titles = new Set();
    const sentences = new Set();
    const positions = new Set();
    for (const { nr } of lektionen) {
      const preview = lessonPreview(level, nr);
      const task = practiceForLesson(level, nr);
      assert.equal(lessonPreview(level.toUpperCase(), nr), preview);
      assert.equal(practiceForLesson(level.toUpperCase(), nr), task);
      for (const field of [preview.title, preview.detail, task.prompt, task.sentence, task.hint, task.explanation]) {
        assert.ok(field.trim().length > 0);
      }
      titles.add(preview.title);
      sentences.add(task.sentence);
      assert.equal(task.choices.length, 2);
      assert.equal(new Set(task.choices).size, 2);
      assert.ok(task.choices.includes(task.answer));
      assert.ok(['de', 'en'].includes(task.choiceLang));
      positions.add(task.choices.indexOf(task.answer));
    }
    assert.equal(titles.size, lektionen.length);
    assert.equal(sentences.size, lektionen.length);
    assert.equal(positions.size, 2, 'vary the correct button');
    assert.equal(practiceForLesson(level, lektionen.length + 1), null);
  });
}

test('other levels and invalid lesson numbers do not display a beginner prompt', () => {
  for (const input of [['a2.1', 1], ['b1.2', 1], [null, 1], ['a1.1', 0], ['a1.2', 2.5], ['a1.2', undefined]]) {
    assert.equal(lessonPreview(...input), null);
    assert.equal(practiceForLesson(...input), null);
  }
});

test('retry gives a hint, success stays put, and only the first choice signals an attempt', async () => {
  let choice = null;
  const attempts = [];
  const { default: QuickPractice } = await loadJsxModule('src/components/dashboard/QuickPractice.jsx', {
    react: { useId: () => 'id', useState: () => [choice, (value) => { choice = value; }] },
    'lucide-react': { Check: 'check' },
    '../../data/dashboardPractice.js': { practiceForLesson },
    '../ui/Button.jsx': { default: 'button' },
  });
  const props = { level: 'a1.1', lessonNr: 1, review: true, onAttempt: (...args) => attempts.push(args) };
  const question = QuickPractice(props);
  assert.equal(QuickPractice({ ...props, level: 'b2.1' }), null);
  assert.notEqual(QuickPractice({ ...props, lessonNr: 2 }).props.key, question.props.key);
  const { answer, choices, hint, explanation } = question.props.practice;
  const nodes = (el) => el?.props ? [el, ...el.props.children.flat().flatMap(nodes)] : [];
  const render = () => nodes(question.type(question.props));
  const click = (word) => render().find((el) => el.type === 'button' && el.props.children.includes(word)).props.onClick();
  const status = () => JSON.stringify(render().find((el) => el.props.role === 'status'));
  click(choices.find((word) => word !== answer));
  assert.ok(status().includes(hint));
  click(answer);
  assert.ok(status().includes(explanation));
  click(choices.find((word) => word !== answer));
  assert.equal(choice, answer);
  assert.deepEqual(attempts, [[]]);
});
