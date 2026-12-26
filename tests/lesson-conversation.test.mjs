import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { stubSpeech, stubPlayer, freshSpeech, hooks, playbackOn, settle } from './helpers/sound.mjs';
import { curriculumFor } from '../src/data/curricula/index.js';
import * as language from '../src/lib/uiLanguage.js';

const icons = new Proxy({}, { get: (_, name) => String(name) });
const lines = curriculumFor('a1.1').lektionen[0].dialog.lines.slice(0,2).map((l, index) => ({ ...l, index }));
const buttons = tree => Array.isArray(tree) ? tree.flatMap(buttons)
  : !tree?.props ? [] : tree.type === 'button' ? [tree.props] : buttons(tree.props.children);
test.afterEach(() => mock.restoreAll());

test('the selected line replays alone at study pace, real media time updates the timeline and interruption releases it', async () => {
  stubSpeech();
  const player = stubPlayer(), speech = await freshSpeech(), state = hooks();
  const { default: Bar } = await loadJsxModule('src/components/lesson/ConversationTools.jsx', {
    react: state.react, 'lucide-react': icons, './Echo.jsx': { default: 'Echo' },
    '../../lib/lesson/speech.js': speech, '../../lib/lesson/usePlayback.js': await playbackOn(state, speech),
    '../../lib/uiLanguage.js': language, '../../lib/lesson/strings.js': { useLessonLang: () => ['en'] },
    './PlayButton.jsx': { AudioFailureNotice: 'Notice', SoundIcon: 'SoundIcon' },
  });
  const heard = [];
  const view = () => state.render(Bar, { lines, selectedLine:1, lektionId:'a1.1-l01', onLine:n => heard.push(n) });
  buttons(view())[1].onClick();
  buttons(view())[2].onClick();
  await settle();
  const p = player.made[0];
  assert.ok(p.playbackRate <= .75);
  assert.deepEqual(heard,[1]);
  p.currentTime = 1.2; p.duration = 2; p.ontimeupdate();
  assert.match(JSON.stringify(view()), /"data-heard":true/);
  p.finish(); await settle();
  assert.deepEqual(heard,[1,null]);
  assert.equal(p.ontimeupdate,null);
  buttons(view())[0].onClick(); await settle();
  assert.equal(heard.at(-1),0);
  const unlock = speech.holdMicrophone(); await settle();
  assert.equal(buttons(view())[0].disabled,true);
  assert.equal(heard.at(-1),null);
  unlock(); state.unmount();
});

test('a delayed permission after exit releases every track without starting a recording', async () => {
  const speech = await freshSpeech(), state = hooks();
  let allow, stopped = 0;
  const { default: Echo } = await loadJsxModule('src/components/lesson/Echo.jsx', {
    react: state.react, 'lucide-react': icons, './Echo.css': {},
    '../speaking/mediaSupport.js': { checkSpeakingSupport: () => ({ supported:true }) },
    '../../lib/lesson/speech.js': speech, '../../lib/lesson/usePlayback.js': await playbackOn(state,speech),
    './PlayButton.jsx': { AudioFailureNotice: 'Notice', SoundIcon: 'SoundIcon' },
  }, { document:{addEventListener(){},removeEventListener(){}},navigator:{mediaDevices:{getUserMedia:()=>new Promise(r=>{allow=r;})}} });
  const view = () => state.render(Echo, { say:language.sayIn('ar') });
  const pending = buttons(view())[0].onClick();
  assert.equal(speech.microphoneOpen(),true);
  state.unmount();
  assert.equal(speech.microphoneOpen(),false);
  allow({getTracks:()=>[{stop:()=>stopped++}]});
  await pending;
  assert.equal(stopped,1);
});
