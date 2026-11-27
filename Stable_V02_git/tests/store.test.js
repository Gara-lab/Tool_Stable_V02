process.env.TZ = 'UTC';
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

const START = Date.parse('2026-11-18T12:00:00Z');
let loads = 0;

async function fresh() {
  loads += 1;
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: START });
  const mod = await import(`../src/state/store.js?load=${loads}`);
  let current;
  const read = () => {
    renderToString(
      createElement(() => {
        current = mod.useStore();
        return null;
      }),
    );
    return current.state;
  };
  read();
  return { actions: current.actions, read };
}

const statuses = (read) => read().ideas.map((idea) => idea.status);
const count = (read, status) => statuses(read).filter((s) => s === status).length;

test('validation throws and changes nothing', async () => {
  const { actions, read } = await fresh();
  assert.throws(() => actions.addIdea('   '), /Write a title first!/);
  assert.throws(() => actions.addIdea('ok', 'y'.repeat(1001)), (error) => error.field === 'description');
  assert.throws(() => actions.addIdea('x'.repeat(121)), /120/);
  assert.throws(() => actions.addIdea('ok', 'y'.repeat(1001)), /1000/);
  assert.equal(read().ideas.length, 0);
  const id = actions.addIdea('x'.repeat(120), ' note ');
  assert.equal(read().ideas[0].description, 'note');
  assert.throws(() => actions.editIdea(id, ''), /first/);
  assert.equal(read().ideas[0].title.length, 120);
  assert.throws(() => actions.setScore(id, 'time', 6), /1 to 5/);
  assert.throws(() => actions.setMainShare(45), /50 to 95/);
  assert.throws(() => actions.setMainShare(100), /50 to 95/);
  assert.throws(() => actions.setCriteria([]), /at least 1/);
  assert.throws(() => actions.setCriteria([{ name: 'a', weight: 0 }]), /1 to 5/);
  assert.throws(() => actions.setCriteria([{ name: 'a'.repeat(41), weight: 3 }]), /40/);
  assert.throws(() => actions.logTime(id, 5), /main idea or the test idea/);
  assert.equal(read().criteria.length, 5);
});

test('slots: one main, one test', async () => {
  const { actions, read } = await fresh();
  const [a, b, c, d] = ['A', 'B', 'C', 'D'].map((t) => actions.addIdea(t));
  actions.confirmMain(a);
  actions.setStatus(b, 'test');
  actions.setStatus(c, 'test');
  assert.deepEqual(statuses(read), ['main', 'parked', 'test', 'inbox']);
  actions.setStatus(b, 'test');
  assert.deepEqual(statuses(read), ['main', 'test', 'parked', 'inbox']);
  assert.throws(() => actions.setStatus(a, 'test'), /cannot become/);
  actions.setStatus(a, 'done');
  assert.equal(count(read, 'main'), 0);
  actions.setStatus(a, 'parked');
  assert.throws(() => actions.setStatus(a, 'inbox'), /cannot become/);
  actions.setStatus(d, 'dropped');
  actions.setStatus(d, 'parked');
  actions.confirmMain(b);
  assert.deepEqual(statuses(read), ['parked', 'main', 'parked', 'parked']);
  assert.equal(count(read, 'test'), 0);
  assert.equal(read().ideas[1].mainSince, START);
  actions.confirmMain(c);
  assert.deepEqual(statuses(read), ['parked', 'parked', 'main', 'parked']);
});

test('steps and limits', async () => {
  const { actions, read } = await fresh();
  const id = actions.addIdea('A');
  const first = actions.addStep(id, 'one');
  assert.throws(() => actions.addStep(id, ''), /first/);
  assert.throws(() => actions.addStep(id, 'x'.repeat(121)), /120/);
  actions.toggleStep(id, first);
  assert.equal(read().ideas[0].steps[0].doneAt, START);
  actions.toggleStep(id, first);
  assert.equal(read().ideas[0].steps[0].doneAt, null);
  for (let n = 1; n < 30; n += 1) actions.addStep(id, `s${n}`);
  assert.throws(() => actions.addStep(id, 'more'), /30/);
  actions.removeStep(id, first);
  assert.equal(read().ideas[0].steps.length, 29);
});

