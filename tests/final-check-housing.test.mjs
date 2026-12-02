import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as c } from '../src/data/curricula/a12.js';
import { BEYOND, checkTurns, courseLexicon, modelAnswer, typedResult, wrongReason, spokenShown } from '../src/lib/lesson/finalCheck.js';

const lexicon=courseLexicon(c);
const task=(meaning)=>({meaning:{domain:'housing',...meaning},lexicon,partner:'Herr Berg',accepted:['A model is not a whitelist.']});
const grade=(t,a,result='correct',fault)=>{assert.equal(typedResult(t,a),result,a);if(fault)assert.equal(wrongReason(t,a),fault,a);};
const wrong=(t,a,fault)=>grade(t,a,'wrong',fault);

const blindRent=task({act:'number',subject:'Wohnung',measure:'rent',value:650});
const blindSize=task({act:'number',subject:'Wohnung',measure:'size',value:54});
const blindRooms=task({act:'rooms',subject:'Wohnung',rooms:['Küche','Badezimmer','Wohnzimmer','Schlafzimmer']});
const blindAsk=task({act:'askRent',subject:'Wohnung'});
const blindFloor=task({act:'floor',subject:'ich',floor:3,oneSentence:true});
for(const [t,a,result,fault] of [
 [blindRent,'sechshundertfuenfzig','correct'],
 [blindSize,'vierundfuenfzig Quadratmeter','correct'],
 [task({act:'number',subject:'Wohnung',measure:'rooms',value:2}),'Es gibt zwei Zimmer.','correct'],
 [blindSize,'Die Wohnung hat 54 Quadratmeter.','correct'],
 [blindSize,'Sie hat vierundfuenfzig Quadratmeter.','correct'],
 [blindSize,'54 qm','correct'],
 [blindRooms,'In der Wohnung gibt es eine Küche, ein Badezimmer, ein Wohnzimmer und ein Schlafzimmer.','correct'],
 [blindRooms,'Da sind eine Küche, ein Badezimmer, ein Wohnzimmer und ein Schlafzimmer.','correct'],
 [blindRent,'Das sind 650 Euro.','correct'],
 [task({act:'floor',subject:'ich',floor:1}),'Erster Stock.','correct'],
 [blindFloor,'Meine Wohnung ist im dritten Stock.','correct'],
 [task({act:'floor',subject:'ich',floor:0}),'Ich wohne unten im Erdgeschoss.','correct'],
 [blindAsk,'Wie ist die Miete?','correct'],
 [blindAsk,'Was kostet die Miete?','correct'],
 [blindFloor,'Wir wohnen im dritten Stock.',BEYOND],
 [blindFloor,'Ich wohne in der dritten Etage.',BEYOND],
 [task({act:'floor',subject:'ich',floor:0}),'Im nullten Stock.','wrong','word'],
 [blindFloor,'Ich wohne in dritten Stock.','wrong','article'],
 [blindFloor,'Ich wohne im drei Stock.','wrong','article'],
 [blindRent,'Er kostet 650 Euro.','wrong','word'],
 [task({act:'floor',subject:'ich',floor:1}),'Ich wohne im einsten Stock.','wrong','article'],
 [blindAsk,'Wie groß ist die Wohnung?','wrong','task'],
 [blindAsk,'Wie viele Zimmer hat die Wohnung?','wrong','task'],
 [blindAsk,'Die Wohnung kostet 650 Euro.','wrong','task'],
]) test('blind review rule: '+a,()=>grade(t,a,result,fault));

