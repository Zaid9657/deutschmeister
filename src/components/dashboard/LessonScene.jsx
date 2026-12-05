import { color } from '../../data/design-tokens.js';

function TownHall() {
  return (
    <>
      <defs>
      <g id="dashboard-tree">
      <path fill={color.rule} d="M0 0C-24 0 -14 -55 0 -55S24 0 0 0Z"/>
      <path d="M0 12V-31M0 -12l7 -8" fill="none"/>
      </g>
      <g id="dashboard-window">
      <path fill={color.rule} d="M0 0v-18a6 6 0 0 1 12 0V0Z"/>
      <path d="M6 0V-17M0 -13h12"/>
      </g>
      </defs>
      <path d="M18 217L139 140L257 181L374 116L409 136L289 208L378 254L337 280L194 216L87 280Z" fill={color.rule} stroke="none"/>
      <path d="M44 240L128 191L225 231L362 156M138 275L234 221L350 274M248 140L314 173" stroke="white" strokeWidth="15" fill="none"/>
      <circle fill={color.gold} stroke="none" cx="334" cy="64" r="32"/>
      <path fill="white" d="M51 82h83c-1-10-11-14-21-12-8-25-43-21-45 0q-17-2-17 12Z"/>
      <path d="M58 238L132 196L216 231L293 188" stroke={color.siegel} strokeWidth="4" strokeDasharray="3 9" fill="none"/>
      <g transform="translate(69 209)">
      <path d="M0 26C-6 14-22 2-22-12a22 22 0 1 1 44 0C22 2 6 14 0 26Z" fill={color.coral} stroke={color.siegelDeep}/>
      <circle cy="-12" r="8" fill="white"/>
      </g>
      <use href="#dashboard-tree" x="135" y="164"/>
      <use href="#dashboard-tree" x="369" y="176"/>
      <use href="#dashboard-tree" x="337" y="227"/>
      <path d="M161 182V107H333V182Z" fill="white"/>
      <path d="M149 112L176 78H319L344 112Z" fill={color.siegelWash}/>
      <path d="M157 119H338M156 182H338M151 189H344" fill="none"/>
      <path d="M218 182V75H274V182Z" fill="white"/>
      <path d="M209 79L246 27L283 79Z" fill={color.siegel}/>
      <path d="M246 27V7l23 5-23 7" fill={color.coral}/>
      <circle cx="246" cy="99" r="13" fill={color.siegelWash}/>
      <path d="M246 91V99L253 102M231 181V157a15 15 0 1 1 30 0V181" fill={color.siegelWash}/>
      <path d="M246 143V181M164 172H216M277 172H331"/>
      <use href="#dashboard-window" x="173" y="158"/>
      <use href="#dashboard-window" x="195" y="158"/>
      <use href="#dashboard-window" x="286" y="158"/>
      <use href="#dashboard-window" x="308" y="158"/>
      <text x="246" y="131" textAnchor="middle" stroke="none" fill={color.siegelDeep} className="font-body" fontWeight="900" fontSize="10">RATHAUS</text>
      <path d="M108 242V282M100 282H117"/>
      <path d="M75 240H155L170 253L155 266H75Z" fill="white"/>
      <text x="117" y="257" textAnchor="middle" fill={color.siegelDeep} stroke="none" className="font-body" fontWeight="850" fontSize="13">Rathaus</text>
    </>
  );
}

function Conversation({ word, reply }) {
  return (
    <>
      <circle cx="210" cy="150" r="132" stroke="none" fill={color.rule}/>
      <circle cx="310" cy="55" r="32" stroke="none" fill={color.gold}/>
      <g transform="rotate(-6 170 110)">
      <path d="M60 51h218q25 0 25 25v49q0 25-25 25h-137l-42 28 5-28H60q-25 0-25-25V76q0-25 25-25Z" fill="white"/>
      <text x="169" y="112" textAnchor="middle" className="font-display" fontSize="27" stroke="none" fill={color.siegelDeep}>{word}</text>
      </g>
      <g transform="rotate(5 260 202)">
      <path d="M147 159h208q24 0 24 24v37q0 24-24 24h-22l5 27-41-27H147q-24 0-24-24v-37q0-24 24-24Z" fill={color.siegel}/>
      <text x="251" y="211" textAnchor="middle" className="font-display" fontSize="25" stroke="none" fill="white">{reply}</text>
      </g>
      <path d="M77 204l-21 8M87 218l-8 19M344 107l16-12M350 122l22-2"/>
    </>
  );
}

// Keep examples short enough to fit the speech bubbles at any scale.
const phrases = {
  'a1.1': [
    ['Guten Tag!', 'Hallo, ich bin …'], ['Ich studiere.', 'Und Sie?'], ['Meine Familie', 'Das ist Tom.'],
    ['Wie viel?', 'Drei Euro.'], ['Was ist das?', 'Ein Buch.'], ['Willkommen!', 'Danke schön!'],
    ['Ihr Hobby?', 'Ich lese gern.'], ['Wann?', 'Um zehn Uhr.'], ['Einen Kaffee?', 'Ja, bitte!'],
    ['Welches Gleis?', 'Gleis drei.'], ['Morgens …', '… stehe ich auf.'], ['Alles Gute!', 'Vielen Dank!'],
  ],
  'a1.2': [
    null, ['Wie groß?', 'Zwei Zimmer.'], ['Mit dem Bus?', 'Ja, genau.'], ['Mein Zimmer …', 'Was fehlt?'],
    ['Am Samstag?', 'Gern!'], ['Was fehlt Ihnen?', 'Mein Rücken …'], ['Wer ist das?', 'Meine Tante.'],
    ['Ich helfe.', 'Danke!'], ['Darf ich das?', 'Hier nicht.'], ['Passt das?', 'Zu klein.'],
    ['Wie wird’s?', 'Sonnig!'], ['Wie war’s?', 'Sehr schön!'],
  ],
};

export default function LessonScene({ level, nr, exam }) {
  const [word, reply] = phrases[level]?.[nr - 1] || (exam ? ['Liebe Sara,', 'vielen Dank …']
    : level?.startsWith('b') ? ['Was meinen Sie?', 'Ich denke, …']
    : level?.startsWith('a2') ? ['Wem hilft er?', 'Seiner Mutter.']
    : ['Guten Tag!', 'Wie geht’s?']);
  return (
    <svg aria-hidden="true" lang="de" viewBox="0 0 420 300" className="h-32 w-full max-[359px]:h-24 sm:h-40 md:h-auto md:max-h-72">
      <g stroke={color.siegel} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {level === 'a1.2' && nr === 1 ? <TownHall /> : <Conversation word={word} reply={reply} />}
      </g>
    </svg>
  );
}
