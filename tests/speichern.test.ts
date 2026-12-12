// Runde 3, Phase 6.1 (Spieltest 0.10.0): sofort speichern, schnelle Offline-Nachrechnung in Stücken.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { content } from '../src/data';
import { runBot } from '../src/engine/bot';
import { Game } from '../src/engine/game';
import { applyOffline, applyOfflineExact, loadGame, saveGame, SAVE_KEY, startOffline, type StorageLike } from '../src/engine/save';
import { deserialize, serialize } from '../src/engine/state';
import type { Id } from '../src/engine/types';

function memStore(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}

/** Ein sichtbarer Knoten mit Bauzeit; die fehlenden Kosten werden gutgeschrieben, damit er kaufbar ist. */
function buildable(g: Game): Id {
  for (const n of g.content.nodes) {
    let info = g.buyInfo(n.id);
    if (info.block?.kind !== 'res' || g.buildTime(n.id, info.nextLevel) <= 0) continue;
    for (const [r, v] of Object.entries(info.cost)) g.state.res[r] = v;
    info = g.buyInfo(n.id);
    if (info.ok) return n.id;
  }
  throw new Error('kein baubarer Knoten');
}

describe('Phase 6.1: Gebautes geht nach dem Neuladen nicht verloren', () => {
  it('Bauauftrag → speichern → laden: Auftrag und bezahlte Kosten bleiben, offline wird er fertig', () => {
    const ls = memStore();
    const g = new Game(content);
    const id = buildable(g);
    const before = g.node(id).level;
    expect(g.buy(id)).toBe(true);
    expect(g.buildOrder(id)).toBeTruthy();
    saveGame(g, ls, 1_000_000);
    const g2 = loadGame(content, ls)!;
    expect(g2.buildOrder(id)?.level).toBe(before + 1);
    expect(g2.state.build.queue).toEqual(g.state.build.queue);
    const sum = applyOffline(g2, 1_000_000 + 3600e3)!;
    expect(g2.node(id).level).toBe(before + 1);
    expect(sum.built?.map((b) => b.id)).toContain(id);
  });

  describe('Oberfläche (Store): jede Handlung speichert sofort', () => {
    const ls = memStore();
    const listeners: Record<string, Array<() => void>> = {};
    const target = () => ({ addEventListener: (t: string, fn: () => void) => void (listeners[t] ??= []).push(fn) });
    let store: typeof import('../src/ui/store').store;

    beforeAll(async () => {
      vi.useFakeTimers();
      vi.stubGlobal('localStorage', ls);
      vi.stubGlobal('window', target());
      vi.stubGlobal('document', { ...target(), visibilityState: 'visible', documentElement: { dataset: {} } });
      store = (await import('../src/ui/store')).store;
      store.start();
    });
    afterAll(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    it('nachgestellt: Kauf per Antippen, Seite sofort neu laden (ohne pagehide) → der Bau ist noch da', () => {
      store.reset();
      const g = store.game;
      const id = buildable(g);
      // So kauft die Oberfläche: Handler ändert den Stand, das Antippen löst das Speichern aus
      for (const fn of listeners.click ?? []) fn();
      g.buy(id);
      vi.advanceTimersByTime(0);
      const loaded = loadGame(content, ls)!;
      expect(loaded.buildOrder(id)).toBeTruthy();
      expect(loaded.state.build.queue.length).toBe(g.state.build.queue.length);
    });

    it('auch Auswahl-Änderungen (change) und Einfrieren (freeze) speichern', () => {
      const g = store.game;
      g.state.flags.test61 = '1';
      for (const fn of listeners.change ?? []) fn();
      vi.advanceTimersByTime(0);
      expect(loadGame(content, ls)!.state.flags.test61).toBe('1');
      g.state.flags.test61 = '2';
      for (const fn of listeners.freeze ?? []) fn();
      expect(loadGame(content, ls)!.state.flags.test61).toBe('2');
    });

    it('fertige Bauten werden sofort gespeichert, nicht erst nach 10 s', () => {
      const g = store.game;
      const o = g.state.build.queue[0];
      expect(o).toBeTruthy();
      g.finishBuilds();
      (store as any).handleEvents();
      vi.advanceTimersByTime(0);
      expect(loadGame(content, ls)!.node(o.id).level).toBe(o.level);
    });

    it('während der Nachrechnung wird nicht gespeichert (sonst würde doppelt nachgerechnet)', () => {
      const g = store.game;
      saveGame(g, ls, Date.now() - 4 * 3600e3);
      const savedText = ls.getItem(SAVE_KEY);
      g.state.savedAt = Date.now() - 4 * 3600e3;
      (store as any).beginOffline(false);
      expect(store.loading).toBeTruthy();
      // weder direkt noch beim Verlassen der Seite (die Stücke laufen über Zeitgeber, die hier noch nicht laufen)
      store.save();
      for (const fn of [...(listeners.pagehide ?? []), ...(listeners.freeze ?? [])]) fn();
      expect(ls.getItem(SAVE_KEY)).toBe(savedText);
      // Stücke weiterlaufen lassen, bis fertig – dann wird gespeichert
      for (let i = 0; i < 10000 && store.loading; i++) vi.advanceTimersByTime(20);
      expect(store.loading).toBeNull();
      expect(ls.getItem(SAVE_KEY)).not.toBe(savedText);
      expect(loadGame(content, ls)!.state.savedAt).toBeGreaterThan(Date.now() - 60e3);
    });
  });
});

describe('Phase 6.1: schnelle Offline-Nachrechnung', () => {
  let text = '';
  beforeAll(() => {
    const r = runBot(content, { seconds: 2 * 3600 });
    text = serialize(r.game!.state);
  }, 120_000);

  const fresh = () => new Game(content, deserialize(text, content));
  const g0 = new Game(content);

  // Je Rohstoff ≤ 5 % von Bestand bzw. Lager. Ausnahme 8 h: Zwischengüter, die eine Rezept-Automatik nach Bedarf
  // herstellt (Fasern beim Werkzeugmacher), pendeln mit der Schrittweite – dort ≤ 25 %, die Summe aller Güter bleibt genau.
  it.each([0.25, 1, 3, 8])('%s h: gleiches Ergebnis wie die alte Rechnung', (h) => {
    const a = fresh();
    const b = fresh();
    const sa = applyOfflineExact(a, a.state.savedAt + h * 3600e3)!;
    const sb = applyOffline(b, b.state.savedAt + h * 3600e3)!;
    expect(sb.counted).toBe(sa.counted);
    expect(sb.simulated).toBeCloseTo(sa.simulated, 6);
    expect(b.state.time).toBeCloseTo(a.state.time, 3);
    let sumA = 0;
    let sumD = 0;
    for (const r of content.resources) {
      const x = a.res(r.id).toNumber();
      const y = b.res(r.id).toNumber();
      sumA += Math.abs(x);
      sumD += Math.abs(x - y);
      const scale = Math.max(20, Math.abs(x), a.cap(r.id)?.toNumber() ?? 0);
      const auto = content.nodes.some((n) => g0.recipesOf(n).length > 1 && n.effects.some((e) => e.type === 'convert' && e.output[r.id] !== undefined));
      expect(Math.abs(x - y) / scale, `${r.id}: alt ${x}, neu ${y}`).toBeLessThanOrEqual(h > 2 && auto ? 0.25 : 0.05);
    }
    expect(sumD / sumA).toBeLessThanOrEqual(0.01);
    for (const n of content.nodes) expect(b.node(n.id).level, n.id).toBe(a.node(n.id).level);
    expect(b.state.build.queue.length).toBe(a.state.build.queue.length);
  }, 60_000);

  it('8 h brauchen höchstens ~1500 Takte (früher 5760) – in Stücken, mit Fortschritt', () => {
    const g = fresh();
    let ticks = 0;
    const orig = g.tick.bind(g);
    g.tick = (dt: number) => {
      ticks++;
      orig(dt);
    };
    const run = startOffline(g, g.state.savedAt + 8 * 3600e3)!;
    let chunks = 0;
    let last = 0;
    while (!run.run(5)) {
      chunks++;
      expect(run.progress).toBeGreaterThanOrEqual(last);
      last = run.progress;
    }
    expect(run.progress).toBe(1);
    expect(chunks).toBeGreaterThan(0);
    // 2 h in 10-s-Schritten (720) + 6 h in 30-s-Schritten (720); Bauten können einzelne Schritte kürzen
    expect(ticks).toBeLessThanOrEqual(1500);
    expect(run.finish()!.counted).toBe(8 * 3600);
    // Normale Takte prüfen danach wieder jeden Takt die Entdeckungen
    expect(g.discoverEvery).toBe(0);
    expect(g.refreshEvery).toBe(0);
    expect(g.prodScale).toBe(1);
  }, 60_000);

  it('kein Schritt über das Ende eines Baus: der nächste Auftrag beginnt pünktlich', () => {
    const g = new Game(content);
    const id = buildable(g);
    g.buy(id);
    const left = g.nextBuildIn();
    expect(left).toBeGreaterThan(0);
    expect(left).toBeLessThan(Infinity);
    const run = startOffline(g, g.state.savedAt + 3600e3)!;
    let fin = -1;
    while (!run.complete) {
      run.run(0);
      if (fin < 0 && !g.buildOrder(id)) fin = run.done;
    }
    expect(fin).toBeGreaterThan(0);
    expect(Math.abs(fin - left)).toBeLessThan(1.01);
  });
});
