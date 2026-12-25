// What a component loaded with loadJsxModule shows: walks the element tree, renders the
// components defined in the same file and collects words and elements.
//
// Not a suite itself: `npm test` runs only tests/*.test.mjs.

/** Every element of the tree, in reading order, components of the file already rendered. */
export function elements(node, found = []) {
  if (Array.isArray(node)) { node.forEach((child) => elements(child, found)); return found; }
  if (!node || typeof node !== 'object') return found;
  if (typeof node.type === 'function') return elements(node.type(node.props), found);
  found.push(node);
  return elements(node.props?.children, found);
}

/** The words on the screen, one space between the pieces. */
export function words(node) {
  if (Array.isArray(node)) return node.map(words).join(' ').replace(/\s+/g, ' ').trim();
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node !== 'object') return String(node);
  if (typeof node.type === 'function') return words(node.type(node.props));
  return words(node.props?.children);
}

/** A localStorage that lives in memory. */
export function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; },
    clear: () => map.clear(),
  };
}

/** React's state hooks for a page that is rendered more than once: call `render(Page, props)` again after a change. */
export function pageHooks() {
  const cells = [];
  let i = 0;
  let effects = [];
  const cell = (make) => { const at = i++; if (!(at in cells)) cells[at] = make(); return at; };
  const changed = (before, after) => !before || !after || before.some((value, at) => !Object.is(value, after[at]));
  const react = {
    useState(initial) {
      const at = cell(() => (typeof initial === 'function' ? initial() : initial));
      return [cells[at], (next) => { cells[at] = typeof next === 'function' ? next(cells[at]) : next; }];
    },
    useRef(current) { return cells[cell(() => ({ current }))]; },
    useMemo(make) { return make(); },
    useCallback(fn) { return fn; },
    useEffect(run, deps) {
      const at = cell(() => ({ deps: null, stop: null }));
      if (changed(cells[at].deps, deps)) effects.push(() => { cells[at].stop?.(); cells[at].stop = run() || null; });
      cells[at].deps = deps;
    },
  };
  return {
    react,
    render(Page, props = {}) {
      i = 0;
      const tree = Page(props);
      const due = effects; effects = [];
      due.forEach((run) => run());
      return tree;
    },
  };
}
