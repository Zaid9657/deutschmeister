// A page that lives: state, effects with their dependencies, refs and timers,
// so a test can press a button and see what the page does next. renderJsx.mjs
// renders once; this re-renders until nothing changes. No new dependency.
//
// Not a suite itself: `npm test` runs only tests/*.test.mjs.
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { transformWithEsbuild } from 'vite';
import { h, Fragment } from './renderJsx.mjs';

const changed = (a, b) => !a || !b || a.length !== b.length || a.some((x, i) => !Object.is(x, b[i]));

/** A clock the test moves by hand. */
export function fakeClock() {
  let now = 0; let id = 0; const jobs = new Map();
  const add = (fn, ms, every) => { id += 1; jobs.set(id, { fn, at: now + ms, every }); return id; };
  const clear = (key) => { jobs.delete(key); };
  return {
    globals: { setTimeout: (fn, ms) => add(fn, ms, 0), setInterval: (fn, ms) => add(fn, ms, ms), clearTimeout: clear, clearInterval: clear },
    async pass(ms, settle) {
      const end = now + ms;
      for (;;) {
        const next = [...jobs].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        now = next[1].at;
        if (next[1].every) next[1].at += next[1].every; else jobs.delete(next[0]);
        next[1].fn();
        await settle();
      }
      now = end;
    },
  };
}

/** The real module for a plain-data or pure import, a tag for a component, an empty one for a stylesheet. */
async function fallback(spec, path) {
  if (spec === 'lucide-react') return new Proxy({}, { get: (_, name) => name === '__esModule' ? true : String(name) });
  if (spec.endsWith('.css')) return {};
  if (!spec.startsWith('.')) return null;
  const base = new URL(spec, new URL(`../../${path}`, import.meta.url));
  if (spec.endsWith('.jsx')) return { default: spec.split('/').pop().replace('.jsx', '') };
  for (const file of [base.href, `${base.href}.js`]) {
    if (existsSync(new URL(file)) && file.endsWith('.js')) return import(file);
    if (existsSync(new URL(`${base.href}.jsx`))) return { default: spec.split('/').pop() };
  }
  return null;
}

/** The file a relative import means, from the root of the site, or null when there is none. */
function realPath(spec, from) {
  const root = new URL('../../', import.meta.url).href;
  const base = new URL(spec, new URL(from, root)).href;
  const file = ['', '.js', '.jsx'].map((end) => base + end).find((x) => /\.\w+$/.test(x) && existsSync(new URL(x)));
  return file ? file.slice(root.length) : null;
}

/** What a ref points to when nobody looks at the element itself. */
const element = () => ({ open: false, scrollTop: 0, focus() {}, scrollIntoView() {}, showModal() { this.open = true; }, close() { this.open = false; } });

/**
 * Load a .jsx module with stubs, and run its default export as a living page.
 * Components the page itself defines are rendered too, each with its own state.
 * An import without a stub is the real module when it is plain JavaScript.
 * `deep` also runs the components the page imports, and theirs: `stubs` then
 * reach every file, keyed by package name or by path ('src/hooks/useUiText.js',
 * with the ending the file really has). A tag with a ref gets a plain element.
 */
