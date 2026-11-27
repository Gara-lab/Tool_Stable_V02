import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), select:not([disabled]), input:not([disabled])';

export default function SheetShell({ ids, label, title, titleId, opener, fallback, lockMouse, onClose, children }) {
  const sheetRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    closeRef.current.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...sheet.querySelectorAll(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!sheet.contains(active)) {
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
      if (!sheet.contains(event.target)) closeRef.current.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      const back = opener && opener.isConnected ? opener : document.querySelector(fallback) || document.getElementById('screen-title');
      if (back) back.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      className="cover"
      onMouseDown={(event) => (lockMouse || event.target === event.currentTarget) && event.preventDefault()}
      data-testid={ids.overlay}
    >
      <section
        ref={sheetRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title ? undefined : label}
        aria-labelledby={title ? titleId : undefined}
        data-testid={ids.sheet}
      >
        <div className="sheet-head">
          {title && <h2 id={titleId}>{title}</h2>}
          <button ref={closeRef} type="button" className="chipbtn" onClick={onClose} data-testid={ids.close}>
            Close
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
