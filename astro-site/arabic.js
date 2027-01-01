(() => {
  const { routes, manual } = window.dmArabic;
  const pages = new Set(routes);
  Object.assign(manual,window.dmArabic.scoped[location.pathname.slice(3)] || {});
  const staticPage = location.pathname.startsWith('/ar/');
  const root = document.documentElement;
  function remember(lang) {
    try { localStorage.setItem('dm_ui',lang); } catch { /* query string still works */ }
  }
  remember('ar');
  function language() {
    if (root.lang !== 'ar') root.lang = 'ar';
    if (root.dir !== 'rtl') root.dir = 'rtl';
  }
  language();
  new MutationObserver(language).observe(root,{attributes:true,attributeFilter:['lang','dir']});
  const patterns = [];
  for (const [key,value] of Object.entries(manual).sort(([a],[b]) => b.length - a.length)) {
    if (!/\{\w+\}/.test(key) || key.replace(/\{\w+\}/g,'').trim().length < 3) continue;
    const names = [];
    const pieces = key.split(/(\{\w+\})/).map((part,i) => {
      if (!(i%2)) return part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      names.push(part);
      return /^\{(nr|count|n|part|total|days|minutes|attempt|index|number|remaining|checkpoints|lessons|proDays)\}$/.test(part) ? '(\\d+)' : '(.{1,120}?)';
    });
    patterns.push({ re:new RegExp('^'+pieces.join('')+'$'), names, value, prefix:key.split('{')[0] });
  }
  function translate(text) {
    const k = text.trim().replace(/\s+/g,' ');
    if (!k || k.length > 4000) return text;
    if (location.pathname.startsWith('/analyze') && ['I','give','VERB','DAT','AKK','NOM'].includes(k)) {
      return { I:'أنا',give:'أعطي',VERB:'فعل',DAT:'داتيف',AKK:'نصب',NOM:'رفع' }[k];
    }
    if (k.startsWith('Not quite. The answer is ')) return text.replace('Not quite. The answer is ', 'الإجابة غير صحيحة. الإجابة الصحيحة هي ');
    if (k.startsWith('Richtig. ')) return text.replace('Richtig.',manual['Richtig.']);
    if (k.startsWith('Incorrect. The correct answer is ')) {
      const answer = k.slice('Incorrect. The correct answer is '.length,-1);
      return 'إجابتك غير صحيحة. الإجابة الصحيحة هي ' + (window.dmArabic.choices[answer] || answer) + '.';
    }
    let v = Object.prototype.hasOwnProperty.call(manual,k) && manual[k];
    if (!v && /^\d+ matching topics$/.test(k)) v = 'عدد الموضوعات المطابقة ' + k.split(' ')[0];
    if (!v && /[a-z]/i.test(k) && !/[ء-ي]/.test(k)) {
      for (const p of patterns) {
        if (!k.startsWith(p.prefix)) continue;
        const match = p.re.exec(k);
        if (!match) continue;
        v = p.value.replace(/\{\w+\}/g, name => match[p.names.indexOf(name)+1] ?? name);
        break;
      }
    }
    if (v && staticPage && location.pathname.startsWith('/ar/grammar/')) v = v.replaceAll('**', '');
    return v ? text.replace(/\S[\s\S]*\S|\S/u, () => v) : text;
  }
  // The exercise player marks every question as German. Some questions, and the hints behind
  // others, are English: those are shown in Arabic. The same paragraph then holds the next
  // question, so its language goes back to German when a German one arrives.
  const fold = s => s.trim().replace(/\s+/g,' ').toLowerCase().replace(/ß/g,'ss');
  const markedGerman = new Map(Object.entries(window.dmArabic.german || {}).map(([k,v]) => [fold(k),v]));
  const shown = new Set(markedGerman.values());
  function question(node) {
    const box = node.parentElement;
    if (!markedGerman.size || !box?.matches('[lang=de],[data-ar-question]')) return;
    const v = markedGerman.get(fold(node.data));
    if (v) {
      box.setAttribute('data-ar-question','');
      box.lang = 'ar';
      box.dir = 'rtl';
      node.data = v;
    } else if (box.hasAttribute('data-ar-question') && !shown.has(node.data) && /[a-zäöüß]/i.test(node.data) && !/[ء-ي]/.test(node.data)) {
      box.removeAttribute('data-ar-question');
      box.lang = 'de';
      box.removeAttribute('dir');
    }
  }
  const skip = 'script,style,textarea,code,pre,svg,[contenteditable=true],[translate=no],[lang=de],bdi[dir=ltr],a[hreflang],[data-language-picker]';
  // A lesson of A2.1 to B2.2 brings its own Arabic help. Nothing in it is a word of the website.
  const lesson = '[data-course-player]';
  function visit(node) {
    if ((node.nodeType === 1 ? node : node.parentElement)?.closest(lesson)) return;
    if (node.nodeType === 3) {
      question(node);
      if (!node.parentElement || node.parentElement.closest(skip + ',[data-ar-question]')) return;
      if (node.data === 's' && /حلقة$/.test(node.previousSibling?.textContent || '')) {
        node.data = '';
        return;
      }
      // The arrow at the end of a link or button, and before a correct answer, points left.
      if (node.data.trim() === '→' && (node.nextSibling ? node.nextSibling.matches?.('strong[translate=no]') : node.parentElement.closest('a,button'))) {
        node.data = node.data.replace('→','←');
        return;
      }
      // "About" before a number is an estimate. Alone it is the page about the website.
      if (/^\s*(about|etwa|ca\.)\s*$/i.test(node.data) && /^\s*\d/.test(node.nextSibling?.textContent || '')) {
        node.data = 'نحو ';
        return;
      }
      let previous = node.previousSibling;
      while (previous && !previous.textContent.trim()) previous = previous.previousSibling;
      const number = Number(previous?.textContent?.trim().split('/').pop());
      if (number > 10 && /^(reading lessons|Leselektionen|دروس القراءة)$/.test(node.data.trim())) {
        if (node.data !== ' درسًا للقراءة') node.data = ' درسًا للقراءة';
        return;
      }
      if (number >= 3 && number <= 10 && /^(Minuten|Min\.?|minutes|min|دقيقة)$/.test(node.data.trim())) {
        node.data = ' دقائق';
        return;
      }
      if (number > 10 && /^(exercises|تمارين)$/.test(node.data.trim())) {
        node.data = ' تمرينًا';
        return;
      }
      const s = translate(node.data);
      if (s !== node.data) node.data = s;
      return;
    }
    if (node.nodeType !== 1 || node.matches('script,style,textarea,svg,code,pre,[contenteditable=true],[translate=no]')) return;
    if (location.pathname.startsWith('/course/') && node.matches('p[lang=de]') && /Lektion [0-9]+–[0-9]+$/.test(node.textContent)) {
      node.lang = 'ar';
      node.dir = 'rtl';
      for (const child of node.childNodes) {
        if (child.nodeType === 3 && child.data.includes(' · ')) child.data = '';
        if (child.nodeType === 3 && child.data.includes('Lektion')) child.data = 'الدروس ';
      }
    }
    if (location.pathname === '/telc-b1-kurs' && node.matches('div.min-h-screen[lang=de]')) node.lang = 'ar';
    if (node.matches('a[href]:not([hreflang])') && node.origin === location.origin && pages.has(node.pathname) && !node.getAttribute('href').startsWith('#')) {
      node.pathname = '/ar' + node.pathname;
    }
    for (const key of ['aria-label','title','placeholder','alt']) {
      if (!node.hasAttribute(key)) continue;
      const before = node.getAttribute(key);
      const after = translate(before);
      if (after !== before) node.setAttribute(key,after);
    }
    for (const child of node.childNodes) visit(child);
  }
  function start() {
    if (!staticPage) visit(root);
    else document.querySelectorAll('astro-island,[role=dialog],body > div,body > aside').forEach(visit);
    new MutationObserver(records => {
      for (const r of records) {
        if (r.type === 'childList') r.addedNodes.forEach(visit);
        else visit(r.target);
      }
    }).observe(root,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['href','aria-label','placeholder','alt','title']});
    document.addEventListener('click',event => {
      const a = event.target.closest('a[hreflang]');
      if (a && a.hreflang !== 'ar') remember('original');
    },true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();

// Show the three-turn counter only once a word is selected. Keep it on undo.
(() => {
  const demo = document.querySelector('#first-stop');
  const first = demo?.querySelector('[data-turn="name"]');
  if (!first?.querySelector('.lesson-invite')) return;
  demo.addEventListener('click', event => {
    if (event.target.closest('[data-restart]')) first.removeAttribute('data-engaged');
    if (event.target.closest('[data-word]') && first.contains(event.target)) first.setAttribute('data-engaged', '');
  });
})();
