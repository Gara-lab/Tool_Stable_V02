process.env.TZ = 'UTC';
export const D = 86400000;
export const now = Date.parse('2026-11-18T12:00:00Z');
export const criteria = [
  { id: 't', name: 't', weight: 3 },
  { id: 'b', name: 'b', weight: 2 },
  { id: 's', name: 's', weight: 3 },
  { id: 'i', name: 'i', weight: 4 },
  { id: 'm', name: 'm', weight: 4 },
];
export const base = { t: 5, b: 3, s: 4, i: 2, m: 1 };

export function f0() {
  const steps = [-9, -8, -2, null, null, null, null, null].map((offset, n) => ({
    id: `s${n}`,
    title: `step ${n}`,
    done: offset !== null,
    doneAt: offset === null ? null : now + offset * D,
  }));
  return {
    ideas: [
      { id: 'a', status: 'main', createdAt: now - 20 * D, mainSince: now - 10 * D, steps, scores: {} },
      { id: 'b', status: 'test', createdAt: now - 19 * D, steps: [], scores: {} },
      { id: 'c', status: 'parked', createdAt: now - 18 * D, steps: [], scores: {} },
    ],
    logs: [
      { ideaId: 'a', minutes: 60, at: now - 1 * D },
      { ideaId: 'a', minutes: 60, at: now - 2 * D },
      { ideaId: 'a', minutes: 60, at: now - 3 * D },
      { ideaId: 'a', minutes: 60, at: now - 5 * D },
      { ideaId: 'b', minutes: 60, at: now - 4 * D },
    ],
    mainShare: 0.8,
  };
}

export function case2() {
  const fx = f0();
  fx.logs = [
    { ideaId: 'a', minutes: 30, at: now - 1 * D },
    { ideaId: 'a', minutes: 30, at: now - 2 * D },
    { ideaId: 'a', minutes: 30, at: now - 3 * D },
    { ideaId: 'a', minutes: 60, at: now - 5 * D },
    { ideaId: 'b', minutes: 150, at: now - 4 * D },
  ];
  return fx;
}
