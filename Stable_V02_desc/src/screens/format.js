const DAY = 86400000;

export const LEVEL_LABEL = { none: 'Waiting', low: 'Fading', mid: 'Steady', high: 'Glowing' };

export const STATUS_LABEL = {
  inbox: 'Inbox',
  main: 'Main',
  test: 'Test',
  parked: 'Parked',
  done: 'Done',
  dropped: 'Dropped',
};

export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export function minutesText(minutes) {
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function effortText(done, total) {
  return total === 0 ? 'No steps' : `${done} of ${total} steps`;
}

export function recentText(minutes) {
  return `${minutesText(minutes)} in the last 7 days`;
}

export function daysText(count) {
  return plural(count, 'day');
}

export function agoText(daysAgo) {
  if (daysAgo === null) return 'No work yet';
  return daysAgo === 0 ? 'Today' : `${plural(daysAgo, 'day')} ago`;
}

export function scoreText(score) {
  return score === null ? 'Not scored' : `Score ${score}`;
}

export function clockText(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const two = (value) => String(value).padStart(2, '0');
  return `${two(Math.floor(total / 3600))}:${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
}

function startOfDay(at) {
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

export function dayLabel(at, now) {
  const gap = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
  if (gap === 0) return 'Today';
  if (gap === 1) return 'Yesterday';
  return new Date(at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function dayOptions(weekAt, now) {
  return weekAt.map((at, index) => ({ value: index, label: dayLabel(at, now) }));
}

export function finishText(date, now) {
  const [year, month, day] = date.split('-').map(Number);
  const sameYear = now !== undefined && year === new Date(now).getFullYear();
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function toNumber(text) {
  const clean = text.trim();
  return /^-?\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

export function weekday(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { weekday: 'short' });
}
