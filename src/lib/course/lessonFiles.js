/** Adds a script or a stylesheet of a lesson package to the page. `owned` collects it, so the page can take it away again. */
export function loadResource(type, path, owned) {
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
