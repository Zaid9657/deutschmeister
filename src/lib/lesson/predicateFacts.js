/** A linked property cannot deny the required fact, assert its opposite, or make it optional. */
export function linkedPredicateConflict(predicate, supportive, opposing = [], expected = true) {
  return Boolean(predicate?.linked?.some(({ join, word, neg }) =>
    join === 'oder' || supportive.includes(word) && neg === expected
    || opposing.includes(word) && neg !== expected));
}
