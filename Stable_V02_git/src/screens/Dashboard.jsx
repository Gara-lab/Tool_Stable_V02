import { useEffect, useRef, useState } from 'react';
import lens4 from '../assets/lens-4.svg';
import DetailsPanel from './DetailsPanel.jsx';
import Lens, { StepIcons } from './Lens.jsx';
import { Nudge, Tick, TimerMessage } from './Parts.jsx';
import { clockText, finishText, plural } from './format.js';

const HOUR = 3600000;
const DATA_NOTE = 'Your data stays in this tab. A reload clears it.';

function stepsText(done, total) {
  return total === 0 ? 'Your main idea has no steps yet.' : `Your main idea has ${done} of ${total} steps done.`;
}

function messageFor(split, target, done, total) {
  const tail = stepsText(done, total);
  if (split.total === 0) return total === 0 ? tail : `No time logged in the last 7 days. ${tail}`;
  const cap = 100 - Math.round(target * 100);
  if (split.test * 100 > split.total * cap) {
    return `You spent ${Math.round((100 * split.test) / split.total)}% of the last 7 days on your test idea. ${tail}`;
  }
  return `${Math.round((100 * split.main) / split.total)}% of the last 7 days went to your main idea. ${tail}`;
}

function Empty({ go }) {
  return (
    <div className="screen" data-testid="screen-dash">
      <div className="stage">
        <h1 className="kicker screen-title" id="screen-title" tabIndex={-1} data-testid="screen-title">
          Welcome
        </h1>
        <Lens level="none" share={0} note="No ideas yet." />
      </div>
      <section className="sheet">
        <div className="empty" data-testid="empty-state">
          No ideas yet. Open the Inbox and write down your first idea.
          <div>
            <button type="button" className="btn" onClick={() => go('inbox')} data-testid="go-inbox">
              Go to Inbox
            </button>
          </div>
        </div>
        <p className="note-line" data-testid="data-note">
          {DATA_NOTE}
        </p>
      </section>
    </div>
  );
}

function TimerLine({ timer, timerIdea, now }) {
  return (
    <p className="msgline" data-testid="timer-line">
      <span className="timer" data-testid="timer-clock">
        {clockText(Math.min(now - timer.startedAt, 8 * HOUR))}
      </span>{' '}
      timer running{timerIdea ? ` on ${timerIdea.title}` : ''}
    </p>
  );
}

function Pick({ derived, ideas, openIdea, makeMain, timer, timerIdea, now, onTimer, timerMessage }) {
  const rec = derived.recommended;
  return (
    <div className="screen" data-testid="screen-dash">
      <div className="stage">
        <p className="kicker">Main idea</p>
        <h1 className="t screen-title" id="screen-title" tabIndex={-1} data-testid="screen-title">
          None yet
        </h1>
        <Lens level="none" share={0} note="Pick a main idea." />
      </div>
      <section className="sheet">
        {rec && (
          <div className="rec" data-testid="recommended">
            <p className="kicker">Recommended main idea</p>
            <p className="big" data-testid="recommended-title">
              {rec.title}
            </p>
            <p className="mute">Score {derived.scores[rec.id]} of 100</p>
            <button type="button" className="btn" onClick={(event) => makeMain(rec.id, event)} data-testid="act-main">
              Make main
            </button>
          </div>
        )}
        <p className="msgline" data-testid="dash-message">
          Pick a main idea.
        </p>
        <Nudge derived={derived} ideas={ideas} openIdea={openIdea} />
        {timer && (
          <>
            <TimerLine timer={timer} timerIdea={timerIdea} now={now} />
            <button type="button" className="btn sm warm" onClick={onTimer} data-testid="timer-toggle">
              Stop timer
            </button>
          </>
        )}
        <TimerMessage text={timerMessage} />
        {!rec && (
          <p className="note-line" data-testid="no-recommendation">
            Score an idea in the Inbox to get a recommendation.
          </p>
        )}
        <div className="srow">
          <div>
            <p className="kicker">Focus health</p>
            <p className="num" data-testid="health-value">
              {derived.healthNote}
            </p>
          </div>
        </div>
        <p className="note-line" data-testid="data-note">
          {DATA_NOTE}
        </p>
      </section>
    </div>
  );
}

