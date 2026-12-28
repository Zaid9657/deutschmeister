import { halfOnScreen, track, VIEW_THRESHOLDS } from '../../lib/track.js';
import { turns } from './conversation-turns.js';
import { explainLaunch } from '../../lib/launchHint.js';

// Each is a single listening or reading choice, independent of saved lesson progress.
export const scenes = [
  {
    id: 'cafe', level: 'a1.1', title: 'Bremen · Café', art: 3,
    question: 'Was möchten Sie?', choices: ['Einen Kaffee, bitte.', 'Ich heiße Ana.'], answer: 0,
    en: {
      head: 'Order coffee', focus: 'in German', caption: 'Ana at the café',
      alt: 'Ana orders a coffee from a waitress in a café in Bremen.',
      intro: 'Join Ana at reception, then follow her to the café to order a coffee and talk to the waitress.',
      prompt: 'The waitress asks Ana what she’d like. How can she politely order a coffee?',
      wrong: 'That introduces Ana by name. Try the reply with “coffee” and “please”.',
      correct: 'Exactly! “A coffee, please.” Try saying it out loud.',
      why: 'Start with greetings and introductions. In lesson 9, you’ll order a coffee.',
    },
    ar: {
      head: 'اطلب قهوتك', focus: 'بالألمانية', caption: 'آنا في المقهى',
      alt: 'آنا تطلب قهوة من النادلة في مقهى في بريمن.',
      intro: 'رافق آنا من أول تحية عند الاستقبال لحد ما تطلب قهوتها وتحكي مع النادلة.',
      prompt: 'النادلة بتسأل آنا شو بتحب تطلب. كيف تطلب قهوة بأدب؟',
      wrong: 'هاي الجملة للتعريف بالاسم. جرّب الجواب اللي فيه «قهوة» و«من فضلك».',
      correct: 'صح، اخترت «قهوة، من فضلك». جرّب تحكيها بصوتك.',
      why: 'طلب القهوة من مواقف الدرس التاسع. بتبدأ من التحية والتعارف.',
    },
  },
  {
    id: 'work', level: 'b1.1', title: 'Team meeting', art: 5,
    question: 'Warum gerade dieser Vorschlag?', choices: ['Wann treffen wir uns?', 'Weil wir so Zeit sparen.'], answer: 1,
    en: {
      head: 'Explain an idea', focus: 'at work', caption: 'A team discussion',
      alt: 'Colleagues discuss a proposal around an office table.',
      intro: 'Practise proposing a solution to your colleagues and explaining your reasoning in a clear sentence.',
      prompt: 'Your colleague asks why you chose this solution. How would you explain your reason?',
      wrong: 'That asks when to meet. Try the reply that gives a reason.',
      correct: 'Right! “Because it saves us time.”',
      why: 'Comfortable talking about your day? Practise proposing a solution and explaining why it works.',
    },
    ar: {
      head: 'اقترح حلّك', focus: 'بالشغل', caption: 'نقاش في المكتب',
      alt: 'زملاء يناقشون اقتراحًا حول طاولة في المكتب.',
      intro: 'تدرّب على اقتراح حلّ لزملائك وشرح السبب بجملة واضحة.',
      prompt: 'زميلك بسألك ليش اخترت هالحل. كيف بتوضح السبب؟',
      wrong: 'هاي بتسأل عن موعد اللقاء. جرّب جواب فيه سبب.',
      correct: 'صح! الجواب «لأنه هيك بنوفّر وقت».',
      why: 'إذا بتعرف تحكي عن يومك، تدرّب على اقتراح حلّ وشرح سببه.',
    },
  },
  {
    id: 'start', level: 'a1.1', title: 'Bremen · Hostel reception', art: 2,
    question: turns[0].question, choices: ['Ich wohne in Bremen.', turns[0].answer], answer: 1,
    en: {
      head: 'Introduce yourself', focus: 'in German', caption: 'Ana and Frau Kaya',
      alt: 'Ana meets Frau Kaya at the hostel reception desk in Bremen.',
      intro: 'Help Ana introduce herself at the hostel. Listen to the question, then try answering with your own name.',
      prompt: 'Frau Kaya asks Ana her name. Listen to the question and choose a reply.',
      wrong: 'That says where Ana lives. Try the sentence with her name.',
      correct: 'Yes! “My name is Ana.” Now try it with your name.',
      why: 'New to German? This is the first conversation in the free lesson.',
    },
    ar: {
      head: 'عرّف عن نفسك', focus: 'بالألمانية', caption: 'آنا مع السيّدة كايا',
      alt: 'آنا تقابل السيّدة كايا عند مكتب الاستقبال في نُزل في بريمن.',
      intro: 'ساعد آنا تعرّف عن نفسها في النُزل. اسمع السؤال، وجرّب تجاوب باسمك.',
      prompt: 'السيّدة كايا بتسأل آنا عن اسمها. اسمع السؤال واختار الجواب.',
      wrong: 'هاي عن مكان السكن. جرّب الجملة اللي فيها اسم آنا.',
      correct: 'صح! اخترت «اسمي آنا». هلأ جرّبها باسمك.',
      why: 'إذا أول مرّة بتتعلّم، هذا أول موقف في الدرس المجاني.',
    },
  },
];

