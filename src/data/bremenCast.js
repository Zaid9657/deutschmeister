// Private Bremen presentation. Keep the shared lesson manifests and voice data intact.
// Use an existing illustrative object or an adult SVG portrait for all other settings.
function image(id,width,height,en,ar) {
  return {src:'/bremen/journey/'+id+'.webp',width,height,alt:en,ar}
}
const scene=(alt,ar)=>({src:null,srcSmall:null,alt,ar})
export const bremenSituations={
  'a1.1-l03':scene('A framed photograph on a table.','صورة مؤطّرة على طاولة.'),
  'a1.1-l04':scene('A table and chair for sale at a market.','طاولة وكرسي للبيع في السوق.'),
  'a1.1-l05':scene('A classroom board and pencils.','لوح صف وأقلام رصاص.'),
  'a1.1-l06':scene('A computer and telephone at a desk.','حاسوب وهاتف على مكتب.'),
  'a1.1-l07':scene('A bicycle and guitar for leisure time.','درّاجة وغيتار لوقت الفراغ.'),
  'a1.1-l08':scene('A clock and a calendar for appointments.','ساعة وتقويم للمواعيد.'),
  'a1.1-l11':scene('An alarm clock, coffee and a bag for the day.','ساعة منبّه وقهوة وحقيبة لبداية اليوم.'),
  'a1.1-l01':image(2,640,427,'Ana checks in with Frau Kaya at reception in Bremen.','آنا تسجّل وصولها مع السيّدة كايا في مكتب الاستقبال في بريمن.'),
  'a1.1-l02':image(1,640,320,'Ana speaks to Herr Weber at the registration desk.','آنا تتحدّث مع السيّد فيبر في مكتب التسجيل.'),
  'a1.1-l09':image(3,580,387,'Ana orders a coffee.','آنا تطلب قهوة.'),
  'a1.1-l10':image(0,872,581,'Ana in Bremen with a tram outside the town hall.','آنا في بريمن وبجانبها ترام أمام مبنى البلدية.'),
  'a1.1-l12':image(4,640,427,'Ana and friends celebrate a birthday.','آنا وأصدقاؤها يحتفلون بعيد ميلاد.')
}
export const bremenPortraits={
  Ana:{src:'/bremen/journey/0.webp',position:'34% 11%'},
  'Frau Kaya':{src:'/bremen/journey/2.webp',position:'15% 11%'},
  'Herr Weber':{src:'/bremen/journey/1.webp',position:'68% 12%'}
}