export async function livePage(path, stubs, { globals = {}, props = {}, deep = false } = {}) {
  let owner = null; let dirty = false; let pending = []; let seen = new Set();
  const owners = new Map(); let ids = 0;
  const slot = () => { const i = owner.at; owner.at += 1; return [owner.slots, i]; };
  const react = {
    useState(initial) {
      const [slots, i] = slot();
      if (!slots[i]) slots[i] = { value: typeof initial === 'function' ? initial() : initial };
      return [slots[i].value, (next) => {
        const value = typeof next === 'function' ? next(slots[i].value) : next;
        if (!Object.is(value, slots[i].value)) { slots[i].value = value; dirty = true; }
      }];
    },
    useRef(current) { const [slots, i] = slot(); slots[i] ??= { current }; return slots[i]; },
    useId() { const [slots, i] = slot(); slots[i] ??= { id: `:r${ids += 1}:` }; return slots[i].id; },
    useMemo(fn, deps) {
      const [slots, i] = slot();
      if (!slots[i] || !deps || changed(slots[i].deps, deps)) slots[i] = { value: fn(), deps };
      return slots[i].value;
    },
    useCallback(fn) { return react.useMemo(() => fn, [fn]); },
    useEffect(fn, deps) {
      const [slots, i] = slot();
      const old = slots[i];
      if (old && deps && !changed(old.deps, deps)) return;
      slots[i] = { deps, cleanup: old?.cleanup };
      pending.push(() => { slots[i].cleanup?.(); slots[i].cleanup = fn(); });
    },
  };
  const has = (spec) => Object.prototype.hasOwnProperty.call(stubs, spec);
  const loaded = new Map();
  const load = async (file) => {
    const source = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    const { code } = await transformWithEsbuild(source, file, {
      loader: 'jsx', jsx: 'transform', jsxFactory: 'h', jsxFragment: 'Fragment', format: 'cjs', target: 'es2020',
    });
    const known = { ...stubs };
    for (const [, spec] of code.matchAll(/(?:require|import)\("([^"]+)"\)/g)) {
      if (spec === 'react') continue;
      const real = deep && spec.startsWith('.') && realPath(spec, file);
      if (real) {
        if (has(real)) known[spec] = stubs[real];
        else if (real.endsWith('.jsx')) {
          if (!loaded.has(real)) loaded.set(real, await load(real));
          known[spec] = loaded.get(real);
        } else known[spec] = await fallback(spec, file);
      } else if (!has(spec)) known[spec] = await fallback(spec, file);
    }
    const module = { exports: {} };
    const require = (spec) => {
      if (spec === 'react') return { __esModule: true, ...react };
      if (!known[spec]) throw new Error(`${file}: no stub for import '${spec}'`);
      return spec === 'lucide-react' ? known[spec] : { __esModule: true, ...known[spec] };
    };
    // An on-demand import inside the page resolves to the same stubs.
    const runnable = code.replace(/\bimport\("([^"]+)"\)/g, 'Promise.resolve().then(() => require("$1"))');
    vm.runInNewContext(runnable, { module, exports: module.exports, require, h, Fragment, console, Date, URLSearchParams, setTimeout, clearTimeout, ...globals });
    return module.exports;
  };
  const main = await load(path);
  const expand = (node, at) => {
    if (Array.isArray(node)) return node.map((child, i) => expand(child, `${at}.${child?.props?.key ?? i}`));
    if (!node || typeof node !== 'object' || !node.props) return node;
    if (typeof node.type === 'function') {
      const id = `${at}/${node.type.name}:${node.props.key ?? ''}`;
      const mine = owners.get(id) || { slots: [], at: 0 };
      owners.set(id, mine); seen.add(id);
      mine.at = 0; owner = mine;
      return expand(node.type(node.props), id);
    }
    if (deep && node.props.ref) node.props.ref.current ??= element();
    return { ...node, props: { ...node.props, children: expand(node.props.children, at) } };
  };
  let tree;
  const page = {
    get tree() { return tree; },
    /** Render, run the effects, and repeat until the page is quiet. */
    render() {
      for (let i = 0; i < 25; i += 1) {
        dirty = false; pending = []; seen = new Set();
        tree = expand(h(main.default, props), '');
        for (const [id, gone] of owners) {
          if (!seen.has(id)) { gone.slots.forEach((x) => x?.cleanup?.()); owners.delete(id); }
        }
        pending.forEach((run) => run());
        if (!dirty) return page;
      }
      throw new Error(`${path}: never stops rendering`);
    },
    async settle() { for (let i = 0; i < 6; i += 1) await Promise.resolve(); page.render(); },
    nodes: (test) => {
      const out = [];
      const walk = (node) => {
        if (Array.isArray(node)) { node.forEach(walk); return; }
        if (!node || typeof node !== 'object') return;
        if (test(node)) out.push(node);
        walk(node.props?.children);
      };
      walk(tree);
      return out;
    },
    text: (node = tree) => {
      const read = (x) => Array.isArray(x) ? x.map(read).join('') : x && typeof x === 'object' ? read(x.props?.children) : typeof x === 'string' || typeof x === 'number' ? String(x) : '';
      return read(node).replace(/\s+/g, ' ').trim();
    },
    button: (label) => page.nodes((n) => n.props?.onClick && page.text(n) === label)[0],
  };
  return page;
}
