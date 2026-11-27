import lens1 from '../assets/lens-1.svg';
import lens2 from '../assets/lens-2.svg';
import lens3 from '../assets/lens-3.svg';
import lens4 from '../assets/lens-4.svg';
import { LEVEL_LABEL, weekday } from './format.js';

const IMAGES = { none: lens1, low: lens2, mid: lens3, high: lens4 };
const LEVELS = ['none', 'low', 'mid', 'high'];

export default function Lens({ level, share, note }) {
  const label = LEVEL_LABEL[level];
  return (
    <>
      <div role="img" aria-label={`${label}. ${note}`}>
        <div className={`lr ${level}`} data-testid="focus-visual" data-level={level}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className="trk" cx="50" cy="50" r="47" />
            <circle
              className="bar"
              cx="50"
              cy="50"
              r="47"
              pathLength="100"
              style={{ strokeDasharray: `${share} 100`, opacity: share > 0 ? 1 : 0 }}
            />
          </svg>
          {LEVELS.map((name) => (
            <img
              key={name}
              src={IMAGES[name]}
              alt=""
              width="256"
              height="256"
              className={name === level ? 'on' : ''}
            />
          ))}
        </div>
      </div>
      <p className="vlabel" data-testid="focus-label">
        {label}
      </p>
    </>
  );
}

export function Glimpse() {
  return (
    <div className="glimpse">
      <img src={lens4} alt="" width="84" height="84" />
    </div>
  );
}

export function StepIcons({ steps, next }) {
  return (
    <span className="pathin" data-testid="step-icons">
      {steps.map((step, index) => {
        const icon = (
          <img
            src={step.done ? lens4 : lens1}
            alt=""
            width="26"
            height="26"
            className={step.done ? '' : 'off'}
          />
        );
        return index === next ? (
          <span key={step.id} className="cur">
            {icon}
          </span>
        ) : (
          <span key={step.id} className="d1">
            {icon}
          </span>
        );
      })}
    </span>
  );
}

const ALT = { none: 'no minutes', low: 'low main share', mid: 'medium main share', high: 'high main share' };

export function DayIcons({ days, labelled }) {
  return (
    <div className={`tiny ${labelled ? 'days' : ''}`} data-testid="day-icons">
      {days.map((day) => {
        const shown = day.active || day.level !== 'none';
        const icon = (
          <img
            src={IMAGES[day.level]}
            alt={`${weekday(day.date)}, ${ALT[day.level]}`}
            width="26"
            height="26"
            className={shown ? '' : 'off'}
          />
        );
        return labelled ? (
          <span key={day.date} data-testid="day-cell">
            <span aria-hidden="true">{weekday(day.date)}</span>
            {icon}
          </span>
        ) : (
          <span key={day.date} className="d1">
            {icon}
          </span>
        );
      })}
    </div>
  );
}
