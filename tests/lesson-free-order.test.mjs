import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { curriculumFor } from '../src/data/curricula/index.js';
import { buildLesson } from '../src/lib/lesson/buildLesson.js';
import { activitiesFor, canChoose, cleanTrail, finishActivity, initialTrail, leaveActivity, skillActivities } from '../src/lib/lesson/activityOrder.js';
import { stageItemCounts, packRun, unpackRun, resumeStageIndex } from '../src/lib/lesson/runState.js';
import { compactCursor, expandCursor } from '../src/lib/lesson/courseCursor.js';

for (const level of ['a1.1', 'a1.2']) {
  const curriculum = curriculumFor(level);
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/' + level.replace('.', '') + '.json', import.meta.url)));
  test(level + ': every lesson can finish in reverse order, including reviews, before the normal retry and assessment', () => {
    assert.equal(curriculum.lektionen.length, 12);
    for (const lektion of curriculum.lektionen) {
      const { stages } = buildLesson({ curriculum, lektion, pool, attempt:1, dueCards:[{cardKey:'review'}] });
      const activities = stages.filter(canChoose);
      for (const skill of Object.keys(skillActivities)) assert.ok(activitiesFor(stages, skill).length > 0, lektion.id + ' ' + skill);
      assert.deepEqual(stages.filter(s => !canChoose(s)).map(s => s.key), ['requeue','check','recap']);
      let trail = initialTrail(stages, null);
      assert.deepEqual(trail.completed, []);
      for (const [i, step] of [...activities].reverse().entries()) {
        const at = stages.indexOf(step);
        assert.equal(leaveActivity(trail, step, 0).completed.length, i, 'visiting is not finishing');
        const readAloud = Object.fromEntries((step.readAloud || []).map(line => [line.index, { selfConfirmed:true }]));
        const next = finishActivity(stages, at, trail, readAloud);
        trail = next.trail;
        assert.equal(trail.completed.length, i+1);
        assert.deepEqual(finishActivity(stages, at, trail, readAloud), next, 'a replay counts once');
        if (i+1 === activities.length) assert.equal(stages[next.target].key, 'requeue');
        else assert.equal(stages[next.target].key, 'warmup', 'keep returning to the first unfinished activity');
      }
    }
  });
  test(level + ': item positions survive switches and local and account resume without storing drafts', () => {
    const lektion = curriculum.lektionen[0];
    const { stages } = buildLesson({ curriculum, lektion, pool, attempt:1, dueCards:[] });
    const stageCounts = stageItemCounts(stages);
    const at = key => stages.findIndex(s => s.key === key);
    let trail = initialTrail(stages, null);
    trail = leaveActivity(trail, stages[at('practice')], 3);
    trail = leaveActivity(trail, stages[at('read')], 2);
    trail = finishActivity(stages, at('writing'), trail).trail;
    const run = packRun({ stageCounts, flow:lektion.flow, stageKey:'scene', stageIndex:at('scene'), itemIndex:2, trail });
    const account = expandCursor({ level, lektion_id:lektion.id, resume_cursor:compactCursor(run), resume_at:run.savedAt },
      { curriculum, lektion, pool, cardIndex:new Map() });
    for (const saved of [account, unpackRun(run)]) {
      assert.equal(resumeStageIndex(stages, saved), at('scene'));
      assert.equal(saved.itemIndex, 2);
      assert.deepEqual(initialTrail(stages, saved, stageCounts), { positions:{read:2, practice:3}, completed:['writing'] });
    }
    const legacy = packRun({ stageKey:'read', stageIndex:at('read'), stageCounts });
    assert.deepEqual(initialTrail(stages, legacy, stageCounts).completed, stages.slice(0,at('read')).map(s => s.key));
    assert.deepEqual(initialTrail(stages, run, { ...stageCounts, practice:0, writing:2 }), { positions:{read:2}, completed:[] });
  });
}

test('only known activities and valid integer positions are eligible for storage', () => {
  const trail = cleanTrail({ completed:['check', 'recap', 'practice', 'practice', 'private text'],
    positions:{ text:'draft', practice:1, scene:-1, read:1.2, writing:'private text', requeue:1, notice:1 } });
  assert.deepEqual(trail, { completed:['practice'], positions:{notice:1} });
});

