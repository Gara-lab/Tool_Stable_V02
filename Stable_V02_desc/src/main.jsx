import { createRoot } from 'react-dom/client';
import App from './screens/App.jsx';
import { initDesign } from './state/design.js';
import './styles.css';

initDesign();

createRoot(document.getElementById('root')).render(<App />);
