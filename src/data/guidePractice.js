import { byGuide, dialogues } from './guideDialogues.js';

export const languages = ['ar', 'en', 'de', 'tr', 'es', 'ru'];
export const locale = lang => languages.includes(lang) ? lang : 'en';
export function words(lang) {
  const i = languages.indexOf(locale(lang));
  const pick = (...options) => options[i];
  return {
    nav: pick('تعلّم الألمانية', 'Learn German', 'Deutsch lernen', 'Almanca öğren', 'Aprende alemán', 'Учить немецкий'),
    fallback: pick('', '', 'Startseite auf Englisch', 'Ana sayfa İngilizce', 'Inicio en inglés', 'Главная на английском'),
    practice: pick('حوار قصير بالألمانية', 'Short German dialogue', 'Kurzer Dialog auf Deutsch', 'Kısa Almanca diyalog', 'Diálogo breve en alemán', 'Короткий диалог на немецком'),
    free: pick('مجانًا دون حساب', 'Free, no account needed', 'Kostenlos ohne Konto', 'Ücretsiz, üyelik gerektirmez', 'Gratis y sin cuenta', 'Бесплатно, без регистрации'),
    choose: pick('اختر الردّ المناسب', 'Choose the best reply', 'Wählen Sie die passende Antwort', 'Uygun yanıtı seçin', 'Elige la respuesta adecuada', 'Выберите подходящий ответ'),
    model: pick('اعرض مثالًا للردّ', 'Show a model reply', 'Beispielantwort zeigen', 'Örnek yanıtı göster', 'Ver respuesta de ejemplo', 'Показать пример ответа'),
    retry: pick('حاول مرة أخرى.', 'Try again.', 'Versuchen Sie es noch einmal.', 'Tekrar deneyin.', 'Inténtalo de nuevo.', 'Попробуйте ещё раз.'),
    correct: pick('أحسنت!', 'That’s right!', 'Richtig!', 'Doğru!', '¡Correcto!', 'Верно!'),
    next: pick('تابع الحوار', 'Continue the dialogue', 'Dialog fortsetzen', 'Diyaloğa devam et', 'Continuar el diálogo', 'Продолжить диалог'),
    start: pick('ابدأ الحوار', 'Start the dialogue', 'Dialog starten', 'Diyaloğa başla', 'Iniciar el diálogo', 'Начать диалог'),
    again: pick('أعد الحوار', 'Practise again', 'Noch einmal üben', 'Tekrar çalış', 'Volver a practicar', 'Повторить'),
    summary: pick('راجع الحوار', 'Review the dialogue', 'Dialog ansehen', 'Diyaloğu gözden geçir', 'Repasar el diálogo', 'Посмотреть диалог'),
    done: pick('أكملت الحوار', 'Dialogue complete', 'Dialog abgeschlossen', 'Diyalog tamamlandı', 'Diálogo completado', 'Диалог завершён'),
    guide: pick('افتح الدليل', 'Open guide', 'Ratgeber öffnen', 'Rehberi aç', 'Abrir guía', 'Открыть руководство'),
    more: pick('أدلة ذات صلة', 'Related guides', 'Weitere Ratgeber', 'İlgili rehberler', 'Guías relacionadas', 'Похожие руководства'),
    moreLessons: pick('دروس أخرى للتدريب', 'More lessons to practise', 'Weitere passende Lektionen', 'Diğer ilgili dersler', 'Más lecciones para practicar', 'Другие уроки для практики'),
    task: pick('جرّب بالألمانية', 'Try in German', 'Übung auf Deutsch', 'Almanca deneyin', 'Practica en alemán', 'Попробуйте по-немецки'),
    course: pick('درس مرتبط', 'Related lesson', 'Passende Lektion', 'İlgili ders', 'Lección relacionada', 'Урок по теме'),
    intro: pick('الجزء الأول المجاني', 'Free first part', 'Kostenloser erster Teil', 'Ücretsiz ilk bölüm', 'Primera parte gratuita', 'Бесплатная первая часть'),
    locked: pick('الدرس الكامل يحتاج إلى صلاحية الدورة. عرض تفاصيل الدورة', 'Full lesson requires course access. See course details', 'Kurszugang erforderlich. Kursdetails ansehen', 'Tam ders için kurs erişimi gerekir. Kursu incele', 'La lección requiere acceso al curso. Ver detalles', 'Для урока нужен доступ к курсу. Подробнее о курсе'),
    english: pick('', '', '', 'Kurs sayfası İngilizce', 'Página del curso en inglés', 'Страница курса на английском'),
    hints: {
      when: pick('ابحث عن وقت أو تاريخ.', 'Look for a time or date.', 'Gesucht ist eine Zeit oder ein Datum.', 'Saat veya tarih belirten yanıtı arayın.', 'Busca una hora o una fecha.', 'Ищите время или дату.'),
      where: pick('اذكر مكانًا أو عنوانًا أو وجهة.', 'Give a place, address or destination.', 'Nennen Sie einen Ort, eine Adresse oder ein Ziel.', 'Bir yer, adres veya hedef belirtin.', 'Indica un lugar, una dirección o un destino.', 'Укажите место, адрес или направление.'),
      who: pick('المطلوب شخص أو جهة.', 'Name a person or organisation.', 'Nennen Sie eine Person oder Stelle.', 'Bir kişi veya kurum belirtin.', 'Indica una persona o entidad.', 'Назовите человека или организацию.'),
      why: pick('اشرح السبب أو الهدف.', 'Explain the reason or purpose.', 'Nennen Sie einen Grund oder Zweck.', 'Nedeni veya amacı açıklayın.', 'Explica el motivo o el objetivo.', 'Объясните причину или цель.'),
      what: pick('ركّز على المطلوب أو موضوع السؤال.', 'Identify the request or the subject of the question.', 'Achten Sie darauf, worum es geht.', 'Sorunun konusuna veya isteğe odaklanın.', 'Fíjate en lo que se pide o de qué se habla.', 'Обратите внимание на тему вопроса или просьбу.'),
      which: pick('حدّد الخيار أو المعلومة المطلوبة بالضبط.', 'Identify the specific item or option requested.', 'Benennen Sie die gefragte Sache oder Auswahl.', 'İstenen bilgiyi veya seçeneği belirtin.', 'Identifica la opción o el dato concreto.', 'Назовите конкретный вариант или предмет.'),
      long: pick('المطلوب مدة زمنية، مثل عدد الأيام.', 'Give a duration, such as a number of days.', 'Nennen Sie einen Zeitraum, etwa die Zahl der Tage.', 'Bir süre belirtin, örneğin kaç gün.', 'Indica una duración, por ejemplo, cuántos días.', 'Укажите длительность, например число дней.'),
      how: pick('صِف الكيفية أو الوسيلة.', 'Describe how or by what means.', 'Beschreiben Sie, wie oder womit.', 'Nasıl veya neyle yapıldığını açıklayın.', 'Explica cómo o por qué medio.', 'Опишите, как или каким способом.'),
      cost: pick('المطلوب مبلغ مالي.', 'Give an amount of money.', 'Nennen Sie einen Geldbetrag.', 'Bir tutar belirtin.', 'Indica un importe.', 'Назовите сумму денег.'),
      repeat: pick('اطلب بأدب تكرار الكلام أو توضيحه.', 'Politely ask for repetition or clarification.', 'Bitten Sie höflich um Wiederholung oder Erklärung.', 'Kibarca tekrar veya açıklama isteyin.', 'Pide que lo repitan o aclaren con cortesía.', 'Вежливо попросите повторить или пояснить.'),
    },
  };
}

