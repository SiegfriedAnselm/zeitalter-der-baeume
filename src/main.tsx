import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { store } from './ui/store';
import { cameFromMap, parseNodeLink } from './map3d/link';

store.start();
// Von der 3D-Karte: direkt ins Spiel und zum angetippten Knoten springen (Runde 3, Phase 1.5)
const fromMap = parseNodeLink(location.search);
if (fromMap) {
  history.replaceState(null, '', location.pathname);
  if (store.hasSave) {
    store.continueGame();
    store.mapSlot = fromMap.slot;
    store.jump({ kind: 'node', id: fromMap.node });
  }
} else if (cameFromMap(location.search)) {
  // Zurück-Pfeil der Karte: weiterspielen statt Startbildschirm
  history.replaceState(null, '', location.pathname);
  if (store.hasSave) store.continueGame();
}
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
