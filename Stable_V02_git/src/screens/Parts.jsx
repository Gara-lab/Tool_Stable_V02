import { Glimpse } from './Lens.jsx';
import { STATUS_LABEL, plural } from './format.js';

const ACTION_LABEL = {
  main: 'Make main',
  test: 'Make test',
  park: 'Park',
  done: 'Mark done',
  drop: 'Drop',
  restore: 'Restore',
  open: 'Open',
};

const ACTIONS = {
  row: {
    inbox: ['main', 'test'],
    parked: ['main', 'test'],
    test: ['main', 'park'],
    main: ['open'],
    done: ['restore'],
    dropped: ['restore'],
  },
  detail: {
    inbox: ['main', 'test', 'drop'],
    parked: ['main', 'test', 'drop'],
    test: ['main', 'park', 'done', 'drop'],
    main: ['park', 'done', 'drop'],
    done: ['restore'],
    dropped: ['restore'],
  },
};

const TARGET = { test: 'test', park: 'parked', done: 'done', drop: 'dropped', restore: 'parked' };

export function Page({ name, title, subtitle, badge, aside, children }) {
  return (
    <div className="screen" data-testid={`screen-${name}`}>
      <Glimpse />
      <section className="sheet tall">
        <div className="row between">
          <div>
            <h1 className="page screen-title" id="screen-title" tabIndex={-1} data-testid="screen-title">
              {title}
            </h1>
            {badge}
          </div>
          {aside}
        </div>
        {subtitle && <p className="sub">{subtitle}</p>}
        {children}
      </section>
    </div>
  );
}

export function StatusChip({ status }) {
  return (
    <span className={`chip ${status === 'main' ? 'is-main' : status}`} data-testid="idea-status">
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ScoreBadge({ score, word }) {
  const text = word ?? (score === null ? 'Not scored' : String(score));
  return (
    <div className={`score ${word || score === null ? 'none' : ''}`} data-testid="idea-score">
      {text}
    </div>
  );
}

export function Tick() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8.5l3.2 3.2L13 4.8" />
    </svg>
  );
}

export function TimerMessage({ text }) {
  if (!text) return null;
  return (
    <p className="msgline" role="status" data-testid="timer-message">
      {text}
    </p>
  );
}

export function Msg({ text, testid }) {
  if (!text) return null;
  return (
    <p className="msg" role="alert" data-testid={testid}>
      {text}
    </p>
  );
}

export function IdeaRow({ idea, badge, quiet, onOpen, children }) {
  return (
    <li className="item" data-testid="idea-row" data-idea-id={idea.id}>
      {badge}
      <div className="cell">
        <button type="button" className="rowtitle" onClick={() => onOpen(idea.id)} data-testid="idea-title">
          {idea.title}
        </button>
        <StatusChip status={idea.status} />
        {quiet && (
          <span className="chip quiet" data-testid="idea-quiet">
            {`Quiet for ${plural(quiet.days, 'day')}`}
          </span>
        )}
      </div>
      <div className="acts">{children}</div>
    </li>
  );
}

export function StatusButtons({ idea, mode, onMakeMain, onStatus, onOpen }) {
  const names = ACTIONS[mode][idea.status];
  return names.map((name) => {
    const click = (event) => {
      if (name === 'main') onMakeMain(idea.id, event);
      else if (name === 'open') onOpen(idea.id);
      else onStatus(idea.id, TARGET[name]);
    };
    return (
      <button
        key={name}
        type="button"
        className={`btn sm ${name === 'main' ? '' : 'ghost'}`}
        onClick={click}
        data-testid={`act-${name}`}
      >
        {ACTION_LABEL[name]}
      </button>
    );
  });
}

export function Nudge({ derived, ideas, openIdea }) {
  const first = derived.stalled[0];
  if (!first) return null;
  const idea = ideas.find((item) => item.id === first.id);
  const quiet = plural(first.days, 'day');
  return (
    <div className="nudge" role="note" aria-label="Quiet idea" data-testid="nudge">
      <p data-testid="nudge-text">
        {first.isMain ? `Your main idea has been quiet for ${quiet}.` : `${idea.title} ranks #${first.rank} and has been quiet for ${quiet}.`}
      </p>
      {!first.isMain && (
        <button type="button" className="btn sm" onClick={() => openIdea(first.id)} data-testid="nudge-open">
          Open idea
        </button>
      )}
    </div>
  );
}
