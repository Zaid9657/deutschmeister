import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { BEYOND, checkTurns, courseLexicon, modelAnswer, typedResult, wrongReason, spokenShown, readSentences } from '../src/lib/lesson/finalCheck.js';
import { numberWordsToDigits } from '../src/lib/lesson/check.js';
import { shoppingNoun } from '../src/lib/lesson/housingMeaning.js';

const lexicon=courseLexicon(curriculum);
const task=meaning=>({meaning:{domain:'shopping',...meaning},lexicon,partner:'An der Kasse',accepted:['An example cannot whitelist an answer.']});
const grade=(t,a,result='correct',fault)=>{assert.equal(typedResult(t,a),result,a);if(fault)assert.equal(wrongReason(t,a),fault,a);};
const wrong=(t,a,fault)=>grade(t,a,'wrong',fault);
const quantity=(value=7,goods='Brot',unit='Kilo')=>task({act:'quantity',goods,unit,value});
const need=task({act:'need',goods:['Brot'],oneSentence:true});
const payment=task({act:'payment',value:37});
const receipt=task({act:'receipt',goods:['Brot']});
const inventory=task({act:'inventory',subject:'Stadt',members:['Supermarkt','Kaufhaus']});

test('receipt synonyms preserve request, purpose, case and unsupported meanings',()=>{
 for(const noun of ['Kassenzettel','Kassenbon','Bon','Beleg']){
  grade(receipt,`Kann ich einen ${noun} haben?`);
  grade(receipt,`Bekomme ich einen ${noun} für das Brot?`);
  wrong(receipt,`Kann ich einen ${noun} für den Kuchen haben?`,'word');
  wrong(receipt,`Kann ich eine ${noun} haben?`,'article');
  wrong(receipt,`Ich habe einen ${noun}.`,'task');
 }
 grade(receipt,'Kann ich einen Einkaufsnachweis haben?',BEYOND);
 wrong(receipt,'Kann ich ein Brot haben?','word');
 assert.equal(shoppingNoun('constructor'),null);
});

test('need answers may specify positive quantities without changing the requested goods',()=>{
 for(const [goods,unit] of [['Brot','Kilo'],['Kuchen','Stück']]){
  const t=task({act:'need',goods:[goods],oneSentence:true});
  for(const n of [1,4,8]){
   const amount=n===1?'ein':String(n);
   grade(t,`Ich möchte auch ${amount} ${unit} ${goods}.`);
   grade(t,`Wir nehmen ${amount} ${unit} ${goods}.`);
   wrong(t,`Ich möchte ${amount} ${unit} ${goods==='Brot'?'Kuchen':'Brot'}.`,'word');
   wrong(t,`${amount} ${unit} ${goods}.`,'missing');
  }
  wrong(t,`Ich möchte kein ${unit} ${goods}.`,'task');
  wrong(t,`Ich möchten ein ${unit} ${goods}.`,'agreement');
 }
 wrong(need,'Ich möchte einen Kilo Brot.','article');
 grade(need,'Ich nehme vier Brote.');
 grade(need,'Wir brauchen 4 Brote.');
 grade(task({act:'need',goods:['Suppe'],oneSentence:true}),'Ich nehme zwei Suppen.');
 wrong(need,'Ich nehme zwei Suppen.','word');
});

test('mit payment fragments retain dative grammar, currency and the offered amount',()=>{
 for(const value of [14,37,82]){
  const t=task({act:'payment',value});
  grade(t,`Mit ${value} Euro, bitte.`);
  grade(t,`Mit ${value} EUR.`);
  wrong(t,`Mit ${value+1} Euro, bitte.`,'word');
  wrong(t,`Mit ${value} Kilo, bitte.`,'word');
 }
 grade(task({act:'payment',value:1}),'Mit einem Euro, bitte.');
 wrong(task({act:'payment',value:1}),'Mit einen Euro, bitte.','article');
 grade(payment,'Ohne 37 Euro.',BEYOND);
});

