import { parseFragment } from 'parse5';
import { LEVEL_COUNT } from './src/data/marketing.js';

// Called after translation, on /ar/ only. Do not replace course or resume links.
export function addLessonEntry(doc) {
  function find(root, className) {
    if (root.attrs?.find(a => a.name === 'class')?.value.split(/\s+/).includes(className)) return root;
    for (const child of root.childNodes || []) {
      const match = find(child, className);
      if (match) return match;
    }
  }
  function insert(parent, html, after) {
    if (!parent || (after && !parent.childNodes.includes(after))) throw Error('Arabic lesson entry structure changed');
    const fragment = parseFragment(html).childNodes;
    for (const child of fragment) child.parentNode = parent;
    parent.childNodes.splice(after ? parent.childNodes.indexOf(after) + 1 : 0, 0, ...fragment);
  }
  const hero = find(doc, 'c4-home-hero');
  const copy = find(hero, 'practice-intro');
  const actions = find(hero, 'bremen-actions');
  const first = find(hero, 'tap-task');
  const status = find(hero, 'status');
  if (!copy || !first || !find(status,'meter')) throw Error('Missing Arabic first turn');
  copy.childNodes = [];
  insert(copy, 'من أول درس، رح تقدر تعرّف عن نفسك بالألماني.<br>وإذا أخطأت، بنشرحلك <strong>بالعربي</strong> خطوة بخطوة.');
  insert(actions, `<div class="lesson-details">
    <span>بدون تسجيل أو بطاقة</span>
    <a class="lesson-range" href="/ar/courses/"><strong>تصفّح ${LEVEL_COUNT.toLocaleString('ar-EG')} دورات</strong> <small>من <bdi dir="ltr">A1</bdi> إلى <bdi dir="ltr">B2</bdi></small></a>
  </div>`, find(actions, 'bremen-start'));
  first.childNodes = [];
  insert(first, '<span class="lesson-invite">حابّ تجرّب؟ </span>اضغط الكلمات لترتّب ردّ آنا');

  // Keep the same arrow for the mobile Arabic entry and the comparison.
  const svg = find(actions, 'start-icon');
  const path = svg.childNodes.find(c => c.tagName === 'path');
  path.attrs = Object.entries({d:'M16 8 L9 15 L16 22 M10 15 H22', stroke:'var(--bremen-action)', 'stroke-width':'2.4', fill:'none','stroke-linecap':'round','stroke-linejoin':'round'}).map(([name,value])=>({name,value}));
}
