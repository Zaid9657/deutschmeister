// "25 cards, about 4 min": how much is due today, said the same way everywhere.
// `due` is always the count read from the account (reviewService.fetchReviewCounts),
// never a typed figure; six short cards a minute is the course's own rate.
export const reviewMinutes = (due) => Math.max(1, Math.round(due / 6));

export const reviewLoad = (due, de = false) => de
  ? `${due} ${due === 1 ? 'Karte' : 'Karten'}, etwa ${reviewMinutes(due)} Min.`
  : `${due} ${due === 1 ? 'card' : 'cards'}, about ${reviewMinutes(due)} min`;