test('polite requests directed to a seller preserve the buyer, goods and amount',()=>{
 const cake=task({act:'need',goods:['Kuchen'],oneSentence:true});
 grade(need,'Können Sie mir bitte ein Brot geben?');
 grade(cake,'Geben Sie mir bitte auch ein Stück Kuchen.');
 grade(cake,'Kuchen brauche ich ebenfalls.');
 grade(quantity(4),'Bitte geben Sie uns 4 kg Brot.');
 grade(quantity(4),'Können Sie uns vier Kilo Brot geben?');
 grade(quantity(6,'Kuchen','Stück'),'Geben Sie mir bitte sechs Stück Kuchen.');
 wrong(need,'Können Sie ihm bitte ein Brot geben?','word');
 wrong(need,'Können Sie mir bitte ein Stück Kuchen geben?','word');
 wrong(quantity(4),'Bitte geben Sie uns 5 kg Brot.','word');
 wrong(quantity(4),'Bitte geben Sie uns 4 Kilo Kuchen.','word');
 wrong(quantity(4),'Bitte geben Sie ihn 4 Kilo Brot.','word');
 wrong(need,'Müssen Sie mir ein Brot geben?','task');
 grade(need,'Sie geben mir ein Brot.',BEYOND);
});

test('a separate partitive phrase identifies the goods in a measured request',()=>{
 grade(quantity(4),'Vom Brot hätte ich gern vier Kilo.');
 grade(quantity(6,'Kuchen','Stück'),'Vom Kuchen bitte sechs Stück.');
 wrong(quantity(4),'Vom Kuchen hätte ich gern vier Kilo.','word');
 wrong(quantity(6,'Kuchen','Stück'),'Vom Kuchen bitte drei Stück.','word');
});

test('courtesy does not consume an answer sentence or waive its finite verb',()=>{
 grade(need,'Guten Tag! Ich brauche Brot.');
 grade(need,'Hallo! Für meine Mutter suche ich Brot.');
 grade(need,'Ja, ich nehme noch Brot dazu.');
 grade(need,'Bitte packen Sie Brot ein.');
 wrong(need,'Für mich bitte ein Brot.','missing');
 wrong(need,'Für uns brauche ich Kuchen.','word');
 wrong(need,'Ich brauche Brot. Ich nehme Kuchen.','task');
});

test('ordinary measures retain the requested goods and exact amount',()=>{
 grade(quantity(3),'Geben Sie uns bitte drei Kilo davon.');
 grade(quantity(3),'Für uns bitte 3000 Gramm Brot.');
 grade(quantity(1),'Für mich ein Kilo Brot, bitte.');
 wrong(quantity(3),'Geben Sie uns bitte zwei Kilo davon.','word');
 wrong(quantity(3),'Für uns bitte 3000 Gramm Kuchen.','word');
 wrong(quantity(3),'Für uns bitte 300 Gramm Brot.','word');
 wrong(quantity(1),'Ein halbes Kilo Brot, bitte.','word');
});

test('banknotes express their denomination and count rather than the number of bills',()=>{
 grade(task({act:'payment',value:50}),'Ich zahle mit einem Fünfzig-Euro-Schein.');
 grade(task({act:'payment',value:100}),'Ich gebe Ihnen zwei Fünfziger.');
 wrong(task({act:'payment',value:50}),'Ich gebe Ihnen einen Zwanziger.','word');
 wrong(task({act:'payment',value:50}),'Ich zahle mit einen Fünfzig-Euro-Schein.','article');
});

test('a polite um-bitte question retains the receipt noun and the purchase it refers to',()=>{
 grade(receipt,'Darf ich um einen Kassenbon für das Brot bitten?');
 wrong(receipt,'Darf ich um einen Kassenbon für den Kuchen bitten?','word');
 wrong(receipt,'Darf ich um eine Kassenbon für das Brot bitten?','article');
});

test('additive and example modifiers retain full shopping fact checks',()=>{
 grade(need,'Ich nehme außerdem Brot.');
 wrong(need,'Ich nehme außerdem Kuchen.','word');
 for(const other of ['Kaufhaus','Geschäft','Museum']){
  const t=task({act:'inventory',subject:'Stadt',members:['Supermarkt',other]});
  grade(t,`Hier gibt es zum Beispiel einen Supermarkt und ein ${other}.`);
  wrong(t,`Hier gibt es zum Beispiel einen Supermarkt und eine Bank.`,'word');
  wrong(t,`Hier gibt es zum Beispiel ein Supermarkt und ein ${other}.`,'article');
  wrong(t,`Hier gibt es zum Beispiel keinen Supermarkt und kein ${other}.`,'task');
 }
});