function Strip({ derived, now }) {
  const minutes = derived.mainMinutes;
  const projection = derived.projection;
  let time = <span className="txt">No time yet</span>;
  if (minutes >= 60) {
    time = (
      <>
        {Math.floor(minutes / 60)}
        <small>h</small> {minutes % 60}
        <small>m</small>
      </>
    );
  } else if (minutes > 0) {
    time = (
      <>
        {minutes}
        <small> min</small>
      </>
    );
  }
  let finish = <span className="txt">Not enough data yet</span>;
  if (projection !== null) {
    finish = projection.finished ? <span className="txt">All steps done</span> : finishText(projection.date, now);
  }
  return (
    <div className="stats" data-testid="focus-strip">
      <div>
        <p className="kicker">Focus health</p>
        <p className="v" data-testid="strip-health">
          {derived.health !== null ? (
            <span data-testid="health-value">
              {derived.health} <small>of 100</small>
            </span>
          ) : (
            <span className="txt" data-testid="health-value">
              {derived.healthNote}
            </span>
          )}
        </p>
      </div>
      <div>
        <p className="kicker">Time spent</p>
        <p className="v" data-testid="strip-time">
          {time}
        </p>
        <p className="sub">last 7 days</p>
      </div>
      <div>
        <p className="kicker">Finish</p>
        <p className="v" data-testid="strip-finish">
          {finish}
        </p>
        {derived.delay >= 1 && (
          <p className="sub late" data-testid="strip-late">
            {`+${plural(derived.delay, 'day')} late`}
          </p>
        )}
      </div>
    </div>
  );
}