test('rebuilt call has seven distinct cues and all four can-dos on each retake',()=>{
 const check={...c.lektionen[1].guided.check,lexicon};
 for(const round of [0,1,2]){
   const turns=checkTurns(check,round);
   assert.equal(turns.length,7);
   assert.equal(new Set(turns.map(t=>t.cue.de)).size,7);
   assert.deepEqual([...new Set(turns.map(t=>t.canDo))],[0,1,2,3]);
   assert.match(turns[0].cue.de,/zwei Wohnungen/u);
   const needs=turns[4],floor=turns[5],neighbour=turns[6];
   const names=needs.meaning.rooms.map(n=>({Küche:'eine Küche',Badezimmer:'ein Badezimmer',Wohnzimmer:'ein Wohnzimmer',Schlafzimmer:'ein Schlafzimmer'}[n]));
   grade(needs,'Ich brauche '+names.join(' und ')+'.');
   wrong(needs,'Ich brauche eine Küche.','word');
   wrong(needs,'Ich brauche einen Küche.','article');
   wrong(needs,'Du brauchst '+names.join(' und ')+'.','address');
   const loc=neighbour.meaning.floor===0?'im Erdgeschoss':'im ersten Stock';
   grade(neighbour,'Sie wohnt '+loc+'.');
   grade(neighbour,'Meine Nachbarin wohnt '+loc+'.');
   wrong(neighbour,'Er wohnt '+loc+'.','word');
   wrong(neighbour,'Sie wohnt im dritten Stock.','word');
   wrong(neighbour,'Du wohnst '+loc+'.','address');
   wrong(floor,floor.meaning.floor===0?'Im Erdgeschoss.':'Im ersten Stock.','missing');
   if(round===0){
     assert.match(floor.cue.de,/Die Wohnung ist im dritten Stock\./u);
     assert.equal(floor.meaning.floor,0,'the caller lives on a different floor from the offered flat');
     grade(floor,'Ich wohne im Erdgeschoss.');
     wrong(floor,'Ich wohne im dritten Stock.','word');
   } else if(round===1) assert.equal(floor.meaning.floor,1,'the caller retake asks for a different fact');
   wrong({...neighbour,meaning:{...neighbour.meaning,oneSentence:true}},neighbour.example,'missing');
 }
});

test('every authored housing model and retake is understood in typing and speech',()=>{
 const check={...c.lektionen[1].guided.check,lexicon};
 for(const round of [0,1,2])for(const t of checkTurns(check,round)){
   grade(t,modelAnswer(t));
   assert.equal(spokenShown({pct:0.01,transcript:modelAnswer(t)},t),true);
   assert.equal(spokenShown({pct:1,transcript:'Eine ganz andere Antwort.'},t),false);
 }
});

test('numbers share the cardinal rule across untaught values and currency typography',()=>{
 for(const [value,word] of [[237,'zweihundertsiebenunddreißig'],[879,'achthundertneunundsiebzig'],[650,'sechshundertfuenfzig']]){
   const t=task({act:'number',subject:'Wohnung',measure:'rent',value});
   for(const a of [word[0].toUpperCase()+word.slice(1)+' Euro.',value+' EUR',value+',- Euro',value+' Euro im Monat',value+' Euro pro Monat','Sie kostet '+word+' Euro.','Die Miete ist '+value+' Euro.'])grade(t,a);
   wrong(t,(value+1)+' Euro.','word');
 }
 for(const [measure,value,unit] of [['rooms',3,'Zimmer'],['size',87,'Quadratmeter']]){
   const t=task({act:'number',subject:'Wohnung',measure,value});
   grade(t,value+' '+unit+'.');grade(t,String(value));
   wrong(t,(value+1)+' '+unit+'.','word');wrong(t,value+' Euro.','word');
 }
 const rent=task({act:'number',subject:'Wohnung',measure:'rent',value:650});
 for(const a of ['650 Euro kalt.','650 Euro warm.','650 Euro im Jahr.','650 Euro im Sommer.','650 Euro und 20 Euro.','650000 Euro.','650 Euro vielleicht.'])grade(rent,a,BEYOND);
});

test('lexical gender licenses short pronoun answers; a supplied unit can be omitted or repeated',()=>{
 for(const [subject,article,pronoun] of [['Wohnung','die','Sie'],['Haus','das','Es'],['Keller','der','Er']]){
   const t=task({act:'number',subject,measure:'rent',value:650});
   grade(t,pronoun+' kostet 650 Euro.');grade(t,article[0].toUpperCase()+article.slice(1)+' '+subject+' kostet 650 Euro.');
   grade(t,'650.');grade(t,'650 Euro.');
 }
 const t=task({act:'number',subject:'Wohnung',measure:'rooms',value:3});
 grade(t,'Sie hat drei Zimmer.');grade(t,'Drei.');
 assert.notEqual(typedResult(t,'Er hat drei Zimmer.'),'correct');
});

