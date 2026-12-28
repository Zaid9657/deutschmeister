// Both automatic prompts share a single, tab-local frequency cap.
// Declining storage must not cause repeated prompts or disable manual links.
export function claimBremenPrompt(kind) {
  if (kind !== 'gift' && kind !== 'exit') return false
  const key = 'dm_bremen_prompt_v1'
  try {
    const storage = window.sessionStorage
    if (storage.getItem(key) !== null) return false
    storage.setItem(key, kind)
    return storage.getItem(key) === kind
  } catch {
    return false
  }
}
