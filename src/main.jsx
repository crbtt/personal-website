import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import LabPlaceholder from './ui/LabPlaceholder.jsx';
import './styles/app.css';
import { startAnalytics } from './analytics.js';

// Phase 2 lives at /lab. Until it exists, show a placeholder there.
const isLab = /\/lab\/?$/.test(window.location.pathname);

createRoot(document.getElementById('root')).render(<StrictMode>{isLab ? <LabPlaceholder /> : <App />}</StrictMode>);

// anonymous visit counts (analytics.js): off until a GoatCounter code is set
startAnalytics();