test('the shop completion claim describes supplied facts on every check round',()=>{
 const l=curriculum.lektionen.find(l=>l.id==='a1.2-l03');
 assert.deepEqual(l.guided.check.shown[2],{
  de:'Ich kann mit vorgegebenen Angaben nennen, welche Geschäfte es gibt.',
  en:'I can name the shops using supplied facts.'
 });
 for(const round of [0,1,2]){
  const t=checkTurns({...l.guided.check,lexicon},round).find(t=>t.meaning.act==='inventory');
  assert.ok(t.meaning.members.every(n=>t.taskDe.includes(n)));
 }
});

test('coordinated inventory ellipsis inherits the object role across a pronoun subject',()=>{
 for(const other of ['Kaufhaus','Geschäft','Museum']){
  const t=task({act:'inventory',subject:'Stadt',members:['Supermarkt',other]});
  grade(t,`Einen Supermarkt gibt es hier und ein ${other} auch.`);
  grade(t,`Einen Supermarkt haben wir hier und ein ${other} auch.`);
  wrong(t,`Einen Supermarkt gibt es hier und ${other} auch.`,'article');
  wrong(t,`Einen Supermarkt gibt es hier und einen ${other} auch.`,'article');
  wrong(t,`Einen Supermarkt gibt es hier und eine Bank auch.`,'word');
 }
});

test('receipt questions can use statement order when marked as questions',()=>{
 for(const goods of ['Brot','Kuchen']){
  const t=task({act:'receipt',goods:[goods]}),purpose=goods==='Brot'?'das Brot':'den Kuchen';
  for(const verb of ['kann','darf']){
   grade(t,`Ich ${verb} eine Quittung für ${purpose} haben?`);
   wrong(t,`Ich ${verb} eine Quittung für ${purpose} haben.`,'task');
   wrong(t,`Ich ${verb} eine Quittung für ${goods==='Brot'?'den Kuchen':'das Brot'} haben?`,'word');
  }
  grade(t,`Ich bekomme eine Quittung für ${purpose}?`);
  wrong(t,`Ich kann ein Quittung für ${purpose} haben?`,'article');
  wrong(t,`Ich muss eine Quittung für ${purpose} haben?`,'task');
 }
});

test('local finding and map assertions retain inventory facts and determiners',()=>{
 for(const other of ['Kaufhaus','Geschäft','Museum']){
  const t=task({act:'inventory',subject:'Stadt',members:['Supermarkt',other]});
  for(const frame of ['Hier finden Sie','Hier finden wir','In der Stadt finde ich']){
   grade(t,`${frame} einen Supermarkt und ein ${other}.`);
   wrong(t,`${frame} einen Supermarkt und eine Bank.`,'word');
   wrong(t,`${frame} Supermarkt und ${other}.`,'article');
  }
  grade(t,`Auf dem Plan sind ein Supermarkt und ein ${other}.`);
  wrong(t,`Auf dem Plan sind ein Supermarkt und eine Bank.`,'word');
  wrong(t,`Auf dem Plan sind einen Supermarkt und ein ${other}.`,'article');
 }
 grade(inventory,'Ich suche einen Supermarkt und ein Kaufhaus.',BEYOND);
});

test('a singular measured amount cannot take a plural unit',()=>{
 for(const [unit,plural,goods] of [['Kilo','Kilos','Brot'],['Kilogramm','Kilogramme','Brot'],['Stück','Stücke','Kuchen']]){
  for(const n of ['ein','1']){
   wrong(quantity(1,goods,unit==='Kilogramm'?'Kilo':unit),`Ich möchte ${n} ${plural} ${goods}.`,'article');
   wrong(quantity(7,goods,unit==='Kilogramm'?'Kilo':unit),`Ich möchte ${n} ${plural} ${goods}.`,'word');
  }
 }
 grade(quantity(3,'Kuchen','Stück'),'Drei Stücke Kuchen.');
 grade(quantity(1),'Ich möchte ein Kilo Brot ungefähr.',BEYOND);
});

