import { roomHref } from '../../lib/course/room.js';
import { activitiesFor, canChoose, skillActivities } from '../../lib/lesson/activityOrder.js';
import Logo from '../Logo.jsx';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Headphones, Layers, Library, Mic, PenLine, Check, BarChart2, Bookmark, Map, X, Copy } from 'lucide-react';
import { sayIn, uiLanguage } from '../../lib/uiLanguage.js';
import { useLessonLang } from '../../lib/lesson/lessonLang.js';
import { useMicrophoneOpen } from '../../lib/lesson/usePlayback.js';
import { stopSound } from '../../lib/lesson/speech.js';
import { color } from '../../data/design-tokens.js';
import SituationScene from '../illustrations/SituationScene.jsx';
import LangToggle from './LangToggle.jsx';
import PlayButton from './PlayButton.jsx';
import './studentDesk.css';

// Use the existing situation illustrations for the second level.
const scenes = ['tram-route', 'cando-flat', 'tram-route', 'a12-reception', 'scene-cafe', 'scene-doctor',
  'cando-chat', 'cando-flat', 'tram-route', 'cando-market', 'cando-chat', 'hero-group'];

function useDeskLanguage() {
  const [language] = useLessonLang();
  const lang = uiLanguage(language);
  return { say: sayIn(lang), lang, direction: lang === 'ar' ? 'rtl' : 'ltr' };
}

export function DeskNav({ level, active, lessonHref, language = <LangToggle /> }) {
  const { say, direction, lang } = useDeskLanguage();
  const params = new URLSearchParams(globalThis.location?.search);
  const course = roomHref(level, 'guided', params.get('via'), lang, params);
  const home = '/dashboard?level=' + level + '&ui=' + lang;
  return <div className="bg-white text-siegel-deep border-b border-rule" dir={direction} lang={lang} translate="no">
    <div className="desk-bar">
      <Link to={home} className="desk-brand" dir="ltr"><Logo face="chrome" size={38} to={null} /></Link>
      <nav className="max-sm:text-siegel-deep" style={{ "--desk-dark": color.siegelDeep, "--desk-wash": color.siegelWash }} aria-label={say('Student navigation','Lernbereich','مساحة الطالب')}>
        <Link aria-current={active === 'lesson' ? 'page' : undefined} to={lessonHref || home}><BookOpen/>{say('Lesson','Lektion','درسي')}</Link>
        <Link aria-current={active === 'review' ? 'page' : undefined} to={'/course/' + level + '/review'}><Bookmark/>{say('Review','Wiederholen','مراجعتي')}</Link>
        <Link to={course} data-back-room=""><BarChart2/>{say('Course','Kurs','الدورة')}</Link>
        <a href={lang === 'ar' ? '/ar/library/' : '/library/'}><Library/>{say('Free library','Bibliothek','المكتبة المجانية')}</a>
      </nav>
      <div className="text-ink">{language}</div>
    </div>
  </div>;
}

// A skill may contain several activities. A tick requires every one of them.
const groups = [
  ['hear', Headphones, 'Listen', 'Hören', 'الاستماع'],
  ['words', Copy, 'Words', 'Wortschatz', 'المفردات'],
  ['read', BookOpen, 'Read', 'Lesen', 'القراءة'],
  ['rule', Layers, 'Grammar', 'Grammatik', 'القواعد'],
  ['talk', Mic, 'Speak', 'Sprechen', 'المحادثة'],
  ['write', PenLine, 'Write', 'Schreiben', 'الكتابة'],
];
const saveText = {
  saved: ['Saved to account','Im Konto gespeichert','حُفظ في الحساب'],
  saving: ['Saving…','Speichern…','جارٍ الحفظ…'],
  device: ['Saved on this device','Auf diesem Gerät gespeichert','محفوظ على هذا الجهاز'],
  failed: ['Could not save position','Speichern fehlgeschlagen','تعذّر حفظ الموضع'],
};

