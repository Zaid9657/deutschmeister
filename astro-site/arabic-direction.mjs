// German inside Arabic: every piece of Latin text stands in an isolate of its own.
//
// An Arabic line runs from right to left, a German phrase in it from left to right. The browser
// guesses where the phrase begins and ends, and it guesses wrong at its edges: "-chen" was shown as
// "chen-", "Wie geht's?" with its question mark in front, "[ge:]" as "[:ge]", "30 Minuten" as
// "Minuten 30", and a list "aufstehen، einkaufen" in the opposite order to the sentence around it.
//
// build-arabic.mjs calls isolateGerman() on every page, after the words are translated:
//   <p>اللاحقة -chen تجعل …</p>  →  <p>اللاحقة <bdi dir="ltr">-chen</bdi> تجعل …</p>
// check-arabic.mjs reads every built page back with directionProblems(), and
// tests/arabic-direction.test.mjs holds the rule itself.

// Letters, and the marks that belong to them. Phonetic signs are Latin letters or stand in the same blocks.
const LATIN = /[\p{Script=Latin}\u02B0-\u036F]/u;
const ARABIC = /[\p{Script=Arabic}،؛؟٪٫٬ـ]/u;
// A line break, an element that is an isolate already, and the invisible direction marks end a phrase.
const WALL = '\uFFFC';
const MARKS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
const CLOSES = { '(':')', '[':']', '{':'}', '„':'“”"', '“':'”', '‚':'‘’', '‘':'’', '"':'"', '«':'»' };
const OPENERS = Object.keys(CLOSES).join('');
const CLOSERS = ')]}“”‘’"»';

const attr = (n, k) => n.attrs?.find((a) => a.name === k)?.value;
const isText = (n) => n.nodeName === '#text';

/**
 * The German pieces of one line, as [start, end) pairs. `line` may hold WALL for an element that
 * must not be cut.
 */
export function germanRuns(line) {
  const runs = [];
  // A line without any Arabic is one German line: all of it belongs together.
  const pieces = [];
  let from = 0;
  for (let i = 0; i <= line.length; i++) {
    const c = line[i];
    if (i < line.length && c !== WALL && !MARKS.test(c) && !ARABIC.test(c)) continue;
    if (i > from) pieces.push([from, i]);
    from = i + 1;
  }
  if (!ARABIC.test(line)) {
    return pieces.filter(([a, b]) => LATIN.test(line.slice(a, b))).map(([a, b]) => {
      const text = line.slice(a, b);
      return [a + text.search(/\S/), a + text.trimEnd().length];
    });
  }
  for (const [a, b] of pieces.flatMap(([a, b]) => atLoneBrackets(line, a, b))) {
    const text = line.slice(a, b);
    if (!LATIN.test(text)) continue;
    let start = text.search(LATIN);
    let end = text.length;
    while (!LATIN.test(text[end - 1])) end--;
    // Brackets can bring a sign with them ("wo(r)-"), so both steps repeat until nothing moves.
    for (let was = ''; was !== start + ' ' + end;) {
      was = start + ' ' + end;
      [start, end] = inGermanQuotes(text, ...pairUp(text, ...widen(text, start, end)));
    }
    runs.push([a + start, a + end]);
  }
  return runs;
}