test('rent questions compose over the subject and its pronoun, with Sie to the landlord',()=>{
 for(const [subject,article,pronoun]of [['Wohnung','die','sie'],['Haus','das','es'],['Keller','der','er']]){
   const t=task({act:'askRent',subject});
   for(const a of ['Wie hoch ist die Miete?','Was kostet '+article+' '+subject+'?','Wie viel kostet '+pronoun+'?','Wie viel kostet '+article+' '+subject+' pro Monat?'])grade(t,a);
   wrong(t,'Was kostet deine '+subject+'?','address');
 }
 const t=task({act:'askRent',subject:'Wohnung'});
 wrong(t,'Was kostet der Wohnung?','article');
 wrong(t,'Was die Wohnung kostet?','order');
});

test('room sets accept any order, lists, articles, ein and 1; missing or extra members are named',()=>{
 const t=task({act:'rooms',subject:'Wohnung',rooms:['Küche','Badezimmer','Wohnzimmer','Schlafzimmer']});
 for(const a of ['Schlafzimmer, Küche, Badezimmer und Wohnzimmer.','Das Wohnzimmer, das Schlafzimmer, die Küche und das Badezimmer.',
   'Es gibt ein Badezimmer, eine Küche, ein Schlafzimmer und ein Wohnzimmer.','Die Wohnung hat Küche, Badezimmer, Wohnzimmer und Schlafzimmer.',
   'Sie hat eine Küche, ein Badezimmer, ein Wohnzimmer und ein Schlafzimmer.','Sie hat 1 Küche, 1 Badezimmer, 1 Wohnzimmer und 1 Schlafzimmer.'])grade(t,a);
 for(const a of ['Küche und Badezimmer.','Küche, Badezimmer, Wohnzimmer, Schlafzimmer und Garten.','Küche, Badezimmer, Wohnzimmer und Wohnzimmer.'])wrong(t,a,'word');
 wrong(t,'Küche oder Badezimmer oder Wohnzimmer oder Schlafzimmer.','task');
 wrong(t,'Sie hat einen Küche und ein Badezimmer.','article');
 for(const a of ['Sie hat zwei Küchen, ein Badezimmer, ein Wohnzimmer und ein Schlafzimmer.','Sie mag Küche und Badezimmer.','Die Wohnung hat eine große Küche.'])grade(t,a,BEYOND);
});

test('floors use ordinals and the dative, including expanded contractions and a supplied noun omitted',()=>{
 for(const [floor,word]of [[1,'ersten'],[3,'dritten'],[7,'siebten'],[24,'vierundzwanzigsten']]){
   const t=task({act:'floor',subject:'ich',floor});
   for(const a of ['Im '+word+'.','Im '+floor+'. Stock.','Ich wohne in dem '+word+' Stock.','Ich wohne auf dem '+floor+'. Stock.','Im '+word+' Stockwerk wohne ich.'])grade(t,a);
   wrong(t,'Im '+(floor+1)+'. Stock.','word');
 }
 const ground=task({act:'floor',subject:'ich',floor:0});
 grade(ground,'Im Erdgeschoss.');grade(ground,'Ich wohne im Erdgeschoss.');
 const t=task({act:'floor',subject:'ich',floor:3});
 for(const a of ['Ich wohne im dritte Stock.','Im dritte Stock.','Ich wohne in den dritten Stock.'])wrong(t,a,'article');
 for(const a of ['Ich wohne unter dem dritten Stock.','Ich wohne in Bremen im dritten Stock.'])grade(t,a,BEYOND);
});

test('ordinal morphology follows irregular stems and the t/st boundary beyond the authored facts',()=>{
 for(const [floor,word] of [[4,'viersten'],[8,'achtten'],[24,'vierundzwanzigten']]){
   const t=task({act:'floor',subject:'ich',floor});
   wrong(t,'Ich wohne im '+word+' Stock.','article');
 }
 const male=task({act:'floor',subject:'er',resident:'Vater',floor:3});
 grade(male,'Er wohnt im dritten Stock.');
 wrong(male,'Sie wohnt im dritten Stock.','word');
 grade(task({act:'floor',subject:'sie',resident:'UnbekanntesNomen',floor:3}),'Er wohnt im dritten Stock.',BEYOND);
 grade(task({act:'number',subject:'UnbekanntesNomen',measure:'rent',value:650}),'Er kostet 650 Euro.',BEYOND);
});

