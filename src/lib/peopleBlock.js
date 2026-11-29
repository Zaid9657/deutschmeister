import { PEOPLE } from '../data/people.js';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const present = (value) => typeof value === 'string' && value.trim().length > 0;

/** Shared HTML for React and its static prerender; every owner value is escaped. */
export function peopleBlockHtml(people = PEOPLE, lang = 'en') {
  const entries = people.filter((person) => person && ['name', 'role', 'bio'].every((key) => present(person[key])));
  if (!entries.length) return '';
  const de = lang === 'de';
  return `<section data-people class="py-12 bg-white border-y border-rule"><div class="max-w-2xl mx-auto px-4 sm:px-6">
    <h2 class="mb-6 font-display text-[1.5625rem] font-semibold text-ink">${de ? 'Wer hinter DeutschMeister steht' : 'Who is behind DeutschMeister'}</h2>
    <div class="space-y-8">${entries.map((person) => {
      const photo = present(person.photoPath) && /^\/(?!\/)/.test(person.photoPath) && !person.photoPath.includes('\\')
        ? `<img src="${escapeHtml(person.photoPath)}" alt="${escapeHtml(person.name)}" width="160" height="160" loading="lazy" class="mb-4 h-40 w-40 rounded-clay object-cover" />` : '';
      return `<article>${photo}<h3 class="font-bold text-ink">${escapeHtml(person.name)}</h3><p class="mt-1 font-bold text-graphite">${escapeHtml(de && present(person.roleDe) ? person.roleDe : person.role)}</p><p class="mt-3 leading-relaxed text-graphite">${escapeHtml(de && present(person.bioDe) ? person.bioDe : person.bio)}</p></article>`;
    }).join('')}</div></div></section>`;
}
