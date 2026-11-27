import { useEffect, useRef } from 'react';
import { plural } from './format.js';

export default function ChangeDialog({ store, id, opener, onConfirm, onCancel }) {
  const { state } = store;
  const { derived, ideas } = state;
  const main = derived.main;
  const target = ideas.find((idea) => idea.id === id);
  const dialogRef = useRef(null);
  const confirmRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    confirmRef.current.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...dialog.querySelectorAll('button:not([disabled])')];
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (event) => {
      if (!dialog.contains(event.target)) confirmRef.current.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      const back = opener && opener.isConnected ? opener : document.getElementById('screen-title');
      if (back) back.focus({ preventScroll: true });
    };
  }, []);

  const total = main.steps.length;
  const done = main.steps.filter((step) => step.done).length;

  return (
    <div className="overlay" onMouseDown={(event) => event.preventDefault()} data-testid="dialog-overlay">
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        data-testid="change-dialog"
      >
        <h2 id="dialog-title">Change your main idea?</h2>
        <p>{`You work on "${main.title}" now. It moves to Parked.`}</p>
        <dl className="facts">
          <dt>Steps</dt>
          <dd data-testid="dialog-steps">{total === 0 ? 'No steps yet' : `${done} of ${total} steps done`}</dd>
          <dt>Time logged</dt>
          <dd data-testid="dialog-minutes">{plural(derived.loggedMinutes[main.id] ?? 0, 'minute')}</dd>
          <dt>Distraction delay</dt>
          <dd data-testid="dialog-delay">
            {derived.delay === null ? 'No projection yet' : plural(derived.delay, 'day')}
          </dd>
        </dl>
        <p className="note-line" data-testid="dialog-delay-note">
          Days your finish moved because time went to other ideas.
        </p>
        {target.status === 'test' && <p style={{ marginBottom: 16 }}>Your test slot will be empty.</p>}
        <div className="row">
          <button ref={confirmRef} type="button" className="btn" onClick={onConfirm} data-testid="dialog-confirm">
            Confirm change
          </button>
          <button type="button" className="btn ghost" onClick={onCancel} data-testid="dialog-cancel">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
