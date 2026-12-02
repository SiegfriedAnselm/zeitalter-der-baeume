import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { store } from './ui/store';

store.start();
render(<App />, document.getElementById('app')!);
