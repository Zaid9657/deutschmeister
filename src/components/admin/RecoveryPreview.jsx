import { useState } from 'react'
import { Field, Section, Select } from './adminUi.jsx'
import { ALL_LEVELS } from '../../data/pricing.js'
import { recoveryDraft } from '../../lib/recoveryDraft.js'

const scenarios = {
  signup: 'Registrierung',
  viewed: 'Kurs angesehen',
  saved: 'Kurs vorgemerkt',
  checkout: 'Bestellung nicht abgeschlossen',
}

export default function RecoveryPreview() {
  const [values, set] = useState({ stage: 'saved', locale: 'ar', level: 'a1.1', state: 'eligible' })
  const { stage, locale, level, state } = values
  const bind = key => ({ value: values[key], onChange: event => set({ ...values, [key]: event.target.value }) })
  const now = Date.now()
  const draft = recoveryDraft({
    locale, level,
    marketingOptIn: state !== 'noOptIn',
    unsubscribed: state === 'unsubscribed',
    order: state === 'purchased' ? 'paid' : 'none',
    hasAccess: state === 'access',
    events: [{ type: stage, at: now - (state === 'recent' ? 1 : 25) * 3600000 }],
    previous: state === 'contacted' ? [{ type: 'saved', level, at: now - 3600000 }] : [],
  }, now)
  return <Section title="Erinnerungen prüfen" note="Beispiel mit fiktiven Daten. Keine Empfänger, keine automatische Zustellung. Pro Person und Kurs kommt höchstens eine passende Nachricht infrage.">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Letzter Schritt"><Select {...bind('stage')}>{Object.entries(scenarios).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Select></Field>
      <Field label="Sprache"><Select {...bind('locale')}><option value="ar">Arabisch</option><option value="en">Englisch</option></Select></Field>
      <Field label="Kurs"><Select disabled={stage === 'signup'} {...bind('level')}>{ALL_LEVELS.map(id => <option value={id} key={id}>{id.toUpperCase()}</option>)}</Select></Field>
      <Field label="Beispielfall"><Select {...bind('state')}>
        <option value="eligible">Einwilligung, vor 25 Stunden</option>
        <option value="noOptIn">Keine Einwilligung</option>
        <option value="unsubscribed">Abgemeldet</option>
        <option value="purchased">Schon gekauft</option>
        <option value="access">Zugang vorhanden</option>
        <option value="recent">Erst vor einer Stunde</option>
        <option value="contacted">Kürzlich kontaktiert</option>
      </Select></Field>
    </div>
    <div className="mt-4 rounded-lg border border-rule p-4" aria-live="polite">
      {draft ? <div lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <strong>{draft.subject}</strong>
        <p className="my-2">{draft.copy}</p>
        <a className="text-siegel-deep underline" href={draft.destination}>{locale === 'ar' ? 'شوف الصفحة' : 'Open the page'}</a>
      </div> : <p>Kein Entwurf für diesen Fall.</p>}
    </div>
  </Section>
}
