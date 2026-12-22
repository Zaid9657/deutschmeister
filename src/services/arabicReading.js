import { getAuthHeaders } from '../utils/supabase';

// The dictionary belongs to one lesson and one request. Never merge paid material
// into the global UI dictionary, a service worker cache or local storage.
export async function arabicReading(lesson, signal) {
  if (!lesson || window.dmReviewLanguage !== 'ar' || lesson.level === 'a1.1') return lesson;
  try {
    const headers = await getAuthHeaders();
    if (!headers.Authorization) throw new Error();
    const res = await fetch('/.netlify/functions/reading-arabic?id=' + encodeURIComponent(lesson.id),
      { headers, cache:'no-store', signal, redirect:'error' });
    if (!res.ok) throw new Error();
    const { id, level, terms } = await res.json();
    if (id !== lesson.id || level !== lesson.level) throw new Error();
    const tr = s => {
      if (!s?.trim()) return s;
      const value = terms[s.trim()];
      if (typeof value !== 'string' || !value.trim()) throw new Error();
      return value;
    };
    return {
      ...lesson,
      titleEn: tr(lesson.titleEn),
      contentEn: lesson.contentEn.split('\n').map(tr).join('\n'),
      keyVocabulary: lesson.keyVocabulary.map(v => ({...v,en:tr(v.en)})),
      questions: lesson.questions.map(q => ({...q,question_en:tr(q.question_en),answer_en:tr(q.answer_en)})),
      checks: lesson.checks.map(q => ({...q,statement_en:tr(q.statement_en),explanation_de:tr(q.explanation_de)})),
    };
  } catch {
    // Preserve access to the original lesson even when translation is offline.
    return {...lesson, arabicUnavailable:true};
  }
}