export function choices(turn) {
  return turn.question.length % 2 ? [turn.answer, turn.contrast] : [turn.contrast, turn.answer];
}

// No answer or account fields. A fragment selects only a public dialogue and turn.
// Private subjects share a neutral skill and are never campaign labels.
export function practiceHref(slug, language, continued = false, dashboard = false) {
  const d = byGuide.get(slug);
  if (!d) return null;
  const lang = locale(language);
  const url = new URL('https://deutsch-meister.de/germany-practice');
  url.searchParams.set('ui', lang === 'ar' ? 'ar' : 'original');
  if (lang === 'de' || lang === 'en') url.searchParams.set('lang', lang);
  if (!d.quiet) {
    url.searchParams.set('utm_source', 'step1germany');
    url.searchParams.set('utm_medium', dashboard ? 'journey' : 'article_practice');
    url.searchParams.set('utm_campaign', dashboard ? 'journey_' + lang : lang + '-' + slug);
    url.searchParams.set('utm_content', 's1g_' + (dashboard ? 'account_' : 'articles_') + lang);
  }
  url.hash = [lang, d.quiet ? 'skill-' + d.key : slug, continued ? 2 : 1].join('/');
  return url.href;
}

export function readPractice(hash) {
  const match = /^#(ar|en|de|es|ru|tr)\/([a-z0-9-]+)\/([12])$/.exec(hash);
  if (!match) return null;
  const [, lang, topic, stage] = match;
  const d = topic.startsWith('skill-') ? dialogues.find(row => row.quiet && 'skill-' + row.key === topic)
    : byGuide.get(topic);
  if (!d || (d.quiet && !topic.startsWith('skill-'))) return null;
  return { lang, dialogue: d, topics: d.quiet ? d.topics : [topic, ...d.topics.filter(s => s !== topic)], index: Number(stage) - 1 };
}