function StepCard({ main, next, nextIndex, cardRef, onCheck, openSteps, openIdea }) {
  const total = main.steps.length;
  const done = main.steps.filter((step) => step.done).length;
  const pathRef = useRef(null);
  useEffect(() => {
    const box = pathRef.current;
    const cur = box && box.querySelector('.cur');
    if (!box || !cur) return;
    const offset = cur.getBoundingClientRect().left - box.getBoundingClientRect().left + box.scrollLeft;
    box.scrollLeft = offset - (box.clientWidth - cur.offsetWidth) / 2;
  }, [nextIndex, total]);
  if (total === 0) {
    return (
      <div className="stepc fin" ref={cardRef} tabIndex={-1} role="group" aria-label="Steps" data-testid="step-card">
        <div className="info" data-testid="next-step">
          <p className="kicker">Steps</p>
          <span className="nm">No steps yet.</span>
          <button type="button" className="btn sm" onClick={() => openIdea(main.id)} data-testid="step-empty-add">
            Add a step
          </button>
        </div>
      </div>
    );
  }
  if (!next) {
    return (
      <div className="stepc fin" ref={cardRef} tabIndex={-1} role="group" aria-label="Steps" data-testid="step-card">
        <img src={lens4} alt="" width="40" height="40" />
        <div className="info" data-testid="next-step">
          <p className="kicker">Steps</p>
          <span className="nm">All steps are done.</span>
        </div>
      </div>
    );
  }
  return (
    <div className="stepc" ref={cardRef} tabIndex={-1} role="group" aria-label="Next step" data-testid="step-card">
      <button type="button" className="donebtn" aria-label={`Mark done: ${next.title}`} onClick={onCheck} data-testid="step-done">
        <Tick />
      </button>
      <div className="info" data-testid="next-step">
        <p className="kicker">Next step</p>
        <span className="nm" data-testid="step-title">
          {next.title}
        </span>
        <button
          type="button"
          className="path"
          ref={pathRef}
          aria-label={`All steps: ${done} of ${total} done. Open the list`}
          onClick={openSteps}
          data-testid="step-path"
        >
          <StepIcons steps={main.steps} next={nextIndex} />
        </button>
      </div>
    </div>
  );
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Dashboard({ store, go, openIdea, makeMain, run, openSteps }) {
  const { state, actions } = store;
  const { derived, timer, now, settings, ideas } = state;
  const [timerMessage, setTimerMessage] = useState('');
  const [openFor, setOpenFor] = useState(null);
  const cardRef = useRef(null);
  const panelRef = useRef(null);
  const focusCard = useRef(false);
  const main = derived.main;

  useEffect(() => {
    if (focusCard.current && cardRef.current) {
      focusCard.current = false;
      cardRef.current.focus({ preventScroll: true });
    }
  });

  if (ideas.length === 0) return <Empty go={go} />;

  const timerIdea = timer ? ideas.find((idea) => idea.id === timer.ideaId) : null;

  const toggleTimer = () => {
    try {
      if (timer) {
        const minutes = actions.stopTimer();
        setTimerMessage(minutes > 0 ? `Logged ${plural(minutes, 'minute')}.` : 'Under 30 seconds. Nothing was logged.');
      } else {
        actions.startTimer(main.id);
        setTimerMessage('');
      }
    } catch (error) {
      setTimerMessage(error.message);
    }
  };

  if (!main) {
    return (
      <Pick
        derived={derived}
        ideas={ideas}
        openIdea={openIdea}
        makeMain={makeMain}
        timer={timer}
        timerIdea={timerIdea}
        now={now}
        onTimer={toggleTimer}
        timerMessage={timerMessage}
      />
    );
  }

  const total = main.steps.length;
  const done = main.steps.filter((step) => step.done).length;
  const nextIndex = main.steps.findIndex((step) => !step.done);
  const next = nextIndex === -1 ? null : main.steps[nextIndex];
  const share = derived.mainRatio === null ? 0 : Math.round(100 * derived.mainRatio);
  const message = messageFor(derived.split, settings.mainShare, done, total);
  const open = openFor === main.id;

  const check = () => {
    focusCard.current = done === total - 1;
    run(() => actions.toggleStep(main.id, next.id));
  };

  const revealPanel = () => {
    panelRef.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  };

  const toggleDetails = () => {
    setOpenFor(open ? null : main.id);
    if (!open && calm()) requestAnimationFrame(revealPanel);
  };

  return (
    <div className="screen" data-testid="screen-dash">
      <div className="stage">
        <p className="kicker">Main idea</p>
        <h1 className="t screen-title" id="screen-title" tabIndex={-1} data-testid="screen-title">
          {main.title}
        </h1>
        <Lens level={derived.level} share={share} note={message} />
      </div>
      <section className={`sheet${timer ? ' tpad' : ''}`}>
        <button
          type="button"
          className={`btn fab ${timer ? 'warm stack' : ''}`}
          onClick={toggleTimer}
          aria-label={timer ? 'Stop timer' : undefined}
          data-testid="timer-toggle"
        >
          {timer ? (
            <>
              <span>Stop timer</span>
              <i aria-hidden="true" />
              <span className="timer" data-testid="timer-clock" aria-hidden="true">
                {clockText(Math.min(now - timer.startedAt, 8 * HOUR))}
              </span>
            </>
          ) : (
            'Start timer'
          )}
        </button>
        {timer && timerIdea && timerIdea.id !== main.id && (
          <p className="msgline" data-testid="timer-line">
            Timer running on {timerIdea.title}.
          </p>
        )}
        <StepCard
          main={main}
          next={next}
          nextIndex={nextIndex}
          cardRef={cardRef}
          onCheck={check}
          openSteps={openSteps}
          openIdea={openIdea}
        />
        <Strip derived={derived} now={now} />
        <button
          type="button"
          className="dtoggle"
          aria-expanded={open}
          aria-controls="details-panel"
          aria-label={open ? 'Hide details' : 'Show details'}
          onClick={toggleDetails}
          data-testid="details-toggle"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3.5 6l4.5 4.5L12.5 6" />
          </svg>
        </button>
        <div ref={panelRef}>
          <DetailsPanel open={open} message={message} derived={derived} onOpened={revealPanel} />
        </div>
        <Nudge derived={derived} ideas={ideas} openIdea={openIdea} />
        <TimerMessage text={timerMessage} />
        {derived.mainUnscored && (
          <p className="note-line" data-testid="no-score-hint">
            This idea has no score yet. Score it in Ideas.
          </p>
        )}
        <p className="note-line" data-testid="data-note">
          {DATA_NOTE}
        </p>
      </section>
    </div>
  );
}