test('sentence demand follows fact diagnostics; spelling and case get the existing TYPO retry',()=>{
 const t=task({act:'floor',subject:'ich',floor:3,oneSentence:true});
 wrong(t,'Im dritten.','missing');wrong(t,'Im ersten.','word');
 grade(t,'ich wohne im dritten stock.','typo');
 const rooms=task({act:'rooms',subject:'Wohnung',rooms:['Küche','Wohnzimmer']});
 grade(rooms,'Die Wohnung hat eine Küche und ein Wohnzimer.','typo');
 wrong(rooms,'Die Wohnung hat einen Küche und ein Wohnzimmer.','article');
 const number=task({act:'number',subject:'Wohnung',measure:'rent',value:650,oneSentence:true});
 wrong(number,'650 Euro.','missing');wrong(number,'560 Euro.','word');
 for(const a of ['Sie kostet nicht 650 Euro.','Sie kostet keine 650 Euro.'])wrong(number,a,'task');
});

test('unknown domains, words, modifiers and reversed facts never inherit praise',()=>{
 const t=task({act:'number',subject:'Wohnung',measure:'rent',value:650});
 for(const a of ['650 Euro monatlich.','Die Wohnung bekommt 650 Euro.','650 Euro für den Garten.','Ich bin 650 Euro.'])grade(t,a,BEYOND);
 wrong(t,'Die Wohnung kostet 560 Euro.','word');
 assert.equal(typedResult({...t,meaning:{...t.meaning,domain:'future'}},'650 Euro.'),BEYOND);
});

test('later probes retain their general amount, unit and rent-question rules',()=>{
 const rent=task({act:'number',subject:'Wohnung',measure:'rent',value:879});
 grade(rent,'Die Miete beträgt 879 Euro.');wrong(rent,'Die Miete beträgt 897 Euro.','word');
 const size=task({act:'number',subject:'Wohnung',measure:'size',value:87});
 grade(size,'87 m².');grade(size,'87 m2.');wrong(size,'78 m².','word');
 const ask=task({act:'askRent',subject:'Wohnung'});grade(ask,'Wie viel ist die Miete?');
 wrong(size,'Die Wohnung sind 87 Quadratmeter groß.','verb');
 wrong(task({act:'floor',subject:'ich',floor:1}),'In den ersten Stock.','article');
});

test('supplied rent targets, bathroom synonyms and currency normalization compose without false faults',()=>{
 const ask=task({act:'askRent',subject:'Wohnung'});
 grade(ask,'Wie hoch ist die Miete für die Wohnung?');
 wrong(ask,'Wie hoch ist die Miete für das Haus?','word');
 wrong(ask,'Sag mir bitte die Miete.','address');
 const rooms=task({act:'rooms',subject:'Wohnung',rooms:['Küche','Badezimmer']});
 grade(rooms,'Eine Küche und ein Bad.');
 wrong(rooms,'Eine Küche und ein Schlafzimmer.','word');
 const rent=task({act:'number',subject:'Wohnung',measure:'rent',value:879});
 for(const a of ['879,- €','879,00 Euro','879,- EUR'])grade(rent,a);
 wrong(rent,'897,- €','word');
 wrong(rent,'Sie kostet keine 879 Euro.','task');
});

test('a subject or rent-target description is unverified when its facts were not supplied',()=>{
 const rent=task({act:'number',subject:'Wohnung',measure:'rent',value:650});
 grade(rent,'Die große Wohnung kostet 650 Euro.',BEYOND);
 const ask=task({act:'askRent',subject:'Wohnung'});
 grade(ask,'Was kostet die große Wohnung?',BEYOND);
 grade(ask,'Wie hoch ist die Miete für die große Wohnung?',BEYOND);
});

test('inherited A1.1 nouns keep their spelling and case retry without being taught again',()=>{
 assert.ok(!c.lektionen[1].wortfeld.some(w=>['Wohnung','Zimmer'].includes(w.word)));
 const rent=task({act:'number',subject:'Wohnung',measure:'rent',value:650});
 grade(rent,'Die Wohnun kostet 650 Euro.','typo');
 grade(rent,'Die wohnung kostet 650 Euro.','typo');
 grade(rent,'650 Eruo.','typo');
 const sixty=task({act:'number',subject:'Wohnung',measure:'rent',value:60});
 assert.ok(!['correct','typo'].includes(typedResult(sixty,'Sechszig Euro.')));
});
