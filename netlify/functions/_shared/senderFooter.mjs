import { LEGAL, legalReleaseStatus } from './legal.mjs';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

/** No partial identity/address, placeholders, links, styles or new mail-body copy. */
export function senderFooterLine(facts = LEGAL) {
  if (!legalReleaseStatus(facts).operatorComplete) return '';
  const operator = facts.operator;
  const lines = [
    [operator.name, operator.legalForm].filter(Boolean).join(', '),
    operator.street,
    `${operator.postalCode} ${operator.city}`,
    operator.country,
  ];
  return `<br>${lines.map(escapeHtml).join('<br>')}`;
}