/** Take in the signs and numbers that belong to the German words. */
function widen(text, start, end) {
  // Before the first word: a number ("30 Minuten"), or a sign written against it ("-chen", "+s", "…zu").
  for (;;) {
    const before = text.slice(0, start);
    const found = /(?:^|[\s([„“"«/–-])((?:€\s?)?\d[\d.,:–-]*(?:\.|\s?%|\s?€)?\s)$/.exec(before)
      ?? /(\d[\d.,:–-]*)$/.exec(before)
      ?? /(?:^|[\s([„“"«/])([+\-‑–~#@*]|…\s?|\.\.\.\s?)$/.exec(before);
    if (!found) break;
    start -= found[1].length;
  }
  // After the last word: a number, a hyphen ("ge-"), dots, a German question mark. A sign that ends
  // the Arabic sentence stays outside, unless a closing bracket or quotation mark follows it.
  for (;;) {
    const after = text.slice(end);
    const more = /^(?:\s?[+=:/–-]?\s?\d(?:[\d.,:]*\d)?|\s?%|\s?€)/.exec(after)
      ?? /^(?:[-‑](?![\p{L}\d])|\s?…|\s?\.\.\.|[?!]*\?!?)/u.exec(after)
      ?? /^[!.:;,…]+(?=\s*[)\]}“”‘’"»])/.exec(after)
      ?? (ABBREVIATION.test(text.slice(0, end) + '.') ? /^\.(?=\s*$)/.exec(after) : null);
    if (!more) break;
    end += more[0].length;
  }
  return [start, end];
}
const ABBREVIATION = /(?:^|[\s(])(?:z\.\s?B|d\.\s?h|u\.\s?a|e\.\s?V|usw|bzw|ca|Nr|Str|evtl|inkl)\.$/;

/** Every bracket and quotation mark of a stretch with its partner's place, or -1 where the partner is missing. */
function partners(text) {
  const pairs = new Map(), open = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const inWord = /\p{L}/u.test(text[i - 1] ?? '');
    const o = open.findLastIndex((k) => CLOSES[text[k]].includes(c));
    if (o >= 0) { const k = open[o]; pairs.set(k, i); pairs.set(i, k); open.length = o; continue; }
    if (/[’‘']/.test(c) && inWord) continue; // geht’s
    if (OPENERS.includes(c)) { open.push(i); pairs.set(i, -1); } else if (CLOSERS.includes(c)) pairs.set(i, -1);
  }
  return pairs;
}

/** A bracket whose partner stands in the Arabic text belongs to the Arabic sentence: the piece ends there. */
function atLoneBrackets(line, a, b) {
  const cuts = [...partners(line.slice(a, b))].filter(([, partner]) => partner < 0).map(([i]) => a + i).sort((x, y) => x - y);
  return [...cuts, b].map((cut, i) => [i ? cuts[i - 1] + 1 : a, cut]);
}

/** A pair with one half inside the phrase comes in whole: "Wasser (water)". */
function pairUp(text, start, end) {
  for (const [i, partner] of partners(text)) {
    if (i >= start && i < end && partner >= 0) { start = Math.min(start, partner); end = Math.max(end, partner + 1); }
  }
  return [start, end];
}

/** „…“ around the whole phrase is German too. The browser mirrors ( ) and « », but never „ and “. */
function inGermanQuotes(text, start, end) {
  if (!'„‚'.includes(text[start - 1] ?? ' ')) return [start, end];
  return partners(text).get(start - 1) === end ? [start - 1, end + 1] : [start, end];
}

// ---------------------------------------------------------------- in the page

const INLINE = new Set(['a','abbr','b','bdi','br','cite','data','del','em','i','ins','kbd','mark','q','s','small','span','strong','sub','sup','time','u','wbr']);
const SILENT = new Set(['script','style','template','svg','code','pre','textarea','select','option','title','head','noscript','iframe','astro-island','bdo','img','input','video','audio']);
const closed = (n) => SILENT.has(n.tagName) || (n.tagName === 'bdi' && attr(n, 'dir') !== 'rtl') || attr(n, 'data-course-price-display') !== undefined || attr(n, 'data-language-picker') !== undefined;
const wall = (n) => closed(n) || n.tagName === 'br' || attr(n, 'dir') !== undefined || attr(n, 'lang') !== undefined;
// A link, a button or a list line may lay its parts out side by side (flex). There a second element
// would become a second box: the space before it is gone. Such text is set as one piece, one box.
const TEXT_BLOCKS = new Set(['p','td','th','h1','h2','h3','h4','h5','h6','dd','dt','blockquote','figcaption','strong','em','b','i','small','bdi']);
const mayBeRow = (n) => !TEXT_BLOCKS.has(n.tagName) || /(?:^|\s)(?:inline-)?(?:flex|grid)(?:\s|$)/.test(attr(n, 'class') ?? '');
const hasWords = (n) => isText(n) && n.value.trim() !== '';

/** The lines of a page: groups of neighbouring inline nodes that are read as one sentence. */
function* linesOf(n, rtl) {
  if (n.tagName) {
    if (closed(n)) return;
    const dir = attr(n, 'dir');
    if (dir) rtl = dir === 'rtl';
  }
  const children = n.childNodes ?? [];
  // Pieces of one sentence only where the element itself holds text. Otherwise its children are
  // boxes beside each other (a number and a title, two buttons), each with a line of its own.
  if (children.some(hasWords)) {
    let group = [];
    for (const c of [...children, null]) {
      if (c && (isText(c) || INLINE.has(c.tagName) || c.nodeName === '#comment' || closed(c))) { group.push(c); continue; }
      if (group.length) yield { parent: n, nodes: group, rtl };
      group = [];
      if (c) yield* linesOf(c, rtl);
    }
    // An element with its own direction inside the sentence is a line of its own as well.
    const inner = (x) => (x.childNodes ?? []).flatMap((c) => (c.tagName && !closed(c) ? (wall(c) ? [c] : inner(c)) : []));
    for (const c of inner({ childNodes: children.filter((c) => c.tagName && (INLINE.has(c.tagName) || closed(c))) })) yield* linesOf(c, rtl);
    return;
  }
  for (const c of children) if (c.tagName) yield* linesOf(c, rtl);
}

/** One line as text, with the place of every text node in it. */
function flatten(nodes) {
  let text = '';
  const parts = [];
  const add = (n) => {
    if (isText(n)) { parts.push({ n, at: text.length }); text += n.value.replaceAll(WALL, ' '); }
    else if (n.tagName && wall(n) && !n.boxed) text += WALL;
    else (n.childNodes ?? []).forEach(add);
  };
  nodes.forEach(add);
  // A phrase the translator set apart with the invisible marks LRI … PDI needs nothing more.
  return { text: text.replace(/\u2066[^\u2069]*\u2069/g, (m) => WALL.repeat(m.length)), parts };
}

const isolate = (parent, childNodes, dir = 'ltr') => {
  const bdi = { nodeName:'bdi', tagName:'bdi', attrs:[{ name:'dir', value:dir }], namespaceURI:parent.namespaceURI ?? 'http://www.w3.org/1999/xhtml', childNodes, parentNode:parent };
  for (const c of childNodes) c.parentNode = bdi;
  return bdi;
};
/** Hold a text node together as one box, in its own (Arabic) direction. */
function box(n) {
  const list = n.parentNode.childNodes, i = list.indexOf(n);
  const bdi = isolate(n.parentNode, [n], 'rtl');
  bdi.boxed = true;
  list[i] = bdi;
}
const newText = (value, parentNode) => ({ nodeName:'#text', value, parentNode });

/** Cut a text node at `at` (an index in its value); returns the second half. */
function cut(node, at) {
  if (at <= 0) return node;
  const rest = newText(node.value.slice(at), node.parentNode);
  node.value = node.value.slice(0, at);
  const list = node.parentNode.childNodes;
  list.splice(list.indexOf(node) + 1, 0, rest);
  return rest;
}

// "-er", "ge-": a line may not end between the hyphen and the letters (arabic.css holds them together).
const WORD_PART = /^[-‑–+…]\S+$|^\S+[-‑–]$/;

/** Set the piece [start, end) of one text node into an isolate; `nodes` is the line it stands in. */
function wrap(whole, start, end, nodes = []) {
  const inNodes = nodes.indexOf(whole);
  if (end < whole.value.length) { const rest = cut(whole, end); if (inNodes >= 0) nodes.splice(inNodes + 1, 0, rest); }
  const piece = cut(whole, start);
  const list = piece.parentNode.childNodes;
  const bdi = isolate(piece.parentNode, [piece]);
  if (WORD_PART.test(piece.value)) bdi.attrs.push({ name:'data-word-part', value:'' });
  list[list.indexOf(piece)] = bdi;
  if (inNodes >= 0) { if (piece === whole) nodes[inNodes] = bdi; else nodes.splice(inNodes + 1, 0, bdi); }
}

/** Put every German phrase of the page into an isolate. Returns how many, and how many arrows were turned. */
export function isolateGerman(doc) {
  let count = 0, turned = 0;
  for (const { nodes, rtl } of [...linesOf(doc, false)]) {
    if (!rtl) continue;
    // The translator's own marks closed before the dots: "⁦Do you come⁩…?" is one phrase as well.
    for (const { n } of flatten(nodes).parts) n.value = n.value.replace(/\u2069(…?\?|…)/g, '$1\u2069');
    const { text } = flatten(nodes);
    const runs = LATIN.test(text) ? germanRuns(text) : [];
    // An arrow between two Arabic words, or between Arabic and German, points where the line goes: left.
    if (text.includes('→')) {
      const { parts } = flatten(nodes);
      for (const { n, at } of parts) if (attr(n.parentNode, 'aria-hidden') !== 'true') n.value = n.value.replace(/→/g, (c, i) => (runs.some(([a, b]) => at + i >= a && at + i < b) ? c : (turned++, '←')));
    }
    const own = (n, at) => germanRuns(n.value).filter(([x, y]) => runs.some(([a, b]) => at + x < b && at + y > a));
    const inRow = runs.length > 0 && mayBeRow(nodes[0].parentNode);
    for (const { n, at } of flatten(nodes).parts) {
      if (!inRow && (n.parentNode === nodes[0].parentNode || !mayBeRow(n.parentNode))) continue;
      const pieces = own(n, at);
      const all = pieces.length === 1 && !n.value.slice(0, pieces[0][0]).trim() && !n.value.slice(pieces[0][1]).trim();
      if (pieces.length && !all) box(n);
      if (inRow) for (const [x, y] of pieces.reverse()) { wrap(n, x, y); count++; }
    }
    if (inRow) continue;
    // From the end, so that the places in front of a cut stay valid.
    for (const [start, end] of runs.reverse()) {
      const { parts } = flatten(nodes);
      const holds = (i) => parts.findLast(({ at }) => at <= i);
      const first = holds(start), last = holds(end - 1);
      if (first.n === last.n) {
        wrap(first.n, start - first.at, end - first.at, nodes);
        count++;
        continue;
      }
      // The phrase goes over links or bold words: "der <strong>Mann</strong> ist". Take the whole
      // stretch in one isolate; where it ends inside such an element, it cannot be cut there.
      const parent = nodes[0].parentNode;
      const top = (n) => { while (n.parentNode !== parent) n = n.parentNode; return n; };
      const a = top(first.n), b = top(last.n);
      const clean = (node, side, at) => isText(node) || edge(node, side, at);
      if (!clean(a, 'start', { node: first.n, at: start - first.at }) || !clean(b, 'end', { node: last.n, at: end - last.at })) {
        // Two links side by side: "… Prüfung DTZ</a> , <a>g.a.s.t. …". Each keeps its own piece.
        for (const { n, at } of parts.slice(parts.indexOf(first), parts.indexOf(last) + 1).reverse()) {
          const inside = own(n, at).filter(([x, y]) => at + x < end && at + y > start);
          for (const [x, y] of inside.reverse()) { wrap(n, x, y, nodes); count++; }
        }
        continue;
      }
      let from = a, to = b;
      if (isText(b) && end - last.at < b.value.length) { const rest = cut(b, end - last.at); nodes.splice(nodes.indexOf(b) + 1, 0, rest); }
      if (isText(a) && start - first.at > 0) { from = cut(a, start - first.at); nodes.splice(nodes.indexOf(a) + 1, 0, from); }
      const list = parent.childNodes;
      const i = list.indexOf(from), j = list.indexOf(to);
      const bdi = isolate(parent, list.slice(i, j + 1));
      list.splice(i, j - i + 1, bdi);
      nodes.splice(nodes.indexOf(from), nodes.indexOf(to) - nodes.indexOf(from) + 1, bdi);
      count++;
    }
  }
  return { count, turned };
}

/** Does the phrase start (or end) exactly where this element starts (or ends)? */
function edge(element, side, { node, at }) {
  const texts = [];
  (function read(n) { if (isText(n)) texts.push(n); else (n.childNodes ?? []).forEach(read); })(element);
  const full = texts.map((t) => t.value).join('');
  const before = texts.slice(0, texts.indexOf(node)).reduce((sum, t) => sum + t.value.length, 0) + at;
  return side === 'start' ? full.slice(0, before).trim() === '' : full.slice(before).trim() === '';
}

/** What a reader of the built page would still see in the wrong order: a list of lines, empty when all is well. */
export function directionProblems(doc) {
  const problems = [];
  let isolates = 0;
  (function count(n) { if (n.tagName === 'bdi' && attr(n, 'dir') === 'ltr') isolates++; (n.childNodes ?? []).forEach(count); })(doc);
  for (const { nodes, rtl } of linesOf(doc, false)) {
    if (!rtl) continue;
    const { text } = flatten(nodes);
    const line = text.replace(/\s+/g, ' ').trim();
    if (LATIN.test(line)) problems.push(['German outside an isolate', line]);
    // A drawn arrow (aria-hidden) can also mean "back"; check-arabic.mjs compares those with the original page.
    if (line.includes('→') && attr(nodes[0].parentNode, 'aria-hidden') !== 'true') problems.push(['an arrow against the reading direction', line]);
    if (/(?:^|[\s(«])[-+…]\uFFFC|\uFFFC[-…?]/.test(line)) problems.push(['a sign cut off its German word', line]);
    if (/[„‚]\uFFFC+[“”‘’"]/.test(line)) problems.push(['German quotation marks outside the German', line]);
  }
  return { problems, isolates };
}
