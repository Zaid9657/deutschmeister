// A single edition owns its level. The combined edition changes levels in the hash.
export function anaScene(level, hash) {
  const route = hash.match(/^#\/learn\/([ab][12][12])\/(\d+)\//);
  const code = level.replace('.', '') || route?.[1] || 'a11';
  return code === 'a11' && route?.[1] === 'a11' && route[2] === '02' ? 'office' : code;
}

// A player may navigate with pushState/replaceState. Neither emits hashchange.
// Read only the current route on player renders, never the learner's text.
export function followScene(root, level, show, browser = window) {
  let previous;
  const sync = () => {
    const scene = anaScene(level, browser.location.hash);
    if (scene !== previous) {
      previous = scene;
      show(scene);
    }
  };
  const observer = new browser.MutationObserver(sync);
  observer.observe(root, {subtree:true, childList:true, characterData:true, attributeFilter:['href']});
  browser.addEventListener('hashchange',sync);
  browser.addEventListener('popstate',sync);
  sync();
  return () => {
    observer.disconnect();
    browser.removeEventListener('hashchange',sync);
    browser.removeEventListener('popstate',sync);
  };
}
