// The externally loaded player owns the button, click handler and pressed state.
// Older versions use a single text node. Newer ones have a short chip and a
// separate accessible label. Keep all three labels in sync without touching cards.
const original = 'مساعدة بالعربية';
export function labelHelpSwitch(root, language) {
  const label = language === 'de' ? 'Arabische Hilfe' : 'Arabic help';
  const changed = new Map();
  const localize = (element, key, before, after) => {
    if (element[key]?.trim() !== before) return;
    const undo = changed.get(element) || new Map();
    undo.set(key, [before,after]);
    changed.set(element,undo);
    element[key] = element[key].replace(before, after);
  };
  const update = () => {
    for (const node of changed.keys()) if (!root.contains(node)) changed.delete(node);
    for (const button of root.querySelectorAll('button[aria-pressed]')) {
      const chip = button.dataset?.arHelpChip === 'true';
      if (!chip && button.textContent.trim() !== original) continue;
      localize(button, 'lang', 'ar', language);
      localize(button, 'title', original, label);
      const labels = chip ? [button,...button.querySelectorAll('span')] : [button];
      for (const el of labels) {
        for (const node of el.childNodes) {
          if (node.nodeType !== 3) continue;
          localize(node, 'data', original, label);
          if (chip) localize(node, 'data', 'مساعدة', label);
        }
      }
    }
  };
  const observer = new MutationObserver(update);
  observer.observe(root, { childList: true, characterData: true, subtree: true });
  update();
  return () => {
    observer.disconnect();
    for (const [node, fields] of changed) {
      for (const [key,[before,after]] of fields) {
        if (node[key].trim() === after) node[key] = node[key].replace(after, before);
      }
    }
  };
}
