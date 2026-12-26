import test from 'node:test';
import assert from 'node:assert/strict';
import { interfaceArabic as ar } from '../src/lib/course/playerArabic.js';

test('lesson labels preserve position, unit identifiers and spaces', () => {
  assert.equal(ar(' A2.1  / Unit 01A '), ' A2.1 · الوحدة 01A ');
  assert.equal(ar('Activity 3 / 12'), 'النشاط 3 من 12');
  assert.equal(ar('Part 1 of 3 · '), 'الجزء 1 من 3 · ');
  assert.equal(ar('Lesson 02'), 'الدرس 02');
  assert.equal(ar('About 42 minutes · 3 sessions'), 'نحو 42 دقيقة · 3 جلسات');
});
test('German learning material and unrecognised content stay intact', () => {
  for (const s of ['Wie heißen Sie?', 'A1.1', 'constructor', '  ', 'Hallo, ich bin …', 'Sam', '01:42', 'I study at home.']) assert.equal(ar(s),s);
});
test('navigation, speaking, and recap controls are Arabic', () => {
  for (const s of ['Listen','Words','Rule','Practise','Speak','Recap','Show answer','Continue','Activity position','Turn card','Start unit','Lesson checks submitted','Check submitted','Chapter 1']) assert.match(ar(s),/\p{Script=Arabic}/u,s);
});

test('an Arabic document does not exclude its English player, and cleanup restores the latest label', async t => {
  const { localizePlayer } = await import('../src/lib/course/playerArabic.js');
  let notify;
  const before = globalThis.MutationObserver;
  t.after(() => { if (before) globalThis.MutationObserver = before; else delete globalThis.MutationObserver; });
  globalThis.MutationObserver = class {
    constructor(fn) { notify = fn; }
    observe() {}
    disconnect() {}
  };
  const html = {};
  const root = { nodeType:1, dataset:{}, closest:()=>html, matches:()=>false,
    contains:n=>n!==html, getAttribute:()=>null, childNodes:[] };
  const text = {nodeType:3, data:'Listen', parentElement:root};
  const de = {...root,closest:()=>de};
  const protectedWord = {nodeType:3, data:'Start', parentElement:de};
  de.childNodes=[protectedWord];
  root.childNodes=[text,de];
  const undo = localizePlayer(root);
  assert.equal(text.data,'استمع');
  assert.equal(protectedWord.data,'Start');
  text.data='Speak';
  notify([{type:'characterData',target:text}]);
  assert.equal(text.data,'تحدّث');
  undo();
  assert.equal(text.data,'Speak');
  assert.equal(root.dataset.reading,undefined);
});

test('the combined edition follows all eight level hashes and the dedicated edition retains its level', async () => {
  const { anaScene } = await import('../src/lib/course/anaScene.js');
  for (const code of ['a11','a12','a21','a22','b11','b12','b21','b22']) {
    assert.equal(anaScene('', '#/learn/' + code + '/00/plan'),code);
  }
  assert.equal(anaScene('', '#/learn/a11/02/play?stage=7'),'office');
  assert.equal(anaScene('b2.2', '#/learn/a11/02/play'),'b22');
});

test('labels remain after the optional Arabic help is switched off', async t => {
  const { localizePlayer } = await import('../src/lib/course/playerArabic.js');
  const before = globalThis.MutationObserver;
  t.after(() => { if (before) globalThis.MutationObserver = before; else delete globalThis.MutationObserver; });
  let notify;
  globalThis.MutationObserver = class {
    constructor(fn) { notify = fn; }
    observe() {}
    disconnect() {}
  };
  const help = {textContent:'الساعة', toggleAttribute:(_,v)=>{help.hidden=v;}};
  const summary = {nodeType:1, dataset:{}, closest:()=>null, contains:()=>true, matches:s=>s==='summary',
    getAttribute:()=>null, querySelector:()=>help, childNodes:[]};
  const label = {nodeType:3, data:'Clock time', parentElement:summary};
  summary.childNodes=[label];
  const undo = localizePlayer(summary);
  assert.equal(help.hidden,true);
  summary.querySelector=()=>null;
  notify([{type:'childList',target:summary,addedNodes:[]}]);
  assert.equal(label.data,'الساعة');
  undo();
  assert.equal(label.data,'Clock time');
  assert.equal(ar(' / Unit 01A'),' / الوحدة 01A');
});

test('the dialogue sequence keeps listening, meaning and speaking actions in Arabic', () => {
  for (const label of ['Listen to this part.', 'Reply', 'Check the meaning', 'Replay this part','Hear the evidence','Now you say it','Hear the model','Record and compare','Said']) {
    assert.doesNotMatch(ar(label),/[a-z]/i);
  }
});

