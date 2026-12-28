import { useEffect, useState } from 'react';
import { supabase } from '../utils/supabase';
import { safeGetJSON, safeSetJSON } from '../utils/safeStorage.js';
import { FOLLOWUP_NOTICE, followupRequest } from '../lib/followup.js';

const words = {
  en: {
    title: 'Optional course reminders',
    consent: 'Email me a welcome message and reminders about courses I view or save, or an order I leave unfinished.',
    detail: 'DeutschMeister will use those actions to choose a reminder, at most once every 72 hours. You can turn this off here or unsubscribe by email.',
    blocked: 'You unsubscribed from DeutschMeister emails. Course reminders are off.',
    saved: 'Course reminders are on.', stopped: 'Course reminders are off.',
    error: 'Could not save your preference. Please try again.',
    pending: 'Saving…',
    dismiss: 'No thanks',
    confirm: 'Reminders are on. You can turn them off in your profile.',
  },
  ar: {
    title: 'تذكيرات الدورات الاختيارية',
    consent: 'أوافق على استلام رسالة ترحيب وتذكيرات عبر البريد بالدورات اللي بشوفها أو بحفظها، أو بطلب ما كمّلته.',
    detail: 'بيستخدم دويتش مايستر هالأنشطة لاختيار التذكير، بحد أقصى رسالة كل 72 ساعة. بتقدر توقفها من هون أو من رابط إلغاء الاشتراك في الرسالة.',
    blocked: 'ألغيت اشتراكك برسائل دويتش مايستر. تذكيرات الدورات متوقفة.',
    saved: 'فعّلنا تذكيرات الدورات.', stopped: 'وقفنا تذكيرات الدورات.',
    error: 'ما قدرنا نحفظ اختيارك. جرّب مرة ثانية.',
    pending: 'جارٍ الحفظ…',
    dismiss: 'لا، شكرًا',
    confirm: 'فعّلنا التذكيرات. بتقدر توقفها من إعدادات حسابك.',
  },
};

function Preference({ id, source }) {
  const locale = window.dmReviewLanguage === 'ar' || document.documentElement.lang === 'ar' ? 'ar' : 'en';
  const t = words[locale];
  const prompt = source !== 'profile';
  const hideKey = 'dm_hide_course_reminders:' + id;
  const [hidden, setHidden] = useState(() => prompt && safeGetJSON(hideKey) === true);
  const [state, setState] = useState(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (hidden) return;
    let active = true;
    followupRequest(supabase, { action: 'status' }, id)
      .then(data => { if (active) setState(data); })
      .catch(() => { /* Keep profile access independent of reminder availability. */ });
    return () => { active = false; };
  }, [id, hidden]);
  if (hidden) return null;
  if (prompt && message === 'saved') return <p role="status" className="py-4 text-siegel">{t.confirm}</p>;
  if (!state?.available && !state?.enabled) return null;
  if (prompt && (!state.invite || state.blocked || state.enabled)) return null;

  async function change(checked) {
    setMessage('pending');
    try {
      const next = await followupRequest(supabase, checked
        ? { action: 'opt-in', locale, source, notice: FOLLOWUP_NOTICE }
        : { action: 'opt-out' }, id);
      if (next.enabled !== checked) throw new Error();
      setState(next);
      setMessage(checked ? 'saved' : 'stopped');
    } catch {
      setMessage('error');
    }
  }

  return (
    <section className="py-4 border-b border-rule text-start" lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <h4 className="font-bold text-ink mb-2">{t.title}</h4>
      {state.blocked ? <p className="text-sm text-graphite">{t.blocked}</p> : (
        <label className="flex items-start gap-3 text-sm text-ink cursor-pointer leading-6">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-siegel" checked={state.enabled === true}
            disabled={message === 'pending'} onChange={event => change(event.target.checked)} />
          <span>{t.consent}<span className="block text-graphite mt-1">{t.detail}</span></span>
        </label>
      )}
      <p role="status" className="text-sm text-graphite">{t[message]}</p>
      {prompt && <button type="button" className="min-h-11 text-sm text-siegel underline"
        disabled={message === 'pending'} onClick={() => { safeSetJSON(hideKey, true); setHidden(true); }}>
        {t.dismiss}
      </button>}
    </section>
  );
}

export default function FollowupPreference({ user, source = 'profile' }) {
  return user?.id ? <Preference key={user.id} id={user.id} source={source} /> : null;
}