test('toggleStep marks, unmarks and rejects an unknown step', async () => {
  const { actions, read } = await fresh();
  const id = actions.addIdea('A');
  const first = actions.addStep(id, 'one');
  const second = actions.addStep(id, 'two');
  mock.timers.tick(5000);
  actions.toggleStep(id, first);
  const marked = read().ideas[0].steps;
  assert.deepEqual(marked.map((step) => step.done), [true, false]);
  assert.equal(marked[0].doneAt, START + 5000);
  assert.equal(marked[1].doneAt, null);
  actions.toggleStep(id, first);
  assert.deepEqual(read().ideas[0].steps.map((step) => [step.done, step.doneAt]), [[false, null], [false, null]]);
  actions.toggleStep(id, second);
  const before = read().ideas[0].steps;
  assert.throws(() => actions.toggleStep(id, 'missing'), /does not exist/);
  assert.deepEqual(read().ideas[0].steps, before);
});

test('timer and manual time', async () => {
  const { actions, read } = await fresh();
  const [a, b, p] = ['A', 'B', 'P'].map((t) => actions.addIdea(t));
  actions.confirmMain(a);
  actions.setStatus(b, 'test');
  assert.throws(() => actions.startTimer(p), /only on the main/);
  actions.startTimer(a);
  assert.throws(() => actions.startTimer(b), /already running/);
  mock.timers.tick(125000);
  assert.equal(actions.stopTimer(), 2);
  actions.startTimer(a);
  mock.timers.tick(20000);
  assert.equal(actions.stopTimer(), 0);
  actions.startTimer(a);
  mock.timers.tick(30000);
  assert.equal(actions.stopTimer(), 1);
  assert.deepEqual(read().logs.map((l) => l.minutes), [2, 1]);
  assert.throws(() => actions.stopTimer(), /No timer/);

  actions.startTimer(a);
  mock.timers.tick(9 * 3600000);
  assert.equal(read().timer, null);
  assert.equal(read().logs.at(-1).minutes, 480);
  assert.match(read().timerNotice, /Logged 480 minutes/);

  actions.startTimer(a);
  mock.timers.tick(600000);
  actions.setStatus(a, 'parked');
  assert.equal(read().timer, null);
  assert.equal(read().logs.at(-1).minutes, 10);
  assert.match(read().timerNotice, /Logged 10 minutes/);
  actions.clearTimerNotice();
  assert.equal(read().timerNotice, '');

  actions.logTime(b, 720, 6);
  actions.logTime(b, 45, 0);
  for (const bad of [0, 721, 1.5, -5, 'abc', '']) assert.throws(() => actions.logTime(b, bad, 0));
  assert.throws(() => actions.logTime(b, 5, 7), /6 days/);
  assert.throws(() => actions.logTime(b, 5, -1), /6 days/);
  assert.equal(read().logs.at(-2).at, Date.now() - 6 * 86400000);
});

test('timer stops when the idea leaves its slot by Make main', async () => {
  const { actions, read } = await fresh();
  const [a, b] = ['A', 'B'].map((t) => actions.addIdea(t));
  actions.confirmMain(a);
  actions.startTimer(a);
  mock.timers.tick(60000);
  actions.confirmMain(b);
  assert.equal(read().timer, null);
  assert.equal(read().logs[0].minutes, 1);
});

test('criteria and share', async () => {
  const { actions, read } = await fresh();
  const next = [...read().criteria, { name: 'Urgency', weight: 2 }];
  actions.setCriteria(next);
  assert.equal(read().criteria.length, 6);
  const id = actions.addIdea('A');
  for (const c of read().criteria) actions.setScore(id, c.id, 3);
  assert.equal(read().derived.scores[id], 50);
  actions.setCriteria(read().criteria.slice(0, 1));
  assert.equal(read().derived.scores[id], 50);
  actions.setMainShare(70);
  assert.equal(read().settings.mainShare, 0.7);
});

test('derived main minutes and unscored flag', async () => {
  const { actions, read } = await fresh();
  assert.equal(read().derived.mainMinutes, 0);
  assert.equal(read().derived.mainUnscored, false);
  const id = actions.addIdea('A');
  actions.confirmMain(id);
  assert.equal(read().derived.mainUnscored, true);
  actions.logTime(id, 95);
  assert.equal(read().derived.mainMinutes, 95);
  for (const key of ['time', 'budget', 'skills', 'impact', 'motivation']) actions.setScore(id, key, 3);
  assert.equal(read().derived.mainUnscored, false);
});
