import { bremen } from '../../../data/design-tokens.js';
import { useRef } from 'react';
import { ArrowRight, BookOpen, CalendarDays, Check, ChevronRight, ClipboardCheck, Flag, Info, Lock, Map, Trophy } from 'lucide-react';
import { tabs } from '../../../lib/course/room.js';
import { courseGuide } from '../../../data/courseGuide.js';
import { arabic, lessonsAr, roomName, activityImage, stepLabel } from '../../../lib/course/roomText.js';
import { sayIn } from '../../../lib/uiLanguage.js';
import './room.css';

export function StepTitle({ level, item, lang, hint = false }) {
  const name = lang === 'ar' && lessonsAr[level]?.[Number(item.nr) - 1];
  if (item.kind === 'checkpoint' || item.kind === 'leveltest') return <>{stepLabel(item, lang)}</>;
  return <>{name && <span className="cr-local">{name}</span>}
    <bdi dir="ltr" lang="de">{item.title}</bdi>
    {hint && lang !== 'ar' && item.detail && <small>{item.detail}</small>}</>;
}
const labels = [
  [BookOpen, 'Lessons', 'Lektionen', 'الدروس'],
  [CalendarDays, 'Calendar', 'Kalender', 'التقويم'],
  [Map, 'Path', 'Lernweg', 'المسار'],
  [Info, 'About', 'Über den Kurs', 'عن الدورة'],
];

export function CourseHeader({ level, lang, tab, change, children, controls }) {
  const say = sayIn(lang);
  const buttons = useRef([]);
  const select = i => {
    buttons.current[i].focus();
    change({ tab: tabs[i] });
  };
  return <header className="cr-head" lang={lang} translate="no">
    <style>{`
      @font-face { font-family: 'DM Sans'; src: url('${bremen.preload[0]}') format('woff2'); font-weight: 100 1000; font-display: swap }
      @font-face { font-family: 'Alexandria'; src: url('${bremen.preload[1]}') format('woff2'); font-weight: 100 900; font-display: swap }
      :root {
        --cr-action: ${bremen.action}; --cr-ink: ${bremen.text}; --cr-canvas: ${bremen.cream};
        --cr-mint: ${bremen.mint}; --cr-copy: ${bremen.muted}; --cr-hairline: ${bremen.rule};
        --cr-coral: ${bremen.line}; --cr-dark: ${bremen.deep};
      }
      .course-room, html body .course-room :is(.font-data,h1,h2,h3,h4,span,strong,p,bdi,a,button,label,select,summary) {
        font-family: ${bremen.font};
      }
    `}</style>
    <div className="cr-title">
      <bdi className="cr-code" dir="ltr">{level.toUpperCase()}</bdi>
      {children || <h1>{roomName(level, lang)}</h1>}
      {controls}
    </div>
    <div role="tablist" aria-label={say('Course sections', 'Kursbereiche', 'أقسام الدورة')} className="cr-tabs">
      {labels.map(([Icon, ...text], i) => <button key={tabs[i]} type="button" ref={el => { buttons.current[i] = el; }}
        role="tab" id={'tab-' + tabs[i]} aria-selected={tab === tabs[i]} tabIndex={tab === tabs[i] ? 0 : -1}
        aria-controls="course-panel" onClick={() => select(i)}
        onKeyDown={event => {
          const delta = lang === 'ar' ? -1 : 1;
          const index = { ArrowRight: i + delta, ArrowLeft: i - delta, Home: 0, End: tabs.length - 1 }[event.key];
          if (index == null) return;
          event.preventDefault();
          select((index + tabs.length) % tabs.length);
        }}>
        <Icon size={19} aria-hidden="true" />{say(...text)}
      </button>)}
    </div>
  </header>;
}

export function LessonHero({ level, item, art, children }) {
  return <article className="cr-hero" data-activity={item.id}>
    <div className="cr-hero-text">
      {children}
    </div>
    <div className="cr-art" aria-hidden="true">
      {art || <img src={activityImage(level, item)} alt="" />}
    </div>
  </article>;
}

export function NextIcon() {
  return <ArrowRight size={19} aria-hidden="true" className="cr-arrow" />;
}
export function StopIcon({ item, number = false }) {
  const Icon = item.state === 'locked' ? Lock : item.state === 'done' ? Check : item.kind === 'checkpoint' ? ClipboardCheck :
    item.kind === 'leveltest' ? Trophy : number ? null : BookOpen;
  return Icon ? <Icon size={19} aria-hidden="true" /> : <bdi>{item.nr}</bdi>;
}

export function StepRow({ item, level, lang, marker, children }) {
  const say = sayIn(lang);
  return <div className="cr-row" data-state={item.state} translate="no">
    <span className="cr-stop">{marker || <StopIcon item={item} number />}</span>
    <div className="cr-row-name">
      <strong><StepTitle level={level} item={item} lang={lang} hint /></strong>
      {children}
    </div>
    {item.state === 'current' && <span className="cr-now">{say('Next', 'Als Nächstes', 'التالي')}</span>}
    {item.state !== 'locked' && <ChevronRight className="cr-arrow" aria-hidden="true" size={18} />}
  </div>;
}

export function CourseAbout({ level, lang, facts, children }) {
  const say = sayIn(lang);
  const guide = courseGuide[level];
  return <div className="cr-about">
    <article translate="no">
      <img src={'/art/scenes/' + guide.scene + '-800.webp'} alt="" />
      <div><h2>{say('What you’ll learn', 'Das lernen Sie', 'ماذا ستتعلّم؟')}</h2>
        <p>{say(guide.copy, guide.copyDe, arabic[level][1])}</p>
        <p className="cr-facts"><Flag size={17} aria-hidden="true" />{facts}</p>
      </div>
    </article>
    <div>
      <div className="cr-phrase" translate="no">
        <span>{say('From the course', 'Aus dem Kurs', 'عبارة من الدورة')}</span>
        <bdi dir="ltr" lang="de">{guide.say}</bdi>
        {lang !== 'de' && <p>{say(guide.en, null, arabic[level][2])}</p>}
      </div>
      {children}
    </div>
  </div>;
}
