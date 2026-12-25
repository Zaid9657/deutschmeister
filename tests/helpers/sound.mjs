// Stand-ins for the two things that make sound in a browser, and React's hooks for a component that a test calls by
// hand. speech.js and usePlayback.js are the real ones: what a screen says about a sound is tested against the code
// that plays it. Not a suite itself.
import { loadJsxModule } from './renderJsx.mjs';

/** The browser's own voice. `starts: false` never speaks, `errors` fails, `silent` starts and never says it is done. */
export function stubSpeech({ voices = [], starts = true, errors = false } = {}) {
  const spoken = [];
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => voices,
      cancel: () => {},
      speak: (u) => {
        spoken.push(u);
        if (errors) setTimeout(() => u.onerror && u.onerror({}), 0);
        else if (starts) setTimeout(() => u.onstart && u.onstart({}), 0);
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    },
  };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  return spoken;
}

/**
 * The browser's player: `load` says what happens to a file ('plays' | 'broken' | 'silent' | 'needs-tap'). As in a
 * browser every pause is announced a moment later, whoever asked for it, and a sound that ends is paused as well.
 */
export function stubPlayer(load = () => 'plays') {
  const log = []; const made = [];
  globalThis.Audio = class {
    constructor() { log.push('new player'); made.push(this); this.preservesPitch = false; this.ended = false; }
    pause() {
      if (this.on) { log.push(`pause ${this.src}`); queueMicrotask(() => this.onpause?.()); }
      this.on = false;
      this.reject?.(Object.assign(new Error('paused'), { name: 'AbortError' })); this.reject = null;
    }
    play() {
      const { src } = this; const how = load(src);
      this.ended = false;
      this.onplay?.();
      if (how === 'broken') { queueMicrotask(() => this.onerror?.()); return Promise.reject(Object.assign(new Error('no source'), { name: 'NotSupportedError' })); }
      if (how === 'needs-tap') return Promise.reject(Object.assign(new Error('tap first'), { name: 'NotAllowedError' }));
      return new Promise((resolve, reject) => {
        this.reject = reject;
        if (how === 'silent') return;
        queueMicrotask(() => { if (this.src !== src || !this.reject) return; this.reject = null; this.on = true; log.push(`play ${src} ×${this.playbackRate}`); this.onplaying(); resolve(); });
      });
    }
    finish() { this.on = false; this.ended = true; this.onpause?.(); this.onended(); }
    /** The phone rings, or the headset is taken off. */
    pausedFromOutside() { this.on = false; this.onpause?.(); }
    /** The play key of a headset. */
    playedFromOutside() { this.on = true; this.onplay?.(); }
  };
  return { log, made };
}

/** speech.js keeps one player for the page, so each case loads its own copy of the module. */
let copies = 0;
export const freshSpeech = () => import(`../../src/lib/lesson/speech.js?copy=${copies += 1}`);

/** Lets everything that is only waiting for a promise happen. */
export const settle = async () => { for (let i = 0; i < 60; i += 1) await Promise.resolve(); };

/** Hooks that keep their state between renders and run effects as React does: first every cleanup, then every effect. */
export function hooks() {
  const cells = []; let cursor = 0; let due = [];
  const same = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  return {
    react: {
      useState: (initial) => {
        const i = cursor++;
        if (!(i in cells)) cells[i] = typeof initial === 'function' ? initial() : initial;
        return [cells[i], (v) => { cells[i] = typeof v === 'function' ? v(cells[i]) : v; }];
      },
      useRef: (current) => { const i = cursor++; cells[i] ||= { current }; return cells[i]; },
      useMemo: (fn) => fn(),
      useCallback: (fn) => fn,
      useSyncExternalStore: (_watch, get) => get(),
      useEffect: (fn, deps) => { const i = cursor++; if (!cells[i] || !same(cells[i].deps, deps)) due.push([i, fn, deps]); },
    },
    render(Component, props) {
      cursor = 0;
      const tree = Component(props);
      const now = due; due = [];
      for (const [i] of now) cells[i]?.clean?.();
      for (const [i, fn, deps] of now) cells[i] = { deps, clean: fn() };
      return tree;
    },
    unmount() { for (const cell of cells) cell?.clean?.(); },
  };
}

/** The real play control hook, on these hooks and this copy of speech.js. */
export const playbackOn = (state, speech) => loadJsxModule('src/lib/lesson/usePlayback.js', { react: state.react, './speech.js': speech });
