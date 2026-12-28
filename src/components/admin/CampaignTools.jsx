import { useState } from 'react'
import { Section, Field, Select, Input, SecondaryButton } from './adminUi.jsx'
import { channels, campaignUrl, funnelSteps } from '../../lib/campaignTools.js'
import RecoveryPreview from './RecoveryPreview.jsx'

const labels=['Landingpage','Erste Antwort','Registrierung','Bestätigter Kauf']
export default function CampaignTools(){
  const [values,set]=useState({channel:'instagram',locale:'ar',scene:'cafe',variant:'',campaign:'bremen'})
  const [notice,announce]=useState('')
  const [counts,enter]=useState(['','','',''])
  const link=campaignUrl({...values,origin:window.location.origin})
  const bind=name=>({value:values[name],onChange:e=>{set({...values,[name]:e.target.value});announce('')}})
  const data=counts.every(n=>/^\d+$/.test(n))?funnelSteps(counts.map(Number)):null
  async function copy(){
    try{await navigator.clipboard.writeText(link);announce('Link kopiert.')}
    catch{announce('Bitte den Link im Feld markieren und kopieren.')}
  }
  return <>
    <Section title="Kampagnenlink erstellen" note="Diese Vorschau versendet nichts. Nur öffentliche Kürzel, keine Kundendaten. Der Link bleibt auf der aktuellen Website.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Quelle"><Select {...bind('channel')}>{channels.map(c=><option key={c}>{c}</option>)}</Select></Field>
        <Field label="Sprache"><Select {...bind('locale')}><option value="ar">Arabisch</option><option value="en">Englisch</option></Select></Field>
        <Field label="Einstieg"><Select {...bind('scene')}><option value="cafe">Café</option><option value="work">Team</option><option value="start">Rezeption</option></Select></Field>
        <Field label="Variante"><Select {...bind('variant')}><option value="">Zufällig nach Einwilligung, sonst B</option><option value="a">A · Erklärung zuerst</option><option value="b">B · Aufgabe zuerst</option></Select></Field>
        <Field label="Kampagnenkürzel" hint="2–40 Zeichen. Kleinbuchstaben, Ziffern, _ und -"><Input {...bind('campaign')} maxLength={40}/></Field>
      </div>
      {link?<div className="mt-3 flex flex-wrap items-end gap-3"><Field label="Link"><Input readOnly value={link} onFocus={e=>e.target.select()}/></Field><SecondaryButton onClick={copy}>Link kopieren</SecondaryButton></div>:<p>Bitte ein gültiges Kürzel eingeben.</p>}
      <p role="status">{notice}</p>
    </Section>
    <Section title="Schritte prüfen" note="Lokaler Rechner ohne Speicherung. Eindeutige Nutzer derselben Gruppe im gleichen Zeitraum, in dieser Reihenfolge. Keine Live-Zahlen.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {labels.map((label,i)=><div key={label}>
          <Field label={label}><Input type="number" min={0} step={1} value={counts[i]} onChange={e=>enter(counts.map((v,j)=>j===i?e.target.value:v))}/></Field>
          {data&&i>0?<p>{data[i].rate===null?'–':(100*data[i].rate).toFixed(1)+' %'} · Abgänge {data[i].loss}</p>:null}
        </div>)}
      </div>
      <p role="status">{data&&data[3].overall!==null?'Gesamt '+(100*data[3].overall).toFixed(1)+' %':counts.every(Boolean)&&!data?'Jeder Schritt braucht eine ganze Zahl bis zur Größe der vorherigen Gruppe.':''}</p>
      <SecondaryButton onClick={()=>enter(['','','',''])}>Zurücksetzen</SecondaryButton>
    </Section>
    <RecoveryPreview />
  </>
}
