import SheetShell from './SheetShell.jsx';
import { THEMES, updateDesign, useDesign } from '../state/design.js';

const IDS = { overlay: 'design-sheet-overlay', sheet: 'design-sheet', close: 'design-sheet-close' };
const SWITCHES = [
  ['halo', 'Soft halo'],
  ['light', 'Cursor light'],
  ['reveal', 'Image reveal'],
];

function themeLabel(theme) {
  return theme[0].toUpperCase() + theme.slice(1);
}

export default function DesignSheet({ opener, onClose }) {
  const { design, saveFailed } = useDesign();

  return (
    <SheetShell ids={IDS} label="Design custom" opener={opener} fallback='[data-testid="design-open"]' onClose={onClose}>
      <div className="themes" role="radiogroup" aria-label="Colour theme">
        {THEMES.map((theme) => (
          <label key={theme} data-testid={`theme-${theme}`}>
            <input type="radio" name="theme" value={theme} checked={design.theme === theme} onChange={() => updateDesign({ theme })} />
            <i className={`sw ${theme}`} aria-hidden="true" />
            {themeLabel(theme)}
          </label>
        ))}
      </div>
      <div role="group" aria-label="Effects" className="effects">
        {SWITCHES.map(([name, label]) => (
          <div className="switch" key={name}>
            <b id={`switch-${name}`}>{label}</b>
            <button
              type="button"
              className="tgl"
              role="switch"
              aria-checked={design[name]}
              aria-labelledby={`switch-${name}`}
              onClick={() => updateDesign({ [name]: !design[name] })}
              data-testid={`switch-${name}`}
            />
          </div>
        ))}
      </div>
      <p className="save-note" role="status" data-testid="design-save-note">
        {saveFailed ? 'Your choices work now but this browser cannot save them.' : ''}
      </p>
    </SheetShell>
  );
}
