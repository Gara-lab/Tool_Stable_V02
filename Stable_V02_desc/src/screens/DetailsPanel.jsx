import lens3 from '../assets/lens-3.svg';
import lens4 from '../assets/lens-4.svg';
import { DayIcons } from './Lens.jsx';
import { finishText, plural } from './format.js';

const DAY = 86400000;
const MAX_CELLS = 70;
const FILL = { none: 0, low: 10, mid: 20, high: 30 };
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function noon(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 12).getTime();
}

function cellFor(at, ctx) {
  const number = new Date(at).getDate();
  const { first, today, plannedEnd, finish, days, delayed } = ctx;
  if (at < first) return { className: 'nodata', number };
  if (at <= today) {
    const level = days[Math.round((at - first) / DAY)].level;
    return { className: `hist${at === today ? ' now' : ''}`, style: { '--x': FILL[level] }, number };
  }
  if (at === finish && !delayed) return { className: 'plan end', icon: lens4 };
  if (at < plannedEnd || (at === plannedEnd && !delayed)) return { className: 'plan', number };
  if (at === plannedEnd) return { className: 'plan', icon: lens3, faded: true };
  if (at < finish) return { className: 'dly', number };
  if (at === finish) return { className: 'dly end', icon: lens4 };
  return { className: 'after', number };
}

function ProjectionCalendar({ days, projection, delay, shift }) {
  if (projection === null || projection.finished) return null;
  const first = noon(days[0].date);
  const today = noon(days[6].date);
  const finish = noon(projection.date);
  const delayed = delay >= 1;
  const plannedEnd = delayed ? shift(finish, -delay) : finish;
  const start = shift(first, -((new Date(first).getDay() + 6) % 7));
  const wanted = Math.round((finish - start) / DAY) + 1;
  const span = Math.min(wanted, MAX_CELLS);
  const cells = Array.from({ length: Math.ceil(span / 7) * 7 }, (_, index) =>
    cellFor(shift(start, index), { first, today, plannedEnd, finish, days, delayed }),
  );
  return (
    <>
    <div aria-hidden="true" data-testid="projection-calendar">
      <div className="cal">
        {LETTERS.map((letter, index) => (
          <div key={index} className="h">
            {letter}
          </div>
        ))}
        {cells.map((cell, index) => (
          <div key={index} className={`d ${cell.className}`} style={cell.style} data-testid="cal-day">
            {cell.icon ? <img src={cell.icon} alt="" style={cell.faded ? { opacity: 0.7 } : undefined} /> : cell.number}
          </div>
        ))}
      </div>
      <div className="leg">
        <span>
          <i className="k-main" />
          Main idea
        </span>
        <span>
          <i className="k-soft" />
          Distraction
        </span>
        <span>
          <i className="k-plan" />
          Planned
        </span>
        <span>
          <i className="k-dly" />
          Delay
        </span>
      </div>
    </div>
    {wanted > MAX_CELLS && (
      <p className="note-line" data-testid="calendar-cap-note">
        Finish is later than this calendar.
      </p>
    )}
    </>
  );
}

function Projection({ projection, delay }) {
  if (projection === null) {
    return (
      <p className="msgline" data-testid="projection">
        Not enough data yet. Mark 2 steps done to see a date.
      </p>
    );
  }
  if (projection.finished) {
    return (
      <p className="msgline" data-testid="projection">
        All steps done.
      </p>
    );
  }
  return (
    <div data-testid="projection">
      <p className="msgline">At your current pace, you will finish on {finishText(projection.date)}.</p>
      {delay >= 1 && (
        <p className="msgline" data-testid="delay-note">
          {`Last week's distraction added ${plural(delay, 'day')}.`}
        </p>
      )}
      <p className="note-line">Dates assume equal steps.</p>
    </div>
  );
}

export default function DetailsPanel({ open, message, derived, onOpened }) {
  const onEnd = (event) => {
    if (open && event.target === event.currentTarget && event.propertyName === 'grid-template-rows') onOpened();
  };
  return (
    <div className={`dp ${open ? 'open' : ''}`} id="details-panel" data-testid="details-panel" onTransitionEnd={onEnd}>
      <div className="dinner">
        <div className="dpanel">
          <p className="msgline" data-testid="dash-message">
            {message}
          </p>
          <Projection projection={derived.projection} delay={derived.delay} />
          <h3>Last 7 days</h3>
          <DayIcons days={derived.days} labelled />
          <ProjectionCalendar days={derived.days} projection={derived.projection} delay={derived.delay} shift={derived.shiftDays} />
        </div>
      </div>
    </div>
  );
}
