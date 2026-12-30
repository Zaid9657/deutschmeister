import { test } from 'node:test';
import assert from 'node:assert/strict';
import { livePage } from './helpers/liveHooks.mjs';
import { editionSkill, editionSkills, editionUnit, editionPracticeTarget, nativeAudioActive } from '../src/lib/course/editionSkills.js';
import { firstParts } from '../src/data/firstParts.js';
import { interfaceArabic } from '../src/lib/course/playerArabic.js';

test('the signed-in frame reads only the correct edition run, never a same-numbered unit from another course', () => {
  for (const [level, part] of Object.entries(firstParts)) {
    const route = '#/learn/' + level.replace('.', '') + '/01/a';
    const unit = editionUnit(level, route);
    assert.equal(unit.run, 'dm_lesson_run:dm-journey-v1-' + level + ':' + level + '-l01-ua');
    assert.deepEqual(editionUnit('', route), unit);
    assert.equal(editionUnit(level, '#/learn/a11/01/a'), null);
    const saved = JSON.stringify({ v: 1, savedAt: Date.now(), ...part.next, text: 'never display' });
    const progress = editionSkills({ recent: route, [unit.run]: saved, 'pilot-recap-a11-01': '1' });
    assert.deepEqual(Object.keys(progress), [unit.run]);
    assert.ok(['listen', 'rule', 'read'].includes(progress[unit.run]));
    assert.equal(progress[editionUnit(level, route.replace('/01/a','/01/b')).run], undefined);
  }
  for (const hash of ['#/learn/b21/00/plan', '#/learn/b21/01/checkpoint', '#/learn/b21/01/a/extra', '']) {
    assert.equal(editionUnit('', hash), null);
  }
});

test('an unknown or expired saved stage is not presented as progress', () => {
  for (const v of [null, 'null', '{', '{}', '{"v":1,"savedAt":1,"stageKey":"listen"}', '{"v":1,"savedAt":123,"stageKey":"recap"}']) {
    assert.equal(editionSkill(v), null);
  }
  for (const [stageKey, skill] of Object.entries({ scene:'listen', listenWhole:'listen', wortfeld:'words', read:'read', notice:'rule', fluency:'speak', writing:'write' })) {
    assert.equal(editionSkill(JSON.stringify({stageKey, v:1, savedAt:100}), 150), skill);
  }
});

test('a native tool receives focus without a simulated action, score, route or grade change', async () => {
  const calls = [];
  const target = { getClientRects: () => [1], focus: () => calls.push('focus'), scrollIntoView: () => calls.push('view') };
  for (const language of ['en','ar','de']) {
    const props = {
      unit: editionUnit('a2.1', '#/learn/a21/01/a'), scene:'a21', current:'listen', language,
      colors:{}, host: { current:{ querySelectorAll: () => [target] } },
    };
    const page = await livePage('src/components/course/EditionSkills.jsx', { 'src/components/course/EditionPractice.jsx': { default:'EditionPractice' } }, { props, deep:true });
    page.render();
    const menu = page.nodes(n => n.props?.['data-skill']);
    assert.equal(menu.length,6);
    assert.equal(menu.filter(n => n.props['aria-current']).length, 1);
    menu[0].props.onClick();
    assert.deepEqual(calls.splice(0), ['focus','view']);
    menu[5].props.onClick();
    page.render();
    assert.ok(page.nodes(n => n.type === 'EditionPractice' && n.props.kind === 'write').length);
    assert.equal(calls.length, 0);
  }
});

test('the public sample translates both speakers and labels the translation toggle accurately', () => {
  assert.equal(interfaceArabic('Show English'), 'أظهر الترجمة');
  assert.match(interfaceArabic('Good morning, this is Ana Chakiri. I would like to move my appointment.'), /آنا/);
});


test('only native pause and stop actions block practice audio or a second microphone', () => {
  for (const label of ['Pause', 'Pause the conversation', 'Stop', 'Stop recording', 'Stop and send your answer']) {
    assert.equal(nativeAudioActive(label), true);
    assert.equal(nativeAudioActive(interfaceArabic(label)), true);
  }
  for (const label of ['Aufnahme stoppen', 'Gespräch pausieren', 'Stopp']) assert.equal(nativeAudioActive(label), true);
  for (const label of ['Pause after each line to repeat it', 'Stop for today — continue here next time', 'Play', 'Start recording', null]) {
    assert.equal(nativeAudioActive(label), false);
  }
});

test('A1 chapter players show the six tools without borrowing a lettered run or awarding a step', async () => {
  for (const language of ['en', 'ar']) {
    for (const part of ['1', '2']) {
      const unit = editionPracticeTarget('', '#/learn/a1' + part + '/02/play?stage=7');
      assert.deepEqual(unit, { level:'a1.' + part, chapter:'02' });
      const page = await livePage('src/components/course/EditionSkills.jsx', {
        'src/components/course/EditionPractice.jsx': { default:'EditionPractice' },
      }, { props: { unit, language, scene:'office', current:null, colors:{}, host:{ current:null } }, deep:true });
      page.render();
      const tools = page.nodes(n => n.props?.['data-skill']);
      assert.deepEqual(tools.map(n => n.props['data-skill']), ['listen','words','read','rule','speak','write']);
      assert.ok(tools.every(n => !n.props['aria-current']));
    }
  }
  for (const bad of ['#/learn/a11/00/play', '#/learn/a11/13/play', '#/learn/a11/02/checkpoint', '#/learn/b11/02/play', '#/learn/a11/02/play/next']) {
    assert.equal(editionPracticeTarget('', bad), null);
  }
  assert.equal(editionPracticeTarget('b2.2', '#/learn/a11/02/play'), null);
  assert.deepEqual(editionPracticeTarget('', '#/learn/a21/03/a'), editionUnit('', '#/learn/a21/03/a'));
});

test('reading opens the visible lesson dialogue rather than focusing a line playback button', async () => {
  const line = (text, visible = true) => ({
    tagName:'P', getClientRects: () => visible ? [1] : [],
    get innerText() { assert.ok(visible, 'never read hidden text'); return text; },
  });
  const host = { current:{ querySelectorAll(selector) {
    if (selector === '.j-lines > li p[lang=de]') return [line('Guten Tag!'),line('', false),line('Hallo!')];
    if (selector === '.j-lines button') return [{ getClientRects:() => [1], focus:() => assert.fail('playback is not reading') }];
    return [];
  } } };
  for (const level of Object.keys(firstParts)) {
    for (const language of ['en','ar']) {
      const scene = level.replace('.', '');
      const props = { host, language, current:'listen', colors:{}, unit:editionUnit(level, '#/learn/'+scene+'/01/a'), scene };
      const page = await livePage('src/components/course/EditionSkills.jsx', {
        'src/components/course/EditionPractice.jsx': { default:'EditionPractice' },
      }, { props, deep:true });
      page.render();
      const button = kind => page.nodes(n => n.props?.['data-skill'] === kind)[0];
      button('read').props.onClick();
      page.render();
      assert.deepEqual([...page.nodes(n => n.type === 'EditionPractice')[0].props.dialogue], ['Guten Tag!', 'Hallo!']);
      assert.equal(button('read').props['aria-current'], 'step');
      page.nodes(n => n.type === 'dialog')[0].props.onClose();
      page.render();
      assert.equal(button('listen').props['aria-current'], 'step');
      button('write').props.onClick();
      page.render();
      assert.equal(page.nodes(n => n.type === 'EditionPractice')[0].props.kind, 'write');
    }
  }
});