test('the existing optional speaking skip never earns a completion or prevents a later attempt', () => {
  const stages = [{ key:'speaking', readAloud:[{index:2},{index:4}] }, { key:'writing' }, { key:'requeue' }];
  const skipped = finishActivity(stages, 0, cleanTrail(), {2:{selfConfirmed:true}});
  assert.equal(skipped.target, 1);
  assert.deepEqual(skipped.trail.completed, []);
  assert.equal(skipped.trail.speechSkipped, true);
  const done = finishActivity(stages, 1, skipped.trail);
  assert.equal(done.target, 2);
  assert.deepEqual(done.trail.completed, ['writing']);
  const retry = finishActivity(stages, 0, done.trail, {2:{selfConfirmed:true},4:{selfConfirmed:true}});
  assert.equal(retry.trail.speechSkipped, undefined);
  assert.deepEqual(retry.trail.completed, ['speaking','writing']);
});

test('desktop and compact skill buttons open the actual lesson stage in both interface languages', async () => {
  const { livePage } = await import('./helpers/liveHooks.mjs');
  const { sayIn } = await import('../src/lib/uiLanguage.js');
  for (const [level, language] of [['a1.1','en'], ['a1.2','ar']]) {
    const curriculum = curriculumFor(level);
    const lektion = curriculum.lektionen[0];
    const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/' + level.replace('.', '') + '.json', import.meta.url)));
    const { stages } = buildLesson({ curriculum, lektion, pool, attempt:1, dueCards:[] });
    const opened = [];
    const props = { curriculum, lektion, navigation:{ stages, completed:[], open:stage => opened.push(stage.key) } };
    const page = await livePage('src/components/lesson/StudentDesk.jsx', {
      'react-router-dom':{ Link:'Link' },
      '../../lib/lesson/lessonLang.js':{ useLessonLang:() => ['en'] },
      '../../lib/lesson/usePlayback.js':{ useMicrophoneOpen:() => false },
      '../../lib/lesson/speech.js':{ stopSound(){} },
      '../../lib/uiLanguage.js':{ sayIn, uiLanguage:() => language },
    }, { props });
    page.render();
    const buttons = () => page.nodes(node => node.type === 'button' && node.props['aria-label']);
    assert.equal(buttons().length, 6);
    for (const button of buttons()) button.props.onClick();
    assert.deepEqual(opened, ['scene','wortfeld','read','notice','fluency','writing']);
    props.stage = stages.find(s => s.key === 'scene');
    page.render();
    assert.equal(buttons()[0].props['aria-current'], 'step');
    for (const i of [0,2,5]) buttons()[i].props.onClick();
    assert.deepEqual(opened.slice(-3), ['dictation','read','writing']);
    props.stage = stages.find(s => s.key === 'writing');
    page.render();
    assert.equal(buttons()[5].props['aria-current'], 'step');
    assert.equal(page.nodes(n => n.props?.className === 'desk-task').length, 1);
    assert.deepEqual(props.navigation.completed, []);
    assert.equal(page.nodes(node => node.props.href === (language === 'ar' ? '/ar/library/' : '/library/')).length, 1);
    props.stage = stages.find(s => s.key === 'check');
    props.restricted = true;
    page.render();
    assert.equal(buttons().every(button => button.props.disabled), true);
    assert.equal(page.nodes(n => n.props?.className === 'desk-locked').length, 1);
    assert.equal(page.nodes(node => node.type === 'details').length, 0);
  }
});

test('a pause going from the first part to the third describes the actual next part', async () => {
  const { livePage } = await import('./helpers/liveHooks.mjs');
  const { t } = await import('../src/lib/lesson/strings.js');
  const page = await livePage('src/components/lesson/SessionBreak.jsx', {
    'react-router-dom': { Link:'Link' },
    '../../lib/lesson/strings.js': { t, useLessonLang:() => ['en'] },
  }, { props:{ done:1, next:3, total:3, level:'a1.1' } });
  page.render();
  const shell = page.nodes(n => n.type === 'StageShell')[0];
  assert.equal(shell.props.primaryLabel, t('session.continue','en',{ next:3 }));
  assert.equal(shell.props.lead, t('session.next.3','en'));
});
