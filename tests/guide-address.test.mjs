// The exam guides address the reader with Sie, and say how long the level test takes.
//
// Until 2026-12-25 eight guides said du to the reader, some of them du and Sie on one
// page, while the course and the mails say Sie. Four of them promised a result "in
// wenigen Minuten" for a test of 40 questions that the level-test page puts at about
// 20 minutes.
//
// A guide still SHOWS du: in the model e-mail to a friend, in a dialogue between two
// candidates, in a phrase to learn. Those stand in the fields for examples (`lines`,
// `rows`, the phrase lists named below), in quotation marks or in italics.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUIDES } from '../astro-site/src/data/guides/index.js';

const guides = Array.isArray(GUIDES) ? GUIDES : Object.values(GUIDES);

const DU = /(?<![\p{L}])(du|dich|dir|dein|deine|deinen|deinem|deiner|deines)(?![\p{L}])/iu;
// An order in the du form at the start of a sentence: "Lies …", not "Lesen Sie …".
const DU_IMPERATIVE = /(?:^|[.!?:–—]\s+|>\s*)(Lies|Nimm|Schreib|Übe|Lerne|Mach|Beginne|Starte|Wähle|Achte|Nutze|Finde|Prüfe|Plane|Hake|Formuliere|Kaufe|Beachte|Merke|Vergiss|Sprich|Hör|Stell)(?![\p{L}])/u;

// Lists of phrases to use in an informal text or in the oral exam, not advice to the reader.
const PHRASES = {
  'brief-schreiben-b1': ['sections.3.blocks.8.items'],
  'telc-b1-email-einladung': ['sections.1.blocks.4.items', 'sections.2.blocks.1.items', 'sections.2.blocks.5.items', 'sections.2.blocks.7.items'],
  'goethe-b1-writing-examples': ['sections.4.blocks.1.items'],
  'goethe-b1-speaking-presentation': ['sections.4.blocks.5.items', 'sections.4.blocks.7.items'],
};

/** Every sentence of a guide that speaks to the reader: [where, text without its examples]. */
function advice(guide) {
  const out = [];
  const walk = (value, path) => {
    if (typeof value === 'string') {
      out.push([path, value
        .replace(/„[^“”"]*[“”"]|<(em|strong)>[^<]*<\/\1>/g, ' ')
        // The word itself, named as one of the two forms of address.
        .replace(/\bdu (?:und|statt|oder|and) Sie\b|\bSie oder du\b|\bDu-Register\b|\boffer du\b/gi, ' ')]);
    } else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        const at = path ? path + '.' + key : key;
        if (key === 'lines' || key === 'rows' || PHRASES[guide.slug]?.includes(at)) continue;
        walk(item, at);
      }
    }
  };
  walk(guide, '');
  return out;
}

test('no guide says du to the reader', () => {
  const found = guides.flatMap((guide) => advice(guide)
    .filter(([, text]) => DU.test(text) || DU_IMPERATIVE.test(text))
    .map(([where, text]) => guide.slug + ' ' + where + ': ' + text.trim().slice(0, 120)));
  assert.deepEqual(found, []);
});

test('the phrase lists that may say du still exist and still say it', () => {
  for (const [slug, paths] of Object.entries(PHRASES)) {
    const guide = guides.find((g) => g.slug === slug);
    for (const path of paths) {
      const list = path.split('.').reduce((at, key) => at?.[key], guide);
      assert.ok(Array.isArray(list) && list.some((item) => DU.test(item)), slug + ' ' + path);
    }
  }
});

test('no guide promises a level-test result in a few minutes', () => {
  const text = JSON.stringify(guides);
  assert.equal(/(wenigen|paar) Minuten/i.test(text), false);
  assert.equal(/in etwa 20 Minuten/i.test(text), true, 'the guides name the real length');
});
