import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// PWA: la app instalada arranca como una aplicación nativa.
// En desarrollo se evita el service worker para no interferir con Vite/HMR.
if (import.meta.env.PROD && !import.meta.env.VITE_DESKTOP && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('No se pudo registrar el service worker:', error.message);
    });
  });
}