test('the change card keeps one customer perspective and shop cues use taught here',()=>{
 const l=curriculum.lektionen.find(l=>l.id==='a1.2-l03');
 const card=l.wortfeld.find(w=>w.word==='zurück');
 assert.match(card.exampleDe,/Ich gebe Ihnen zwanzig Euro\. Ich bekomme acht Euro zurück\./u);
 assert.match(card.exampleEn,/I give you twenty euros\. I receive eight euros in change\./u);
 for(const round of [0,1]){
  const t=checkTurns({...l.guided.check,lexicon},round).at(-1);
  assert.match(t.taskDe,/^Hier:/u);
  assert.match(t.taskEn,/^Here:/u);
 }
});

test('attributive number and measure endings are diagnosed before cardinal folding',()=>{
 for(const [unit,goods] of [['Kilo','Brot'],['Stück','Kuchen'],['Liter','Milch']]){
  const t=quantity(1,goods,unit);
  grade(t,`Ein ${unit} ${goods}.`);
  wrong(t,`Eins ${unit} ${goods}.`,'article');
  wrong(t,`Ich nehme eins ${unit} ${goods}.`,'article');
 }
 for(const [word,value] of [['zweien',2],['dreien',3],['vieren',4],['fünfen',5],['achten',8],['zwölfen',12],['einunddreißigen',31]]){
  wrong(quantity(value,'Kuchen','Stück'),`${word} Stück Kuchen.`,'word');
  wrong(quantity(value,'Kuchen','Stück'),`${value} Stücken Kuchen.`,'article');
 }
 grade(task({act:'payment',value:1}),'Eins.');
 grade(task({act:'payment',value:1}),'Eins bitte.');
 grade(quantity(5),'Fünf Kilo Brot.'.normalize('NFD'));
 wrong(need,'Ich brauche eins Brot.','article');
 wrong(task({act:'need',goods:['Kuchen'],oneSentence:true}),'Ich möchte eins Kuchen.','article');
 wrong(receipt,'Kann ich eins Quittung haben?','article');
 wrong(inventory,'Hier gibt es eins Supermarkt und ein Kaufhaus.','article');
 wrong(quantity(2),'eins Kilo Brot.','word');
});

test('finite shop inventories require articles on each singular count noun',()=>{
 for(const members of [['Supermarkt','Kaufhaus'],['Supermarkt','Geschäft']]){
  const t=task({act:'inventory',subject:'Stadt',members});
  grade(t,members.join(' und ')+'.');
  for(const frame of ['Hier gibt es','Es gibt','Hier haben wir']){
   wrong(t,`${frame} ${members.join(' und ')}.`,'article');
   wrong(t,`${frame} einen Supermarkt und ${members[1]}.`,'article');
   grade(t,`${frame} einen Supermarkt und ein ${members[1]}.`);
  }
 }
});

test('equivalent tender acts preserve amount, recipient and payment direction',()=>{
 for(const value of [14,37,82]){
  const t=task({act:'payment',value});
  for(const a of [`Ich habe ${value} Euro für Sie.`,`Wir haben ${value} Euro für Sie.`,`Hier bitte, ${value} Euro.`,`Da bitte, ${value} Euro.`])grade(t,a);
  wrong(t,`Ich habe ${value+1} Euro für Sie.`,'word');
  wrong(t,`Ich habe ${value} Euro für mich.`,'word');
  wrong(t,`Ich gebe Sie ${value} Euro.`,'article');
  grade(t,`Ich habe ${value} Euro.`,BEYOND);
 }
});

test('receipt recipients are distinct from references to purchased goods',()=>{
 for(const noun of ['Quittung','Beleg','Kassenbon']){
  const article=noun==='Quittung'?'eine':'einen';
  grade(receipt,`Haben Sie ${article} ${noun} für mich?`);
  grade(receipt,`Haben Sie ${article} ${noun} für mich und für das Brot?`);
  wrong(receipt,`Haben Sie ${article} ${noun} für mich und für den Kuchen?`,'word');
 }
});

test('local shop paraphrases verify assertions and diagnose questions as task faults',()=>{
 for(const members of [['Supermarkt','Kaufhaus'],['Supermarkt','Geschäft']]){
  const t=task({act:'inventory',subject:'Stadt',members});
  grade(t,`Hier haben wir einen Supermarkt und ein ${members[1]}.`);
  grade(t,`In der Nähe gibt es einen Supermarkt und ein ${members[1]}.`);
  wrong(t,`Gibt es einen Supermarkt und ein ${members[1]}?`,'task');
  wrong(t,`In die Nähe gibt es einen Supermarkt und ein ${members[1]}.`,'article');
 }
});

