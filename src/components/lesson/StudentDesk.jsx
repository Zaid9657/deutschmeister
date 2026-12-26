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
  const home = '/dashboard?level=' + level + '&ui=' + lang;
  return <div className="bg-siegel-deep text-white" dir={direction} lang={lang} translate="no">
    <div className="desk-bar">
      <Link to={home} className="desk-brand" dir="ltr"><b className="border-b-4 border-coral">DM</b> DeutschMeister</Link>
      <nav className="max-sm:text-siegel-deep" style={{ "--desk-dark": color.siegelDeep, "--desk-wash": color.siegelWash }} aria-label={say('Student navigation','Lernbereich','مساحة الطالب')}>
        <Link aria-current={active === 'lesson' ? 'page' : undefined} to={lessonHref || home}><BookOpen/>{say('Lesson','Lektion','درسي')}</Link>
        <Link aria-current={active === 'review' ? 'page' : undefined} to={'/course/' + level + '/review'}><Bookmark/>{say('Review','Wiederholen','مراجعتي')}</Link>
        <Link to={'/course/' + level}><BarChart2/>{say('Progress','Fortschritt','تقدّمي')}</Link>
        <a href={lang === 'ar' ? '/ar/#free-library' : '/#free-library'}><Library/>{say('Free library','Bibliothek','المكتبة المجانية')}</a>
      </nav>
      <div className="text-ink">{language}</div>
    </div>
  </div>;
}

// Match the actual stage order. A guided lesson has reading and fluency,
// a legacy lesson may not. These are landmarks, never unlocks or scores.
const groups = [
  ['hear', Headphones, 'Listen', 'Hören', 'الاستماع', ['warmup','pretest','scene','dialog']],
  ['words', Copy, 'Words', 'Wortschatz', 'المفردات', ['wortfeld','phonetik','sound']],
  ['read', BookOpen, 'Read', 'Lesen', 'القراءة', ['read']],
  ['rule', Layers, 'Grammar', 'Grammatik', 'القواعد', ['notice','practice','derived','dictation']],
  ['talk', Mic, 'Speak', 'Sprechen', 'المحادثة', ['fluency','speaking']],
  ['write', PenLine, 'Write', 'Schreiben', 'الكتابة', ['writing']],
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
      <textarea dir="ltr" rows={4} autoComplete="off" className="mt-2 w-full rounded-xl border border-rule p-3"/></label></>;
  return <p className="whitespace-pre-line leading-loose" lang="de" dir="ltr">{kind === 'read' ? lesson.guided.read.text : lesson.notice.bodyDe}</p>;
}

export default function StudentDesk({ curriculum, lektion, stage, status, progress, children, restricted = false }) {
  const { lang, direction, say } = useDeskLanguage();
  const recording = useMicrophoneOpen();
  const [sheet, setSheet] = useState(null);
  const dialog = useRef(null);
  const { level } = curriculum;
  const steps = groups.filter(([key]) => key !== 'read' || lektion.guided?.read);
  const index = steps.findIndex(g => g[5].includes(stage?.kind));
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
          <Link className="flex items-center justify-between gap-2" to={link}><bdi>{curriculum.code}</bdi><Map size={17}/>{say('Map','Kursplan','الخريطة')}</Link>
          <strong>{title}</strong>
          <div className="flex gap-1" aria-hidden="true">{steps.map(([key], n) => <i key={key} data-at={n < current ? 'past' : n === current ? 'now' : ''} />)}</div>
        </div>
        <div className="desk-skills">
          {steps.map((group, n) => {
            const [key, Icon, en, de, ar] = group;
            const name = say(en, de, ar);
            return <button key={key} type="button" aria-current={n === current ? 'step' : undefined}
              aria-label={name + ' · ' + say('Open reference','Zum Nachlesen','افتح مرجع المهارة')}
              aria-haspopup="dialog" disabled={restricted || recording} onClick={() => {
                stopSound();
                setSheet(group);
                dialog.current.showModal();
              }}>
              <Icon aria-hidden="true"/><span>{name}{lang !== 'de' && <small dir="ltr">{de}</small>}</span>
              {n < current ? <Check className="desk-tick" aria-label={say('Passed this section','Durchlaufen','تجاوزت هذا القسم')}/> : <bdi>{n + 1}</bdi>}
            </button>;
          })}
        </div>
      </aside>
      <div className="desk-content">
        <div className="desk-position">
          {progress || <Link to={link} className="font-bold text-siegel"><bdi>{curriculum.code}</bdi> · {title} / {curriculum.lektionen.length}</Link>}
        </div>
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
          <div className="desk-work">{children}</div>
        </div>
        {status && <p className="desk-save" role="status" translate="no">{say(...saveText[status])}</p>}
      </div>
    </main>
    <dialog className="desk-dialog" ref={dialog} onClose={() => { stopSound(); setSheet(null); }}>
      {sheet && <><div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold" translate="no">{say(...sheet.slice(2,5))} · <bdi>{sheet[3]}</bdi></h2>
        <button type="button" className="min-h-11 min-w-11" onClick={() => dialog.current.close()} aria-label={say('Close','Schließen','أغلق')}><X/></button>
      </div><Reference kind={sheet[0]} lesson={lektion} say={say}/>
      <button className="mt-5 min-h-11 rounded-xl bg-siegel px-5 font-bold text-white" onClick={() => dialog.current.close()}>{say('Return to my step','Zurück zur Aufgabe','ارجع إلى خطوتي')}</button></>}
    </dialog>
  </div>;
}
