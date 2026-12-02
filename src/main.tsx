import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { store } from './ui/store';

store.start();
if (import.meta.env.DEV) (window as any).__store = store;
render(<App />, document.getElementById('app')!);

// Offline-Cache (nur im fertigen Build; im Entwicklungsmodus würde er alte Stände festhalten)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
