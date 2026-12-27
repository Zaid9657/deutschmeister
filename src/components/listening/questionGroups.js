// The audio is one continuous file. Dialogue numbers tell us which questions
// belong together, not when to seek. Never estimate timestamps from durations.
export function questionGroups(ordered) {
  const groups = [];
  for (const [index, q] of ordered.entries()) {
    const dialogue = q.dialogue_number ?? null;
    let group = groups[groups.length - 1];
    if (!group || group.dialogue !== dialogue) {
      group = { dialogue, first: index, keys: [] };
      groups.push(group);
    }
    group.keys.push(q.id || q.question_number);
  }
  return groups;
}

export function answeredIn(group, answers) {
  return group.keys.filter(key => Object.prototype.hasOwnProperty.call(answers, key)).length;
}
