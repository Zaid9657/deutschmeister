import { useLessonLang } from '../lib/lesson/lessonLang.js';
import { useLocation } from 'react-router-dom';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

// The one language control of the app, in the place where the static pages have their "العربية" link: before the
// account on a wide screen, before the menu button on a phone. Until 2026-12-26 a word and a globe stood side by
// side there, and on a phone neither was in the bar.
//
// Arabic is a reading of the whole page (astro-site/arabic-entry.js, a page load); English and German switch in place.
export default function LanguageMenu() {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const listId = useId();
  const reading = typeof window !== 'undefined' ? window.dmReviewLanguage : undefined;
  const [lessonLang, setLessonLang] = useLessonLang();
  const { pathname } = useLocation();
  const inRoom = /^\/course\/a1\.[12]\/?$/.test(pathname);
  const current = inRoom && reading !== 'ar' ? lessonLang : reading === 'ar' ? 'ar' : i18n.language === 'de' ? 'de' : 'en';
  const languages = [['en', 'English'], ['de', 'Deutsch'], ...(reading ? [['ar', 'العربية']] : [])];
  const other = current === 'ar' || !reading ? (current === 'en' ? 'Deutsch' : 'English') : 'العربية';
  const name = { en: 'choose a language', de: 'Sprache wählen', ar: 'اختر اللغة' }[current];

  useEffect(() => {
    if (!open) return undefined;
    const leave = (event) => { if (!boxRef.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      boxRef.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', leave);
    document.addEventListener('focusin', leave);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', leave);
      document.removeEventListener('focusin', leave);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const choose = (lang) => {
    setOpen(false);
    if (lang === current) return;
    if (lang === 'ar' || current === 'ar') window.dmSelectLanguage(lang);
    else {
      if (inRoom) {
        setLessonLang(lang);
        // Keep a language specified on an incoming link consistent on reload.
        if (reading && new URLSearchParams(window.location.search).has('lang')) return window.dmSelectLanguage(lang);
      }
      i18n.changeLanguage(lang);
    }
  };

  return (
    <div ref={boxRef} className="c4-language-link relative" data-language-picker>
      <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 font-bold" aria-expanded={open} aria-controls={open ? listId : undefined} onClick={() => setOpen(!open)}>
        <span lang={other === 'العربية' ? 'ar' : undefined}>{other}</span>
        <span className="sr-only">, {name}</span>
        <span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <ul id={listId} className="absolute end-0 top-full z-10 w-40 rounded-xl border border-rule bg-white p-1.5 shadow-overlay">
          {languages.map(([key, label]) => (
            <li key={key}>
              <button type="button" lang={key} dir={key === 'ar' ? 'rtl' : 'ltr'} aria-current={key === current ? 'true' : undefined} className={`flex min-h-11 w-full items-center rounded-lg px-3 text-start text-[0.9375rem] font-bold hover:bg-siegel-wash ${key === current ? 'text-siegel' : 'text-ink'}`} onClick={() => choose(key)}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