test('payment roles distinguish tender from receiving, buying and ordering money',()=>{
 for(const value of [14,37,82]){
  const t=task({act:'payment',value});
  for(const a of [`Sie bekommen ${value} Euro.`,`Sie erhalten ${value} Euro.`,`Ich gebe ${value} Euro.`,`Wir geben Ihnen ${value} Euro.`,`Hier, ${value} €.`])grade(t,a);
  for(const who of ['Ich','Wir'])for(const verb of who==='Ich'?['bekomme','kaufe','bestelle']:['bekommen','kaufen','bestellen'])wrong(t,`${who} ${verb} ${value} Euro.`,'word');
  wrong(t,`Sie bekommen ${value+1} Euro.`,'word');
  wrong(t,`Er gibt ${value} Euro.`,'word');
  wrong(t,`Ich gibt ${value} Euro.`,'agreement');
  wrong(t,`Ich ${value} Euro gebe.`,'order');
  wrong(t,`Hier, ${value+1} €.`,'word');
 }
});

test('polite elliptical receipt questions retain question, goods and article requirements',()=>{
 for(const goods of ['Brot','Kuchen']){
  const t=task({act:'receipt',goods:[goods]}),purpose=goods==='Brot'?'das Brot':'den Kuchen';
  grade(t,`Eine Quittung für ${purpose}, bitte?`);
  grade(t,`Einen Beleg für ${purpose}, bitte?`);
  wrong(t,`Eine Quittung für ${purpose}, bitte.`,'task');
  wrong(t,`Eine Quittung für ${goods==='Brot'?'den Kuchen':'das Brot'}, bitte?`,'word');
 }
 wrong(receipt,'Einen Quittung für das Brot, bitte?','article');
});

test('ordinary modifiers preserve quantities, acts and known agreement diagnoses',()=>{
 grade(need,'Ich brauche heute Brot.');
 grade(quantity(),'Ich nehme genau sieben Kilo Brot.');
 grade(quantity(),'Genau sieben Kilo Brot.');
 wrong(need,'Ich brauche heute Kuchen.','word');
 wrong(quantity(),'Ich nehme genau acht Kilo Brot.','word');
 wrong(quantity(),'Ich möchten sieben Kilo Brot.','agreement');
 wrong(need,'Ich möchten heute Brot.','agreement');
 wrong(quantity(),'Ich möchte genau kein Kilo Brot.','task');
});
const monetaryCue = turn => {
 const sentences=readSentences(turn,turn.cue.de);assert.ok(sentences,turn.cue.de);
 const amounts=sentences.flatMap(s=>s.clauses).flatMap(c=>c.elems||[]).filter(n=>n.kind==='np'&&n.head==='euro');
 assert.equal(amounts.length,1,turn.cue.de);
 const n=amounts[0];return Number(numberWordsToDigits(String(n.amount??(n.det==='ein'?1:''))));
};


test('all shopping models and retakes work in typing and recognised speech',()=>{
 const check={...curriculum.lektionen.find(l=>l.id==='a1.2-l03').guided.check,lexicon};
 for(const round of [0,1,2,3])for(const t of checkTurns(check,round)){
   grade(t,modelAnswer(t));
   assert.equal(spokenShown({pct:0.01,transcript:modelAnswer(t)},t),true);
   assert.equal(spokenShown({pct:1,transcript:'Eine ganz andere Antwort.'},t),false);
 }
});

test('the check is a purchase with consistent quantities, tender and change',()=>{
 const check={...curriculum.lektionen.find(l=>l.id==='a1.2-l03').guided.check,lexicon};
 const first=checkTurns(check),retake=checkTurns(check,1);
 for(const turns of [first,retake]){
   assert.equal(turns.length,7);
   assert.equal(new Set(turns.map(t=>t.cue.de)).size,7);
   assert.deepEqual([...new Set(turns.map(t=>t.canDo))].sort(),[0,1,2,3]);
   assert.equal(turns[0].meaning.goods[0],turns[1].meaning.goods);
   assert.equal(turns[2].meaning.goods[0],turns[3].meaning.goods);
   const bill=monetaryCue(turns[4]);
   const change=monetaryCue(turns[5]);
   assert.equal(turns[4].meaning.value-bill,change);
   for(const t of [turns[1],turns[3]])assert.equal(t.meaning.unit,t.meaning.goods==='Brot'?'Kilo':'Stück','the goods retain their natural buying unit');
   assert.ok(turns[5].meaning.goods.every(g=>[turns[1].meaning.goods,turns[3].meaning.goods].includes(g)));
 }
 first.forEach((t,i)=>assert.notDeepEqual(t.meaning,retake[i].meaning));
});

