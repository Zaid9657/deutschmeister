// Look up a short cue in the actual German passage. Never quote a translation,
// an explanation or a guessed sentence as though it came from the text.
// Keys bind cues to the wording of a check, independently of display order.
const cues = new Map([
  ['Annas Wohnung hat drei Zimmer.', 'zwei Zimmer'],
  ['Anna ist 25 Jahre alt.', '25 Jahre alt'],
  ['Anna spricht drei Sprachen.', 'drei Sprachen'],
  ['Anna studiert Kunst.', 'studiere Medizin'],
  ['Der Vater ist Ingenieur.', 'ist Ingenieur'],
  ['Max hat eine Frau und ein Baby.', 'Seine Frau heißt Julia. Ihr Baby heißt Leon.'],
  ['Die Mutter ist Ärztin.', 'ist Lehrerin'],
  ['Sophie ist 30 Jahre alt.', '19 Jahre alt'],
  ['Die Person arbeitet im Supermarkt.', 'im Büro'],
  ['Der Wecker klingelt um 6:30 Uhr.', '6:30 Uhr'],
  ['Die Fahrt zur Arbeit dauert 25 Minuten.', '25 Minuten'],
  ['Am Abend geht die Person sofort ins Bett.', 'rufe ich meine Familie an'],
  ['Samstag ist Einkaufstag.', 'Samstag'],
  ['Anna bezahlt mit Karte.', 'mit Karte'],
  ['Ein Kilo Äpfel kostet zehn Euro.', 'zwei Euro'],
  ['Anna wartet zwanzig Minuten an der Kasse.', 'fünf Minuten'],
  ['Heute scheint die Sonne.', 'Die Sonne scheint'],
  ['Im Winter ist es heiß.', 'Winter ist kalt'],
  ['Anna und Tom sind heute zu Hause.', 'Picknick im Park'],
  ['Im Herbst sind die Blätter gelb, rot und braun.', 'gelb, rot und braun'],
  ['Lena wohnt in Bad Ems.', 'wohne in Bad Ems'],
  ['In Bad Ems wohnen 90.000 Menschen.', '9.000 Menschen'],
  ['Lenas Lieblingsort ist die Kirche.', 'Lieblingsort ist der Park'],
  ['Der Markt ist jeden Mittwoch.', 'jeden Mittwoch'],
  ['Lisa liebt die Farbe Weiß.', 'liebt Schwarz'],
  ['Mamas Kleid ist rot.', 'rotes Kleid'],
  ['Tims Jacke ist blau.', 'Jacke ist gelb'],
  ['Opa hat einen Mantel und einen Hut.', 'einen Mantel und einen Hut'],
  ['Mama trinkt Kaffee.', 'Tee mit Zitrone'],
  ['Die Kinder trinken Kaffee.', 'Kakao und Orangensaft'],
  ['Familie Krüger frühstückt am Sonntagmorgen.', 'Sonntagmorgen'],
  ['Am Montag ist das Frühstück schnell.', 'Frühstück schnell'],
  ['Am Samstag ist die Praxis offen.', 'Samstag und Sonntag geschlossen'],
  ['Der Sonntag ist kein Einkaufstag.', 'Supermarkt hat am Sonntag geschlossen'],
  ['Im Haus trägt man Schuhe.', 'Schuhe im Haus ausziehen'],
  ['Der Zug nach München fährt jeden Tag.', 'sonntags nicht'],
  ['Der Kurs beginnt am Morgen.', 'um 9 Uhr'],
  ['Sara kommt aus der Türkei.', 'aus der Türkei'],
  ['Sara ist Studentin von Beruf.', 'Lehrerin von Beruf'],
  ['Sara ist verheiratet.', 'bin verheiratet'],
  ['Der Sohn ist fünf Jahre alt.', 'vier Jahre alt'],
  ['Der Deutschkurs ist am Montag und am Mittwoch.', 'am Montag und am Mittwoch'],
  ['Anas Kollege heißt Herr Weber.', 'Herr Weber'],
  ['Die Firma hat ein Handy für Ana.', 'kein Handy'],
  ['Die Pause ist um eins.', 'Um eins'],
  ['Frau Berg ist Lehrerin.', 'Ingenieurin'],
]);

// Include both offers and the *full* problem with its constraints, even when
// the check only names the topic. Match by situation number, never array index.
export function adPair(paragraphs, check) {
  const part = check.statement_de?.match(/^Situation (\d+):/u)?.[0];
  if (!part || check.type !== 'choice' || check.options?.join('') !== 'ab') return null;
  const start = paragraphs.findIndex(p => p.trim().startsWith(part));
  const [situation, a = '', b = ''] = paragraphs.slice(start, start + 3);
  if (start < 0 || !/^\s*\(a\)/u.test(a) || !/^\s*\(b\)/u.test(b)) return null;
  return { situation, a, b, start };
}

// Longer exam sets can also have a 'no match' choice (x). Only group a
// complete set of uniquely labelled adverts. Never invent a source for x.
export function matchingAds(paragraphs, check) {
  if (check.type !== 'choice' || !check.options?.includes('x')) return null;
  const letters = check.options.filter(key => key !== 'x');
  const adverts = paragraphs.flatMap((quote, paragraph) => {
    const key = quote.match(/^\s*([a-z])\)\s/u)?.[1];
    return letters.includes(key) ? [{ quote, paragraph, key }] : [];
  });
  return letters.length && letters.every(key => adverts.filter(ad => ad.key === key).length === 1) ? adverts : null;
}

export function evidenceFor(paragraphs, check, ads, adverts) {
  if (ads && ['a', 'b'].includes(check.answer)) {
    const quote = ads[check.answer];
    return { quote, focus: quote, paragraph: ads.start + (check.answer === 'a' ? 1 : 2) };
  }
  const match = adverts?.find(ad => ad.key === check.answer);
  if (match) return { quote: match.quote, focus: match.quote, paragraph: match.paragraph };
  const cue = cues.get(check.statement_de)
    || check.explanation_de?.match(/[„"»]([^“"«]{8,})[“"«]/u)?.[1]
    || (check.answer === 'richtig' ? check.statement_de : '');
  if (!cue) return null;
  const paragraph = paragraphs.findIndex(p => p.includes(cue));
  if (paragraph < 0) return null;
  const quote = paragraphs[paragraph].split(/(?<=[.!?])\s+/u).find(s => s.includes(cue)) || cue;
  return { quote, focus: cue, paragraph };
}

export function readingEvent(level, result) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
  const action = result === 'complete' ? 'complete' : result ? 'transfer' : 'start';
  const detail = { skill: 'reading', level, action };
  if (action === 'transfer') {
    detail.correct = Boolean(result.correct);
    detail.helped = Boolean(result.helped);
  }
  window.dispatchEvent(new CustomEvent('dm:resource', { detail }));
}

export function checkSummary(checks, answers) {
  const missed = checks.flatMap((check, index) => answers[index] === check.answer ? [] : [index]);
  return { total: checks.length, correct: checks.length - missed.length, missed };
}
