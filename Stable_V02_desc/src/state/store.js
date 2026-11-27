import { useEffect, useState, useSyncExternalStore } from 'react';
import { comparePair, rankIdeas, recommendMain, scoreIdea } from '../engine/priority.js';
import { activityDays, distractionDelay, focusHealth, ideaFigures, projectFinish, shiftDays, stalledIdeas, timeShare } from '../engine/focus.js';

const HOUR = 3600000;
const LIMITS = { title: 120, description: 1000, step: 120, criterion: 40 };
const MAX = { ideas: 200, steps: 30, criteria: 10 };
const STATUSES = ['inbox', 'main', 'test', 'parked', 'done', 'dropped'];
const MOVES = {
  inbox: ['test', 'dropped'],
  parked: ['test', 'dropped'],
  test: ['parked', 'done', 'dropped'],
  main: ['parked', 'done', 'dropped'],
  done: ['parked'],
  dropped: ['parked'],
};
const DEFAULT_CRITERIA = [
  { id: 'time', name: 'Fits my available time', weight: 3 },
  { id: 'budget', name: 'Fits my budget', weight: 2 },
  { id: 'skills', name: 'Uses skills I have', weight: 3 },
  { id: 'impact', name: 'Impact on my life', weight: 4 },
  { id: 'motivation', name: 'Motivation', weight: 4 },
];

let state = {
  ideas: [],
  criteria: DEFAULT_CRITERIA,
  logs: [],
  settings: { mainShare: 0.8 },
  timer: null,
  timerNotice: '',
};
let counter = 0;
let capHandle = null;
const listeners = new Set();

const clock = () => Date.now();

function nextId(prefix) {
  counter += 1;
  return `${prefix}${counter}`;
}

function commit(next) {
  state = next;
  for (const listener of listeners) listener();
}

const FIELD_TEXT = {
  title: { empty: 'Write a title first!', max: LIMITS.title },
  description: { empty: '', max: LIMITS.description },
  step: { empty: 'Write a step title first!', max: LIMITS.step },
  criterion: { empty: 'Write a criterion name first!', max: LIMITS.criterion },
};

function fieldError(message, field) {
  const error = new Error(message);
  error.field = field;
  return error;
}

function cleanText(value, field, required) {
  const { empty, max } = FIELD_TEXT[field];
  if (typeof value !== 'string') throw fieldError('Enter text!', field);
  const text = value.trim();
  if (required && text.length === 0) throw fieldError(empty, field);
  if (text.length > max) throw fieldError(`Use ${max} characters or fewer!`, field);
  return text;
}

function findIdea(id) {
  const idea = state.ideas.find((item) => item.id === id);
  if (!idea) throw new Error('This idea does not exist!');
  return idea;
}

function patchIdea(ideas, id, patch) {
  return ideas.map((idea) => (idea.id === id ? { ...idea, ...patch } : idea));
}

function runLog(timer, end) {
  const elapsed = Math.min(end - timer.startedAt, 8 * HOUR);
  if (elapsed < 30000) return null;
  return {
    id: nextId('l'),
    ideaId: timer.ideaId,
    minutes: Math.round(elapsed / 60000),
    at: timer.startedAt + elapsed,
  };
}

function noticeText(log) {
  if (!log) return 'Timer stopped. Under 30 seconds, nothing was logged.';
  return `Timer stopped. Logged ${log.minutes} ${log.minutes === 1 ? 'minute' : 'minutes'}.`;
}

function settle(current, ideaIds, announce) {
  if (!current.timer || !ideaIds.includes(current.timer.ideaId)) return current;
  clearTimeout(capHandle);
  const log = runLog(current.timer, clock());
  return {
    ...current,
    timer: null,
    logs: log ? [...current.logs, log] : current.logs,
    timerNotice: announce ? noticeText(log) : '',
  };
}

function checkStep(idea, stepId) {
  if (!idea.steps.some((step) => step.id === stepId)) throw new Error('This step does not exist!');
}

function stopTimer() {
  if (!state.timer) throw new Error('No timer is running!');
  const before = state.logs.length;
  commit(settle(state, [state.timer.ideaId], false));
  return state.logs.length > before ? state.logs[state.logs.length - 1].minutes : 0;
}

