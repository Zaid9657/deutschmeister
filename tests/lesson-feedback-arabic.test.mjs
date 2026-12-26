import test from 'node:test';
import assert from 'node:assert/strict';
import { interfaceArabic as ar } from '../src/lib/course/playerArabic.js';

test('scene, progress and retry feedback preserve the counts supplied by the player', () => {
  assert.equal(ar('Scene 2 of 4'), 'المشهد 2 من 4');
  assert.equal(ar('Continue with lesson 12'), 'تابع الدرس 12');
  assert.equal(ar('2 of 3 attempts left in 24 hours.'), 'المحاولات المتبقية 2 من 3 خلال 24 ساعة.');
  for (const label of ['Save your progress?', 'Continue without saving', 'This browser could not save your lesson. Keep this page open and try saving again.', 'The total includes one extra activity to revisit missed questions.']) {
    assert.match(ar(label), /\p{Script=Arabic}/u);
  }
});

test('German assessment words and arbitrary learner text are not progress commands', () => {
  for (const value of ['Formular', 'Sprechen', 'Ich lerne seit 3 Tagen.', 'I wrote Scene 2 of 4', 'One Scene 2 of 4']) {
    assert.equal(ar(value), value);
  }
});

test('rehearsal points to the actual Arabic button and keeps the German role unchanged', () => {
  assert.equal(ar('«I said it»'), '«' + ar('I said it') + '»');
  assert.match(ar('Dr Demir’s dental practice, Lorenz speaking. Good morning!'), /عيادة/);
  assert.equal(ar('Zahnarztpraxis Dr. Demir'), 'Zahnarztpraxis Dr. Demir');
});

test('split button quotes translate and restore without replacing any siblings', async t => {
  const { localizePlayer } = await import('../src/lib/course/playerArabic.js');
  const before = globalThis.MutationObserver;
  t.after(()=>{ globalThis.MutationObserver = before; });
  globalThis.MutationObserver = class { observe() {} disconnect() {} };
  const el = { nodeType:1, dataset:{}, closest:()=>null, matches:()=>false,
    contains:()=>true, getAttribute:()=>null, querySelectorAll:()=>[], childNodes:[] };
  const quoted = {...el, textContent:'«I said it»'};
  quoted.closest=()=>quoted;
  quoted.childNodes = ['«','I said it','»'].map(data=>({data,nodeType:3,parentElement:quoted}));
  const root = {...el,childNodes:[quoted], querySelectorAll:s=>s.includes('bdi')?[quoted]:[]};
  const undo = localizePlayer(root);
  assert.deepEqual(quoted.childNodes.map(n=>n.data),['«','نطقتُ الجملة','»']);
  undo();
  assert.deepEqual(quoted.childNodes.map(n=>n.data),['«','I said it','»']);
});

test('non-noun cards recover only the supplied German term from an exact revealed pair', async () => {
  const { cardTerm, revealedLabel } = await import('../src/lib/course/playerArabic.js');
  for (const [term, gloss, meaning] of [['verschieben','to move, to postpone (an appointment)','يغيّر موعدًا أو يؤجّله'],['dringend','urgent','عاجل']]) {
    const label = term + ': ' + gloss;
    assert.equal(revealedLabel(label,cardTerm(label,gloss),gloss,meaning),term + ': ' + meaning);
    assert.equal(cardTerm(term,gloss),'');
    assert.equal(cardTerm(label,'other'),'');
  }
  assert.equal(ar('Example'),'مثال');
});
