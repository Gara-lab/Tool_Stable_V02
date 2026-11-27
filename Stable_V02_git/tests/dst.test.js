process.env.TZ = 'Europe/Paris';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activityDays, projectFinish, shiftDays } from '../src/engine/focus.js';
import { dayLabel, dayOptions } from '../src/screens/format.js';

const CASES = [
  {
    name: 'spring',
    now: new Date(2027, 2, 29, 0, 30),
    dates: ['2027-03-23', '2027-03-24', '2027-03-25', '2027-03-26', '2027-03-27', '2027-03-28', '2027-03-29'],
    yesterday: '2027-03-28',
    finish: '2027-04-01',
  },
  {
    name: 'autumn',
    now: new Date(2027, 9, 31, 23, 30),
    dates: ['2027-10-25', '2027-10-26', '2027-10-27', '2027-10-28', '2027-10-29', '2027-10-30', '2027-10-31'],
    yesterday: '2027-10-30',
    finish: '2027-11-03',
  },
];

function localDate(at) {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

for (const c of CASES) {
  const now = c.now.getTime();

  test(`DST-${c.name} activityDays gives 7 distinct local dates`, () => {
    const days = activityDays([], [], now);
    assert.deepEqual(days.map((d) => d.date), c.dates);
    assert.equal(new Set(days.map((d) => d.date)).size, 7);
  });

  test(`DST-${c.name} yesterday label and day options`, () => {
    const weekAt = Array.from({ length: 7 }, (_, index) => shiftDays(now, -index));
    assert.equal(dayLabel(weekAt[1], now), 'Yesterday');
    const options = dayOptions(weekAt, now);
    assert.equal(options[0].label, 'Today');
    assert.equal(options[1].label, 'Yesterday');
    assert.equal(new Set(weekAt.map(localDate)).size, 7);
    assert.equal(localDate(weekAt[1]), c.yesterday);
  });

  test(`DST-${c.name} projectFinish date`, () => {
    const start = shiftDays(now, -2);
    const idea = {
      mainSince: start,
      steps: [{ doneAt: start + 1000 }, { doneAt: start + 2000 }, { done: false }, { done: false }],
    };
    assert.equal(projectFinish(idea, now).date, c.finish);
  });
}
