import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stalledIdeas } from '../src/engine/focus.js';
import { D, now, criteria } from './fixtures.js';

const H = 3600000;
const all = (v) => ({ t: v, b: v, s: v, i: v, m: v });
const idea = (id, v, age, extra = {}) => ({
  id,
  status: 'inbox',
  createdAt: now - age,
  steps: [],
  scores: v === null ? {} : all(v),
  ...extra,
});

test('EVAL-01 stall rule marks the right ideas', () => {
  const ideas = [
    idea('r1', 5, 6 * D + 23 * H),
    idea('r2', 4, 7 * D),
    idea('r3', 3, 20 * D),
    idea('r4', 2, 30 * D),
    idea('none', null, 30 * D),
    idea('done', 5, 30 * D, { status: 'done' }),
    idea('dropped', 5, 30 * D, { status: 'dropped' }),
  ];
  const stalled = stalledIdeas(ideas, [], criteria, now);
  assert.deepEqual(
    stalled.map((s) => [s.id, s.rank, s.days]),
    [
      ['r2', 2, 7],
      ['r3', 3, 20],
    ],
  );
});

test('EVAL-01 fewer than 3 candidates and Main flag', () => {
  const ideas = [idea('a', 5, 10 * D, { status: 'main', mainSince: now - 9 * D }), idea('b', 4, 8 * D, { status: 'test' })];
  const stalled = stalledIdeas(ideas, [], criteria, now);
  assert.deepEqual(
    stalled.map((s) => [s.id, s.isMain, s.days]),
    [
      ['a', true, 9],
      ['b', false, 8],
    ],
  );
  assert.deepEqual(stalledIdeas([], [], criteria, now), []);
});

test('EVAL-01 a tie keeps creation order for rank', () => {
  const ideas = [idea('late', 3, 8 * D), idea('early', 3, 12 * D)];
  assert.deepEqual(
    stalledIdeas(ideas, [], criteria, now).map((s) => [s.id, s.rank]),
    [
      ['early', 1],
      ['late', 2],
    ],
  );
});

test('EVAL-02 each activity source resets idle time', () => {
  const old = 30 * D;
  const one = (extra, logs = []) => stalledIdeas([idea('a', 5, old, extra)], logs, criteria, now);
  assert.equal(one({}).length, 1);
  assert.equal(one({}, [{ ideaId: 'a', minutes: 10, at: now - 2 * D }]).length, 0);
  assert.equal(one({}, [{ ideaId: 'b', minutes: 10, at: now - 2 * D }]).length, 1);
  const step = (doneAt, done = true) => ({ steps: [{ id: 's', title: 's', done, doneAt }] });
  assert.equal(one(step(now - 3 * D)).length, 0);
  assert.equal(one(step(now - 3 * D, false)).length, 1);
  assert.equal(one({ mainSince: now - 1 * D, status: 'main' }).length, 0);
});

test('EVAL-02 newest source wins and days count from it', () => {
  const logs = [
    { ideaId: 'a', minutes: 5, at: now - 12 * D },
    { ideaId: 'a', minutes: 5, at: now - 9 * D },
  ];
  const withStep = idea('a', 5, 30 * D, { steps: [{ id: 's', title: 's', done: true, doneAt: now - 15 * D }] });
  assert.equal(stalledIdeas([withStep], logs, criteria, now)[0].days, 9);
});

test('EVAL-02 a new idea with no work does not nudge', () => {
  assert.deepEqual(stalledIdeas([idea('a', 5, 2 * D)], [], criteria, now), []);
  assert.equal(stalledIdeas([idea('a', 5, 7 * D)], [], criteria, now).length, 1);
});
