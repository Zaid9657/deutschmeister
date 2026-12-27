import { BookMarked, BookOpen, Headphones, Library, MessageSquare, PlayCircle, Radio, WholeWord } from 'lucide-react';
import { Link } from 'react-router-dom';
import useUiText from '../hooks/useUiText.js';
import Button from './ui/Button.jsx';

const sections = {
  listening: { Icon: Headphones, title: ['Listening', 'Hören', 'الاستماع'], photo: 'cando-appointment', picker: '/listening/' },
  reading: { Icon: BookOpen, title: ['Reading', 'Lesen', 'القراءة'], photo: 'scene-work', picker: '/reading/' },
  vocabulary: { Icon: WholeWord, title: ['Vocabulary', 'Wortschatz', 'المفردات'], photo: 'cando-market', picker: '/vocabulary' },
  podcasts: { Icon: Radio, title: ['Podcasts', 'Podcasts', 'البودكاست'], photo: 'scene-cafe', picker: '/podcasts/' },
  video: { Icon: PlayCircle, title: ['Video library', 'Videothek', 'مكتبة الفيديو'], photo: 'hero-group' },
  sentences: { Icon: MessageSquare, title: ['Sentences', 'Sätze', 'الجمل'], photo: 'cando-chat' },
  grammar: { Icon: BookMarked, title: ['Grammar', 'Grammatik', 'القواعد'], photo: 'scene-work' },
};

// The library anchor belongs to Astro. A level picker, when one exists,
// belongs to the app. Only show "Next exercise" with real progress evidence.
export default function LibraryIntro({ skill, level, lead, next, children, context, heading }) {
  const { lang, say } = useUiText();
  const { Icon, photo, title, picker } = sections[skill];
  const library = say('Free library', 'Gratis-Mediathek', 'المكتبة المجانية');
  return (
    <header className="mb-5">
      <nav aria-label={library} className="flex flex-wrap items-center gap-x-3 text-sm font-bold text-siegel">
        <a className="inline-flex min-h-11 items-center gap-2 hover:underline" href={lang === 'ar' ? '/ar/#free-library' : '/#free-library'}>
          <Library size={17} aria-hidden="true" />
          {library}
        </a>
        {level && picker && <><span aria-hidden="true">/</span><Link to={picker} className="inline-flex min-h-11 items-center hover:underline">
          {say('All levels', 'Alle Stufen', 'كل المستويات')}
        </Link></>}
      </nav>
      <div className="grid overflow-hidden rounded-2xl bg-siegel-deep text-white sm:grid-cols-[minmax(0,1fr)_30%]">
        <div className="min-w-0 p-5 sm:p-7">
          {context && <p className="mb-2 text-sm font-bold text-accent-aprikose-wash">{context}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="inline-flex items-center gap-3 text-2xl font-extrabold leading-tight sm:text-4xl">
              {heading ?? <><Icon size={25} aria-hidden="true" />{say(...title)}</>}
            </h1>
            {level && <bdi dir="ltr" className="rounded-lg bg-accent-aprikose-wash px-2.5 py-1 font-bold text-siegel-deep">{level}</bdi>}
          </div>
          {lead && <p className="mt-3 max-w-prose leading-relaxed">{lead}</p>}
          {children}
          {next && <Button className="mt-4" to={next} variant="secondary" shape="clay">
            {say('Next exercise', 'Nächste Übung', 'التمرين التالي')}
          </Button>}
        </div>
        <div aria-hidden="true" className="hidden bg-cover bg-center sm:block" style={{ backgroundImage: 'url(/art/scenes/' + photo + '-800.webp)' }} />
      </div>
    </header>
  );
}
