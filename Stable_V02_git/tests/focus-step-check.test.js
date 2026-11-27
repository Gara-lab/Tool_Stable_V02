import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/screens/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

test('closeSheet and closeDialog call history.back once', () => {
  for (const name of ['closeSheet', 'closeDialog']) {
    const start = app.indexOf(`const ${name} = () => {`);
    const body = app.slice(start, app.indexOf('};', start));
    assert.match(body, /if \(closing\.current\) return;/);
    assert.equal(body.split('history.back()').length - 1, 1);
  }
  assert.match(app, /closing\.current = false;/);
});

test('step path keeps 44px width and side padding', () => {
  const rule = css.split('\n').find((line) => line.startsWith('.stepc .path{'));
  assert.match(rule, /min-width:44px/);
  assert.match(rule, /padding:2px 4px/);
});