export function campaignEntry(search, consented, random = Math.random) {
  const params = new URLSearchParams(search);
  const match = key => scenes.find(scene => scene.id === params.get(key)?.toLowerCase());
  const variant = params.get('variant')?.toLowerCase();
  const explicit = variant === 'a' || variant === 'b';
  const scene = match('scene') || match('utm_content') || (explicit && scenes[0]);
  // No campaign on an ordinary visit, no random allocation before consent,
  // no cookie or storage entry. A forced variant is also useful for QA.
  if (!scene) return { scene: null, variant: 'b' };
  if (explicit) return { scene, variant };
  return { scene, variant: consented && random() < 0.5 ? 'a' : 'b' };
}

export function initCampaign(root) {
  const one = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const original = document.querySelector('.bremen-intro');
  const panel = one('[data-campaign-panel]');
  const heading = one('#campaign-title');
  const options = all('[data-campaign-option]');
  const feedback = one('[data-campaign-feedback]');
  const cards = all('[data-campaign-scene]');
  const courses = all('[data-campaign-course]');
  const languageLink = document.querySelector('.c4-language-link[hreflang]');
  const languageHome = languageLink?.getAttribute('href');
  const isArabic = document.documentElement.lang === 'ar';
  const source = new URLSearchParams(window.location.search);
  const partnerLabel = source.get('utm_source') === 'partner' || source.get('ref') === 'partner';
  if (partnerLabel || globalThis.dmPartner) {
    for (const offer of courses) {
      const price = offer.querySelector('[data-course-price-display]');
      if (price?.dataset.coursePriceDisplay) {
        explainLaunch(price, offer.querySelector('div'), price.dataset.coursePriceDisplay, isArabic, !partnerLabel);
      }
    }
  }
  let consented = false;
  try { consented = window.localStorage.getItem('dm_cookie_consent') === 'accepted'; }
  catch { /* The question remains available with storage blocked. */ }
  const { scene: initial, variant } = campaignEntry(window.location.search, consented);
  let active, copy, observer, player, missed;

  const measure = (event, props = {}) => track(event, {
    surface: 'campaign_' + active.id, choice: active.id, variant, level: active.level, ...props,
  });
  function observePanel() {
    if (!('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver((entries, current) => {
      if (current === observer && active && entries.some(halfOnScreen)) {
        current.disconnect();
        measure('offer_viewed');
      }
    }, { threshold: VIEW_THRESHOLDS });
    observer.observe(panel);
  }

  const audioStatus = one('[data-campaign-audio-status]');
  function stop() {
    if (player) {
      player.button.setAttribute('aria-pressed', 'false');
      player.audio.pause();
      player = null;
    }
    audioStatus.textContent = '';
  }
  for (const button of all('[data-campaign-audio]')) {
    button.addEventListener('click', async () => {
      const playing = player?.button === button;
      stop();
      if (playing) return;
      const audio = new Audio(button.dataset.campaignAudio);
      player = { audio, button };
      audio.onended = () => { if (player?.audio === audio) stop(); };
      audio.onerror = () => {
        if (player?.audio !== audio) return;
        stop();
        audioStatus.textContent = isArabic ? 'تعذّر تشغيل الصوت. اضغط للاستماع مرة أخرى.' : 'Audio could not play. Tap the speaker to try again.';
      };
      try {
        await audio.play();
        if (player?.audio === audio) button.setAttribute('aria-pressed', 'true');
      } catch { audio.onerror(); }
    });
  }
  window.addEventListener('pagehide', stop);

  function stage(next, selected) {
    stop();
    const explain = next === 'explain';
    const correct = next === 'correct';
    const wrong = next === 'wrong';
    panel.dataset.stage = next;
    one('[data-campaign-prompt]').textContent = explain ? copy.intro : copy.prompt;
    one('[data-campaign-explain]').hidden = !explain;
    one('[data-campaign-question]').hidden = explain;
    one('[data-campaign-trust]').hidden = next !== 'question';
    one('[data-campaign-recommendation]').hidden = wrong;
    one('[data-campaign-success]').hidden = !correct;
    options.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selected));
      button.setAttribute('aria-disabled', String(correct));
    });
    feedback.textContent = wrong ? copy.wrong : correct ? copy.correct : '';
  }

  function show(scene, focus = true) {
    observer?.disconnect();
    stop();
    active = scene;
    missed = false;
    original.hidden = Boolean(scene);
    panel.hidden = !scene;
    one('[data-campaign-back]').hidden = !scene;
    // Keep the selected scenario when changing language. No raw referral or
    // campaign parameters are copied into another link.
    if (languageHome) languageLink.href = scene ? languageHome + '?scene=' + scene.id + '&variant=' + variant : languageHome;
    cards.forEach(card => {
      if (card.dataset.campaignScene === scene?.id) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
    });
    if (scene) {
      copy = isArabic ? scene.ar : scene.en;
      panel.dataset.scene = scene.id;
      panel.dataset.variant = variant;
      for (const el of all('[data-copy]')) el.textContent = copy[el.dataset.copy];
      for (const el of all('[data-start-only]')) el.hidden = scene.id !== 'start';
      for (const el of all('[data-other-scenes]')) el.hidden = scene.id === 'start';
      const picture = one('[data-campaign-art]');
      picture.alt = copy.alt;
      picture.src = '/bremen/journey/' + scene.art + '.webp';
      const course = courses.find(el => el.dataset.campaignCourse === scene.id);
      for (const el of courses) el.hidden = el !== course;
      for (const el of all('[data-course-link]')) el.href = course.querySelector('a').getAttribute('href');
      one('[data-campaign-label]').textContent = one('[data-campaign-scene="' + scene.id + '"] strong').textContent;
      one('[data-campaign-level]').textContent = scene.level.toUpperCase();
      one('[data-german-prompt]').textContent = scene.question;
      options.forEach((button, index) => { button.querySelector('span').textContent = scene.choices[index]; });
      stage(variant === 'a' ? 'explain' : 'question');
      observePanel();
    }
    if (focus) {
      (scene ? heading : original.querySelector('h1')).focus({ preventScroll: true });
      (scene ? panel : original).scrollIntoView({ block: 'start' });
    }
  }

  for (const link of all('[data-campaign-cta]')) link.addEventListener('click', () => measure('course_selected'));
  options.forEach((button, index) => button.addEventListener('click', () => {
    if (panel.dataset.stage === 'correct') return;
    const hit = index === active.answer;
    measure('demo_started', { result: hit ? 'correct' : 'wrong' });
    if (!hit) missed = true;
    else measure('demo_completed', { result: missed ? 'wrong' : 'correct' });
    stage(hit ? 'correct' : 'wrong', index);
  }));
  for (const button of all('[data-campaign-try]')) button.addEventListener('click', () => {
    stage('question');
    options[0].focus();
  });
  for (const card of cards) card.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    show(scenes.find(scene => scene.id === card.dataset.campaignScene));
  });
  one('[data-campaign-back]').addEventListener('click', () => show(null));
  if (initial && window.location.hash !== '#first-stop') show(initial, false);
}
