// Serve overdue words first. Unseen words keep the order of the selected topic.
// A future due date must survive reopening the level and switching categories.
export function levelQueue(words, schedule, now = Date.now()) {
  const ready = [];
  const fresh = [];
  let next = Infinity;
  for (const word of words) {
    const card = schedule.get(word.id);
    if (!card?.reps) fresh.push(word);
    else {
      const due = Date.parse(card.due_at);
      if (due > now) next = Math.min(next, due);
      else ready.push(word);
    }
  }
  ready.sort((a, b) => Date.parse(schedule.get(a.id).due_at) - Date.parse(schedule.get(b.id).due_at));
  return { queue: ready.concat(fresh), next };
}

export function guestSchedule(key) {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(key) || '[]'));
  } catch {
    return new Map();
  }
}

export function keepGuestSchedule(key, changes) {
  try {
    sessionStorage.setItem(key, JSON.stringify([...new Map([...guestSchedule(key), ...changes])]));
    return true;
  } catch {
    return false;
  }
}