// A reference sheet stays outside the scored run. Closing it returns to the
// same mounted field, with the same answer, recording state and question.
function Reference({ kind, lesson, say }) {
  if (kind === 'words') return <ul className="divide-y divide-rule">{lesson.wortfeld.map((word, i) =>
    <li key={i} className="flex flex-wrap justify-between gap-3 py-3"><b lang="de" dir="ltr">{word.de}</b><span>{word.en}</span></li>)}</ul>;
  if (kind === 'hear') return lesson.dialog.lines.map((line, i) => <div key={i} className="mb-3 border-b border-rule pb-3">
    <p lang="de" dir="ltr" className="mb-2"><b>{line.speaker}</b> · {line.de}</p>
    <PlayButton lektionId={lesson.id} audioKey={'line-' + i} text={line.de}/>
  </div>);
  if (kind === 'talk') return lesson.sprechen.readAloud.map((index, i) =>
    <p dir="ltr" className="mb-3 rounded-xl bg-siegel-wash p-3" lang="de" key={i}>{lesson.dialog.lines[index]?.de}</p>);
  if (kind === 'write') return <><p lang="de" dir="ltr">{lesson.schreiben.taskDe}</p>
    <label className="mt-4 block">{say('Practice only · not saved','Übung · nicht gespeichert','مسوّدة للتدريب فقط، لا تُحفظ')}
      <textarea dir="ltr" rows={4} autoComplete="off" className="ph-no-capture mt-2 w-full rounded-xl border border-rule p-3"/></label></>;
  return <p className="whitespace-pre-line leading-loose" lang="de" dir="ltr">{kind === 'read' ? lesson.guided.read.text : lesson.notice.bodyDe}</p>;
}

const activityNames = {
  warmup: ['Review cards', 'Karten wiederholen', 'بطاقات المراجعة'],
  pretest: ['First try', 'Erster Versuch', 'المحاولة الأولى'],
  scene: ['Listen to the dialogue', 'Dialog hören', 'استمع إلى الحوار'],
  dialog: ['Dialogue', 'Dialog', 'الحوار'],
  wortfeld: ['Word cards', 'Wortkarten', 'بطاقات الكلمات'],
  phonetik: ['Pronunciation', 'Aussprache', 'النطق'],
  sound: ['Sound practice', 'Laute üben', 'تدريب الأصوات'],
  read: ['Text and questions', 'Text und Fragen', 'النص والأسئلة'],
  notice: ['Grammar in context', 'Grammatik im Kontext', 'القاعدة في سياقها'],
  practice: ['Exercises', 'Übungen', 'التمارين'],
  derived: ['More practice', 'Weitere Übungen', 'تمارين إضافية'],
  dictation: ['Dictation', 'Diktat', 'الإملاء'],
  fluency: ['Speak from memory', 'Frei nachsprechen', 'تحدّث من الذاكرة'],
  speaking: ['Speaking task', 'Sprechaufgabe', 'تمرين المحادثة'],
  writing: ['Writing task', 'Schreibaufgabe', 'تمرين الكتابة'],
};

