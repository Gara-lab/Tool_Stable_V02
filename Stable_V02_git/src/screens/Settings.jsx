import { useState } from 'react';
import { Msg, Page } from './Parts.jsx';

const WEIGHTS = [1, 2, 3, 4, 5];
const SHARES = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95];

function CriterionRow({ criterion, onChange, onDelete }) {
  const [draft, setDraft] = useState(criterion.name);
  const [error, setError] = useState('');

  const rename = (value) => {
    setDraft(value);
    try {
      onChange(criterion.id, { name: value });
      setError('');
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <div className="crit" data-testid="criterion-row">
      <div className="field">
        <input
          className={`input ${error ? 'bad' : ''}`}
          value={draft}
          aria-label={`Name of criterion ${criterion.name}`}
          onChange={(event) => rename(event.target.value)}
          data-testid="criterion-name"
        />
        <Msg text={error} testid="criterion-error" />
      </div>
      <div className="row">
        <div className="range" role="group" aria-label={`Weight for ${criterion.name}`}>
          {WEIGHTS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={criterion.weight === value}
              onClick={() => onChange(criterion.id, { weight: value })}
              data-testid={`weight-${value}`}
            >
              {value}
            </button>
          ))}
        </div>
        <p className="note-line" data-testid="weight-legend">
          5 matters most.
        </p>
        <button
          type="button"
          className="btn sm ghost danger"
          onClick={() => onDelete(criterion.id)}
          data-testid="criterion-delete"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default function Settings({ store }) {
  const { state, actions } = store;
  const { criteria, settings } = state;
  const [message, setMessage] = useState('');
  const percent = Math.round(settings.mainShare * 100);

  const guard = (change) => {
    try {
      change();
      setMessage('');
    } catch (problem) {
      setMessage(problem.message);
    }
  };

  const update = (id, patch) =>
    actions.setCriteria(criteria.map((criterion) => (criterion.id === id ? { ...criterion, ...patch } : criterion)));

  return (
    <Page name="settings" title="Settings" subtitle="Shape how ideas are ranked.">
      <div className="stack">
        <div className="card">
          <p className="kicker">Criteria and weights</p>
          {criteria.map((criterion) => (
            <CriterionRow
              key={criterion.id}
              criterion={criterion}
              onChange={(id, patch) => {
                update(id, patch);
                setMessage('');
              }}
              onDelete={(id) => guard(() => actions.setCriteria(criteria.filter((item) => item.id !== id)))}
            />
          ))}
          <div className="row" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn"
              onClick={() => guard(() => actions.setCriteria([...criteria, { name: 'New criterion', weight: 3 }]))}
              data-testid="criterion-add"
            >
              Add criterion
            </button>
            <span className="note-line" data-testid="criteria-count">
              {`${criteria.length} of 10 used`}
            </span>
          </div>
          <Msg text={message} testid="criteria-message" />
        </div>
        <div className="card">
          <p className="kicker">Main idea share</p>
          <div className="range" role="group" aria-label="Main idea share">
            {SHARES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={percent === value}
                onClick={() => guard(() => actions.setMainShare(value))}
                data-testid={`share-${value}`}
              >
                {value}
              </button>
            ))}
          </div>
          <p className="mute" style={{ marginBottom: 0 }} data-testid="share-note">
            {`${percent}% main, ${100 - percent}% test at most.`}
          </p>
        </div>
      </div>
    </Page>
  );
}
