import { useState } from 'react';
import { Msg, Page, StatusButtons, StatusChip, TimerMessage } from './Parts.jsx';
import { clockText, dayLabel, dayOptions, plural, toNumber } from './format.js';

const HOUR = 3600000;

function DetailCard({ idea, actions, run, makeMain }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(idea.title);
  const [description, setDescription] = useState(idea.description);
  const [error, setError] = useState(null);

  const startEdit = () => {
    setTitle(idea.title);
    setDescription(idea.description);
    setError(null);
    setEditing(true);
  };

  const save = (event) => {
    event.preventDefault();
    try {
      actions.editIdea(idea.id, title, description);
      setEditing(false);
    } catch (problem) {
      setError({ field: problem.field === 'description' ? 'description' : 'title', text: problem.message });
    }
  };

  const onStatus = (id, status) => run(() => actions.setStatus(id, status));

  return (
    <div className="card">
      <p className="kicker">Description</p>
      {editing ? (
        <form className="stack" onSubmit={save} noValidate>
          <div className="field">
            <label htmlFor="edit-title">Title</label>
            <input
              id="edit-title"
              className={`input ${error?.field === 'title' ? 'bad' : ''}`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              data-testid="edit-title"
            />
            <Msg text={error?.field === 'title' ? error.text : ''} testid="edit-title-error" />
          </div>
          <div className="field">
            <label htmlFor="edit-description">Description</label>
            <textarea
              id="edit-description"
              className={`input ${error?.field === 'description' ? 'bad' : ''}`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              data-testid="edit-description"
            />
            <Msg text={error?.field === 'description' ? error.text : ''} testid="edit-description-error" />
          </div>
          <div className="row">
            <button type="submit" className="btn sm" data-testid="edit-save">
              Save
            </button>
            <button type="button" className="btn sm ghost" onClick={() => setEditing(false)} data-testid="edit-cancel">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p style={{ margin: 0, overflowWrap: 'anywhere' }} data-testid="idea-description">
            {idea.description || 'No description.'}
          </p>
          <div className="hr" />
          <div className="row">
            <button type="button" className="btn sm ghost" onClick={startEdit} data-testid="act-edit">
              Edit
            </button>
            <StatusButtons idea={idea} mode="detail" onMakeMain={makeMain} onStatus={onStatus} />
          </div>
        </>
      )}
    </div>
  );
}

function ScoresCard({ idea, criteria, score, actions, run }) {
  return (
    <div className="card">
      <p className="kicker" data-testid="detail-score">
        {`Scores (${score === null ? 'Not scored' : `${score} of 100`})`}
      </p>
      {criteria.map((criterion) => (
        <div className="crit" key={criterion.id} data-testid="criterion-row">
          <b>{criterion.name}</b>
          <div className="scale" role="group" aria-label={`Score for ${criterion.name}`}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={idea.scores[criterion.id] === value}
                onClick={() => run(() => actions.setScore(idea.id, criterion.id, value))}
                data-testid={`score-${criterion.id}-${value}`}
              >
                {value}
              </button>
            ))}
          </div>
          <p className="note-line" data-testid="score-legend">
            1 is low, 5 is high.
          </p>
        </div>
      ))}
    </div>
  );
}

