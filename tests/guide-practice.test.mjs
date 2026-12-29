import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guidesFor, lessonsFor, skillFor } from '../src/data/guideConnections.js';
import { dialogues, byGuide } from '../src/data/guideDialogues.js';
import { titles } from '../src/data/guideTitles.js';
import { guideNav, guideHref } from '../src/lib/stepGuide.js';
import { practiceHref, readPractice, languages, words, choices } from '../src/data/guidePractice.js';
import { relatedLesson, finishedUnit } from '../src/lib/guideLesson.js';
import { curriculumFor } from '../src/data/curricula/index.js';
import { outlines } from '../src/data/courseOutlines.js';
import { editionUnit } from '../src/lib/course/editionSkills.js';
import { freeLektionen } from '../src/config/freeTier.js';
import { firstPartOf } from '../src/data/firstParts.js';

test('guide registry is bidirectional and each dialogue is usable in all six languages', () => {
  assert.equal(new Set(dialogues.map(d => d.key)).size, dialogues.length);
  assert.equal(dialogues.flatMap(d => d.topics).length, byGuide.size);
  assert.deepEqual(new Set(Object.keys(titles)), new Set(byGuide.keys()));
  for (const [slug, d] of byGuide) {
    if (d.level) assert(guidesFor(d.level, d.nr).includes(slug));
    assert.equal(d.turns.length, 3);
    assert.equal(new Set(d.turns.map(t => t.question)).size, 3);
    for (const lang of languages) {
      assert(titles[slug][lang], slug + ' ' + lang);
      for (const t of d.turns) {
        assert(t.answer && t.contrast && t.question && words(lang).hints[t.cue], slug);
        assert.equal(new Set(choices(t)).size, 2);
      }
      const back = new URL(guideHref(lang,slug,'lesson',d.quiet));
      assert.equal(back.pathname, '/' + lang + '/articles/' + slug + '/');
      const url = new URL(practiceHref(slug, lang, true));
      const entry = readPractice(url.hash);
      assert.equal(entry.lang, lang);
      assert.equal(entry.index, 1);
      assert.deepEqual(entry.dialogue.turns, d.turns);
      assert(entry.topics.includes(slug));
      if (d.quiet) {
        assert(!url.href.includes(slug) && !url.searchParams.has('utm_source') && !back.search);
      } else assert.equal(entry.topics[0],slug);
    }
  }
});

