import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreIdea, rankIdeas, recommendMain } from '../src/engine/priority.js';
import { timeShare, focusHealth, projectFinish, distractionDelay, activityDays } from '../src/engine/focus.js';
import { D, now, criteria, base, f0, case2 } from './fixtures.js';

test('EVAL-01 scoreIdea', () => {
  const idea = (scores) => ({ scores });
  assert.equal(scoreIdea(idea(base), criteria), 45);
  assert.equal(scoreIdea(idea({ t: 5, b: 5, s: 5, i: 5, m: 5 }), criteria), 100);
  assert.equal(scoreIdea(idea({ t: 1, b: 1, s: 1, i: 1, m: 1 }), criteria), 0);
  assert.equal(scoreIdea(idea({ t: 3, b: 3, s: 3, i: 3, m: 3 }), criteria), 50);
  assert.equal(scoreIdea(idea({ t: 5, b: 3, s: 4, i: 2 }), criteria), null);
  assert.equal(scoreIdea(idea({ ...base, zz: 5 }), criteria), 45);
  assert.equal(scoreIdea(idea(base), []), null);
  const lighter = criteria.map((c) => (c.id === 'm' ? { ...c, weight: 1 } : c));
  assert.equal(scoreIdea(idea(base), lighter), 56);
});

test('EVAL-02 rankIdeas and recommendMain', () => {
  const all = { t: 5, b: 5, s: 5, i: 5, m: 5 };
  const seventy = { t: 4, b: 4, s: 4, i: 4, m: 4 };
  assert.equal(scoreIdea({ scores: seventy }, criteria), 75);
  const ideas = [
    { id: 'p', status: 'inbox', createdAt: 1, scores: seventy },
    { id: 'q', status: 'parked', createdAt: 2, scores: seventy },
    { id: 'r', status: 'done', createdAt: 3, scores: all },
    { id: 's', status: 'inbox', createdAt: 4, scores: { t: 1, b: 1, s: 1, i: 1, m: 1 } },
    { id: 'u', status: 'inbox', createdAt: 5, scores: { t: 1 } },
  ];
  assert.deepEqual(rankIdeas(ideas, criteria).map((i) => i.id), ['r', 'p', 'q', 's']);
  assert.equal(recommendMain(ideas, criteria).id, 'p');
  const closed = ideas.map((i) => ({ ...i, status: i.id === 'r' ? 'done' : 'dropped' }));
  assert.equal(recommendMain(closed, criteria), null);
  assert.equal(recommendMain([], criteria), null);
});

test('EVAL-03 timeShare', () => {
  const { logs } = f0();
  const more = [
    ...logs,
    { ideaId: 'c', minutes: 100, at: now - 6 * D },
    { ideaId: 'a', minutes: 500, at: now - 8 * D },
    { ideaId: 'a', minutes: 7, at: now - 7 * D },
  ];
  assert.deepEqual(timeShare(more, 'a', 'b', now), { main: 247, test: 60, other: 100, total: 407 });
  assert.deepEqual(timeShare([], 'a', 'b', now), { main: 0, test: 0, other: 0, total: 0 });
  assert.deepEqual(timeShare(more, 'a', null, now), { main: 247, test: 0, other: 160, total: 407 });
});

test('EVAL-04 focusHealth', () => {
  assert.equal(focusHealth(f0(), now), 85);
  assert.equal(focusHealth(case2(), now), 70);
  const crowded = case2();
  for (let n = 0; n < 6; n += 1) {
    crowded.ideas.push({ id: `n${n}`, status: 'inbox', createdAt: now - D, steps: [], scores: {} });
  }
  assert.equal(focusHealth(crowded, now), 65);
  const old = f0();
  old.logs = old.logs.map((l) => ({ ...l, at: l.at - 7 * D }));
  old.ideas[0].steps[2].doneAt -= 7 * D;
  assert.equal(focusHealth(old, now), 0);
  const fresh = f0();
  fresh.logs = [];
  fresh.ideas[0].steps = fresh.ideas[0].steps.map((s) => ({ ...s, done: false, doneAt: null }));
  assert.equal(focusHealth(fresh, now), null);
  const none = f0();
  none.ideas[0].status = 'parked';
  assert.equal(focusHealth(none, now), null);
});