test('quantities use shared cardinal, measure and supplied-goods rules with new values',()=>{
 for(const a of ['sieben Kilo','7 kg','Sieben Kilogramm Brot.','Ich möchte sieben Kilo Brot.','Ich nehme sieben Kilo.','Das sind sieben Kilo Brot.'])grade(quantity(),a);
 for(const a of ['neun Stück','9 St.','9 Stk','Ich möchte neun Stück Kuchen.','Das sind neun Stück Kuchen.'])grade(quantity(9,'Kuchen','Stück'),a);
 for(const a of ['ein Kilo','1 kg','Ein Kilogramm Brot.'])grade(quantity(1),a);
});

test('wrong quantity facts retain their fault in fragments and sentence tasks',()=>{
 for(const a of ['Acht Kilo.','Sieben Stück.','Sieben Kilo Kuchen.'])wrong(quantity(),a,'word');
 const t={...quantity(),meaning:{...quantity().meaning,oneSentence:true}};
 wrong(t,'Sieben Kilo.','missing');wrong(t,'Acht Kilo.','word');
 wrong(quantity(),'Ich nehme einen Kilo Brot.','article');
 wrong(quantity(),'Ich nimmt sieben Kilo Brot.','agreement');
 wrong(quantity(),'Das ist sieben Kilo Brot.','agreement');
});

test('needing goods credits real frames and checks the learner as subject',()=>{
 for(const a of ['Ich brauche Brot.','Ich möchte Brot kaufen.','Brot brauche ich.','Ja, ich nehme das Brot.','Ich kaufe hier Brot.'])grade(need,a);
 wrong(need,'Ich brauche Kuchen.','word');wrong(need,'Er braucht Brot.','word');
 wrong(need,'Ich brauche den Brot.','article');wrong(need,'Haben Sie Brot?','task');
 wrong(need,'Brot.','missing');wrong(need,'Kuchen.','word');
});

test('offered money is checked against the tender rather than the bill',()=>{
 for(const a of ['37 EUR','siebenunddreißig','Hier sind 37 Euro.','Das sind siebenunddreißig Euro.','Ich gebe Ihnen 37 Euro.','Ich bezahle mit 37 Euro.','Hier haben Sie 37 Euro.'])grade(payment,a);
 wrong(payment,'27 Euro.','word');wrong(payment,'37 Kilo.','word');
 wrong(payment,'Hier ist 37 Euro.','agreement');
 wrong(payment,'Hier hast du 37 Euro.','address');
});

test('receipt requests use grammatical request meanings, with a supplied purpose optional',()=>{
 for(const a of ['Kann ich bitte eine Quittung für das Brot haben?','Bekomme ich eine Quittung für das Brot?','Kann ich eine Quittung bekommen?','Haben Sie eine Quittung?','Können Sie mir eine Quittung für das Brot geben?','Darf ich die Quittung haben?'])grade(receipt,a);
 wrong(receipt,'Kann ich eine Quittung für den Kuchen haben?','word');
 wrong(receipt,'Kann ich einen Quittung haben?','article');
 wrong(receipt,'Hast du eine Quittung?','address');
});

test('a question task diagnoses statements and understood other questions as task',()=>{
 for(const a of ['Ich habe eine Quittung.','Wo ist das Brot?','Wie viel kostet das Brot?','Eine Quittung für das Brot.'])wrong(receipt,a,'task');
});

test('inventories reuse set comparison with reordered lists, articles and existential frames',()=>{
 for(const a of ['Kaufhaus, Supermarkt.','Ein Kaufhaus und ein Supermarkt.','Es gibt einen Supermarkt und ein Kaufhaus.','Da sind ein Kaufhaus und ein Supermarkt.','Da ist ein Kaufhaus und da ist ein Supermarkt.','Das sind ein Supermarkt und ein Kaufhaus.','In der Stadt gibt es ein Kaufhaus und einen Supermarkt.','Die Stadt hat einen Supermarkt und ein Kaufhaus.'])grade(inventory,a);
 wrong(inventory,'Ein Supermarkt.','word');
 wrong(inventory,'Ein Supermarkt und ein Museum.','word');
 wrong(inventory,'Ein Supermarkt und ein Kaufhaus und eine Bank.','word');
 wrong(inventory,'Es gibt ein Supermarkt und ein Kaufhaus.','article');
 wrong(inventory,'In die Stadt gibt es einen Supermarkt und ein Kaufhaus.','article');
});

