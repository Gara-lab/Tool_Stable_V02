import { useSyncExternalStore } from 'react';

const KEY = 'ideation.design';
const DEFAULTS = { theme: 'indigo', halo: true, light: true, reveal: true };
const SWITCHES = ['halo', 'light', 'reveal'];
const listeners = new Set();

export const THEMES = ['indigo', 'teal', 'rose', 'amber'];

let current = DEFAULTS;
let saveFailed = false;
let snapshot = { design: current, saveFailed };

function parse(raw) {
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    data = null;
  }
  const source = data !== null && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const design = { theme: THEMES.includes(source.theme) ? source.theme : DEFAULTS.theme };
  for (const name of SWITCHES) design[name] = typeof source[name] === 'boolean' ? source[name] : DEFAULTS[name];
  return design;
}

function publish() {
  snapshot = { design: current, saveFailed };
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = current.theme;
    for (const name of SWITCHES) root.dataset[name] = current[name] ? 'on' : 'off';
  }
  listeners.forEach((listener) => listener());
}

export function subscribeDesign(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function initDesign() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  current = parse(raw);
  saveFailed = false;
  publish();
}

export function updateDesign(patch) {
  current = parse(JSON.stringify({ ...current, ...patch }));
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  publish();
}

export function useDesign() {
  return useSyncExternalStore(subscribeDesign, () => snapshot, () => snapshot);
}
