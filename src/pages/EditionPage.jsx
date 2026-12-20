import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { courseFolder, bookmark, editionRequest, editionStore } from '../lib/course/edition';
import { focusedPlace } from '../lib/courseLibrary.js';
import SEO from '../components/SEO';

function resource(type, path, owned) {
  return new Promise((resolve, reject) => {
    const el = document.createElement(type);
    if (type === 'link') { el.rel = 'stylesheet'; el.href = path; }
    else el.src = path;
    el.onload = resolve;
    el.onerror = reject;
    owned.push(el);
    document.head.appendChild(el);
  });
}

function Player({ id, level }) {
  const node = useRef(null);
  const [status, setStatus] = useState('Opening your courses…');
  const [save, setSave] = useState('');
  useEffect(() => {
    const folder = courseFolder(level);
    const owned = [], pending = new Map();
    let mounted, stopped = false, timer, saving = false, renew, checking = false;
    const clear = () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(renew);
      const unmount = mounted;
      mounted = null;
      if (unmount) queueMicrotask(unmount);
      owned.forEach(el => el.remove());
      for (const name of ['__dmEdition','__dmCourseAudio','__dmPracticeSamples','__dmPeople']) delete window[name];
    };
    const fail = err => {
      if (stopped) return;
      clear();
      setStatus(err?.status === 403 ? 'This edition is unavailable for this account.' : 'We couldn’t open your courses. Check your connection and try again.');
    };
    async function flush() {
      if (saving || !pending.size || stopped) return;
      const batch = Object.fromEntries([...pending].slice(0, 24));
      saving = true;
      let delay = 100;
      try {
        await editionRequest(id, 'save', batch, true, level);
        for (const [k,v] of Object.entries(batch)) if (pending.get(k) === v) pending.delete(k);
        if (!stopped) setSave(pending.size ? 'Saving…' : 'Place saved');
      } catch (e) {
        if (e.status === 401 || e.status === 403) return fail(e);
        delay = 6000;
        if (!stopped) setSave('Not saved yet · Retrying');
      } finally {
        saving = false;
        if (!stopped && pending.size) timer = setTimeout(flush, delay);
      }
    }
    function changed(key, raw) {
      const value = bookmark(key, raw);
      if (stopped || value === undefined) return;
      pending.set(key, value);
      setSave('Saving…');
      clearTimeout(timer);
      timer = setTimeout(flush, 240);
    }
    async function check() {
      if (checking || stopped || !mounted) return;
      checking = true;
      try { await editionRequest(id, 'renew', null, false, level); }
      catch (e) { fail(e); }
      finally { checking = false; }
    }
    const resume = () => { if (document.hidden) flush(); else check(); };
    const restore = event => { if (event.persisted) window.location.reload(); };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', restore);
    window.addEventListener('pagehide', flush);
    (async () => {
      const saved = await editionRequest(id, 'open', null, false, level);
      if (stopped) return;
      window.__dmEdition = { local: editionStore(saved, changed), tab: editionStore({}, () => {}) };
      await Promise.all([resource('script',folder + 'engine/recordings.js',owned),
        resource('link',folder + 'engine/entry.css',owned)]);
      if (stopped) return;
      const source = folder + 'engine/main.js';
      const player = await import(/* @vite-ignore */ source);
      if (stopped) return;
      // Only the combined edition accepts a focus. Its normal session check
      // has already succeeded. An explicit lesson hash still takes precedence.
      const focus = new URLSearchParams(window.location.search).get('focus');
      if (!level && focus && !window.location.hash) {
        const path = focusedPlace(focus, saved.recent);
        if (path) window.history.replaceState(window.history.state, '', '#' + path);
      }
      mounted = player.mount(node.current, saved.recent);
      setStatus('');
      renew = setInterval(check, 180000);
    })().catch(fail);
    return () => {
      if (!stopped) { flush(); clear(); }
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('pageshow', restore);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [id, level]);
  return <div className="min-h-screen bg-paper text-ink">
    <div className="mx-auto flex min-h-11 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-sm">
      <a className="inline-flex min-h-11 items-center font-bold text-siegel" href="/dashboard">← Dashboard</a>
      {level && <a className="inline-flex min-h-11 items-center font-bold text-siegel" href={'#/learn/' + level.replace('.', '') + '/00/plan'}>{level.toUpperCase()} · Course plan</a>}
      <span role="status" className="text-graphite">{save}</span>
    </div>
    {status && <div className="mx-auto max-w-lg p-6 text-center" role="status">{status}
      {status.includes('try again') && <a className="block p-3 font-bold text-siegel" href={level ? "/course/edition?level=" + level : "/course/edition"}>Try again</a>}</div>}
    <div ref={node} hidden={!!status} />
  </div>;
}

export default function EditionPage() {
  const { user } = useAuth();
  const level = new URLSearchParams(window.location.search).get('level') || '';
  if (level && !/^(a2|b[12])\.[12]$/.test(level)) return <a href="/dashboard">Back to dashboard</a>;
  return <><SEO title="My courses" description="Continue your German lessons." path="/course/edition" noindex />
    {user && <Player key={user.id + level} id={user.id} level={level} />}</>;
}