test('harmless adverbs and courtesy do not hide a wrong fact or a negation',()=>{
 grade(quantity(),'Ja, sieben Kilo Brot, bitte.');grade(payment,'Gut, hier sind 37 Euro.');
 wrong(quantity(),'Ja, acht Kilo Brot, bitte.','word');
 wrong(quantity(),'Ich möchte kein Kilo Brot.','task');
 wrong(inventory,'Es gibt keinen Supermarkt und kein Kaufhaus.','task');
});

test('case-only and lexical slips remain retries while invented number forms are named',()=>{
 grade(need,'ich brauche Brot.','typo');
 grade(receipt,'Kann ich eine Quitung haben?','typo');
 wrong(task({act:'payment',value:20}),'zwanzich Euro.','word');
});

test('unread words, additional qualifiers and unregistered acts are never praised',()=>{
 for(const a of ['Ich brauche morgen Brot.','Ich brauche günstiges Brot.','Brot vielleicht.'])grade(need,a,BEYOND);
 grade(quantity(),'Sieben Kilo Brot ungefähr.',BEYOND);
 grade(task({act:'unknown'}),'Ich brauche Brot.',BEYOND);
 grade(task({act:'need'}),'Ich brauche Brot.',BEYOND);
});


test('later probes: labelled quantities, plural units, receipt nouns and existential adverbs',()=>{
 grade(quantity(1),'Brot: 1 kg.');
 grade(quantity(3,'Kuchen','Stück'),'Drei Stücke Kuchen.');
 grade(receipt,'Kriege ich bitte einen Beleg für das Brot?');
 grade(receipt,'Kann ich bitte den Kassenbon haben?');
 grade(inventory,'Hier gibt es ein Kaufhaus und einen Supermarkt.');
 grade(quantity(1),'Brot.',BEYOND);
 wrong(quantity(1),'Kuchen: 1 kg.','word');
 wrong(receipt,'Kann ich bitte eine Beleg haben?','article');
 wrong(receipt,'Kann ich bitte den Kassenbon für den Kuchen haben?','word');
});


test('money and quantities keep their signs; receipt pronouns keep the named noun gender',()=>{
 wrong(quantity(1),'-1 kg','word');wrong(payment,'-37 Euro.','word');wrong(payment,'>37 Euro.','word');
 grade(receipt,'Kann ich sie bitte haben?');wrong(receipt,'Kann ich es bitte haben?','word');wrong(receipt,'Kann ich ihn bitte haben?','word');
 grade(receipt,'Gibt es eine Quittung?');wrong(receipt,'Es gibt eine Quittung.','task');
 grade(receipt,'Kriege ich bitte einen Beleg für das Brot?');wrong(receipt,'Kriegt ich eine Quittung?','agreement');
 grade(need,'Wir brauchen Brot.');grade(quantity(),'Wir möchten sieben Kilo Brot.');
});


test('signed counts and borrowed receipt nouns share complete fact-checked diagnostics',()=>{
 wrong(inventory,'Es gibt -1 Supermarkt und ein Kaufhaus.','word');
 wrong(need,'Ich brauche -1 Brot.','word');
 wrong(receipt,'Kann ich -1 Quittung haben?','word');
 wrong(receipt,'Kann ich eine Beleg haben?','article');
});


test('a formal-address capital is a single retry and a receipt object keeps its gender',()=>{
 grade(receipt,'Haben sie eine Quittung?','typo');
 grade(payment,'Hier haben sie 37 Euro.','typo');
 grade(payment,'Ich gebe ihnen 37 Euro.','typo');
 grade(receipt,'Kann ich sie bitte haben?');wrong(receipt,'Kann ich Sie bitte haben?','word');
 grade(task({act:'payment',value:20}),'٢٠ EUR');
});


