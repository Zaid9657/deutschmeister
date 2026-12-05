import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import buildLesson from '../src/lib/lesson/buildLesson.js';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { articleCueOnlyInGloss } from '../src/data/lessonPools/quality.js';
import { taskArabic } from '../src/lib/lesson/arabicHelp.js';
import { numberWordsToDigits } from '../src/lib/lesson/check.js';
import { readLexicon } from '../src/lib/lesson/guidedRead.js';
import { glossTokens } from '../src/lib/lesson/gloss.js';
import { itemInstructionEntries, stageArabic } from '../src/lib/lesson/stageArabic.js';

const read = p => readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const pool = JSON.parse(read('src/data/lessonPools/a12.json'));
const lektion = curriculum.lektionen[2];

test('Arabic practice help retains article-family and inflected-base restrictions',()=>{
 for(const family of ['definite','indefinite']){
  const item={type:'sentence_building',questionEn:`Build the sentence in the present tense. Use ${family==='definite'?'a':'an'} ${family} article. Begin with “Ali”.`};
  const entries=itemInstructionEntries(item);
  assert.ok(entries.some(e=>e.arabic.includes(family==='definite'?'أداة التعريف':'أداة التنكير')));
 }
 for(const base of ['ein','eine','einen','einem','einer','eines'])assert.match(stageArabic({kind:'practice',items:[{type:'fill_blank',questionEn:`He needs ___ computer. (use ${base})`}]}).join(' '),new RegExp(`أداة التنكير ${base} بالصيغة المناسبة`,'u'));
 const seen=new Set();
 for(const attempt of [1,2,3])for(const stage of buildLesson({curriculum,lektion,pool,attempt}).stages){
  if(!['practice','derived'].includes(stage.kind))continue;
  for(const item of stage.items){
   const en=item.questionEn||item.promptEn||'',ar=stageArabic({...stage,items:[item]}).join(' ');
   if(/Use a definite article/u.test(en)){assert.match(ar,/أداة التعريف/u);seen.add('definite');}
   if(/Use an indefinite article/u.test(en)){assert.match(ar,/أداة التنكير/u);seen.add('indefinite');}
   if(/\(use ein\)/u.test(en)){assert.match(ar,/أداة التنكير ein بالصيغة المناسبة/u);seen.add('ein');}
  }
 }
 assert.deepEqual([...seen].sort(),['definite','ein','indefinite']);
});

test('reading glosses cover actual finite verb forms without confusing nouns',()=>{
 for(const [word,line] of [['geben','Ich gebe Ihnen Geld.'],['lesen','Er liest ein Buch.'],['sehen','Sie sieht den Kuchen.']]){
  assert.ok(glossTokens(line,readLexicon([{word,de:word}])).some(part=>part.type==='gloss' && part.entry.word===word));
 }
 assert.ok(!glossTokens('Sie sehnen sich nach Urlaub.',readLexicon([{word:'sehen',de:'sehen'}])).some(part=>part.type==='gloss'));
 assert.ok(!glossTokens('Er isst.',readLexicon([{word:'Essen',de:'das Essen',article:'das'}])).some(part=>part.type==='gloss'));
});

test('mixed article families need an explicit family cue, even with choice chips',()=>{
 for(const [answer,other] of [['einen','den'],['die','eine']]){
  const item={type:'fill_blank',questionDe:answer==='einen'?'Ich brauche ___ Computer.':'Ich brauche ___ Lampe.',answer,accepted:[answer],options:[answer,other]};
  assert.equal(articleCueOnlyInGloss(item),true);
  assert.equal(articleCueOnlyInGloss({...item,questionDe:`${item.questionDe} (${answer==='einen'?'unbestimmter':'bestimmter'} Artikel)`}),false);
  assert.equal(articleCueOnlyInGloss({...item,options:[answer]}),false);
 }
 for(const item of pool.items.filter(i=>i.type==='fill_blank' && i.options?.includes('den') && i.options.includes('einen') && i.accepted?.length===1 && i.accepted[0]==='einen'))assert.match(item.questionDe,/\(ein\)/u,'mixed choices use a taught base form');
 for(const items of Object.values(pool))if(Array.isArray(items))for(const item of items)assert.equal(articleCueOnlyInGloss(item),false,item.questionDe);
});

test('real guided draws retain inherited noun capitals and translate the complete word-order task',()=>{
 for(const attempt of [1,2,3]){
  const {stages}=buildLesson({curriculum,lektion,pool,attempt});
  const sounds=stages.find(s=>s.kind==='sound').items;
  assert.ok(sounds.some(i=>i.text==='den Kuchen'));
  for(const item of sounds)for(const line of [item.text,...item.options])assert.doesNotMatch(line,/\bkuchen\b/u);
  const orders=stages.find(s=>s.kind==='derived').items.filter(i=>i.type==='word_order');
  assert.ok(orders.length);
  for(const item of orders){
   const arabic=taskArabic(item.promptEn);
   assert.match(arabic||'',/بترتيب كلماتها الأصلي/u);
   assert.match(arabic,/تُقبل أيضًا ترتيبات الكلمات الصحيحة الأخرى/u);
  }
 }
 assert.match(read('src/components/lesson/WordOrderItem.jsx'),/<TaskArabicHelp taskEn=\{item.promptEn\}/u);
});

test('a payment check first models the bill, monetary giving and change',()=>{
 const text=numberWordsToDigits(lektion.guided.read.text);
 assert.match(text,/kostet 12 Euro/u);
 assert.match(text,/Ich gebe Ihnen 20 Euro/u);
 assert.match(text,/Sie bekommen 8 Euro zurück/u);
 assert.equal(lektion.guided.check.turns[4].meaning.value,20);
});
