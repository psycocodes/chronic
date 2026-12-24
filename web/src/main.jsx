import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import './reference.css';
import './room-art.css';
import './site.css';
import App from './App.jsx';
import { CrtBend, CrtGlass } from './crt.jsx';
import { Trail } from './trail.jsx';
import { Boil } from './ui.jsx';
import { scrub } from './lib/analytics.js';

createRoot(document.getElementById('root')).render(<StrictMode><App /><CrtBend /><CrtGlass /><Trail /><Boil /><Analytics beforeSend={scrub} /></StrictMode>);