const actions = {
  addIdea(title, description = '') {
    const cleanTitle = cleanText(title, 'title', true);
    const cleanDescription = cleanText(description, 'description', false);
    if (state.ideas.length >= MAX.ideas) throw new Error(`You can keep ${MAX.ideas} ideas at most!`);
    const idea = {
      id: nextId('i'),
      title: cleanTitle,
      description: cleanDescription,
      status: 'inbox',
      scores: {},
      steps: [],
      createdAt: clock(),
      mainSince: null,
    };
    commit({ ...state, ideas: [...state.ideas, idea] });
    return idea.id;
  },

  editIdea(id, title, description = '') {
    findIdea(id);
    const patch = {
      title: cleanText(title, 'title', true),
      description: cleanText(description, 'description', false),
    };
    commit({ ...state, ideas: patchIdea(state.ideas, id, patch) });
  },

  setScore(ideaId, criterionId, value) {
    const idea = findIdea(ideaId);
    if (!state.criteria.some((criterion) => criterion.id === criterionId)) {
      throw new Error('This criterion does not exist!');
    }
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error('A score is a whole number from 1 to 5!');
    }
    const scores = { ...idea.scores, [criterionId]: value };
    commit({ ...state, ideas: patchIdea(state.ideas, ideaId, { scores }) });
  },

  setStatus(id, status) {
    const idea = findIdea(id);
    if (!STATUSES.includes(status)) throw new Error('This status does not exist!');
    if (status === 'main') throw new Error('Use Make main to set the main idea!');
    if (!MOVES[idea.status].includes(status)) {
      throw new Error(`An idea that is ${idea.status} cannot become ${status}!`);
    }
    const leaving = [];
    if (idea.status === 'main' || idea.status === 'test') leaving.push(id);
    let ideas = state.ideas;
    if (status === 'test') {
      const oldTest = ideas.find((item) => item.status === 'test');
      if (oldTest) {
        leaving.push(oldTest.id);
        ideas = patchIdea(ideas, oldTest.id, { status: 'parked' });
      }
    }
    const base = settle(state, leaving, true);
    commit({ ...base, ideas: patchIdea(ideas, id, { status }) });
  },

  confirmMain(id) {
    const idea = findIdea(id);
    if (!['inbox', 'parked', 'test'].includes(idea.status)) {
      throw new Error(`An idea that is ${idea.status} cannot become main!`);
    }
    const oldMain = state.ideas.find((item) => item.status === 'main');
    let ideas = state.ideas;
    let base = state;
    if (oldMain) {
      base = settle(state, [oldMain.id], true);
      ideas = patchIdea(ideas, oldMain.id, { status: 'parked' });
    }
    ideas = patchIdea(ideas, id, { status: 'main', mainSince: clock() });
    commit({ ...base, ideas });
  },

  addStep(ideaId, title) {
    const idea = findIdea(ideaId);
    const text = cleanText(title, 'step', true);
    if (idea.steps.length >= MAX.steps) throw new Error(`An idea can have ${MAX.steps} steps at most!`);
    const step = { id: nextId('s'), title: text, done: false, doneAt: null };
    commit({ ...state, ideas: patchIdea(state.ideas, ideaId, { steps: [...idea.steps, step] }) });
    return step.id;
  },

  toggleStep(ideaId, stepId) {
    const idea = findIdea(ideaId);
    checkStep(idea, stepId);
    const at = clock();
    const steps = idea.steps.map((step) =>
      step.id === stepId ? { ...step, done: !step.done, doneAt: step.done ? null : at } : step,
    );
    commit({ ...state, ideas: patchIdea(state.ideas, ideaId, { steps }) });
  },

  removeStep(ideaId, stepId) {
    const idea = findIdea(ideaId);
    checkStep(idea, stepId);
    const steps = idea.steps.filter((step) => step.id !== stepId);
    commit({ ...state, ideas: patchIdea(state.ideas, ideaId, { steps }) });
  },

  logTime(ideaId, minutes, daysAgo = 0) {
    const idea = findIdea(ideaId);
    if (idea.status !== 'main' && idea.status !== 'test') {
      throw new Error('Time can be logged only on the main idea or the test idea!');
    }
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720) {
      throw new Error('Enter whole minutes from 1 to 720!');
    }
    if (!Number.isInteger(daysAgo) || daysAgo < 0 || daysAgo > 6) {
      throw new Error('The day must be today or one of the 6 days before!');
    }
    const log = { id: nextId('l'), ideaId, minutes, at: shiftDays(clock(), -daysAgo) };
    commit({ ...state, logs: [...state.logs, log] });
  },

  startTimer(ideaId) {
    const idea = findIdea(ideaId);
    if (idea.status !== 'main' && idea.status !== 'test') {
      throw new Error('A timer can run only on the main idea or the test idea!');
    }
    if (state.timer) throw new Error('A timer is already running. Stop it first!');
    clearTimeout(capHandle);
    capHandle = setTimeout(() => {
      if (state.timer) commit(settle(state, [state.timer.ideaId], true));
    }, 8 * HOUR);
    commit({ ...state, timer: { ideaId, startedAt: clock() }, timerNotice: '' });
  },

  stopTimer,

  clearTimerNotice() {
    if (state.timerNotice) commit({ ...state, timerNotice: '' });
  },

  setCriteria(criteria) {
    if (!Array.isArray(criteria) || criteria.length < 1) {
      throw new Error('Keep at least 1 criterion!');
    }
    if (criteria.length > MAX.criteria) {
      throw new Error(`You can have ${MAX.criteria} criteria at most!`);
    }
    const next = criteria.map((criterion) => {
      if (!Number.isInteger(criterion.weight) || criterion.weight < 1 || criterion.weight > 5) {
        throw new Error('A weight is a whole number from 1 to 5!');
      }
      return {
        id: criterion.id ?? nextId('c'),
        name: cleanText(criterion.name, 'criterion', true),
        weight: criterion.weight,
      };
    });
    if (new Set(next.map((criterion) => criterion.id)).size !== next.length) {
      throw new Error('Two criteria have the same id!');
    }
    commit({ ...state, criteria: next });
  },

  setMainShare(percent) {
    if (!Number.isInteger(percent) || percent < 50 || percent > 95 || percent % 5 !== 0) {
      throw new Error('The main idea share is 50 to 95 in steps of 5!');
    }
    commit({ ...state, settings: { ...state.settings, mainShare: percent / 100 } });
  },
};

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function levelOf(health) {
  if (health === null) return 'none';
  if (health <= 33) return 'low';
  if (health <= 66) return 'mid';
  return 'high';
}

