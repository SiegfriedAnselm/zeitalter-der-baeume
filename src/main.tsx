import { render } from 'preact';
import { content } from './data';
import { Game } from './engine/game';

const game = new Game(content);
render(<p>Zeitalter der Bäume – {game.content.nodes.length} Knoten geladen.</p>, document.getElementById('app')!);
