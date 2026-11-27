import { rankIdeas } from './priority.js';

const DAY = 86400000;
const STALL_TOP = 3;
const STALL_DAYS = 7;
const OPEN = ['inbox', 'parked', 'test', 'main'];

export function shiftDays(at, n) {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), d.getSeconds()).getTime();
}

function inWindow(at, now, days) {
  return at >= now - days * DAY && at <= now;
}

function dayKey(at) {
  const d = new Date(at);
  return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
}

function formatDay(at) {
  const d = new Date(at);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function isDone(step) {
  return step.done === true || step.doneAt != null;
}

function paceBasis(idea, now) {
  const steps = idea.steps ?? [];
  if (steps.length === 0 || idea.mainSince == null) return null;
  const window = Math.min(14, Math.max(3, Math.ceil((now - idea.mainSince) / DAY)));
  const remaining = steps.filter((step) => !isDone(step)).length;
  const stepsDone = steps.filter(
    (step) => isDone(step) && step.doneAt != null && inWindow(step.doneAt, now, window),
  ).length;
  if (remaining === 0) return { finished: true, window, remaining, stepsDone };
  if (stepsDone < 2) return null;
  return { finished: false, window, remaining, stepsDone };
}

export function timeShare(logs, mainId, testId, now) {
  const share = { main: 0, test: 0, other: 0, total: 0 };
  for (const log of logs) {
    if (!inWindow(log.at, now, 7)) continue;
    let part = 'other';
    if (mainId != null && log.ideaId === mainId) part = 'main';
    else if (testId != null && log.ideaId === testId) part = 'test';
    share[part] += log.minutes;
    share.total += log.minutes;
  }
  return share;
}

export function focusHealth(input, now) {
  const { ideas, logs, mainShare } = input;
  const main = ideas.find((idea) => idea.status === 'main');
  if (!main) return null;
  const test = ideas.find((idea) => idea.status === 'test');
  const mainLogs = logs.filter((log) => log.ideaId === main.id);
  const doneSteps = (main.steps ?? []).filter((step) => isDone(step));
  if (mainLogs.length === 0 && doneSteps.length === 0) return null;

  const days = new Set();
  for (const log of mainLogs) if (inWindow(log.at, now, 7)) days.add(dayKey(log.at));
  const stepsInWindow = doneSteps.filter(
    (step) => step.doneAt != null && inWindow(step.doneAt, now, 7),
  );
  for (const step of stepsInWindow) days.add(dayKey(step.doneAt));

  const split = timeShare(logs, main.id, test?.id ?? null, now);
  const actual = split.total === 0 ? 0 : split.main / split.total;
  const activity = 50 * Math.min(days.size / 5, 1);
  const share = split.total === 0 ? 0 : 40 * Math.min(actual / mainShare, 1);
  const steps = 10 * Math.min(stepsInWindow.length / 2, 1);
  const created = ideas.filter((idea) => inWindow(idea.createdAt, now, 7)).length;
  const penalty = created > 5 && (split.total === 0 || actual < mainShare) ? 5 : 0;
  return Math.min(100, Math.max(0, Math.round(activity + share + steps - penalty)));
}

export function projectFinish(idea, now) {
  const basis = paceBasis(idea, now);
  if (!basis) return null;
  if (basis.finished) return { finished: true, date: null };
  const days = Math.ceil((basis.remaining * basis.window) / basis.stepsDone);
  return { finished: false, date: formatDay(shiftDays(now, days)) };
}

function dayLevel(entry) {
  if (!entry || entry.total <= 0) return 'none';
  const percent = Math.round((100 * entry.main) / entry.total);
  if (percent < 34) return 'low';
  if (percent < 67) return 'mid';
  return 'high';
}

export function activityDays(ideas, logs, now) {
  const main = ideas.find((idea) => idea.status === 'main');
  const active = new Set();
  if (main) {
    for (const log of logs) if (log.ideaId === main.id) active.add(formatDay(log.at));
    for (const step of main.steps ?? []) {
      if (isDone(step) && step.doneAt != null) active.add(formatDay(step.doneAt));
    }
  }
  const minutes = new Map();
  for (const log of logs) {
    const key = formatDay(log.at);
    const entry = minutes.get(key) ?? { main: 0, total: 0 };
    entry.total += log.minutes;
    if (main && log.ideaId === main.id) entry.main += log.minutes;
    minutes.set(key, entry);
  }
  return Array.from({ length: 7 }, (_, index) => {
    const date = formatDay(shiftDays(now, index - 6));
    const entry = minutes.get(date);
    return { date, active: active.has(date), level: dayLevel(entry) };
  });
}

export function distractionDelay(idea, logs, mainShare, now) {
  const basis = paceBasis(idea, now);
  if (!basis) return null;
  const split = timeShare(logs, idea.id, null, now);
  if (split.total === 0) return null;
  if (basis.finished) return 0;
  const share = split.main / split.total;
  if (!(share > 0 && share < mainShare)) return 0;
  const delay = ((basis.remaining * basis.window) / basis.stepsDone) * (1 - share / mainShare);
  return Math.ceil(delay - 1e-9);
}

function lastWork(idea, logs) {
  let last = null;
  for (const log of logs) if (log.ideaId === idea.id && (last === null || log.at > last)) last = log.at;
  for (const step of idea.steps ?? []) {
    if (step.done && step.doneAt != null && (last === null || step.doneAt > last)) last = step.doneAt;
  }
  return last;
}

function lastActivity(idea, logs) {
  return Math.max(idea.createdAt ?? 0, idea.mainSince ?? 0, lastWork(idea, logs) ?? 0);
}

function calendarGap(at, now) {
  const from = new Date(at);
  const to = new Date(now);
  const gap = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.max(0, Math.round(gap / DAY));
}

export function ideaFigures(idea, logs, now) {
  const steps = idea.steps ?? [];
  const days = new Set();
  let minutes = 0;
  let recentMinutes = 0;
  for (const log of logs) {
    if (log.ideaId !== idea.id) continue;
    minutes += log.minutes;
    if (inWindow(log.at, now, 7)) recentMinutes += log.minutes;
    days.add(dayKey(log.at));
  }
  for (const step of steps) if (step.done && step.doneAt != null) days.add(dayKey(step.doneAt));
  const last = lastWork(idea, logs);
  return {
    minutes,
    recentMinutes,
    stepsDone: steps.filter((step) => step.done).length,
    stepsTotal: steps.length,
    days: days.size,
    lastDaysAgo: last === null ? null : calendarGap(last, now),
  };
}

export function stalledIdeas(ideas, logs, criteria, now) {
  const stalled = [];
  rankIdeas(
    ideas.filter((idea) => OPEN.includes(idea.status)),
    criteria,
  )
    .slice(0, STALL_TOP)
    .forEach((idea, index) => {
      const days = Math.floor((now - lastActivity(idea, logs)) / DAY);
      if (days >= STALL_DAYS) stalled.push({ id: idea.id, rank: index + 1, days, isMain: idea.status === 'main' });
    });
  return stalled;
}
