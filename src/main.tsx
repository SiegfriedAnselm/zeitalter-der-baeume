import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { store } from './ui/store';

store.start();
if (import.meta.env.DEV) (window as any).__store = store;
render(<App />, document.getElementById('app')!);

// Offline-Cache (nur im fertigen Build; im Entwicklungsmodus würde er alte Stände festhalten)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        // Installierte Apps werden oft nur fortgesetzt, nie neu geladen: beim Zurückkehren nach Updates fragen.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch(() => {});
  });
  // Neue Version übernommen: neu laden, sobald die App im Hintergrund ist (der Spielstand ist dann schon gespeichert).
  const hadController = !!navigator.serviceWorker.controller;
  let updateReady = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return; // erster Besuch: nichts neu laden
    updateReady = true;
    if (document.visibilityState === 'hidden') location.reload();
  });
  document.addEventListener('visibilitychange', () => {
    if (updateReady && document.visibilityState === 'hidden') setTimeout(() => location.reload(), 300);
  });
}