test('EVAL-05 projectFinish', () => {
  const fx = f0();
  assert.deepEqual(projectFinish(fx.ideas[0], now), {
    finished: false,
    date: '2026-12-05',
  });
  const one = structuredClone(fx.ideas[0]);
  one.steps[0].doneAt = now - 30 * D;
  one.steps[1].doneAt = now - 30 * D;
  assert.equal(projectFinish(one, now), null);
  const empty = { ...fx.ideas[0], steps: [] };
  assert.equal(projectFinish(empty, now), null);
  const finished = structuredClone(fx.ideas[0]);
  finished.steps = finished.steps.map((s) => ({ ...s, done: true, doneAt: s.doneAt ?? now - D }));
  const result = projectFinish(finished, now);
  assert.equal(result.finished, true);
  assert.equal(result.date, null);
  const quick = structuredClone(fx.ideas[0]);
  quick.mainSince = now - D;
  quick.steps = quick.steps.map((s, n) => ({ ...s, done: n < 2, doneAt: n < 2 ? now - D / 2 : null }));
  const fast = projectFinish(quick, now);
  assert.equal(fast.date, '2026-11-27');
});

test('EVAL-06 distractionDelay', () => {
  const fx = case2();
  assert.equal(distractionDelay(fx.ideas[0], fx.logs, 0.8, now), 7);
  const steady = f0();
  assert.equal(distractionDelay(steady.ideas[0], steady.logs, 0.8, now), 0);
  assert.equal(distractionDelay(steady.ideas[0], [], 0.8, now), null);
  const thin = structuredClone(fx.ideas[0]);
  thin.steps = [];
  assert.equal(distractionDelay(thin, fx.logs, 0.8, now), null);
});

test('EVAL-07 engine does not change input', () => {
  const fx = case2();
  const copy = structuredClone(fx);
  focusHealth(fx, now);
  rankIdeas(fx.ideas, criteria);
  projectFinish(fx.ideas[0], now);
  distractionDelay(fx.ideas[0], fx.logs, 0.8, now);
  timeShare(fx.logs, 'a', 'b', now);
  assert.deepEqual(fx, copy);
  assert.deepEqual(focusHealth(fx, now), focusHealth(fx, now));
});

test('activityDays marks days with a main log or a main step done', () => {
  const fx = f0();
  const days = activityDays(fx.ideas, fx.logs, now);
  assert.equal(days.length, 7);
  assert.equal(days[0].date, '2026-11-12');
  assert.equal(days[6].date, '2026-11-18');
  assert.deepEqual(
    days.map((day) => day.active),
    [false, true, false, true, true, true, false],
  );
  const none = f0();
  none.ideas[0].status = 'parked';
  assert.ok(activityDays(none.ideas, none.logs, now).every((day) => !day.active));
  assert.equal(activityDays([], [], now).length, 7);
});

test('activityDays level follows the main share of each day', () => {
  const day = (offset) => now - offset * D;
  const ideas = [
    { id: 'a', status: 'main', createdAt: 1, steps: [], scores: {} },
    { id: 'b', status: 'test', createdAt: 2, steps: [], scores: {} },
  ];
  const logs = [
    { ideaId: 'a', minutes: 10, at: day(0) },
    { ideaId: 'b', minutes: 90, at: day(0) },
    { ideaId: 'a', minutes: 33, at: day(1) },
    { ideaId: 'b', minutes: 67, at: day(1) },
    { ideaId: 'a', minutes: 34, at: day(2) },
    { ideaId: 'b', minutes: 66, at: day(2) },
    { ideaId: 'a', minutes: 66, at: day(3) },
    { ideaId: 'b', minutes: 34, at: day(3) },
    { ideaId: 'a', minutes: 67, at: day(4) },
    { ideaId: 'b', minutes: 33, at: day(4) },
    { ideaId: 'b', minutes: 20, at: day(5) },
  ];
  const days = activityDays(ideas, logs, now);
  assert.deepEqual(
    days.map((entry) => entry.level),
    ['none', 'low', 'high', 'mid', 'mid', 'low', 'low'],
  );
  assert.deepEqual(
    days.map((entry) => entry.active),
    [false, false, true, true, true, true, true],
  );
  assert.ok(activityDays([], [], now).every((entry) => entry.level === 'none'));
});