test('the first question is not repeated and addresses are allowlisted', () => {
  const d = byGuide.get('anmeldung');
  assert.match(d.turns[0].question, /Adresse/);
  assert.match(d.turns[1].question, /Wann.*eingezogen/);
  assert.match(d.turns[2].question, /Wohnungsgeberbestätigung/);
  assert.match(byGuide.get('buergeramt-appointment').turns[0].answer, /Termin/);
  assert.match(byGuide.get('german-phone-calls').turns[2].question, /zurückrufen/);
  for (const hash of ['#en/anmeldung/3','#en/constructor/2','#ar/mental-health-therapy/2','#xx/anmeldung/2','#ar/https://example.net/1','#en/anmeldung/2?uid=x']) assert.equal(readPractice(hash),null);
  assert.equal(practiceHref('__proto__','ar'),null);
  assert.match(guideNav('xx').href,/\.com\/en\//);
  assert.equal(guideHref('ar','../x','dashboard'),null);
  const toml=readFileSync('netlify.toml','utf8');
  assert.match(toml,/from = "\/germany-practice"\s+to = "\/app.html"\s+status = 200/);
  assert.match(readFileSync('src/App.jsx','utf8'), /path="\/germany-practice" element=\{<GuidePracticePage/);
});

test('only real released chapters, correct single and combined edition links, no guest gate detour', () => {
  for (const d of dialogues) {
    const { level, nr } = d;
    const guest = relatedLesson(d, 'ar', {hasFullCourse: () => false});
    if (!level || d.quiet) { assert.equal(guest,null); continue; }
    assert(curriculumFor(level)?.lektionen.some(l => l.nr === nr) || outlines[level]?.lessons[nr-1], d.key);
    const kind = freeLektionen(level) >= nr ? 'course' : nr===1 && firstPartOf(level) ? 'intro' : 'locked';
    assert.equal(guest.kind,kind);
    if (kind==='locked') assert.equal(guest.href,'/ar/courses/'+level.replace('.','-')+'/');
    else assert.match(guest.href,/ui=ar/);
    for (const courseSeat of [true,false]) {
      const owned=relatedLesson(d,'en',{courseSeat,hasFullCourse: l=>l===level});
      const u=new URL(owned.href,'https://deutsch-meister.de');
      if(!courseSeat && level.startsWith('a1.')) assert.equal(u.pathname,'/course/'+level+'/l/'+nr);
      else {
        const unit=editionUnit(courseSeat?'':level,u.hash);
        assert.equal(unit.level,level);
        assert.equal(Number(unit.chapter),nr);
        assert.equal(u.searchParams.get(courseSeat?'focus':'level'),level);
        const key='pilot-recap-'+level.replace('.','')+'-'+unit.chapter;
        assert(!finishedUnit(unit,{recent:u.hash}));
        assert(finishedUnit(unit,{[key]:'1'}));
        assert(!finishedUnit({...unit,unit:'b'},{[key]:'1'}));
        assert(finishedUnit({...unit,unit:'b'},{[key+'b']:'1'}));
      }
    }
  }
});

test('primary and further lessons are reciprocal, arity-safe and use real access rules in each locale', () => {
  const edges = new Set();
  for (const [slug, group] of byGuide) {
    const links = lessonsFor(slug);
    if (group.quiet) {
      assert.deepEqual(links, []);
      continue;
    }
    assert(links.length, slug);
    if (group.level) assert.deepEqual([links[0].level, links[0].nr], [group.level, group.nr]);
    for (const [index, lesson] of links.entries()) {
      const { level, nr, task } = lesson;
      const key = [slug, level, nr].join('/');
      assert(!edges.has(key), key);
      edges.add(key);
      assert(guidesFor(level, nr).includes(slug), key);
      assert(curriculumFor(level)?.lektionen.some(l => l.nr === nr) || outlines[level]?.lessons[nr - 1], key);
      if (index || !group.level) assert(skillFor(slug, level, nr)?.length > 20, key);
      assert.equal(skillFor(slug, level, nr), task);
      for (const lang of languages) {
        const guest = relatedLesson(lesson, lang, { hasFullCourse: () => false });
        assert.equal(guest.kind, nr <= freeLektionen(level) ? 'course' : nr === 1 && firstPartOf(level) ? 'intro' : 'locked');
        if (guest.kind === 'locked') assert.equal(guest.href, (lang === 'ar' ? '/ar' : '') + '/courses/' + level.replace('.', '-') + '/');
        for (const courseSeat of [true, false]) {
          const owned = relatedLesson(lesson, lang, { courseSeat, hasFullCourse: key => key === level });
          assert.equal(owned.kind, 'course');
          const u = new URL(owned.href, 'https://deutsch-meister.de');
          if (lang === 'ar') assert.equal(u.searchParams.get('ui'), 'ar');
          else assert.equal(u.searchParams.get('lang'), lang === 'de' ? 'de' : 'en');
          if (!courseSeat && level.startsWith('a1.')) assert.equal(u.pathname, '/course/' + level + '/l/' + nr);
          else {
            const unit = editionUnit(courseSeat ? '' : level, u.hash);
            assert.equal(unit.level, level);
            assert.equal(Number(unit.chapter), nr);
            assert.equal(u.searchParams.get(courseSeat ? 'focus' : 'level'), level);
          }
        }
      }
    }
  }
  for (const level of ['a1.1', 'a1.2', ...Object.keys(outlines)]) {
    const count = curriculumFor(level)?.lektionen.length ?? outlines[level].lessons.length;
    for (let nr = 1; nr <= count; nr++) {
      const topics = guidesFor(level, nr);
      assert(topics.length, level + '/' + nr);
      for (const slug of topics) assert(edges.delete([slug, level, nr].join('/')), slug);
    }
  }
  assert.equal(edges.size, 0);
  assert.deepEqual(lessonsFor('anmeldung').map(l => [l.level, l.nr]), [['a2.1', 10], ['a1.2', 1]]);
  assert.equal(guidesFor('b1.2', 8)[0], 'official-letters');
  assert.equal(guidesFor('a2.2', 10)[0], 'haftpflicht-insurance');
  assert.equal(guidesFor('a1.2', 10)[0], 'weather-seasons');
  assert.equal(guidesFor('a2.2', 1)[0], 'making-friends-vereine');
  assert.deepEqual(lessonsFor('unregistered-guide'), []);
});
