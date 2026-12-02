import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { store } from './ui/store';

store.start();
if (import.meta.env.DEV) (window as any).__store = store;
render(<App />, document.getElementById('app')!);