function StepsCard({ idea, actions, run }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const total = idea.steps.length;
  const done = idea.steps.filter((step) => step.done).length;
  const next = idea.steps.find((step) => !step.done);

  const add = (event) => {
    event.preventDefault();
    try {
      actions.addStep(idea.id, text);
      setText('');
      setError('');
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <div className="card">
      <p className="kicker">Steps</p>
      <p className="note-line" data-testid="steps-progress">
        {total === 0 ? 'No steps yet' : `${done} of ${total} done`}
      </p>
      {total > 0 && (
        <ul className="steps">
          {idea.steps.map((step) => (
            <li key={step.id} data-testid="step-row">
              <button
                type="button"
                className="tg"
                role="checkbox"
                aria-checked={step.done}
                onClick={() => run(() => actions.toggleStep(idea.id, step.id))}
                data-testid="step-toggle"
              >
                <span className={`box ${step.done ? 'on' : ''}`}>{step.done ? '✓' : ''}</span>
                <span data-testid="step-title">{step.title}</span>
              </button>
              {next && next.id === step.id && (
                <span className="chip is-main" data-testid="next-chip">
                  Next
                </span>
              )}
              <button
                type="button"
                className="x"
                aria-label={`Remove ${step.title}`}
                onClick={() => run(() => actions.removeStep(idea.id, step.id))}
                data-testid="step-remove"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="field" style={{ marginTop: 12 }} onSubmit={add} noValidate>
        <label htmlFor="step-input">New step</label>
        <div className="form-row">
          <div className="field">
            <input
              id="step-input"
              className={`input ${error ? 'bad' : ''}`}
              value={text}
              onChange={(event) => setText(event.target.value)}
              data-testid="step-input"
            />
          </div>
          <button type="submit" className="btn" data-testid="step-add">
            Add step
          </button>
        </div>
        <Msg text={error} testid="step-error" />
      </form>
    </div>
  );
}

function TimeCard({ idea, state, actions }) {
  const [minutes, setMinutes] = useState('');
  const [day, setDay] = useState('0');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { timer, now } = state;
  const canLog = idea.status === 'main' || idea.status === 'test';
  const running = timer !== null && timer.ideaId === idea.id;
  const logs = state.logs.filter((log) => log.ideaId === idea.id).sort((a, b) => b.at - a.at);

  const toggleTimer = () => {
    try {
      if (running) {
        const logged = actions.stopTimer();
        setMessage(logged > 0 ? `Logged ${plural(logged, 'minute')}.` : 'Under 30 seconds. Nothing was logged.');
      } else {
        actions.startTimer(idea.id);
        setMessage('');
      }
    } catch (problem) {
      setMessage(problem.message);
    }
  };

  const log = (event) => {
    event.preventDefault();
    try {
      actions.logTime(idea.id, toNumber(minutes), Number(day));
      setMinutes('');
      setError('');
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <div className="card" data-testid="time-card">
      <p className="kicker">Time</p>
      {canLog ? (
        <>
          <div className="row">
            <button
              type="button"
              className={`btn ${running ? 'warm' : ''}`}
              onClick={toggleTimer}
              data-testid="timer-toggle"
            >
              {running ? 'Stop timer' : 'Start timer'}
            </button>
            {running && (
              <span className="timer" data-testid="timer-clock">
                {clockText(Math.min(now - timer.startedAt, 8 * HOUR))}
              </span>
            )}
          </div>
          <TimerMessage text={message} />
          <div className="hr" />
          <form className="form-row" onSubmit={log} noValidate>
            <div className="field">
              <label htmlFor="log-minutes">Minutes</label>
              <input
                id="log-minutes"
                className={`input ${error ? 'bad' : ''}`}
                inputMode="numeric"
                value={minutes}
                onChange={(event) => setMinutes(event.target.value)}
                data-testid="log-minutes"
              />
            </div>
            <div className="field">
              <label htmlFor="log-day">Day</label>
              <select
                id="log-day"
                className="input"
                value={day}
                onChange={(event) => setDay(event.target.value)}
                data-testid="log-day"
              >
                {dayOptions(state.derived.weekAt, now).map((option) => (
                  <option key={option.value} value={String(option.value)}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn ghost" data-testid="log-add">
              Log time
            </button>
          </form>
          <Msg text={error} testid="log-error" />
        </>
      ) : (
        <p className="note-line" data-testid="no-log-control">
          You can log time on your main idea or your test idea.
        </p>
      )}
      {logs.length === 0 ? (
        <p className="note-line" data-testid="no-logs">
          No time logged yet.
        </p>
      ) : (
        <ul className="steps" style={{ marginTop: 12 }} data-testid="log-list">
          {logs.map((entry) => (
            <li key={entry.id} data-testid="log-row">
              <span data-testid="log-row-day">{dayLabel(entry.at, now)}</span>
              <span className="tm" data-testid="log-row-minutes">
                {plural(entry.minutes, 'minute')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function IdeaDetail({ store, id, onBack, makeMain, run }) {
  const { state, actions } = store;
  const idea = state.ideas.find((item) => item.id === id);
  if (!idea) return null;
  const score = state.derived.scores[idea.id];

  return (
    <Page
      name="detail"
      title={idea.title}
      badge={<StatusChip status={idea.status} />}
      aside={
        <button type="button" className="btn sm ghost" onClick={onBack} data-testid="detail-back">
          Back
        </button>
      }
    >
      <div className="stack" style={{ marginTop: 20 }}>
        <DetailCard idea={idea} actions={actions} run={run} makeMain={makeMain} />
        <ScoresCard idea={idea} criteria={state.criteria} score={score} actions={actions} run={run} />
        <StepsCard idea={idea} actions={actions} run={run} />
        <TimeCard idea={idea} state={state} actions={actions} />
      </div>
    </Page>
  );
}
