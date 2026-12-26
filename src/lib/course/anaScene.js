// A single edition owns its level. The combined edition changes levels in the hash.
export function anaScene(level, hash) {
  const route = hash.match(/^#\/learn\/([ab][12][12])\/(\d+)\//);
  const code = level.replace('.', '') || route?.[1] || 'a11';
  return code === 'a11' && route?.[1] === 'a11' && route[2] === '02' ? 'office' : code;
}
