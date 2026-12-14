import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { exportText, importText, loadSave, oldSaveText, OLD_SAVE_KEY, saveGame, SAVE_KEY, type StorageLike } from '../src/engine/save';
import { deserialize, OldSaveError, SAVE_CUT_VERSION, SAVE_VERSION, serialize } from '../src/engine/state';

function memStore(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}

/** Ein Stand aus Runde 2 (Version 12, 9 Zeitalter). */
let cached = '';
function v12(): string {
  if (cached) return cached;
  const g = new Game(content);
  g.state.age = 3;
  g.state.nodes.forester = { tier: 1, level: 4 };
  const raw = JSON.parse(serialize(g.state));
  raw.version = 12;
  cached = JSON.stringify(raw);
  return cached;
}

describe('Spielstand-Schnitt (Runde 3, Phase 1)', () => {
  // Runde 3, Phase 2: v14 (Nahrung in Sorten, Wald als Knoten) – Schnitt bleibt bei 13, v13 wird migriert
  // Runde 3, Phase 2.8: zweiter Schnitt bei v18 (Stufen als eigene Knoten, neue Kennungen – einmaliger Neustart)
  // Runde 3, Phase 2.9: v19 (Lagerung) wird von v18 migriert
  // Runde 3, Phase 3: v20 (Berufe und Berufslinien) wird von v19 migriert
  // Runde 3, Phase 3.6: v21 (Bauschlange) wird von v20 migriert
  it('Schnitt bei Version 18, ab der wieder migriert wird (aktuell v23)', () => {
    expect(SAVE_VERSION).toBe(31); // 0.13.0: v31 (Aufklärungsstufen, Held: Ausdauer, Schmuck, Edelsteine)
    expect(SAVE_CUT_VERSION).toBe(18);
    const g = new Game(content);
    expect(deserialize(serialize(g.state), content).version).toBe(31);
  });

  it('ein Stand von 0.8.6 (v17) wird sauber abgelehnt, nichts stürzt ab, der Rohtext bleibt zum Sichern', () => {
    const g = new Game(content);
    g.setStage('woodstore', 1, 5);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 17;
    const text = JSON.stringify(raw);
    expect(() => deserialize(text, content)).toThrow(OldSaveError);
    const store = memStore();
    store.setItem(SAVE_KEY, text);
    const r = loadSave(content, store);
    expect(r.game).toBeNull();
    expect(r.old).toBe(text);
    expect(store.getItem(OLD_SAVE_KEY)).toBe(text);
    expect(oldSaveText(text).startsWith('ZDB1:')).toBe(true);
  });

  it('ein alter Stand (v12) wird sauber abgelehnt, nichts stürzt ab', () => {
    expect(() => deserialize(v12(), content)).toThrow(OldSaveError);
    const store = memStore();
    store.setItem(SAVE_KEY, v12());
    const r = loadSave(content, store);
    expect(r.game).toBeNull();
    expect(r.old).toBe(v12());
    // Der alte Stand wandert beiseite, das neue Spiel überschreibt ihn nicht
    expect(store.getItem(SAVE_KEY)).toBeNull();
    expect(store.getItem(OLD_SAVE_KEY)).toBe(v12());
    const g = new Game(content);
    saveGame(g, store);
    expect(store.getItem(OLD_SAVE_KEY)).toBe(v12());
    // Beim nächsten Start: neues Spiel lädt, der alte Stand ist weiter zum Sichern da
    const r2 = loadSave(content, store);
    expect(r2.game).not.toBeNull();
    expect(r2.old).toBe(v12());
  });

  it('der alte Stand lässt sich unverändert als Datei sichern', () => {
    const text = oldSaveText(v12());
    expect(text.startsWith('ZDB1:')).toBe(true);
    const json = new TextDecoder().decode(Uint8Array.from(atob(text.slice(5)), (c) => c.charCodeAt(0)));
    expect(json).toBe(v12());
    // Wieder einlesen geht nicht (alter Stand), aber mit klarer Fehlerart
    expect(() => importText(content, text)).toThrow(OldSaveError);
  });

  it('ein neuer Stand übersteht Export und Import', () => {
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 2 };
    const g2 = importText(content, exportText(g));
    expect(g2.node('forester').level).toBe(2);
  });
});