function derive(snapshot, now) {
  const { ideas, criteria, logs, settings } = snapshot;
  const main = ideas.find((idea) => idea.status === 'main') ?? null;
  const test = ideas.find((idea) => idea.status === 'test') ?? null;
  const split = timeShare(logs, main?.id ?? null, test?.id ?? null, now);
  const health = focusHealth({ ideas, logs, mainShare: settings.mainShare }, now);
  const loggedMinutes = {};
  for (const log of logs) loggedMinutes[log.ideaId] = (loggedMinutes[log.ideaId] ?? 0) + log.minutes;
  const scores = {};
  const figures = {};
  for (const idea of ideas) {
    scores[idea.id] = scoreIdea(idea, criteria);
    figures[idea.id] = ideaFigures(idea, logs, now);
  }
  const ranked = rankIdeas(ideas, criteria);
  return {
    main,
    test,
    ranked,
    recommended: recommendMain(ideas, criteria),
    scores,
    figures,
    comparePair: comparePair(ideas, ranked),
    loggedMinutes,
    split,
    mainMinutes: split.main,
    mainUnscored: main !== null && scores[main.id] === null,
    mainRatio: split.total === 0 ? null : split.main / split.total,
    health,
    level: levelOf(health),
    healthNote: health !== null ? null : main ? 'Not started' : 'No main idea',
    projection: main ? projectFinish(main, now) : null,
    days: activityDays(ideas, logs, now),
    weekAt: Array.from({ length: 7 }, (_, index) => shiftDays(now, -index)),
    shiftDays,
    stalled: stalledIdeas(ideas, logs, criteria, now),
    delay: main ? distractionDelay(main, logs, settings.mainShare, now) : null,
  };
}

export function useStore() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => state);
  const [, setTick] = useState(0);
  const running = snapshot.timer !== null;
  useEffect(() => {
    if (!running) return undefined;
    const handle = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(handle);
  }, [running]);
  const now = clock();
  const derived = derive(snapshot, now);
  return { state: { ...snapshot, now, derived }, actions };
}
