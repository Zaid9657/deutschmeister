import { useRef, useState } from 'react';
import { BookOpen, Copy, Headphones, Layers, Mic, PenLine, X } from 'lucide-react';
import { sayIn } from '../../lib/uiLanguage.js';
import { outlines } from '../../data/courseOutlines.js';
import { scenes } from '../../lib/course/anaPractice.js';
import EditionPractice from './EditionPractice.jsx';

const menu = [
  ['listen', Headphones, 'Listen', 'Hören', 'الاستماع'],
  ['words', Copy, 'Words', 'Wortschatz', 'المفردات'],
  ['read', BookOpen, 'Read', 'Lesen', 'القراءة'],
  ['rule', Layers, 'Grammar', 'Grammatik', 'القواعد'],
  ['speak', Mic, 'Speak', 'Sprechen', 'المحادثة'],
  ['write', PenLine, 'Write', 'Schreiben', 'الكتابة'],
];

// Native controls retain all playback, attempt and unlock decisions. A shortcut
// can bring an available control into view, never click it or change the route.
const native = {
  listen: '.j-listen button',
  words: '.j-lines button.j-gloss-word, button.hunt-open',
};

function shown(node) {
  return !node.disabled && node.getClientRects().length && !node.closest?.('[aria-hidden=true], [inert]') &&
    (!node.checkVisibility || node.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
}

function visible(root, selector) {
  return [...root.querySelectorAll(selector)].find(shown);
}

export default function EditionSkills({ host, language, unit, scene, current, colors }) {
  const say = sayIn(language);
  const dialog = useRef(null);
  const [practice, setPractice] = useState(null);
  const [focus, setFocus] = useState(null);
  const heading = outlines[unit.level]?.lessons[Number(unit.chapter) - 1];
  const open = (kind, label) => {
    const root = host.current;
    // Only focus an actual, visible German answer field. On every other
    // activity the writing shortcut keeps its optional practice sheet.
    const writing = root && kind === 'write' && visible(root, 'textarea[lang=de]:not([readonly])');
    const target = writing && writing.tagName === 'TEXTAREA' ? writing : root && native[kind] && visible(root, native[kind]);
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
      setFocus({ kind, current });
      target.addEventListener?.('blur', () => setFocus(null), { once:true });
      return;
    }
    // A replay button is not a reading activity, and a language switch is not
    // grammar. Use only the visible dialogue, never inputs or graded material.
    const line = root && kind === 'speak' && visible(root, '.j-lines > li[data-active=true] p[lang=de]');
    const dialogue = root && kind === 'read'
      ? [...root.querySelectorAll('.j-lines > li p[lang=de]')].filter(shown).map(p => p.innerText.trim()).filter(Boolean)
      : [];
    setFocus(null);
    setPractice({ kind, label, line: line ? line.innerText.trim() : '', dialogue });
    dialog.current.showModal();
  };
  const active = practice?.kind ?? (focus && focus.current === current ? focus.kind : current);
  return <aside className="ed-skills" style={{
    '--ed-dark': colors.siegelDeep, '--ed-wash': colors.siegelWash, '--ed-gold': colors.gold, '--ed-rule': colors.rule,
  }} translate="no" lang={language}>
    <div className="ed-skill-content">
      <div className="ed-unit">
        <bdi>{unit.level.toUpperCase()}</bdi>
        <strong>{unit.unit ? say('Unit','Einheit','الوحدة') : say('Lesson','Lektion','الدرس')} <bdi>{unit.chapter + (unit.unit?.toUpperCase() || '')}</bdi></strong>
        {heading && <span lang="de" dir="ltr">{heading}</span>}
      </div>
      <nav aria-label={say('Practice by skill', 'Üben nach Fertigkeit', 'تدريب حسب المهارة')}>
        {menu.map(([kind, Icon, en, de, ar], i) => {
          const label = say(en, de, ar);
          return <button key={kind} type="button" data-skill={kind}
            aria-current={active === kind ? 'step' : undefined} onClick={() => open(kind, label)}>
            <Icon aria-hidden="true" size={20} />
            <span>{label}{language !== 'de' && <small lang="de" dir="ltr">{de}</small>}</span>
            <bdi aria-hidden="true">{i+1}</bdi>
          </button>;
        })}
      </nav>
    </div>
    <dialog className="ed-practice" ref={dialog} aria-label={practice?.label} onClose={() => setPractice(null)}>
      <div className="ed-practice-top">
        <strong>{practice?.label}</strong>
        <button type="button" onClick={() => dialog.current.close()} aria-label={say('Close','Schließen','إغلاق')}><X size={20}/></button>
      </div>
      {practice && <EditionPractice {...practice} host={host} say={say} scene={scene} lines={scenes[scene]}/>}
    </dialog>
  </aside>;
}
