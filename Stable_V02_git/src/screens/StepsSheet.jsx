import SheetShell from './SheetShell.jsx';
import { Tick } from './Parts.jsx';

const IDS = { overlay: 'steps-sheet-overlay', sheet: 'steps-sheet', close: 'steps-sheet-close' };

export default function StepsSheet({ store, opener, onClose, run }) {
  const { state, actions } = store;
  const main = state.derived.main;
  const done = main.steps.filter((step) => step.done).length;
  const next = main.steps.find((step) => !step.done);

  return (
    <SheetShell
      ids={IDS}
      title="All steps"
      titleId="steps-sheet-title"
      opener={opener}
      fallback='[data-testid="step-path"]'
      lockMouse
      onClose={onClose}
    >
      <p className="note-line">{`${done} of ${main.steps.length} done`}</p>
      <ul className="steps">
        {main.steps.map((step) => (
          <li key={step.id} className={`${step.done ? 'done' : ''} ${next && next.id === step.id ? 'next' : ''}`} data-testid="steps-sheet-row">
            <button
              type="button"
              className="tg"
              aria-pressed={step.done}
              onClick={() => run(() => actions.toggleStep(main.id, step.id))}
              data-testid="step-toggle"
            >
              <span className={`box ${step.done ? 'on' : ''}`}>{step.done && <Tick />}</span>
              <span className="lbl">{step.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </SheetShell>
  );
}
