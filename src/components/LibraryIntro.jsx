import { BookOpen, Headphones, Library } from 'lucide-react';
import { Link } from 'react-router-dom';
import useUiText from '../hooks/useUiText.js';
import Button from './ui/Button.jsx';

// Both pickers and level lists keep the same way back to the public library.
// Only offer the next exercise when the caller actually has a progress list.
export default function LibraryIntro({ skill, level, lead, next, children }) {
  const { lang, say } = useUiText();
  const listening = skill === 'listening';
  const Icon = listening ? Headphones : BookOpen;
  const photo = listening ? 'cando-appointment' : 'scene-work';
  const title = listening ? say('Listening', 'Hören', 'الاستماع') : say('Reading', 'Lesen', 'القراءة');
  return (
    <header className="mb-6">
      <nav aria-label={say('Free library', 'Gratis-Mediathek', 'المكتبة المجانية')} className="flex flex-wrap items-center gap-x-3 text-sm font-bold text-siegel">
        <a className="inline-flex min-h-11 items-center gap-2 hover:underline" href={lang === 'ar' ? '/ar/#free-library' : '/#free-library'}>
          <Library size={17} aria-hidden="true" />
          {say('Free library', 'Gratis-Mediathek', 'المكتبة المجانية')}
        </a>
        {level && <><span aria-hidden="true">/</span><Link to={'/' + skill} className="inline-flex min-h-11 items-center hover:underline">
          {say('All levels', 'Alle Stufen', 'كل المستويات')}
        </Link></>}
      </nav>
      <div className="grid overflow-hidden rounded-2xl bg-siegel-deep text-white sm:grid-cols-[minmax(0,1fr)_30%]">
        <div className="min-w-0 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <Icon size={25} aria-hidden="true" />
            <h1 className="text-2xl font-extrabold leading-tight sm:text-4xl">{title}</h1>
            {level && <bdi dir="ltr" className="rounded-lg bg-accent-aprikose-wash px-2.5 py-1 font-bold text-siegel-deep">{level}</bdi>}
          </div>
          <p className="mt-3 max-w-prose leading-relaxed">{lead}</p>
          {children}
          {next && <Button className="mt-4" to={next} variant="secondary" shape="clay">
            {say('Next exercise', 'Nächste Übung', 'التمرين التالي')}
          </Button>}
        </div>
        <img src={'/art/scenes/' + photo + '-800.webp'} className="hidden h-full max-h-72 w-full object-cover sm:block" width="800" height={listening ? '800' : '538'} alt="" decoding="async" />
      </div>
    </header>
  );
}
