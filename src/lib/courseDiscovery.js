import { ALL_LEVELS, SELLABLE_LEVELS, currentPrice, regularPrice, isLaunchActive, LAUNCH_ENDS_AT } from '../data/pricing.js'
import { courseGuide } from '../data/courseGuide.js'

// Only these labels leave the picker. Search terms and learner answers stay in this document.
export const scenes = {
  start: ['a1.1',2, 'التعارف', 'Introductions'],
  cafe: ['a1.1',3, 'المقهى', 'At the café'],
  town: ['a1.2',0,'في المدينة','Getting around'],
  date: ['a2.1',6,'تغيير موعد','Appointments'],
  office: ['a2.2',1,'المعاملات','Paperwork'],
  work: ['b1.1',5,'فريق العمل','Teamwork'],
  discuss: ['b1.2',3,'النقاش','Discussions'],
  propose: ['b2.1',7,'تقديم اقتراح','Proposals'],
  decide: ['b2.2',5,'التفاوض','Negotiations'],
}

export const exercises = {
  start:['Ich heiße Ana.', 'Ich wohne in Bremen.', 'الجواب الثاني يحكي عن السكن. جرّب تحكي اسمك.', 'Wohnen tells us where you live. Try giving your name.','عرّف عن نفسك في الاستقبال.', 'Introduce yourself at reception.'],
  cafe:['Einen Kaffee, bitte.', 'Die Rechnung, bitte.', 'طلبت الفاتورة. أي جواب بطلب القهوة؟', 'You asked for the bill. Which reply orders coffee?', 'اطلب قهوة من النادل.', 'Order a coffee.'],
  town:['Gehen Sie geradeaus.', 'Um vier Uhr.', 'أعطيت وقتًا. المطلوب اتجاه.', 'You gave a time. Try a direction.', 'دلّ شخص على الطريق للبلدية.', 'Give directions to the town hall.'],
  date:['Ja, um zehn Uhr.', 'Ich heiße Ana.', 'هنا بدك تأكد الموعد، مش تعرّف عن نفسك.', 'Try confirming a time instead of giving a name.', 'أكّد موعد الجمعة.', 'Confirm a Friday appointment.'],
  office:['Bis Montag.', 'Weil ich arbeite.', 'السؤال عن آخر موعد. جرّب ذكر يوم.', 'The question asks for a deadline. Try a day.', 'حدّد آخر موعد للرد.', 'Give a response deadline.'],
  work:['Ich kann das übernehmen.', 'Das war letzte Woche.', 'السؤال عن الشخص المسؤول. جرّب تعرض المساعدة.', 'The team asks who can take this on. Offer to help.', 'تطوّع لمهمّة بالاجتماع.', 'Volunteer for a task in a meeting.'],
  discuss:['Wie siehst du das denn?', 'Darüber reden wir nicht.', 'اختار جواب بيفتح مجال للنقاش.', 'Try keeping the discussion open.', 'اطلب من زميلك يشرح رأيه المختلف.', 'Invite a colleague to explain their view.'],
  propose:['Die Kosten sind zu hoch.', 'Es gibt nur Vorteile.', 'المطلوب اعتراض، جرّب تذكر مشكلة محدّدة.', 'Give a specific objection to the proposal.', 'وضّح شو المشكلة بالاقتراح.', 'Explain an objection to a proposal.'],
  decide:['Ja, wenn wir den Termin verschieben.', 'Das kommt gar nicht infrage.', 'هذا رفض قاطع. جرّب توافق بشرط.', 'That rules it out. Try agreeing on one condition.', 'وافق على حلّ وسط بشرط.', 'Accept a compromise on one condition.'],
}
const keywords = [
  'اسم استقبال تعارف عرف مبتدئ مبتدئين من الصفر قهوه كافيه مقهى مطعم نزل فندق name hostel café coffee beginner',
  'مدينه سكن طريق اتجاهات بيت شقه مواصلات قطار وين شارع بلديه bus town apartment housing directions travel',
  'طبيب دكتور صحه صيدليه موعد مواعيد مرض علاج عياده hospital doctor clinic health pharmacy',
  'رساله رسائل خطاب ايميل بريد معاملات طلب دائره بلديه اوراق تسليم مؤسسه email schreiben delivery letter office',
  'شغل عمل فريق وظيفه زملاء شركه مهام اجتماع مشروع job office meeting beruf arbeit work',
  'نقاش رأي اعتراض اختلاف مواصلات disagree transport argument',
  'توصيه اقتراح انصح مقارنه عرض solution presentation defend recommendation',
  'تفاوض حلول وسط اتفاق صفقة مفاوضات negotiate agreement compromise'
]
function normalize(value) {
  return String(value).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[أإآ]/gu,'ا').replace(/ة/gu,'ه').replace(/ى/gu,'ي').replace(/ـ/gu,'')
    .replace(/[._-]/gu,'').replace(/(^|\s)ال(?=[\u0600-\u06ff])/gu,'$1').trim()
}
const index = ALL_LEVELS.map((level,i) => {
  const { title, titleDe, copy, copyDe, say } = courseGuide[level]
  return normalize([level,keywords[i],title,titleDe,copy,copyDe,say].join(' '))
})
export function matchLevels(query='',band='') {
  const words = normalize(query).split(/\s+/)
  return ALL_LEVELS.filter((level,i)=>level.startsWith(band) && words.every(word=>index[i].includes(word)))
}
export function sceneFor(level,goal) {
  const main = Object.keys(scenes).find(key=>scenes[key][0]===level)
  return Object.prototype.hasOwnProperty.call(scenes,goal) && scenes[goal][0]===level ? goal : main
}
export function lessonExample(goal) {
  if(!Object.prototype.hasOwnProperty.call(scenes,goal)) return null
  return { question:goal==='cafe'?'Was möchten Sie trinken?':courseGuide[scenes[goal][0]].say, reply:exercises[goal][0] }
}
export function courseQuote(level,now=Date.now()) {
  if(!SELLABLE_LEVELS.includes(level)) return null
  const cost=currentPrice(level,now), planned=regularPrice(level)
  return {cost,planned,difference:planned-cost,offer:isLaunchActive(now),end:Date.parse(LAUNCH_ENDS_AT)}
}
export function practiceCalendar(level,now=Date.now(),goal) {
  if (!ALL_LEVELS.includes(level)) return null
  const when=new Date(now)
  when.setDate(when.getDate()+1)
  when.setHours(18,0,0,0)
  const stamp=d=>d.toISOString().replaceAll(/[-:]/g,'').slice(0,15)+'Z'
  const start=stamp(when)
  const {question,reply}=lessonExample(sceneFor(level,goal))
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DeutschMeister//Practice//EN','BEGIN:VEVENT',
    'UID:'+level+'-'+start+'@deutsch-meister.de','DTSTAMP:'+stamp(new Date(now)),
    'DTSTART:'+start,'DURATION:PT10M','SUMMARY:DeutschMeister '+level.toUpperCase(),
    'DESCRIPTION:'+question+'\\n'+reply.replaceAll(',','\\,'),'END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
