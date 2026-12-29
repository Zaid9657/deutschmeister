import { ALL_LEVELS, COURSE_PRO_DAYS as days, SELLABLE_LEVELS as sale } from '../data/pricing.js'
import { sceneFor, lessonExample, scenes, exercises, courseQuote, matchLevels, practiceCalendar } from '../../../src/lib/courseDiscovery.js'
import { a1Offer, a1Terms } from '../../../src/lib/a1Offer.js'
import { LAUNCH_ENDS_AT, isLaunchActive } from '../data/pricing.js'
import { courseSignal, shopClient } from './shopSignals.js'
import { readSavedCourse, saveCourse, forgetSavedCourse, SAVED_COURSE_DAYS, SAVED_COURSE_KEY } from '../../../src/lib/savedCourse.js'
import { turns } from '../components/bremen/conversation-turns.js'
import { track } from './track.js'
import { claimBremenPrompt } from '../../../src/lib/bremenPrompt.js'
import { readyOffer, wantsReturn } from './courseOfferState.js'
import { explainLaunch } from './launchHint.js'

const ar = document.documentElement.lang === 'ar'
const t = (a, e) => ar ? a : e
const base = ar ? '/ar' : ''
const params = new URLSearchParams(location.search)
const goal = Object.prototype.hasOwnProperty.call(scenes,params.get('goal')) ? params.get('goal') : ''
const courseLink = (level, scene) => base+'/courses/'+level.replace('.','-')+'/'+(scene?'?goal='+scene:'')
const today = date=>new Intl.DateTimeFormat(t('ar-EG-u-nu-latn','en-GB'),{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'}).format(date)
const cash = n=>'€'+n.toFixed(Number.isInteger(n)?0:2)
const nav = (label,url,cls='link')=>element('a',{href:url,class:'jd-'+cls},label)
const btn = (label,fn,cls='link')=>element('button',{class:'jd-'+cls,type:'button',onclick:fn},label)
const box = (cls,...parts)=>element('div',{class:'jd-'+cls},...parts)
const say = text=>element('bdi',{dir:'ltr',lang:'de',translate:'no'},text)
const ltr = text=>element('bdi',{dir:'ltr'},text)
const picture = key=>element('img',{src:'/bremen/journey/'+scenes[key][1]+'.webp',alt:'',decoding:'async'})
const status = ()=>element('p',{role:'status',class:'jd-note'})
const note = text=>element('small',{},text)
const heading = text=>element('strong',{class:'jd-title'},text)
function element(tag,attributes,...parts) {
  const node=document.createElement(tag)
  for(const [key,value] of Object.entries(attributes)) {
    if(key.startsWith('on')) node.addEventListener(key.slice(2),value)
    else node.setAttribute(key,value)
  }
  node.append(...parts)
  return node
}
function download(file,type,value) {
  const url=URL.createObjectURL(new Blob([value],{type:type+';charset=UTF-8'}))
  const link=element('a',{href:url,download:file})
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function takeaways(level,key,all=false) {
  const result=status()
  const card=btn(t('نزّل بطاقة المراجعة','Save a practice card'),()=>{
    const entries=all?turns:[lessonExample(key)]
    track('practice_card_requested',{surface:'practice',level,choice:'notes'})
    const text=entries.map(({question,answer,reply})=>question+'\n'+(answer||reply)).join('\n\n')
    download('DeutschMeister-'+level+'.txt','text/plain','DeutschMeister  ·  '+level.toUpperCase()+'\n\n'+text+'\n')
    result.textContent=t('إذا ما ظهر الملف، بتقدر تنسخ الجمل من هون.','If the file did not open, you can copy the lines here.')
    result.append(element('span',{class:'jd-lines',lang:'de',dir:'ltr'},text))
  })
  const reminder=btn(t('أضف تذكير لبكرا','Add a reminder for tomorrow'),()=>{
    track('practice_card_requested',{surface:'practice',level,choice:'calendar'})
    download('DeutschMeister-'+level+'.ics','text/calendar',practiceCalendar(level,Date.now(),key))
    result.textContent=t('افتح الملف واحفظ الموعد بتقويمك. بكرا الساعة 6 المسا بتوقيتك لمدة 10 دقائق.','Open the file and save it to your calendar. Ten minutes at 6 pm tomorrow, your local time.')
  })
  return box('extras',box('flex',card,reminder),result)
}
function help(level) {
  const panel=element('dialog',{class:'jd-help','aria-label':t('أسئلة سريعة','Quick answers')})
  const close=btn(t('إغلاق','Close'),()=>panel.close())
  const free=level==='a1.2'?t('في عيّنة محادثة من A1.2. بتقدر تجرّب الدرس الأول كامل من A1.1.','A1.2 offers a conversation preview. Try the full first lesson of A1.1 for free.')
    :level==='a1.1'?t('الدرس الأول كامل، بلا حساب.','All of lesson one, without an account.'):t('الجزء الأول من هالدورة، بلا حساب.','The first part of this course, without an account.')
  panel.append(box('flex',heading(t('قبل ما تختار','Before you decide')),close))
  for (const [question,answer] of [
    [t('شو بقدر أجرّب مجانًا؟','What can I try free?'),free],
    [t('شو بضلّ معي؟','What do I keep?'),t('تظل الدورة اللي اخترتها بحسابك. دفعة واحدة، بدون تجديد تلقائي.','The chosen course stays in your account. Pay once, with no automatic renewal.')],
    [t('شو حدود التدريب بالذكاء الاصطناعي؟','What are the AI practice limits?'),t('إلك حدود الاستخدام المدفوعة لمدة '+days+' يوم. بعدها بترجع للحدود المجانية.','Paid usage limits apply for '+days+' days, then the free limits return.')],
    [t('شو نوع الشهادة؟','Which certificate?'),t('شهادة مشاركة بعد إكمال المتطلبات، وما بتحلّ محل امتحان اللغة الرسمي.','A participation certificate after meeting the course requirements. It does not replace an official language exam.')]
  ]) panel.append(element('details',{},element('summary',{},question),element('p',{},answer)))
  panel.append(nav(t('تأكّد من مستواك مجانًا','Check your level for free'),'/level-test/'+(ar?'?ui=ar':'')))
  panel.addEventListener('click',e=>{if(e.target===panel) {
    const rect=panel.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom) panel.close()
  }})
  return box('assist',btn(t('عندك سؤال؟','Questions?'),()=>{panel.showModal();track('course_help_opened',{surface:'offer',level})}),panel)
}
function forgotLevel(level) {
  if (!forgetSavedCourse())return false
  courseSignal('cancelled', level)
  return true
}
const ribbon = document.querySelector('[data-saved-level]')
function updateSaved() {
  const current=readSavedCourse()
  if(ribbon) {
    ribbon.hidden=!current
    ribbon.replaceChildren()
    if(current) {
      const {level}=current
      ribbon.append(element('strong',{},t('اختيارك المحفوظ ','Your saved choice '),ltr(level.toUpperCase())),
        nav(t('راجع السعر','Review price'),base+'/pricing/?level='+level+'#quote'),
        nav(t('ارجع للدورة','Return to course'),courseLink(level)),
        btn(t('إزالة','Remove'),()=>{if(forgotLevel(level))updateSaved()}))
    }
  }
  for(const area of document.querySelectorAll('[data-save-choice]')) {
    const level=area.dataset.saveChoice
    if(!sale.includes(level))continue
    const saved=current?.level===level
    const text=status()
    const control=btn(saved?t('إزالة الاختيار المحفوظ','Remove saved choice'):t('احفظ اختياري','Save my choice'),()=>{
      const ok=saved?forgetSavedCourse():saveCourse(level)
      if(!ok){text.textContent=t('التخزين غير متاح بهالمتصفح.','Storage is unavailable in this browser.');return}
      courseSignal(saved?'cancelled':'saved',level)
      track('course_choice_saved',{level,choice:saved?'removed':'saved',surface:'offer'})
      updateSaved()
      area.querySelector('button')?.focus({preventScroll:true})
      area.querySelector('[role=status]').textContent=saved?t('انحذف الاختيار.','Choice removed.'):t('تم الحفظ على هالجهاز.','Saved on this device.')
    },'soft')
    area.replaceChildren(box('flex',control,help(level)),note(t('خيار واحد على هالجهاز لـ '+SAVED_COURSE_DAYS+' أيام. السعر عند الشراء.','One choice on this device for '+SAVED_COURSE_DAYS+' days. The price at checkout applies.')),text)
  }
}

function centerCurrent(chips) {
  const active=chips.querySelector('[aria-pressed=true]')
  if(!active)return
  const {left,width}=chips.getBoundingClientRect()
  const rect=active.getBoundingClientRect()
  chips.scrollLeft+=rect.left-left+(rect.width-width)/2
}
function catalogue(root) {
  const rows=[...document.querySelectorAll('[data-guide]')]
  const search=element('input',{type:'search',placeholder:t('ابحث عن موقف، مثل طبيب أو اجتماع','Search by situation, e.g. doctor or meeting'),'aria-label':t('ابحث بالدورات','Search courses'),maxlength:70,autocomplete:'off'})
  const result=status(), suggested=box('suggestion'), chips=box('flex'),levels=box('flex')
  let chosen=goal || 'start',band=''
  const labels=new Map()
  for (const row of rows) {
    const level=row.dataset.guide
    labels.set(level,row.querySelector('strong').textContent)
    const guide=row.querySelector('[data-details]')
    const key=sceneFor(level)
    if(!key) continue
    guide.prepend(picture(key))
    const sample=lessonExample(key)
    guide.querySelector('strong').append(element('small',{lang:'de',translate:'no',dir:'ltr'},sample.question))
  }
  function show() {
    const matches=matchLevels(search.value,band)
    const key=matches.includes(scenes[chosen][0])?chosen:sceneFor(matches[0])
    rows.forEach(row=>{row.hidden=!matches.includes(row.dataset.guide)})
    for(const group of document.querySelectorAll('.goal-picker [role=group]'))group.hidden=!group.querySelector('[data-guide]:not([hidden])')
    for (const button of chips.children)button.setAttribute('aria-pressed',String(button.dataset.goal===key))
    for (const button of levels.children)button.setAttribute('aria-pressed',String(button.dataset.band===band))
    result.textContent=matches.length?t('عدد النتائج ','Courses found ')+matches.length:t('ما لقينا نتيجة. جرّب كلمة ثانية أو غيّر المستوى.','No results. Try a different word or level.')
    suggested.hidden=!matches.length
    if(!matches.length)return
    const level=scenes[key][0], {question,reply}=lessonExample(key)
    const go=nav(t('جرّب الموقف','Try this situation'),courseLink(level,key),'primary')
    go.addEventListener('click',()=>track('course_selected',{choice:key,surface:'goal_picker',level}))
    suggested.replaceChildren(picture(key),box('info',
      box('tag',ltr(level.toUpperCase()),' · '+t('اقتراح حسب هدفك','Suggested for your goal')),
      heading(labels.get(level)),element('p',{},exercises[key][ar?4:5]),
      box('quote',say(question),say(reply)),
      box('flex',go,nav(t('السعر والتفاصيل','Price and terms'),base+'/pricing/?level='+level+'#quote'))))
  }
  for(const [key,details] of Object.entries(scenes)) {
    const control=btn(details[ar?2:3],()=>{chosen=key;search.value='';band='';show()},'chip')
    control.dataset.goal=key
    chips.append(control)
  }
  for(const code of ['',...new Set(ALL_LEVELS.map(l=>l.split('.')[0]))]) {
    const control=btn(code?code.toUpperCase():t('الكل','All'),()=>{band=code;show()},'chip')
    control.dataset.band=code
    levels.append(control)
  }
  search.addEventListener('input',show)
  root.append(chips,suggested,box('search',search,levels,result))
  show()
  if(goal) centerCurrent(chips)
}

// Optional, below the individual course action. Guests can review the pair.
// Returning learners see the balance only after an authenticated order check.
function pairOption(container,level) {
  if(!container || !['a1.1','a1.2'].includes(level) || !isLaunchActive())return
  const area=element('div',{class:'jd jd-pair','data-a1-choice':level})
  container.append(area)
  const lang=ar?'ar':'en'
  shopClient().then(client=>a1Offer(client,lang,{allowGuest:true})).then(offer=>{
    if(!area.isConnected || !offer.available || !isLaunchActive())return
    const upgrade=offer.kind==='upgrade'
    const terms=a1Terms(lang)
    const destination=(offer.guest?'/signup':'/subscription')+'?buy=a1_launch_pair'+(ar?'&ui=ar':'')
    const label=upgrade?t('أضف A1.2','Add A1.2'):t('باقة الدورتين','Both courses')
    const amount=upgrade?terms.upgrade:terms.pair
    const reason=upgrade
      ? t('حسبنالك '+terms.credit+' اللي دفعتها. مدة التدريب الذكي بتضلّ زي ما هي.','Your '+terms.credit+' payment counts toward the bundle. Your AI period stays unchanged.')
      : t('وفّر '+terms.saving+' مقارنة بشراء الدورتين كل واحدة لحالها.','Save '+terms.saving+' compared with buying the two courses separately.')
    const line=element('strong',{},label)
    if(!upgrade) {
      line.append(' ',ltr('A1.1 + A1.2'))
      line.prepend(element('span',{class:'jd-recommended'},t('نوصي بها لإكمال مستوى A1','Recommended for the full A1 level')))
    }
    area.append(box('pair-title',line,ltr(amount)),note(reason),
      note(t('دفعة واحدة شاملة الضريبة. لغاية '+terms.date+' بتوقيت برلين.','One payment including VAT. Until '+terms.date+' Berlin time.')),
      nav(upgrade?t('راجع الترقية','Review upgrade'):t('راجع الباقة','Review bundle'),destination))
  }).catch(()=>area.remove())
}
function expirePair() {
  const delay=Date.parse(LAUNCH_ENDS_AT)+1000-Date.now()
  if(delay<=0)document.querySelectorAll('[data-a1-choice]').forEach(area=>area.remove())
  else setTimeout(expirePair,Math.min(delay,2147483647))
}
expirePair()
window.addEventListener('pageshow',()=>{
  if(!isLaunchActive())document.querySelectorAll('[data-a1-choice]').forEach(area=>area.remove())
})
window.addEventListener('storage',event=>{
  if(event.key===null || /^sb-.*-auth-token$/.test(event.key)){
    document.querySelectorAll('[data-a1-choice]').forEach(area=>{
      const container=area.parentElement
      area.remove()
      pairOption(container,area.dataset.a1Choice)
    })
  }
})
function example(root) {
  const level=root.dataset.level,key=sceneFor(level,goal)
  if(!key)return
  const {question,reply}=lessonExample(key)
  const [correct,other]=exercises[key]
  const answers=box('answers'),feedback=status(),after=box('after')
  const ask=element('strong',{lang:'de',dir:'ltr'},question)
  const choices=ALL_LEVELS.indexOf(level)%2===0?[other,correct]:[correct,other]
  for(const answer of choices) {
    const choice=btn(say(answer),()=>{
      const hit=answer===reply
      track('course_sample_answered',{level,result:hit?'correct':'wrong',choice:key,surface:'course_sample'})
      for (const op of answers.children) {
        op.classList.remove('jd-right','jd-wrong')
        if(hit)op.disabled=true
      }
      choice.classList.add(hit?'jd-right':'jd-wrong')
      feedback.textContent=hit?t('صح! اخترت الردّ المناسب. جرّب تحكيه بدون ما تقرأه.','Good choice. Try saying it without looking.'):exercises[key][ar?2:3]
      if(hit){
        const redo=btn(t('جرّب كمان مرة','Try again'),()=>{
          after.replaceChildren()
          feedback.textContent=''
          for(const op of answers.children){op.disabled=false;op.classList.remove('jd-right','jd-wrong')}
          answers.firstChild.focus()
        })
        after.replaceChildren(takeaways(level,key),redo)
      }
    },'option')
    choice.dataset.response=String(choices.indexOf(answer))
    answers.append(choice)
  }
  root.append(picture(key),box('practice',box('tag',t('تجربة سريعة · ','Quick practice · ')+scenes[key][ar?2:3]),
    element('p',{},exercises[key][ar?4:5]),ask,answers,feedback,after))
  const hero=root.closest('.c4-level-hero')
  const offer=hero?.querySelector('[data-buy-start]')
  if(sale.includes(level))courseSignal('viewed',level)
  // A bundle is an alternative to this purchase, not a second price inside its card.
  pairOption(hero,level)
  if (offer?.querySelector('button[data-course-variant]')) {
    explainLaunch(offer.querySelector('[data-course-price-display]'), offer.querySelector('.c4-tax-note[data-buyer-only]'), level, ar)
  }
  const sibling=hero?.querySelector(':scope > img')
  if(sibling)sibling.hidden=true
}
// A return to a price the visitor has actually seen. Never observe or
// cancel navigation, and never turn a bookmark into a checkout intent.
function offerBookmark(root) {
  const level=root.dataset.level
  const start=root.closest('[data-course-offer]')?.querySelector('[data-buy-start]')
  const target=start?.querySelector('[data-save-choice]')
  const door=start?.querySelector('button[data-course-variant]')
  if (!sale.includes(level) || !target || !door || target.dataset.saveChoice!==level) return
  const phone=matchMedia('(max-width: 800px)')
  const interest={seen:false,passed:false,peak:scrollY,last:scrollY}
  let finished=false, card=null, watch=null
  const available=()=>!document.hidden && document.readyState!=='loading' && target.isConnected &&
    readyOffer(start) && target.getClientRects().length &&
    !root.querySelector('.jd-wrong') && !document.querySelector('[data-course-return-bar]') &&
    Boolean(start.querySelector('[data-anon-only][data-buy-next]')?.getClientRects().length)
  const dismiss=()=>{
    if(!card)return
    watch?.disconnect()
    if(card.open)card.close()
    card.remove()
    card=null
  }
  function show() {
    const inline=phone.matches
    if(finished || !interest.seen || !available() || readSavedCourse() || document.querySelector('dialog[open]'))return
    if(!inline && typeof window.HTMLDialogElement?.prototype?.showModal!=='function')return
    const title=element('h2',{id:'jd-exit-title',class:'jd-title'},t('نحفظلك الدورة لبعدين؟','Keep this course for later?'))
    const text=element('p',{},t('احفظ ','Save '),ltr(level.toUpperCase()),
      t(' على هالجهاز لـ '+SAVED_COURSE_DAYS+' أيام، بدون حساب. السعر عند الشراء.',
        ' on this device for '+SAVED_COURSE_DAYS+' days. No account needed. The price at checkout applies.'))
    const response=status()
    const save=btn(t('احفظ اختياري','Save my choice'),()=>{
      if(!available() || readSavedCourse()){dismiss();return}
      if(!saveCourse(level)){response.textContent=t('التخزين غير متاح بهالمتصفح.','Storage is unavailable in this browser.');return}
      courseSignal('saved',level)
      track('course_choice_saved',{level,choice:'saved',surface:'offer'})
      updateSaved()
      title.textContent=t('حفظنا اختيارك','Your choice is saved')
      save.remove()
      leave.textContent=t('كمّل التصفّح','Keep browsing')
      leave.focus({preventScroll:true})
    },'primary')
    const leave=btn(t('لا شكرًا، كمّل التصفّح','No thanks, keep browsing'),dismiss)
    const close=btn('×',dismiss,'soft')
    close.setAttribute('aria-label',t('إغلاق','Close'))
    const copy=box('exit-copy',box('flex',note(t('قبل ما تطلع','You choose what to keep')),close),title,text,save,response,leave)
    const host=element(inline?'aside':'dialog',{class:'jd jd-exit','data-course-exit':level,'aria-labelledby':title.id},picture(sceneFor(level,goal)),copy)
    if(!claimBremenPrompt('exit')){finished=true;return}
    finished=true
    card=host
    if(inline)target.before(host)
    else {
      document.body.append(host)
      host.addEventListener('close',dismiss)
      host.showModal()
    }
    watch=new MutationObserver(()=>{
      if(card && !available())dismiss()
      if(!card)watch.disconnect()
    })
    watch.observe(start.closest('[data-course-offer]'),{subtree:true,childList:true,attributes:true,attributeFilter:['class','disabled','aria-busy','hidden']})
  }
  const check=()=>{
    if(finished)return
    const rect=door.getBoundingClientRect()
    if(rect.top>=64 && rect.bottom<innerHeight && available())interest.seen=true
    if(interest.seen && rect.bottom<0)interest.passed=true
    if(phone.matches && wantsReturn(interest,scrollY,target.getBoundingClientRect().top,innerHeight))show()
    interest.peak=Math.max(interest.peak,scrollY)
    interest.last=scrollY
  }
  window.addEventListener('load',check)
  window.addEventListener('pageshow',check)
  window.addEventListener('scroll',check,{passive:true})
  document.addEventListener('mouseout',event=>{
    if(!phone.matches && event.relatedTarget===null && event.clientY<=2 && performance.now()>3500)show()
  })
  document.addEventListener('click',e=>{
    if(e.target.closest?.('[data-course-variant], [data-save-choice] .jd-soft')){finished=true;dismiss()}
  },true)
  window.addEventListener('storage',e=>{if(e.key===SAVED_COURSE_KEY || e.key===null || /^sb-.*-auth-token$/.test(e.key)){finished=true;dismiss()}})
  window.addEventListener('pagehide',dismiss)
}
function showPrices(root) {
  const controls=box('flex'),offer=box('offer'),summary=box('quote-text')
  const caption=element('p',{'aria-live':'polite',class:'jd-caption'})
  const saved=readSavedCourse()
  let selected=sale.includes(params.get('level'))?params.get('level'):scenes[goal]?.[0]||saved?.level||sale[0]
  if(!selected)return
  root.id='quote'
  function render() {
    const {cost:baseCost,difference,offer:launch,planned,end}=courseQuote(selected)
    const cost=globalThis.dmPartner?.quote(selected)?.amount ?? baseCost
    const hint=globalThis.dmPartner?.hint(selected,Date.now(),ar?'ar':'en')
    const key=sceneFor(selected,goal)
    const img=picture(key)
    const price=box('price',ltr(cash(cost)),note(t('دفعة واحدة، شاملة الضريبة','One payment, VAT included')))
    const text=box('terms')
    if(hint)text.append(note(hint))
    if(launch) {
      text.append(element('strong',{},t('فرق السعر ','Price difference '),ltr(cash(difference)),t(' عن السعر المخطط',' vs the planned price')),
        element('p',{},t('سعر الإطلاق لغاية ','Launch price until '),today(end),t(' بتوقيت برلين. السعر المخطط من ',' Berlin time. Planned from '),today(end+1000),' · ',ltr(cash(planned))))
    }
    const save=element('div',{'data-save-choice':selected})
    const link=nav(t('تفاصيل الدورة','Course details'),courseLink(selected,key))
    summary.replaceChildren(box('tag',ltr(selected.toUpperCase()),' · '+scenes[key][ar?2:3]),heading(exercises[key][ar?4:5]),
      price,text,element('p',{},t('الدورة بتضلّ إلك. التدريب بالذكاء الاصطناعي بحدود مدفوعة لـ '+days+' يوم، بعدها بترجع للحدود المجانية.','Keep the course. AI Practice uses paid limits for '+days+' days, then returns to free limits.')),
      box('flex',nav(t('قارن أسعار الدورات','Compare prices'),'#all-offers','primary'),link),save)
    pairOption(summary,selected)
    offer.replaceChildren(box('feature',img,box('quote',say(lessonExample(key).question),say(lessonExample(key).reply))),summary)
    for(const button of controls.querySelectorAll('button[data-level]'))button.setAttribute('aria-pressed',String(button.dataset.level===selected))
    caption.textContent=selected.toUpperCase()+' · '+cash(cost)
    updateSaved()
  }
  for(const level of sale) {
    const button=btn(ltr(level.toUpperCase()),()=>{
      selected=level
      render()
      track('course_selected',{surface:'price_compare',level})
    },'chip')
    button.dataset.level=level
    controls.append(button)
  }
  const ladder=document.querySelector('[data-course-comparison]')
  if(ladder) {
    ladder.id='all-offers'
    controls.prepend(nav(t('كل الأسعار','All prices'),'#all-offers','chip'))
  }
  root.append(controls,offer,caption)
  render()
  centerCurrent(controls)
  const intro=document.querySelector('.pricing-intro > div')
  if(intro){
    const details=box('more',...intro.querySelectorAll(':scope > :not(h1)'))
    root.after(details)
  }
  let last=courseQuote(selected).offer
  const refresh=()=>{
    if(last!==courseQuote(selected).offer){last=!last;render()}
  }
  window.addEventListener('dm-partner-change',render)
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',refresh)
  const wait=courseQuote(selected).end-Date.now()+1200
  if(wait>0&&wait<2147483647)setTimeout(refresh,wait)
}
for (const root of document.querySelectorAll('[data-discovery]')) {
  if(root.dataset.discovery==='example'){example(root);offerBookmark(root)}
  if(root.dataset.discovery==='catalogue')catalogue(root)
  if(root.dataset.discovery==='price')showPrices(root)
}
const stop=[...document.querySelectorAll('[data-bremen-conversation] [data-success]')].at(-1)
if(stop){
  const popup=element('dialog',{class:'jd-help','aria-label':t('بطاقة مراجعة','Practice card')})
  const close=btn(t('إغلاق','Close'),()=>popup.close())
  popup.append(box('flex',heading(t('جرّبها باسمك','Try your name')),close))
  const own=element('input',{type:'text',maxlength:36,placeholder:'Ana',autocomplete:'off',spellcheck:'false',dir:'auto','aria-label':t('اسم أو اسم مستعار اختياري','Optional first name or nickname')})
  const myReply=say(turns[0].answer)
  own.addEventListener('input',()=>{myReply.textContent='Ich heiße '+(own.value.trim()||'Ana')+'.'})
  popup.append(note(t('اسم مستعار اختياري، ما بنحفظه ولا بنرسله.','Optional nickname. It stays here and is never saved.')),own)
  turns.forEach((turn,i)=>popup.append(box('quote',say(turn.question),i===0?myReply:say(turn.answer))))
  popup.append(takeaways('a1.1','start',true))
  popup.addEventListener('close',()=>{own.value='';myReply.textContent=turns[0].answer})
  const reveal=box('gift',btn(t('خد جُمَلك الثلاث معك','Take your three sentences with you'),()=>popup.showModal()),popup)
  reveal.classList.add('jd')
  stop.append(reveal)
}
updateSaved()
window.addEventListener('storage',e=>{if(!e.key||e.key===SAVED_COURSE_KEY)updateSaved()})
window.addEventListener('pageshow',e=>{if(e.persisted)updateSaved()})
