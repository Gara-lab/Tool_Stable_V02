import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ideaFigures } from '../src/engine/focus.js';
import { comparePair, rankIdeas } from '../src/engine/priority.js';
import { agoText, daysText, effortText, minutesText, recentText, scoreText } from '../src/screens/format.js';
import { D, now, criteria } from './fixtures.js';

const H = 3600000;
const idea = (id, extra = {}) => ({ id, status: 'inbox', createdAt: now - 30 * D, steps: [], scores: {}, ...extra });
const log = (ideaId, minutes, at) => ({ ideaId, minutes, at });
const step = (n, doneAt) => ({ id: `s${n}`, title: `s${n}`, done: doneAt !== null, doneAt });
const figs = (i, logs) => ideaFigures(i, logs, now);

test('EVAL-01 time figure sums only the idea logs', () => {
  const ideas = ['a', 'b', 'c', 'd'].map((id) => idea(id));
  const logs = [log('b', 45, now - D), log('c', 60, now - D), log('d', 100, now - 2 * D), log('d', 25, now - 3 * D), log('x', 500, now)];
  const text = ideas.map((i) => minutesText(figs(i, logs).minutes));
  assert.deepEqual(text, ['0 min', '45 min', '1 h 0 min', '2 h 5 min']);
});

test('EVAL-02 effort figure and the 7 day window', () => {
  const a = idea('a', { steps: [step(1, now - D), step(2, now - 2 * D), step(3, now - 3 * D), step(4, null), step(5, null)] });
  const b = idea('b');
  const logs = [log('a', 30, now - 2 * D), log('a', 90, now - 8 * D)];
  const fa = figs(a, logs);
  assert.equal(effortText(fa.stepsDone, fa.stepsTotal), '3 of 5 steps');
  assert.equal(recentText(fa.recentMinutes), '30 min in the last 7 days');
  assert.equal(fa.minutes, 120);
  const fb = figs(b, logs);
  assert.equal(effortText(fb.stepsDone, fb.stepsTotal), 'No steps');
  assert.equal(recentText(fb.recentMinutes), '0 min in the last 7 days');
});

test('EVAL-03 days figure counts distinct local days', () => {
  const day1 = Date.parse('2026-11-10T09:00:00Z');
  const day2 = Date.parse('2026-11-12T09:00:00Z');
  const day3 = Date.parse('2026-11-14T22:00:00Z');
  const a = idea('a', { steps: [step(1, day3), step(2, day1), step(3, null)] });
  const logs = [log('a', 10, day1), log('a', 20, day1 + 3 * H), log('a', 30, day2), log('b', 30, day2 + D)];
  assert.equal(daysText(figs(a, logs).days), '3 days');
  const one = idea('o');
  assert.equal(daysText(figs(one, [log('o', 5, now - D)]).days), '1 day');
  assert.equal(daysText(figs(idea('z'), []).days), '0 days');
});

test('EVAL-03 an undone step does not count as a day', () => {
  const a = idea('a', { steps: [{ id: 's', title: 's', done: false, doneAt: now - D }] });
  assert.equal(figs(a, []).days, 0);
  assert.equal(figs(a, []).lastDaysAgo, null);
});

test('EVAL-04 last activity text, score text', () => {
  const a = idea('a', { steps: [step(1, now - 4 * D)] });
  assert.equal(agoText(figs(a, [log('a', 10, now - H)]).lastDaysAgo), 'Today');
  assert.equal(agoText(figs(a, []).lastDaysAgo), '4 days ago');
  assert.equal(agoText(figs(a, [log('a', 10, now - D)]).lastDaysAgo), '1 day ago');
  assert.equal(agoText(figs(idea('n'), []).lastDaysAgo), 'No work yet');
  assert.equal(scoreText(null), 'Not scored');
  assert.equal(scoreText(86), 'Score 86');
});

test('EVAL-04 last activity uses calendar days', () => {
  const late = Date.parse('2026-11-17T23:30:00Z');
  assert.equal(figs(idea('a'), [log('a', 5, late)]).lastDaysAgo, 1);
});

test('C1.4 preselect rule', () => {
  const all = (v) => ({ t: v, b: v, s: v, i: v, m: v });
  const ideas = [
    idea('p', { createdAt: now - 9 * D }),
    idea('q', { createdAt: now - 8 * D, scores: all(3) }),
    idea('r', { createdAt: now - 7 * D, scores: all(5) }),
    idea('m', { createdAt: now - 6 * D, status: 'main', scores: all(1) }),
  ];
  const pair = (list) => comparePair(list, rankIdeas(list, criteria));
  assert.deepEqual(pair(ideas), ['m', 'r']);
  assert.deepEqual(pair(ideas.slice(0, 3)), ['r', 'q']);
  assert.deepEqual(pair([ideas[0], idea('u', { createdAt: now - 5 * D })]), ['p', 'u']);
  assert.equal(pair([ideas[0]]), null);
  assert.equal(pair([]), null);
});

test('compare backdrop cancels mousedown only on itself and the bar class is scoped', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/screens/CompareSheet.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const shell = readFileSync(new URL('../src/screens/SheetShell.jsx', import.meta.url), 'utf8');
  assert.match(shell, /lockMouse \|\| event\.target === event\.currentTarget\) && event\.preventDefault\(\)/);
  assert.doesNotMatch(src, /lockMouse/);
  assert.doesNotMatch(src, /className="bar"/);
  assert.match(css, /^\.cmp-bar\{/m);
  assert.doesNotMatch(css, /^\.bar\{/m);
});