test('an inventory fragment beginning with ein is a number fragment rather than a case retry',()=>{
 grade(inventory,'ein Supermarkt und ein Kaufhaus.');
 wrong(inventory,'ein Supermarkt und ein Museum.','word');
 wrong(inventory,'eine Supermarkt und ein Kaufhaus.','article');
});


test('named goods keep singular agreement with a plural weight predicate',()=>{
 grade(quantity(),'Das Brot ist sieben Kilo.');
 grade(quantity(),'Das Brot ist sieben Kilo schwer.');
 grade(quantity(),'Es ist sieben Kilo.');
 wrong(quantity(),'Das ist sieben Kilo Brot.','agreement');
 wrong(quantity(),'Das Brot ist acht Kilo.','word');
 grade(quantity(),'Der Kuchen ist sieben Kilo.',BEYOND);
});


test('a wish does not assert which shops are present',()=>{
 wrong(inventory,'Ich brauche einen Supermarkt und ein Kaufhaus.','task');
 grade(need,'Ich brauche Brot.');
});


test('own requests and colloquial receiving statements express the supplied purchase and amount',()=>{
 for(const a of ['Kann ich bitte Brot haben?','Darf ich Brot kaufen?','Bekomme ich bitte Brot?','Ich bekomme bitte Brot.'])grade(need,a);
 for(const a of ['Kann ich bitte sieben Kilo Brot haben?','Bekomme ich sieben Kilo Brot?','Ich kriege bitte 7 kg Brot.','Darf ich sieben Kilo Brot nehmen?'])grade(quantity(),a);
 wrong(quantity(),'Kann ich acht Kilo Brot haben?','word');
 wrong(need,'Kann ich bitte Kuchen haben?','word');
 wrong(need,'Haben Sie Brot?','task');
 grade(quantity(),'Ich kann sieben Kilo Brot bekommen.',BEYOND);
});

test('permission to tender money is an offer, while a request to receive money is another task',()=>{
 grade(payment,'Kann ich mit 37 Euro bezahlen?');
 grade(payment,'Darf ich Ihnen 37 Euro geben?');
 wrong(payment,'Kann ich 37 Euro bekommen?','task');
 wrong(payment,'Darf ich 37 Euro haben?','task');
 wrong(payment,'Kann ich mit 27 Euro bezahlen?','word');
});

test('receipt taking is a request; obligation and a question about ones own desire are other intents',()=>{
 grade(receipt,'Darf ich bitte die Quittung nehmen?');
 for(const a of ['Muss ich eine Quittung bekommen?','Müssen Sie mir eine Quittung geben?','Möchte ich eine Quittung haben?','Soll ich eine Quittung bekommen?'])wrong(receipt,a,'task');
 grade(receipt,'Können Sie mir eine Quittung geben?');
});

test('existential quantity statements retain the supplied goods, value and unit',()=>{
 grade(quantity(),'Es gibt sieben Kilo Brot.');
 grade(quantity(1),'Es gibt ein Kilo Brot.');
 grade(quantity(9,'Kuchen','Stück'),'Es gibt neun Stück Kuchen.');
 wrong(quantity(),'Es gibt acht Kilo Brot.','word');
 wrong(quantity(),'Es gibt sieben Stück Brot.','word');
 wrong(quantity(),'Es gibt sieben Kilo Kuchen.','word');
 wrong(quantity(),'Es gibt einen Kilo Brot.','article');
 wrong(quantity(),'Gibt es sieben Kilo Brot?','task');
 wrong(payment,'Es gibt 37 Euro.','word');
});


test('derived repairs preserve the older decline outcomes while full shopping facts name agreement',()=>{
 const check={...CURRICULUM_A11.lektionen[8].guided.check,lexicon:courseLexicon(CURRICULUM_A11)};
 for(const [round,answer] of [[0,'Nein, danke, ich möchten keinen Kuchen.'],[1,'Nein, ich möchtest keine Suppe, danke.'],[2,'Nein, ich möchten keinen Wein, danke.']]){
  const t=checkTurns(check,round)[5];
  grade(t,answer,BEYOND);
  grade(t,modelAnswer(t));
 }
 for(const goods of ['Brot','Kuchen'])wrong(task({act:'quantity',goods,unit:'Kilo',value:7}),'Ich möchten sieben Kilo '+goods+'.','agreement');
});