test('retry and recorder actions keep Arabic labels', () => {
  for (const label of ['Not quite yet. You have one more try.', 'Listen slowly', 'Close recorder', 'Record reply', 'Loading the lesson …']) assert.match(ar(label),/\p{Script=Arabic}/u);
  assert.equal(ar('7 new words'), '7 كلمات جديدة');
});

test('in-player route changes without hashchange reset Ana in both directions', async () => {
  const { followScene } = await import('../src/lib/course/anaScene.js');
  const browser = new EventTarget();
  browser.location = {hash:'#/learn/a11/00/plan'};
  let render;
  browser.MutationObserver = class {
    constructor(callback) { render=callback; }
    observe() {}
    disconnect() { render=null; }
  };
  const seen = [];
  const leave = followScene({},'',s=>seen.push(s),browser);
  browser.location.hash='#/learn/b22/00/plan';
  render();
  render();
  browser.location.hash='#/learn/a11/00/plan';
  render();
  browser.location.hash='#/learn/a11/02/play';
  browser.dispatchEvent(new Event('popstate'));
  leave();
  browser.location.hash='#/learn/b12/00/plan';
  browser.dispatchEvent(new Event('hashchange'));
  assert.equal(render,null);
  assert.deepEqual(seen,['a11','b22','a11','office']);
});

test('return to one selected course with the teaching language and ignore stale focus', async () => {
  const { dashboardForCourse: back } = await import('../src/lib/course/anaScene.js');
  for (const code of ['a11','a12','a21','a22','b11','b12','b21','b22']) {
    const level = code.slice(0,2)+'.'+code[2];
    assert.equal(back('','ar','#/learn/'+code+'/02/play','?focus=b2.1'),'/dashboard?level='+level+'&ui=ar');
    assert.equal(back(level,'en','',''),'/dashboard?level='+level+'&ui=en');
  }
  assert.equal(back('','ar','','?focus=invalid'),'/dashboard?ui=ar');
});

test('Arabic cards, grammar examples, saved goals and feedback leave German answers alone', () => {
  for (const phrase of ['Examples from the dialogue','More examples','Example:', 'I can understand and write down a telephone number.', 'Correct! The answer is: bin', '«I said it»']) {
    assert.match(ar(phrase),/\p{Script=Arabic}/u,phrase);
  }
  assert.match(ar('Correct! The answer is: bin'),/bin/);
  assert.equal(ar('Ich bin Studentin.'),'Ich bin Studentin.');
});

test('explanations use their own Arabic text and leave an untranslated rule readable', async t => {
  const { lessonReading } = await import('../src/lib/course/lessonReading.js');
  const before = globalThis.MutationObserver;
  t.after(() => { if (before) globalThis.MutationObserver = before; else delete globalThis.MutationObserver; });
  let notify;
  globalThis.MutationObserver = class {
    constructor(fn) { notify = fn; }
    observe() {}
    disconnect() {}
  };
  let open = false;
  const button = {getAttribute:()=>null, click:()=>{open=!open;}};
  const drawer = {
    matches:()=>true, toggleAttribute(){},
    querySelector:s=>s.includes('button') ? button : open ? {textContent:'قاعدة الفعل'} : null,
  };
  button.parentElement = drawer;
  const rule = {parentElement:{children:[drawer]},toggleAttribute:(_,v)=>{rule.replaced=v;}};
  const fallback = {parentElement:{children:[]},toggleAttribute:(_,v)=>{fallback.replaced=v;}};
  const root = {contains:()=>true,querySelectorAll:s=>s.startsWith('p[lang=')?[rule,fallback]:[]};
  const restore=lessonReading(root);
  assert.equal(rule.replaced,true);
  assert.equal(fallback.replaced,false);
  button.click();
  notify([{type:'childList',target:{}}]);
  assert.equal(rule.replaced,false,'a manual close restores the source');
  restore();
  assert.equal(open,false);
});

test('town hall introduction and revealed vocabulary are read in Arabic', async () => {
  const { revealedLabel } = await import('../src/lib/course/playerArabic.js');
  assert.equal(ar('Find the town hall.'), 'ابحث عن مبنى البلدية.');
  assert.match(ar('After the party, Ana is looking for the town hall. Frau Fischer helps her.'), /فيشر/);
  assert.equal(revealedLabel('der Vorname: first name','der Vorname','first name','الاسم الأول'),'der Vorname: الاسم الأول');
  assert.equal(revealedLabel('der Vorname','der Vorname','first name','الاسم الأول'),'der Vorname');
  assert.equal(revealedLabel('der Beruf: job','der Beruf','job',undefined),'der Beruf: job');
});
