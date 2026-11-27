import { useState } from 'react';
import SheetShell from './SheetShell.jsx';
import { StatusChip } from './Parts.jsx';
import { STATUS_LABEL, agoText, daysText, effortText, minutesText, recentText, scoreText } from './format.js';

const IDS = { overlay: 'compare-overlay', sheet: 'compare-sheet', close: 'compare-close' };
const SLOTS = [
  { name: 'First idea', id: 'compare-first' },
  { name: 'Second idea', id: 'compare-second' },
];

function optionLabel(idea) {
  return idea.status === 'done' || idea.status === 'dropped' ? `${idea.title} (${STATUS_LABEL[idea.status]})` : idea.title;
}

function Bar({ value, max }) {
  const width = max === 0 ? 0 : Math.round((100 * value) / max);
  return (
    <div className="cmp-bar" aria-hidden="true">
      <i style={{ width: `${width}%` }} data-testid="cmp-bar" />
    </div>
  );
}

export default function CompareSheet({ store, opener, onClose }) {
  const { state } = store;
  const { derived, ideas } = state;
  const [pair, setPair] = useState(derived.comparePair);
  const columns = pair.map((id) => ({
    idea: ideas.find((idea) => idea.id === id),
    fig: derived.figures[id],
    score: derived.scores[id],
  }));
  const maxOf = (pick) => Math.max(...columns.map((column) => pick(column.fig)));
  const maxTime = maxOf((fig) => fig.minutes);
  const maxSteps = maxOf((fig) => fig.stepsDone);
  const maxDays = maxOf((fig) => fig.days);
  const choose = (slot, id) => setPair((current) => (current[1 - slot] === id ? current : slot === 0 ? [id, current[1]] : [current[0], id]));

  return (
    <SheetShell ids={IDS} title="Compare ideas" titleId="compare-title" opener={opener} fallback='[data-testid="compare-open"]' onClose={onClose}>
      <div className="card cmp">
        {SLOTS.map((slotInfo, slot) => (
          <div className="field" key={`select-${slot}`}>
            <label htmlFor={slotInfo.id}>{slotInfo.name}</label>
            <select id={slotInfo.id} className="input" value={pair[slot]} onChange={(event) => choose(slot, event.target.value)} data-testid={slotInfo.id}>
              {ideas
                .filter((idea) => idea.id !== pair[1 - slot])
                .map((idea) => (
                  <option key={idea.id} value={idea.id}>
                    {optionLabel(idea)}
                  </option>
                ))}
            </select>
          </div>
        ))}
        {columns.map(({ idea, score }, slot) => (
          <div className="head" key={`head-${slot}`} data-testid="cmp-head">
            <p className="big" data-testid="cmp-title">
              {idea.title}
            </p>
            <StatusChip status={idea.status} />
            <span className="chip" data-testid="cmp-score">
              {scoreText(score)}
            </span>
          </div>
        ))}
        {columns.map(({ fig }, slot) => (
          <div key={`time-${slot}`}>
            <div className="val">
              <span className="sr">Time logged, {columns[slot].idea.title}: </span>
              <span data-testid="cmp-time">{minutesText(fig.minutes)}</span>
            </div>
            <Bar value={fig.minutes} max={maxTime} />
          </div>
        ))}
        {columns.map(({ fig }, slot) => (
          <div key={`effort-${slot}`}>
            <div className="val">
              <span className="sr">Effort, {columns[slot].idea.title}: </span>
              <span data-testid="cmp-effort">{effortText(fig.stepsDone, fig.stepsTotal)}</span>
            </div>
            <div className="sm" data-testid="cmp-recent">
              {recentText(fig.recentMinutes)}
            </div>
            <Bar value={fig.stepsDone} max={maxSteps} />
          </div>
        ))}
        {columns.map(({ fig }, slot) => (
          <div key={`days-${slot}`}>
            <div className="val">
              <span className="sr">Days, {columns[slot].idea.title}: </span>
              <span data-testid="cmp-days">{daysText(fig.days)}</span>
            </div>
            <Bar value={fig.days} max={maxDays} />
          </div>
        ))}
        {columns.map(({ fig }, slot) => (
          <div className="val" key={`last-${slot}`}>
            <span className="sr">Last activity, {columns[slot].idea.title}: </span>
            <span data-testid="cmp-last">{agoText(fig.lastDaysAgo)}</span>
          </div>
        ))}
      </div>
    </SheetShell>
  );
}
