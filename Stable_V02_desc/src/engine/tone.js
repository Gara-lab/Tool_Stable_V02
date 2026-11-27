const HOLE_RADIUS = 120;
const VEIL_LUMINANCE = 0.9;
const VEIL_SHARE = 0.93;
const HYSTERESIS = 1.15;

function linear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(r, g, b) {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function hexLuminance(hex) {
  const text = String(hex).trim().replace('#', '');
  const full = text.length === 3 ? text.replace(/./g, '$&$&') : text;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return luminance(parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16));
}

export function integralTable(data, width, height) {
  const stride = width + 1;
  const table = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      const k = (y * width + x) * 4;
      row += luminance(data[k], data[k + 1], data[k + 2]);
      table[(y + 1) * stride + x + 1] = table[y * stride + x + 1] + row;
    }
  }
  return table;
}

export function meanUnderCover(table, width, height, rect, frame) {
  const scale = Math.max(frame.width / width, frame.height / height);
  const offsetX = (frame.width - width * scale) / 2;
  const offsetY = (frame.height - height * scale) / 2;
  const x0 = Math.max(0, Math.floor((rect.left - frame.left - offsetX) / scale));
  const x1 = Math.min(width, Math.ceil((rect.right - frame.left - offsetX) / scale));
  const y0 = Math.max(0, Math.floor((rect.top - frame.top - offsetY) / scale));
  const y1 = Math.min(height, Math.ceil((rect.bottom - frame.top - offsetY) / scale));
  if (x1 <= x0 || y1 <= y0) return 0.5;
  const stride = width + 1;
  const sum = table[y1 * stride + x1] - table[y0 * stride + x1] - table[y1 * stride + x0] + table[y0 * stride + x0];
  return sum / ((x1 - x0) * (y1 - y0));
}

function contrast(a, b) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function holeWeight(dx, dy) {
  const t = Math.min(1, Math.hypot(dx, dy) / HOLE_RADIUS);
  return 1 - t * t * (3 - 2 * t);
}

export function veiledLuminance(image, weight) {
  const veiled = VEIL_SHARE * VEIL_LUMINANCE + (1 - VEIL_SHARE) * image;
  return (1 - weight) * veiled + weight * image;
}

export function pickTone(background, darkText, lightText, current) {
  const dark = contrast(background, darkText);
  const light = contrast(background, lightText);
  const next = dark >= light ? 'dark' : 'light';
  if (!current || current === next) return next;
  const held = current === 'dark' ? dark : light;
  const other = current === 'dark' ? light : dark;
  return other < held * HYSTERESIS ? current : next;
}
