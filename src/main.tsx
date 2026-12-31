import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installSpeechSynthesisUnlock } from './lib/crossPlatformTts';

// Prime Web Speech API on the user's first interaction across the whole PWA.
installSpeechSynthesisUnlock();

// Register the PWA service worker only in production.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch((error) => {
      console.warn('Knowva offline shell could not be registered:', error);
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
