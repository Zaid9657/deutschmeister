import { useState } from 'react'
import { useSubscription } from '../../contexts/SubscriptionContext'
import { safeGet } from '../../utils/safeStorage.js'
import { track } from '../../lib/analytics'
import useUiText from '../../hooks/useUiText.js'

// The existing opt-in form is separate from consented private course analytics.
// Neither completion nor a rating grants publication permission.
export default function CourseRating({level, lessonDone = false, courseDone = false}) {
  const {lang,say}=useUiText()
  const { accountVerified, loading, hasLevelAccess }=useSubscription()
  const [picked,choose]=useState(null)
  const [submitted,finish]=useState(false)
  const permitted=()=>safeGet('dm_cookie_consent')==='accepted'
  if ((!lessonDone && !courseDone) || loading || accountVerified !== true || !hasLevelAccess(level)) return null
  const prompt=say('How useful was this course?', 'Wie hilfreich war dieser Kurs?', 'قدّيش استفدت من الدورة؟')
  return <div dir={lang==='ar'?'rtl':'ltr'} lang={lang}>
    {courseDone && permitted() && <section className="mt-6 rounded-2xl border border-rule bg-white p-5 text-ink">
    {submitted?<p role="status">{say('Thank you for your feedback.','Danke für Ihre Rückmeldung.','شكرًا على رأيك.')}</p>:<>
      <h2 className="font-bold">{prompt}</h2>
      <p className="mt-2 text-sm text-graphite">{say('Optional, for internal analytics only. 1 = not helpful, 5 = very helpful.','Freiwillig und nur für die interne Analyse. 1 = nicht hilfreich, 5 = sehr hilfreich.','اختياري للتحليل الداخلي فقط. 1 يعني ما استفدت و5 يعني استفدت كثير.')}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={prompt}>
        {[1,2,3,4,5].map(n=><button type="button" className={'min-h-11 min-w-11 rounded-xl border border-siegel font-bold '+(n===picked?'bg-siegel text-white':'bg-white text-siegel')} key={n} aria-pressed={n===picked} onClick={()=>choose(n)}>{n}</button>)}
        <button type="button" className="min-h-11 px-2 font-bold text-siegel underline disabled:opacity-50" disabled={!picked} onClick={()=>{
          if(picked&&permitted()){
            track('course_rated',{surface:'course_complete',level,choice:'rating_'+picked})
            finish(true)
          }
        }}>{say('Share privately','Intern teilen','شارك رأيك مع الفريق')}</button>
      </div>
    </>}
    </section>}
    <details className="my-4 border-y border-rule py-1 text-siegel-deep">
      <summary className="cursor-pointer py-3 font-bold">{courseDone
        ? say('Want to tell your course story?', 'Möchten Sie von Ihrem Kurs erzählen?', 'حابّ تحكي عن تجربتك بالدورة؟')
        : say('How was your first lesson?', 'Wie war Ihre erste Lektion?', 'كيف كان أول درس؟')}</summary>
      <p className="max-w-prose text-sm leading-relaxed text-graphite">{say(
        'The optional form asks for permission to publish your story. Our team reviews it first. You can choose to appear anonymously.',
        'Im freiwilligen Formular geben Sie die Erlaubnis zur Veröffentlichung. Unser Team prüft Ihren Bericht zuerst. Sie können anonym bleiben.',
        'المشاركة اختيارية. النموذج بطلب موافقتك على نشر تجربتك بعد ما يراجعها الفريق، وبتقدر تختار النشر بدون اسمك.'
      )}</p>
      <a href={lang === 'ar' ? '/ar/share-your-story/' : '/share-your-story/'} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">
        {say('Open the story form', 'Zum Erfahrungsbericht', 'افتح نموذج المشاركة')}
      </a>
    </details>
  </div>
}
