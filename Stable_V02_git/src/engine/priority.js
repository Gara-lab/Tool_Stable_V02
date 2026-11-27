const ACTIVE = ['inbox', 'parked', 'test', 'main'];

export function scoreIdea(idea, criteria) {
  if (criteria.length === 0) return null;
  let sum = 0;
  let min = 0;
  let max = 0;
  for (const criterion of criteria) {
    const value = idea.scores?.[criterion.id];
    if (!Number.isFinite(value)) return null;
    sum += value * criterion.weight;
    min += criterion.weight;
    max += 5 * criterion.weight;
  }
  return Math.round((100 * (sum - min)) / (max - min));
}

export function rankIdeas(ideas, criteria) {
  return ideas
    .map((idea, index) => ({ idea, index, score: scoreIdea(idea, criteria) }))
    .filter((entry) => entry.score !== null)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.idea.createdAt ?? 0) - (b.idea.createdAt ?? 0) ||
        a.index - b.index,
    )
    .map((entry) => ({ ...entry.idea, score: entry.score }));
}

export function recommendMain(ideas, criteria) {
  return rankIdeas(ideas, criteria).find((idea) => ACTIVE.includes(idea.status)) ?? null;
}

export function comparePair(ideas, ranked) {
  if (ideas.length < 2) return null;
  const main = ideas.find((idea) => idea.status === 'main');
  const pool = [...ranked.map((idea) => idea.id), ...ideas.filter((idea) => !ranked.some((r) => r.id === idea.id)).map((idea) => idea.id)];
  const first = main ? main.id : pool[0];
  return [first, pool.find((id) => id !== first)];
}
