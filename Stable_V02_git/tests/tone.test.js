import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hexLuminance, holeWeight, integralTable, meanUnderCover, pickTone, veiledLuminance } from '../src/engine/tone.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

function pixels(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = paint(x, y);
      data.set([r, g, b, 255], (y * width + x) * 4);
    }
  }
  return data;
}

const rect = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top });

test('hexLuminance gives black, white and mid values', () => {
  near(hexLuminance('#000000'), 0);
  near(hexLuminance('#FFFFFF'), 1);
  near(hexLuminance(' #fff '), 1);
  near(hexLuminance('#808080'), 0.2158605, 1e-4);
  assert.equal(hexLuminance('not a colour'), null);
  assert.equal(hexLuminance(''), null);
});

test('the integral table gives the mean of any rectangle', () => {
  const w = 4;
  const h = 2;
  const data = pixels(w, h, (x) => (x < 2 ? [0, 0, 0] : [255, 255, 255]));
  const table = integralTable(data, w, h);
  const frame = rect(0, 0, 4, 2);
  near(meanUnderCover(table, w, h, rect(0, 0, 4, 2), frame), 0.5);
  near(meanUnderCover(table, w, h, rect(0, 0, 2, 2), frame), 0);
  near(meanUnderCover(table, w, h, rect(2, 0, 4, 1), frame), 1);
});

test('cover mapping crops the long side and centres the image', () => {
  const w = 4;
  const h = 2;
  const data = pixels(w, h, (x) => (x === 0 || x === 3 ? [255, 255, 255] : [0, 0, 0]));
  const table = integralTable(data, w, h);
  const square = rect(0, 0, 2, 2);
  near(meanUnderCover(table, w, h, rect(0, 0, 2, 2), square), 0);
  near(meanUnderCover(table, w, h, rect(0, 0, 1, 2), square), 0);
});

test('a rectangle outside the image gives mid luminance', () => {
  const table = integralTable(pixels(2, 2, () => [255, 255, 255]), 2, 2);
  const frame = rect(0, 0, 100, 100);
  assert.equal(meanUnderCover(table, 2, 2, rect(200, 200, 220, 220), frame), 0.5);
});

test('pickTone picks the text colour with the higher contrast', () => {
  assert.equal(pickTone(0.9, 0.02, 0.9, undefined), 'dark');
  assert.equal(pickTone(0.03, 0.02, 0.9, undefined), 'light');
  assert.equal(pickTone(0.9, 0.02, 0.9, 'dark'), 'dark');
  assert.equal(pickTone(0.01, 0.02, 0.9, 'dark'), 'light');
});

test('pickTone keeps the current tone inside the 15 percent band', () => {
  let flips = 0;
  let tone = 'dark';
  for (const value of [0.2, 0.22, 0.2, 0.22, 0.2, 0.22]) {
    const next = pickTone(value, 0.02, 0.9, tone);
    if (next !== tone) flips += 1;
    tone = next;
  }
  assert.equal(flips, 0);
  assert.equal(pickTone(0.3, 0.02, 0.9, 'light'), 'dark');
  assert.equal(pickTone(0.1, 0.02, 0.9, 'dark'), 'light');
});

test('the hole weight is 1 at the centre, 0 at the radius and beyond', () => {
  near(holeWeight(0, 0), 1);
  near(holeWeight(120, 0), 0);
  near(holeWeight(300, 400), 0);
  near(holeWeight(60, 0), 0.5);
  assert.ok(holeWeight(30, 40) > holeWeight(60, 80));
});

test('the veil pulls the luminance up and the hole removes the pull', () => {
  near(veiledLuminance(0, 1), 0);
  near(veiledLuminance(0.3, 1), 0.3);
  assert.ok(veiledLuminance(0, 0) > 0.8);
  near(veiledLuminance(0.5, 0), 0.93 * 0.9 + 0.07 * 0.5);
  assert.ok(veiledLuminance(0.1, 0.5) < veiledLuminance(0.1, 0));
});