function ActivityList({ say, navigation, stage, recording, reference }) {
  const activities = navigation.stages.filter(canChoose);
  if (!activities.length) return null;
  return <details className="desk-activities" key={stage?.key || 'start'} translate="no">
    <summary>
      {say('Choose an activity', 'Aufgabe auswählen', 'اختر نشاطًا')}
      <bdi className="ms-3 text-sm font-normal">{navigation.completed.length} / {activities.length}</bdi>
    </summary>
    <p>{say('Work in any order. Finish each activity once. Send your answer before switching to keep it.',
      'Die Reihenfolge ist frei. Schließen Sie jede Aufgabe einmal ab. Senden Sie Ihre Antwort vor dem Wechsel.',
      'اختر الترتيب المناسب لك. أكمل كل نشاط مرة واحدة. أرسل إجابتك قبل الانتقال حتى لا تضيع.')}</p>
    <div className="grid gap-2 py-3 sm:grid-cols-2 lg:grid-cols-3">
      {activities.map((target, index) => <button type="button" key={target.key}
        disabled={recording || target === stage} aria-current={target === stage ? 'step' : undefined}
        onClick={() => navigation.open(target)}>
        <bdi>{index+1}</bdi>{say(...activityNames[target.key])}
        {target.key === 'speaking' && navigation.speechSkipped && <small>{say('Skipped','Übersprungen','تم التخطي')}</small>}
        {navigation.completed.includes(target.key) && <Check className="ms-auto shrink-0" size={17}
          aria-label={say('Completed','Abgeschlossen','مكتمل')} />}
      </button>)}
    </div>
    {reference}
  </details>;
}

