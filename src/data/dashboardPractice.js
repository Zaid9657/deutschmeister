// Optional, unscored dashboard practice. The course player owns graded work.
// Keep the copy and its example together so a review follows the saved lesson.
function lesson(title, detail, prompt, sentence, choices, answer, hint, explanation, choiceLang = 'de') {
  return { preview: { title, detail }, practice: { prompt, sentence, choices, answer, hint, explanation, choiceLang } };
}

const lessons = {
  'a1.1': [
    lesson(
      'Introduce yourself', 'Say hello, give your name and spell it out.',
      'Which word completes this introduction?', 'Hallo, ich ___ Lina.',
      ['sind', 'bin'], 'bin', 'Think of the German words for “I am”.',
      '“Ich bin Lina” means “I’m Lina.” Use “bin” with “ich”.',
    ),
    lesson(
      'Say what you do', 'Tell someone where you come from and what you do for work.',
      'Which word tells you what Lina does?', 'Lina ist Studentin.',
      ['Studentin', 'ist'], 'Studentin', 'Look for the word that names a person.',
      '“Studentin” means a female student. “Ist” means “is”.',
    ),
    lesson(
      'Talk about your family', 'Introduce a relative and say which languages you speak.',
      'Which word means “sister”?', 'Meine Schwester spricht Deutsch.',
      ['spricht', 'Schwester'], 'Schwester', 'Family members are nouns. Look for a capital letter.',
      '“Meine Schwester” means “my sister”. She speaks German.',
    ),
    lesson(
      'Ask the price', 'Find out how much something costs at a flea market and say what you’ll buy.',
      'Ask how much the book costs.', 'Wie ___ kostet das Buch?',
      ['viel', 'alt'], 'viel', 'Think of the question for an amount.',
      '“Wie viel” asks how much. “Wie alt” asks how old.',
    ),
    lesson(
      'Find things in class', 'Name classroom objects, describe their colours and ask where they are.',
      'Which word asks where the pen is?', '___ ist der Stift?',
      ['Wer', 'Wo'], 'Wo', 'You’re asking about a place.',
      '“Wo” means “where”. “Wer” asks about a person.',
    ),
    lesson(
      'Get started at the office', 'Introduce yourself on the phone and ask for what you need.',
      'Which word means “need”?', 'Ich brauche ein Telefon.',
      ['brauche', 'Telefon'], 'brauche', 'Find the verb after “ich”.',
      '“Ich brauche” means “I need”. Here you need a telephone.',
    ),
    lesson(
      'Share your hobbies', 'Tell someone what you enjoy and find out when they’re free.',
      'Which word shows that you enjoy it?', 'Ich spiele gern Tennis.',
      ['spiele', 'gern'], 'gern', 'Look for the word that changes “I play” to “I like playing”.',
      '“Ich spiele gern Tennis” means “I like playing tennis.”',
    ),
    lesson(
      'Make an appointment', 'Ask the time and agree on a time to meet.',
      'Your appointment is at ten. Which word fits?', 'Der Termin ist ___ zehn Uhr.',
      ['am', 'um'], 'um', 'Use the word for a specific time on the clock.',
      '“Um zehn Uhr” means “at ten o’clock”. Use “am” for a day, as in “am Montag”.',
    ),
    lesson(
      'Order at a café', 'Ask for a drink and accept or decline an offer politely.',
      'How would you ask for a coffee politely?', 'Einen Kaffee, ___.',
      ['bitte', 'gestern'], 'bitte', 'You’re looking for the word for “please”.',
      '“Einen Kaffee, bitte” means “A coffee, please.”',
    ),
    lesson(
      'Catch a train', 'Ask when a train leaves, check the fare and listen for delays.',
      'Ask when the train leaves.', '___ fährt der Zug ab?',
      ['Warum', 'Wann'], 'Wann', 'Your answer should be a time.',
      '“Wann” asks when. “Warum” asks why.',
    ),
    lesson(
      'Describe your day', 'Say when you get up, what you do and when you can go shopping.',
      'Finish the sentence “I get up at seven.”', 'Ich stehe um sieben Uhr ___.',
      ['auf', 'ein'], 'auf', 'The verb is “aufstehen”. Which part moves to the end?',
      '“Aufstehen” splits into “ich stehe” and “auf” at the end.',
    ),
    lesson(
      'Invite someone to a party', 'Talk about your birthday, invite guests and wish them well.',
      'Which word means “birthday”?', 'Im Mai habe ich Geburtstag.',
      ['Mai', 'Geburtstag'], 'Geburtstag', 'One word names a month. The other names the occasion.',
      '“Geburtstag” means “birthday”. “Im Mai” means “in May”.',
    ),
  ],
  'a1.2': [
    lesson(
      'Ask for directions', 'Find your way to the town hall. Practise asking politely and following the answer.',
      'Which way should you turn?', 'Gehen Sie nach links.',
      ['Left', 'Right'], 'Left', 'Focus on the last word. The opposite direction is “rechts”.',
      '“Links” means “left”. “Rechts” means “right”.', 'en',
    ),
    lesson(
      'Read a flat listing', 'Check the number of rooms, ask about the rent and say which floor you live on.',
      'Which word means “rent”?', 'Wie hoch ist die Miete?',
      ['hoch', 'Miete'], 'Miete', 'Look for the noun after “die”.',
      '“Die Miete” is the rent. The question asks how much it is.',
    ),
    lesson(
      'Shop in town', 'Ask for a quantity, pay at the till and request a receipt.',
      'You want a receipt. What do you ask for?', 'Eine ___, bitte.',
      ['Quittung', 'Wohnung'], 'Quittung', 'You need a record of your purchase.',
      '“Eine Quittung, bitte” means “A receipt, please.” A “Wohnung” is a flat.',
    ),
    lesson(
      'Report a hotel problem', 'Tell reception what’s missing or broken and ask for a corrected bill.',
      'The shower doesn’t work. Which word fits?', 'Die Dusche funktioniert ___.',
      ['kein', 'nicht'], 'nicht', 'You’re saying what the shower doesn’t do.',
      '“Nicht” negates the verb here. “Kein” goes with a noun, as in “kein Wasser”.',
    ),
    lesson(
      'Plan your weekend', 'Check departure times and arrange an outing with someone.',
      'Which word asks how often?', 'Wie ___ fahren Sie mit dem Bus?',
      ['oft', 'spät'], 'oft', 'You want to know how many trips someone takes.',
      '“Wie oft” means “how often”. “Wie spät” means “how late”.',
    ),
    lesson(
      'Call the doctor’s office', 'Ask for an appointment and describe where it hurts.',
      'Which body part hurts?', 'Mein Kopf tut weh.',
      ['Throat', 'Head'], 'Head', 'Think of where you’d wear a hat.',
      '“Mein Kopf tut weh” means “My head hurts.” “Hals” means “neck” or “throat”.', 'en',
    ),
    lesson(
      'Describe someone in a photo', 'Introduce a family member and describe how they look or feel.',
      'Which word tells you how your brother feels?', 'Mein Bruder ist glücklich.',
      ['Bruder', 'glücklich'], 'glücklich', 'Look for the description after “ist”.',
      '“Glücklich” means “happy”. “Mein Bruder” means “my brother”.',
    ),
    lesson(
      'Ask for help at home', 'Make a polite request, name household items and explain where they are.',
      'Complete the polite request for help.', 'Können Sie mir bitte ___?',
      ['helfen', 'hilft'], 'helfen', 'After “können”, use the full form of the other verb.',
      '“Können Sie mir bitte helfen?” means “Could you please help me?”',
    ),
    lesson(
      'Understand everyday rules', 'Ask what’s allowed and explain what you have to do.',
      'Ask whether you’re allowed to park here.', '___ ich hier parken?',
      ['Muss', 'Darf'], 'Darf', 'You’re asking for permission.',
      '“Darf ich” means “may I”. “Muss ich” means “do I have to”.',
    ),
    lesson(
      'Find clothes that fit', 'Ask for your size, describe the fit and compare two prices.',
      'Say that this jacket is cheaper than the other one.', 'Diese Jacke ist billiger ___ die andere.',
      ['als', 'wie'], 'als', 'You’re comparing two different prices.',
      'Use “als” after a comparative. “Billiger als” means “cheaper than”.',
    ),
    lesson(
      'Describe the weather', 'Give the temperature and say how long it’s been raining.',
      'It’s been raining since Monday. Which word fits?', 'Es regnet ___ Montag.',
      ['bis', 'seit'], 'seit', 'Monday is when the rain started.',
      '“Seit Montag” means “since Monday”. “Bis Montag” means “until Monday”.',
    ),
    lesson(
      'Tell someone about a party', 'Talk about what you did, what you ate and how it tasted.',
      'Finish the sentence “I ate cake.”', 'Ich habe Kuchen ___.',
      ['gegessen', 'getrunken'], 'gegessen', 'Think of the past form of “essen”.',
      '“Ich habe gegessen” means “I ate”. “Ich habe getrunken” means “I drank”.',
    ),
  ],
};

function entry(level, nr) {
  if (!Number.isInteger(nr) || nr < 1) return null;
  return lessons[String(level).toLowerCase()]?.[nr - 1] ?? null;
}

export const lessonPreview = (level, nr) => entry(level, nr)?.preview ?? null;
export const practiceForLesson = (level, nr) => entry(level, nr)?.practice ?? null;
