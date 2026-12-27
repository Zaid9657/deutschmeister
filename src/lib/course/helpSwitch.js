// This switch belongs to the loaded player. Keep its native click, pressed
// state and persistence. Its Arabic-only title is a UI label, not lesson text.
const original = 'مساعدة بالعربية';
export function labelHelpSwitch(root, language) {
  const label = language === 'de' ? 'Arabische Hilfe' : 'Arabic help';
  const changed = new Set();
  const update = () => {
    for (const node of changed) if (!root.contains(node)) changed.delete(node);
    for (const button of root.querySelectorAll('button[aria-pressed]')) {
      if (button.textContent.trim() !== original) continue;
      for (const node of button.childNodes) {
        if (node.nodeType !== 3 || node.data.trim() !== original) continue;
        node.data = node.data.replace(original, label);
        changed.add(node);
      }
    }
  };
  const observer = new MutationObserver(update);
  observer.observe(root, { childList: true, characterData: true, subtree: true });
  update();
  return () => {
    observer.disconnect();
    for (const node of changed) {
      if (node.data.trim() === label) node.data = node.data.replace(label, original);
    }
  };
}