export default function StudentDesk({ navigation, curriculum, lektion, stage, status, progress, children, restricted = false }) {
  const { lang, direction, say } = useDeskLanguage();
  const recording = useMicrophoneOpen();
  const [sheet, setSheet] = useState(null);
  const dialog = useRef(null);
  const { level } = curriculum;
  const steps = groups.filter(([key]) => key !== 'read' || lektion.guided?.read);
  const index = steps.findIndex(([key]) => skillActivities[key].includes(stage?.kind));
  const available = key => activitiesFor(navigation.stages, key);
  const finished = key => available(key).length > 0 && available(key).every(target => navigation.completed.includes(target.key));
  const showReference = group => {
    stopSound();
    setSheet(group);
    dialog.current.showModal();
  };
  const end = !!stage && index < 0;
  const current = end ? steps.length : Math.max(index, 0);
  const title = say('Lesson','Lektion','الدرس') + ' ' + lektion.nr;
  const link = '/course/' + level;
  return <div className="student-desk bg-paper-sunk font-body text-ink" lang={lang} dir={direction} style={{
    '--desk-dark': color.siegelDeep, '--desk-accent': color.siegel, '--desk-gold': color.gold, '--desk-rule': color.rule,
    '--desk-bg': color.paper, '--desk-wash': color.siegelWash, '--desk-muted': color.graphite,
  }}>
    <DeskNav level={level} active="lesson" lessonHref={link + '/l/' + lektion.nr} language={stage ? null : <LangToggle />} />
    <main className="desk-main">
      <aside className="desk-side bg-siegel-deep text-white" translate="no">
        <div className="desk-side-title">
          <Link className="flex items-center justify-between gap-2" to={roomHref(level, 'guided', 'map', lang)}><bdi>{curriculum.code}</bdi><Map size={17}/>{say('Map','Kursplan','الخريطة')}</Link>
          <strong>{title}</strong>
          <div className="flex gap-1" aria-hidden="true">{steps.map(([key], n) => <i key={key} data-at={finished(key) ? 'past' : n === current ? 'now' : ''} />)}</div>
        </div>
        <div className="desk-skills">
          {steps.map((group, n) => {
            const [key, Icon, en, de, ar] = group;
            const name = say(en, de, ar);
            const choices = available(key);
            const pending = choices.filter(entry => !navigation.completed.includes(entry.key));
            const core = pending.filter(entry => !['warmup','pretest'].includes(entry.key));
            // A second tap on a multi-activity skill can visit its next task.
            // Single-activity skills keep their reference without resetting an answer.
            const target = core.find(entry => entry !== stage) || core[0] ||
              pending.find(entry => entry !== stage) || choices.find(entry => entry !== stage) || choices[0];
            return <button key={key} type="button" aria-current={n === index ? 'step' : undefined}
              aria-label={name} disabled={restricted || recording || !target}
              onClick={() => {
                if (target === stage) showReference(group);
                else navigation.open(target);
              }}>
              <Icon aria-hidden="true"/><span>{name}{lang !== 'de' && <small dir="ltr">{de}</small>}</span>
              {finished(key) ? <Check className="desk-tick" aria-label={say('Completed this section','Abschnitt abgeschlossen','أكملت هذا القسم')}/> : <bdi>{n + 1}</bdi>}
            </button>;
          })}
        </div>
        {(restricted || recording) && <p className="desk-locked" role="status">
          {recording ? say('Finish recording to switch activities.', 'Zum Wechseln die Aufnahme beenden.', 'أنه التسجيل للتنقل بين الأنشطة.')
            : !stage ? say('Loading activities…', 'Aufgaben werden geladen…', 'جارٍ تحميل الأنشطة…')
              : end ? say('Activity switching is off during review.', 'Kein Wechsel im Rückblick.', 'التنقّل بين الأنشطة متوقف أثناء المراجعة.')
                : say('Finish this step to switch activities.', 'Zum Wechseln diesen Schritt abschließen.', 'أكمل هذه الخطوة للتنقّل بين الأنشطة.')}
        </p>}
      </aside>
      <div className="desk-content">
        <div className="desk-position">
          {progress || <Link to={link} className="font-bold text-siegel"><bdi>{curriculum.code}</bdi> · {title} / {curriculum.lektionen.length}</Link>}
        </div>
        {!restricted && <ActivityList navigation={navigation} say={say} stage={stage} recording={recording}
          reference={stage && !['pretest','warmup'].includes(stage.kind) && <div className="flex flex-wrap gap-2 pb-3">
            {steps.map(group => <button key={group[0]} type="button" aria-haspopup="dialog"
              disabled={recording} onClick={() => showReference(group)}>
              {say('Reference','Nachlesen','مرجع')} · {say(...group.slice(2,5))}
            </button>)}
          </div>} />}
        <div className="desk-columns">
          <div className="desk-scene" data-stage={stage?.kind}>
            <div className="desk-caption" translate="no">{end ? say('Review','Rückblick','المراجعة') : say(...steps[current].slice(2,5))} · <bdi>{curriculum.code}</bdi></div>
            <p dir="ltr" lang="de" translate="no">{lektion.title}</p>
            {level === 'a1.1' ? <SituationScene lektionId={lektion.id} className="desk-image" />
              : <div className="desk-illustration">
                <img width="800" height="500" alt="" src={'/art/scenes/' + scenes[lektion.nr - 1] + '-800.webp'} />
                <div className="desk-note" lang="de" dir="ltr">{lektion.dialog.setting}</div>
              </div>}
          </div>
          <div className="desk-work">
            {!restricted && stage && activityNames[stage.key] &&
              <p className="desk-task" role="status" translate="no">{say(...activityNames[stage.key])}</p>}
            {children}
          </div>
        </div>
        {status && <p className="desk-save" role="status" translate="no">{say(...saveText[status])}</p>}
      </div>
    </main>
    <dialog className="desk-dialog" ref={dialog} onClose={() => { stopSound(); setSheet(null); }}>
      {sheet && <><div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold" translate="no">{say(...sheet.slice(2,5))} · <bdi>{sheet[3]}</bdi></h2>
        <button type="button" className="min-h-11 min-w-11" onClick={() => dialog.current.close()} aria-label={say('Close','Schließen','أغلق')}><X/></button>
      </div><p className="mb-3 text-sm" translate="no">{say('Extra practice · no score or AI credit used','Zusatzübung · ohne Bewertung oder KI-Verbrauch','تدريب إضافي لا يؤثر في الدرجة ولا يستهلك الرصيد')}</p><Reference kind={sheet[0]} lesson={lektion} say={say}/>
      <button className="mt-5 min-h-11 rounded-xl bg-siegel px-5 font-bold text-white" onClick={() => dialog.current.close()}>{say('Return to my step','Zurück zur Aufgabe','ارجع إلى خطوتي')}</button></>}
    </dialog>
  </div>;
}
