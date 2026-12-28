// Deliberately pure. No scheduled function, storage, address, recipient lookup or sending.
// Input is a synthetic journey / must be rebuilt from verified state for any future live adapter.
const day=86400000
const waits={signup:day,viewed:day,saved:day,checkout:7200000}
const titles={
  signup:['أول تمرين جاهز إلك','Your first exercise is ready'],
  viewed:['لسّه بتفكّر بالمستوى المناسب؟','Still choosing a level?'],
  saved:['ارجع لاختيارك المحفوظ','Return to your saved course'],
  checkout:['بدك تراجع طلبك؟','Would you like to review your order?']
}
const copy={
  signup:['ابدأ بأول محادثة في بريمن وجرّب جوابك مجانًا.','Try your first conversation in Bremen for free.'],
  viewed:['شوف مثال من المستوى أو جرّب اختبار تحديد المستوى مجانًا.','See an example or check your level for free.'],
  saved:['شوف محتوى الدورة وسعرها الحالي قبل ما تقرر.','Review the course and its current price before deciding.'],
  checkout:['اخترت دورة وما اكتمل الطلب. تأكّد من السعر بحسابك قبل ما تكمّل.','Your order is incomplete. Check your current price before continuing.']
}
export function recoveryDraft(snapshot,now=Date.now()){
  const { marketingOptIn, unsubscribed, order, hasAccess, events, previous, locale, level }=snapshot||{}
  if(marketingOptIn!==true||unsubscribed!==false||order!=='none'||hasAccess!==false||
    !Number.isSafeInteger(now)||!['ar','en'].includes(locale)||!/^[ab][12]\.[12]$/.test(level)||
    !Array.isArray(events)||!Array.isArray(previous))return null
  const stop=event=>!event||!Number.isSafeInteger(event.at)||event.at<0||now<event.at
  if(events.some(stop)||previous.some(stop)||previous.some(p=>now-p.at<3*day))return null
  // Only the most advanced intent wins. A newer activity postpones any older reminder.
  const relevant=events.filter(e=>now-e.at<7*day)
  if (relevant.some(e=>!Object.prototype.hasOwnProperty.call(waits,e.type)))return null
  const priority=Object.keys(waits).reverse().find(type=>relevant.some(e=>e.type===type))
  if (!priority||now-Math.max(...relevant.map(e=>e.at))<waits[priority]||previous.some(p=>p.type===priority&&p.level===level))return null
  const i=locale==='ar'?0:1,base=i?'':'/ar'
  return { type:priority,level,subject:titles[priority][i],copy:copy[priority][i],destination:priority==='signup'?base+'/':base+'/courses/'+level.replace('.','-')+'/',requiresSuppressionCheck:true }
}
