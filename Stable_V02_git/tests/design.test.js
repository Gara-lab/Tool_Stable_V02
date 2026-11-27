import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

let loads = 0;

function setStorage(storage) {
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
}

function memory(initial) {
  const data = new Map(initial === undefined ? [] : [['ideation.design', initial]]);
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

async function start(storage) {
  setStorage(storage);
  loads += 1;
  const mod = await import(`../src/state/design.js?load=${loads}`);
  mod.initDesign();
  const read = () => {
    let snap;
    renderToString(
      createElement(() => {
        snap = mod.useDesign();
        return null;
      }),
    );
    return snap;
  };
  return { mod, read };
}

afterEach(() => {
  delete globalThis.localStorage;
});

const DEFAULTS = { theme: 'indigo', halo: true, light: true, reveal: true };

test('no stored value gives the defaults', async () => {
  const { read } = await start(memory());
  assert.deepEqual(read().design, DEFAULTS);
  assert.equal(read().saveFailed, false);
});

test('a valid stored value is used', async () => {
  const { read } = await start(memory(JSON.stringify({ theme: 'rose', halo: false, light: false, reveal: true })));
  assert.deepEqual(read().design, { theme: 'rose', halo: false, light: false, reveal: true });
});

test('bad JSON gives the defaults', async () => {
  const { read } = await start(memory('{bad'));
  assert.deepEqual(read().design, DEFAULTS);
});

test('values that are not objects give the defaults', async () => {
  for (const raw of ['null', '[]', '5', '"teal"', 'true']) {
    const { read } = await start(memory(raw));
    assert.deepEqual(read().design, DEFAULTS, raw);
  }
});

test('each invalid field falls back alone', async () => {
  const { read } = await start(memory(JSON.stringify({ theme: 'x', halo: true, light: 'yes', reveal: false })));
  assert.deepEqual(read().design, { theme: 'indigo', halo: true, light: true, reveal: false });
});

test('a partial value keeps its valid fields', async () => {
  const { read } = await start(memory(JSON.stringify({ theme: 'amber' })));
  assert.deepEqual(read().design, { ...DEFAULTS, theme: 'amber' });
});

test('extra keys are dropped on the next write', async () => {
  const storage = memory(JSON.stringify({ theme: 'teal', other: 'idea text' }));
  const { mod } = await start(storage);
  mod.updateDesign({ halo: false });
  assert.deepEqual(JSON.parse(storage.data.get('ideation.design')), { theme: 'teal', halo: false, light: true, reveal: true });
});

test('an update is stored and read back', async () => {
  const storage = memory();
  const { mod, read } = await start(storage);
  mod.updateDesign({ theme: 'teal' });
  mod.updateDesign({ reveal: false });
  assert.deepEqual(read().design, { theme: 'teal', halo: true, light: true, reveal: false });
  assert.deepEqual(Object.keys(JSON.parse(storage.data.get('ideation.design'))), ['theme', 'halo', 'light', 'reveal']);
  assert.equal(read().saveFailed, false);
});

test('an invalid update is refused field by field', async () => {
  const { mod, read } = await start(memory());
  mod.updateDesign({ theme: 'neon', halo: 'no' });
  assert.deepEqual(read().design, DEFAULTS);
});

test('a throwing getItem gives the defaults and the app starts', async () => {
  const { read } = await start({
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {},
  });
  assert.deepEqual(read().design, DEFAULTS);
});

test('a missing storage object gives the defaults', async () => {
  const { read } = await start(undefined);
  assert.deepEqual(read().design, DEFAULTS);
});

test('a throwing setItem keeps the choices and sets saveFailed', async () => {
  const { mod, read } = await start({
    getItem: () => null,
    setItem: () => {
      throw new Error('full');
    },
  });
  mod.updateDesign({ theme: 'rose' });
  mod.updateDesign({ reveal: false });
  assert.deepEqual(read().design, { theme: 'rose', halo: true, light: true, reveal: false });
  assert.equal(read().saveFailed, true);
});

test('listeners are called on init and update, and stop after unsubscribe', async () => {
  const { mod } = await start(memory());
  let calls = 0;
  const stop = mod.subscribeDesign(() => {
    calls += 1;
  });
  mod.updateDesign({ halo: false });
  assert.equal(calls, 1);
  stop();
  mod.updateDesign({ halo: true });
  assert.equal(calls, 1);
});
