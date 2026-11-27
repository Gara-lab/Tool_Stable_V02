import { useEffect, useRef, useState } from 'react';
import { startDesignFx } from '../state/designFx.js';
import { useStore } from '../state/store.js';
import CompareSheet from './CompareSheet.jsx';
import ChangeDialog from './ChangeDialog.jsx';
import Dashboard from './Dashboard.jsx';
import DesignSheet from './DesignSheet.jsx';
import IdeaDetail from './IdeaDetail.jsx';
import Ideas from './Ideas.jsx';
import Inbox from './Inbox.jsx';
import Settings from './Settings.jsx';
import StepsSheet from './StepsSheet.jsx';

const NAV = [
  ['dash', 'Focus'],
  ['inbox', 'Inbox'],
  ['ideas', 'Ideas'],
  ['settings', 'Settings'],
];

function Header({ active, go, openDesign }) {
  return (
    <header className="hd">
      <div className="brand">
        Ideation
        <small>Your data stays in this tab</small>
      </div>
      <div className="hdr">
        <nav className="nav" aria-label="Main">
          {NAV.map(([name, label]) => (
            <button
              key={name}
              type="button"
              aria-current={name === active ? 'page' : undefined}
              onClick={() => go(name)}
              data-testid={`nav-${name}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <button type="button" className="design" aria-label="Design custom" title="Design custom" onClick={openDesign} data-testid="design-open">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4.1-8.1-9-8.1z" />
            <circle cx="7.5" cy="11" r="1" fill="currentColor" />
            <circle cx="10.5" cy="7" r="1" fill="currentColor" />
            <circle cx="15" cy="7.5" r="1" fill="currentColor" />
          </svg>
        </button>
      </div>
    </header>
  );
}

export default function App() {
  const store = useStore();
  const { state, actions } = store;
  const [view, setView] = useState({ name: 'dash' });
  const [dialog, setDialog] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [compare, setCompare] = useState(null);
  const [design, setDesign] = useState(null);
  const [notice, setNotice] = useState('');
  const first = useRef(true);
  const depth = useRef(0);
  const ownPops = useRef(0);
  const closing = useRef(false);
  const leave = useRef(0);
  const live = useRef({});
  const hasIdeas = state.ideas.length > 0;
  const mainId = state.derived.main?.id ?? null;

  const showDialog = dialog !== null && state.derived.main !== null && state.derived.main.id !== dialog.id && state.ideas.some((idea) => idea.id === dialog.id);
  const detailMissing = view.name === 'detail' && !state.ideas.some((idea) => idea.id === view.id);
  const showSheet = sheet !== null && state.derived.main !== null && state.derived.main.steps.length > 0;
  const showCompare = compare !== null && state.ideas.length >= 2;
  const showDesign = design !== null;
  live.current = { count: state.ideas.length, ideas: state.ideas, mainId, hasSteps: (state.derived.main?.steps.length ?? 0) > 0 };

  useEffect(() => {
    window.history.replaceState({ depth: 0, view: { name: 'dash' }, dialog: null, sheet: false }, '');
    const onPop = (event) => {
      const saved = event.state || { depth: 0, view: { name: 'dash' }, dialog: null, sheet: false };
      depth.current = saved.depth;
      closing.current = false;
      if (ownPops.current > 0) ownPops.current -= 1;
      else setNotice('');
      setView(saved.view);
      const { ideas, count, mainId: currentMain, hasSteps } = live.current;
      setSheet(saved.sheet && hasSteps ? { opener: null } : null);
      setCompare(saved.compare && count >= 2 ? { opener: null } : null);
      setDesign(saved.design ? { opener: null } : null);
      const valid = saved.dialog && saved.dialog !== currentMain && ideas.some((idea) => idea.id === saved.dialog);
      setDialog(valid ? { id: saved.dialog, opener: null } : null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => startDesignFx(), []);

  useEffect(() => {
    if (!hasIdeas) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasIdeas]);

  useEffect(() => {
    if (dialog !== null && !showDialog) setDialog(null);
  }, [dialog, showDialog]);

  useEffect(() => {
    if (sheet !== null && !showSheet) setSheet(null);
  }, [sheet, showSheet]);

  useEffect(() => {
    if (compare !== null && !showCompare) setCompare(null);
  }, [compare, showCompare]);

  useEffect(() => {
    if (detailMissing) {
      const name = view.from || 'ideas';
      setView({ name });
      window.history.replaceState({ depth: depth.current, view: { name }, dialog: null, sheet: false }, '');
    }
  }, [detailMissing]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const active = document.activeElement;
    if (!active || active === document.body || !active.isConnected) {
      const title = document.getElementById('screen-title');
      if (title) title.focus({ preventScroll: true });
    }
  }, [view]);

  const push = (nextView, nextDialog, nextSheet, nextCompare = false, nextDesign = false) => {
    depth.current += 1;
    window.history.pushState(
      { depth: depth.current, view: nextView, dialog: nextDialog ? nextDialog.id : null, sheet: nextSheet, compare: nextCompare, design: nextDesign },
      '',
    );
  };

  const go = (name) => {
    setNotice('');
    actions.clearTimerNotice();
    if (view.name === name) return;
    const next = { name };
    const leaving = document.querySelector('.sheet.tall');
    window.clearTimeout(leave.current);
    if (leaving && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      leaving.classList.add('leaving');
      leave.current = window.setTimeout(() => {
        setView(next);
        push(next, null, false);
      }, 90);
      return;
    }
    setView(next);
    push(next, null, false);
  };

  const back = (name) => {
    setNotice('');
    actions.clearTimerNotice();
    if (depth.current > 0) {
      window.history.back();
      return;
    }
    setView({ name });
    window.history.replaceState({ depth: 0, view: { name }, dialog: null, sheet: false }, '');
  };

  const openIdea = (id) => {
    if (view.name === 'detail' && view.id === id) return;
    setNotice('');
    actions.clearTimerNotice();
    const next = { name: 'detail', id, from: view.name === 'detail' ? view.from : view.name };
    setView(next);
    push(next, null, false);
  };

  const openSteps = (event) => {
    if (sheet) return;
    setSheet({ opener: event.currentTarget });
    push(view, null, true);
  };

  const openCompare = (event) => {
    if (compare) return;
    setCompare({ opener: event.currentTarget });
    push(view, null, false, true);
  };

  const openDesign = (event) => {
    if (design) return;
    setDesign({ opener: event.currentTarget });
    push(view, null, false, false, true);
  };

  const closeCompare = () => {
    if (depth.current > 0) {
      if (closing.current) return;
      closing.current = true;
      window.history.back();
    } else setCompare(null);
  };

  const closeSheet = () => {
    if (depth.current > 0) {
      if (closing.current) return;
      closing.current = true;
      window.history.back();
    } else setSheet(null);
  };

  const closeDesign = () => {
    if (depth.current > 0) {
      if (closing.current) return;
      closing.current = true;
      window.history.back();
    } else setDesign(null);
  };

  const run = (change) => {
    try {
      change();
      setNotice('');
    } catch (problem) {
      setNotice(problem.message);
    }
  };

  const makeMain = (id, event) => {
    const current = state.derived.main;
    if (current && current.id !== id) {
      setDialog({ id, opener: event.currentTarget });
      push(view, { id }, false);
    } else run(() => actions.confirmMain(id));
  };

  const closeDialog = () => {
    if (depth.current > 0) {
      if (closing.current) return;
      closing.current = true;
      window.history.back();
    } else setDialog(null);
  };

  const confirm = () => {
    const id = dialog.id;
    run(() => actions.confirmMain(id));
    if (depth.current > 0) ownPops.current += 1;
    closeDialog();
  };

  const active = view.name === 'detail' ? view.from : view.name;
  const props = { store, go, openIdea, makeMain, run, openSteps, openCompare };

  return (
    <>
      <div className="app" inert={showDialog || showSheet || showCompare || showDesign}>
        <Header active={active} go={go} openDesign={openDesign} />
        {notice && (
          <p className="notice" role="alert" data-testid="app-notice">
            {notice}
          </p>
        )}
        {state.timerNotice && (
          <p className="notice info" role="status" data-testid="timer-notice">
            {state.timerNotice}
          </p>
        )}
        {view.name === 'dash' && <Dashboard {...props} />}
        {view.name === 'inbox' && <Inbox {...props} />}
        {view.name === 'ideas' && <Ideas {...props} />}
        {view.name === 'settings' && <Settings {...props} />}
        {view.name === 'detail' && <IdeaDetail key={view.id} {...props} id={view.id} onBack={() => back(view.from)} />}
      </div>
      {showSheet && <StepsSheet store={store} opener={sheet.opener} onClose={closeSheet} run={run} />}
      {showCompare && <CompareSheet store={store} opener={compare.opener} onClose={closeCompare} />}
      {showDesign && <DesignSheet opener={design.opener} onClose={closeDesign} />}
      {showDialog && (
        <ChangeDialog
          store={store}
          id={dialog.id}
          opener={dialog.opener}
          onConfirm={confirm}
          onCancel={closeDialog}
        />
      )}
    </>
  );
}
