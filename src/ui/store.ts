import { useEffect, useReducer } from 'preact/hooks';
import { content } from '../data';
import { Game } from '../engine/game';
import { D, fmt, setNumberFormat, type NumberFormat } from '../engine/num';
import { exportText, loadSave, oldSaveText, OLD_SAVE_KEY, saveGame, SAVE_KEY, startOffline, type OfflineRun, type OfflineSummary } from '../engine/save';
import { appVersion } from '../data/changelog';
import type { GameEvent, Id } from '../engine/types';
import { jobName, promotionsFor, rankName } from '../engine/residents';
import { isDaytime } from './daylight';

export type Route = { level: 1 } | { level: 2; realm: Id } | { level: 3; realm: Id; cat: Id };

export interface Settings {
  /** Runde 3, Phase 7: 'time' = nach Tageszeit (hell zwischen Sonnenauf- und -untergang, Standard für neue Spieler). */
  theme: 'time' | 'auto' | 'light' | 'dark';
  numberFormat: NumberFormat;
  dev: boolean;
  speed: number;
  /** Zuletzt auf dem Startbildschirm gesehene Version (für „Neu“). */
  seenVersion?: string;
  /** Runde 3, Phase 4: Produktionslinien im Baum zeigen (Standard an). */
  lines?: boolean;
  /** Runde 3, Phase 6.3: Tipp „Mitte = zurück, Übersicht unten“ schon gesehen. */
  centerTip?: boolean;
  /** Neu gebaute Gebäude auf der 3D-Karte zeigen (Probe, Standard aus); die Karte liest das selbst (`wantsNewBuildings`). */
  newBuildings?: boolean;
}

export interface Toast {
  id: number;
  text: string;
  sub?: string;
  color?: string;
  go?: Route;
  open?: Selection;
  /** Antippen öffnet den Wellen-Reiter (Karte). */
  waves?: boolean;
  until: number;
}

export type Selection =
  | { kind: 'node'; id: Id }
  | { kind: 'res'; id: Id }
  | { kind: 'village' }
  | { kind: 'cat'; id: Id }
  | { kind: 'settings' }
  | { kind: 'enemies' }
  | { kind: 'resident'; id: number }
  | { kind: 'residents'; filter?: 'promote' | 'idle' }
  | { kind: 'prof'; id: Id }
  | { kind: 'offline'; summary: OfflineSummary }
  /** Runde 3, Phase 3.6: Bauschlange */
  | { kind: 'build' }
  /** Spielerwunsch 0.11.0: Gebäude-Übersicht (laufen/stehen) */
  | { kind: 'buildings'; filter?: 'stop' }
  | null;

const SETTINGS_KEY = 'zeitalter-der-baeume/settings';
const ls: Storage | null = typeof localStorage !== 'undefined' ? localStorage : null;

function loadSettings(): Settings {
  const def: Settings = { theme: 'time', numberFormat: 'short', dev: false, speed: 1 };
  try {
    return { ...def, ...JSON.parse(ls?.getItem(SETTINGS_KEY) ?? '{}') };
  } catch {
    return def;
  }
}

/** Runde 3, Phase 6.1: laufende Offline-Nachrechnung (Ladebildschirm). */
export interface Loading {
  run: OfflineRun;
  /** Anteil fertig (0–1), für den Balken. */
  progress: number;
  /** Beim Weiterspielen vom Startbildschirm (sonst Rückkehr aus dem Hintergrund). */
  fromTitle: boolean;
}

/** Ereignisse, nach denen sofort gespeichert wird (sonst gingen sie bei einem Absturz bis zu 10 s verloren). */
const SAVE_ON: ReadonlySet<GameEvent['type']> = new Set(['built', 'research', 'age', 'prestige', 'waveEnd', 'promotion', 'resident', 'eureka', 'rank', 'unitPromoted']);

class Store {
  game: Game;
  /** Runde 3, Phase 6.1: Offline-Nachrechnung läuft (Ladebildschirm); solange steht das Spiel und es wird nicht gespeichert. */
  loading: Loading | null = null;
  /** Startbildschirm oder Spiel. Auf dem Startbildschirm steht die Zeit still. */
  /** Rohtext eines alten Spielstands (vor 0.7.0), der nicht mehr geladen werden kann – bis „Neu beginnen“. */
  oldSave: string | null = null;
  screen: 'title' | 'game' = 'title';
  /** Gibt es einen gespeicherten Spielstand? */
  hasSave = false;
  /** Version, die beim letzten Öffnen des Startbildschirms galt (vor dem Aktualisieren). */
  lastSeenVersion: string | undefined;
  route: Route = { level: 1 };
  /** Richtung der letzten Navigation, für die Animation. */
  navDir: 'in' | 'out' = 'in';
  sel: Selection = null;
  toasts: Toast[] = [];
  /** Großes Banner (Zeitalter-Aufstieg, Prestige), verschwindet von selbst. */
  banner: { title: string; sub: string; color: string; id: number } | null = null;
  settings: Settings = loadSettings();
  /** Zuletzt erschienene Knoten (für Ankunfts-Animation). */
  fresh = new Map<Id, number>();
  /** Zuletzt gelevelte Knoten (für Aufblitzen). */
  pulse = new Map<Id, number>();
  /** Platz auf der 3D-Karte, von dem man zum Knoten gesprungen ist (für den Rückweg). */
  mapSlot: string | null = null;
  private listeners = new Set<() => void>();
  private last = 0;
  private sinceSave = 0;
  private toastId = 0;
  private saveQueued = false;

  constructor() {
    const { game: loaded, old } = ls ? loadSave(content, ls) : { game: null, old: null };
    this.game = loaded ?? new Game(content);
    this.hasSave = !!loaded;
    this.oldSave = old;
    this.lastSeenVersion = this.settings.seenVersion;
    this.applySettings();
  }

  start() {
    this.last = performance.now();
    setInterval(() => this.loop(), 100);
    document.addEventListener('visibilitychange', () => {
      if (this.screen !== 'game') return;
      if (document.visibilityState === 'hidden') this.save();
      else this.catchUp();
    });
    window.addEventListener('pagehide', () => this.save());
    // Runde 3, Phase 6.1: Handy-Browser frieren Hintergrund-Seiten ein und verwerfen sie später ohne pagehide
    document.addEventListener('freeze', () => this.save());
    // Runde 3, Phase 6.1: Jede Handlung (Tippen, Auswahl) speichert gleich danach – Kauf, Bauauftrag, Abbruch, Ausbildung,
    // Beförderung, Wahl, Wellen-Start … gehen so nie mehr verloren, auch wenn die Seite sofort geschlossen wird.
    // Läuft in der Einfang-Phase und speichert erst nach allen Handlern (saveSoon), auch wenn ein Handler die
    // Weitergabe stoppt.
    for (const type of ['click', 'change'] as const) window.addEventListener(type, () => this.saveSoon(), true);
  }

  /**
   * Runde 3, Phase 6.1: Nach längerer Abwesenheit im Hintergrund die Offline-Regeln anwenden – in Stücken mit
   * Ladebildschirm, damit die Seite nicht einfriert.
   */
  private catchUp() {
    if (this.loading) return;
    this.beginOffline(false);
  }

  /**
   * Offline-Nachrechnung beginnen. Kurze Abwesenheit wird gleich fertig gerechnet (kein Aufblitzen des Ladebildschirms),
   * längere in Stücken von `chunkMs` je Bild, bis sie fertig ist; dann `done`.
   */
  private beginOffline(fromTitle: boolean) {
    const run = startOffline(this.game);
    if (!run) return this.offlineDone(null, fromTitle);
    if (run.run(LOAD_FIRST_MS)) return this.offlineDone(run.finish(), fromTitle);
    this.loading = { run, progress: run.progress, fromTitle };
    this.emit();
    const step = () => {
      const l = this.loading;
      if (!l || l.run !== run) return;
      if (run.run(LOAD_CHUNK_MS)) {
        this.loading = null;
        this.offlineDone(run.finish(), fromTitle);
        return;
      }
      l.progress = run.progress;
      this.emit();
      nextFrame(step);
    };
    nextFrame(step);
  }

  /** Offline-Nachrechnung fertig: Zusammenfassung zeigen, Spiel weiterlaufen lassen, sofort speichern. */
  private offlineDone(summary: OfflineSummary | null, fromTitle: boolean) {
    if (fromTitle) {
      this.game.drainEvents();
      this.enterGame();
      this.ageReady = this.game.ageInfo().ok;
    } else this.handleEvents();
    if (summary && (summary.gains.length || summary.built?.length)) this.sel = { kind: 'offline', summary };
    this.last = performance.now();
    this.save();
    this.emit();
  }

  private loop() {
    const now = performance.now();
    if (this.screen !== 'game' || this.loading) {
      this.last = now;
      return;
    }
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 5) {
      this.catchUp();
      return;
    }
    dt *= this.settings.dev ? this.settings.speed : 1;
    if (dt > 1) this.game.simulate(dt, 0.5);
    else this.game.tick(dt);
    this.game.state.savedAt = Date.now();
    this.sinceSave += dt;
    if (this.sinceSave > this.game.balance.saveIntervalSec) {
      this.sinceSave = 0;
      this.save();
    }
    this.handleEvents();
    const t = Date.now();
    if (this.toasts.some((x) => x.until < t)) this.toasts = this.toasts.filter((x) => x.until >= t);
    this.emit();
  }

  private ageReady = false;

  private handleEvents() {
    for (const e of this.game.drainEvents()) {
      this.onEvent(e);
      if (SAVE_ON.has(e.type)) this.saveSoon();
    }
    const ready = this.game.ageInfo().ok;
    if (ready && !this.ageReady) {
      const a = this.game.nextAge();
      this.toast(`Aufstieg in die ${a?.name} möglich!`, 'Antippen, um aufzusteigen', a?.color, undefined, { kind: 'village' });
    }
    this.ageReady = ready;
  }

  private onEvent(e: GameEvent) {
    const g = this.game;
    if (e.type === 'discover') {
      this.fresh.set(e.id, Date.now());
      if (e.kind === 'resource') return;
      let go: Route | undefined;
      let color: string | undefined;
      if (e.kind === 'realm') {
        go = { level: 2, realm: e.id };
        color = g.realmById.get(e.id)?.color;
      } else if (e.kind === 'category') {
        const c = g.catById.get(e.id)!;
        go = { level: 3, realm: c.realm, cat: c.id };
        color = g.realmById.get(c.realm)?.color;
      } else {
        const catId = g.nodeById.get(e.id)?.category ?? g.choiceById.get(e.id)?.category ?? g.researchById.get(e.id)?.category;
        const c = catId ? g.catById.get(catId) : undefined;
        if (c) {
          go = { level: 3, realm: c.realm, cat: c.id };
          color = g.realmById.get(c.realm)?.color;
        }
      }
      const kindText = e.kind === 'realm' ? 'Neues Reich' : e.kind === 'category' ? 'Neue Kategorie' : e.kind === 'research' ? 'Neue Forschung' : 'Neu';
      let name = e.name;
      const nd = e.kind === 'node' ? g.nodeById.get(e.id) : undefined;
      const head = nd?.group ? g.content.nodes.find((x) => x.group === nd.group) : undefined;
      if (head && head !== nd) name = `${head.name}: ${name}`;
      this.toast(`${kindText}: ${name}`, 'Antippen zum Ansehen', color, go);
    } else if (e.type === 'research') {
      const r = g.researchById.get(e.id)!;
      const c = g.catById.get(r.category)!;
      this.toast(`Erforscht: ${e.name}`, 'Die Wirkung gilt ab sofort', g.realmById.get(c.realm)?.color, { level: 3, realm: c.realm, cat: c.id });
    } else if (e.type === 'prestige') {
      this.showBanner('Ein neues Zeitalter der Menschheit', `+${e.gain} Vermächtnis – Durchgang ${e.runs + 1} beginnt`, '#e0a640');
      this.fresh.clear();
      this.pulse.clear();
    } else if (e.type === 'eureka') {
      const r = g.researchById.get(e.id)!;
      const c = g.catById.get(r.category)!;
      this.toast(`Heureka! ${e.name}`, `${e.text} – halbe Forschungszeit`, '#ffd54f', { level: 3, realm: c.realm, cat: c.id });
    } else if (e.type === 'built') {
      // Runde 3, Phase 3.6: Bau fertig – Toast, Antippen springt zum Knoten
      const c = g.catById.get(g.nodeById.get(e.id)!.category)!;
      this.toast(`Fertig gebaut: ${g.nodeName(e.id)} Level ${e.level}`, 'Antippen zum Ansehen', g.realmById.get(c.realm)?.color, { level: 3, realm: c.realm, cat: c.id });
    } else if (e.type === 'level') {
      this.pulse.set(e.id, Date.now());
    } else if (e.type === 'age') {
      const a = g.content.ages.find((x) => x.n === e.age);
      this.showBanner(a?.name ?? `Zeitalter ${e.age}`, 'Neue Ringe öffnen sich', a?.color ?? '#b9772a');
    } else if (e.type === 'full') {
      const r = g.resById.get(e.res);
      const grp = g.content.storageGroups.find((x) => x.id === r?.storage);
      this.toast(`${grp?.name ?? 'Lager'} voll: ${r?.name ?? e.res}`, 'Weiterverarbeiten oder mehr Platz schaffen', '#ffb74d');
    } else if (e.type === 'waveAnnounced') {
      this.toast('Plünderer am Waldrand!', 'Sie warten – bau Palisade und Turm, dann starte die Welle unter „Wellen“', '#e57373', { level: 3, realm: 'defense', cat: 'def_kern' });
    } else if (e.type === 'waveEnd') {
      const r = e.result;
      this.toast(
        r.won ? `Welle ${r.wave} abgewehrt${r.boss ? ' – Boss besiegt!' : ''}` : `Welle ${r.wave} verloren`,
        r.won ? `+${fmt(D(r.fame))} Ruhm` : 'Die Mauer ist gefallen – ein Teil der Vorräte ist weg',
        r.won ? '#81c784' : '#e57373',
        undefined,
        undefined,
        true,
      );
      if (!r.won && 'vibrate' in navigator) navigator.vibrate?.([80, 60, 80]);
    } else if (e.type === 'resident') {
      const r = g.state.residents.list.find((x) => x.id === e.id);
      if (r) this.toast(`${r.name} zieht ins Dorf`, 'Antippen für die Bewohnerkarte', '#5f8a3a', undefined, { kind: 'resident', id: r.id });
    } else if (e.type === 'message') {
      this.toast(e.text);
    } else if (e.type === 'residentLevel') {
      // Runde 3, Phase 3: nur die wichtigen Level melden – Hauptberuf (4) und Meister (5)
      const r = g.state.residents.list.find((x) => x.id === e.id);
      const b = g.balance.residents;
      if (!r || e.level < b.mainLevel) return;
      const job = jobName(g.content, e.job, r.female);
      const canPromote = promotionsFor(g, r).length > 0;
      this.toast(
        e.level >= 5 ? `${r.name}: Meister als ${job}` : `${r.name} ist ${job} Level ${e.level}`,
        canPromote ? 'Kann befördert werden – antippen' : e.level === b.mainLevel ? 'Hauptberuf erreicht' : undefined,
        '#5f8a3a',
        undefined,
        { kind: 'resident', id: r.id },
      );
    } else if (e.type === 'promotion') {
      const r = g.state.residents.list.find((x) => x.id === e.id);
      if (r) this.toast(`${r.name} wird ${jobName(g.content, e.job, r.female)}`, 'Neuer Hauptberuf, Level 1', '#5f8a3a', undefined, { kind: 'resident', id: r.id });
    } else if (e.type === 'rank' && e.ready) {
      // Runde 3, Phase 6.3: Milizionär hat genug Wellen für den nächsten Rang
      const r = g.state.residents.list.find((x) => x.id === e.id);
      if (r) this.toast(`${r.name} kann ${rankName(g, e.rank, r.female)} werden`, 'Miliz-Rang – antippen zum Befördern', '#5f8a3a', undefined, { kind: 'resident', id: r.id });
    }
  }

  showBanner(title: string, sub: string, color: string) {
    const id = Date.now();
    this.banner = { title, sub, color, id };
    setTimeout(() => {
      if (this.banner?.id === id) {
        this.banner = null;
        this.emit();
      }
    }, 3200);
  }

  toast(text: string, sub?: string, color?: string, go?: Route, open?: Selection, waves?: boolean) {
    this.toasts = [...this.toasts.slice(-1), { id: ++this.toastId, text, sub, color, go, open, waves, until: Date.now() + 4500 }];
  }

  dismissToast(id: number) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.emit();
  }

  save() {
    // Auf dem Startbildschirm nicht speichern: sonst ginge die Offline-Zeit bis zum Weiterspielen verloren.
    // Runde 3, Phase 6.1: auch nicht während der Offline-Nachrechnung – ein halb nachgerechneter Stand mit altem
    // Zeitstempel würde beim nächsten Laden doppelt nachgerechnet.
    this.saveQueued = false;
    if (ls && this.screen === 'game' && !this.loading) {
      saveGame(this.game, ls);
      this.sinceSave = 0;
      this.hasSave = true;
    }
  }

  /** Runde 3, Phase 6.1: gleich nach der laufenden Handlung speichern (mehrere Handlungen → ein Speichern). */
  saveSoon() {
    if (this.saveQueued || this.screen !== 'game') return;
    this.saveQueued = true;
    setTimeout(() => this.saveQueued && this.save(), 0);
  }

  private enterGame() {
    this.screen = 'game';
    this.route = { level: 1 };
    this.toasts = [];
    this.last = performance.now();
    this.sinceSave = 0;
    this.markSeen();
  }

  /** Startbildschirm: gespeichertes Spiel fortsetzen, Offline-Fortschritt jetzt verrechnen. */
  continueGame() {
    if (this.loading) return;
    this.sel = null;
    this.beginOffline(true);
  }

  /** Neues Spiel (überschreibt den gespeicherten Stand; ein alter Stand vor dem Schnitt wird erst jetzt verworfen). */
  reset() {
    this.loading = null;
    ls?.removeItem(SAVE_KEY);
    ls?.removeItem(OLD_SAVE_KEY);
    this.oldSave = null;
    this.game = new Game(content);
    this.sel = null;
    this.enterGame();
    this.ageReady = false;
    this.save();
    this.emit();
  }

  /** Spielstand löschen und auf dem Startbildschirm bleiben. */
  deleteSave() {
    this.loading = null;
    ls?.removeItem(SAVE_KEY);
    this.game = new Game(content);
    this.hasSave = false;
    this.sel = null;
    this.emit();
  }

  /** Geladenen Spielstand übernehmen (Import aus Text oder Datei) und spielen. */
  replaceGame(g: Game) {
    this.loading = null;
    this.game = g;
    this.sel = null;
    this.enterGame();
    this.ageReady = this.game.ageInfo().ok;
    this.save();
    this.emit();
  }

  /** Zurück zum Startbildschirm (speichert vorher). */
  toTitle() {
    this.save();
    this.sel = null;
    this.toasts = [];
    this.screen = 'title';
    this.emit();
  }

  /** Alten Stand (vor dem Spielstand-Schnitt) unverändert als Datei herunterladen. */
  downloadOldSave(): boolean {
    if (!this.oldSave) return false;
    return this.download(oldSaveText(this.oldSave), 'zeitalter-der-baeume-alter-stand');
  }

  /** Spielstand als Datei herunterladen. */
  downloadSave(): boolean {
    if (typeof document === 'undefined') return false;
    if (this.screen === 'game') this.save();
    return this.download(exportText(this.game), 'zeitalter-der-baeume');
  }

  private download(text: string, name: string): boolean {
    if (typeof document === 'undefined') return false;
    const blob = new Blob([text], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  }

  private markSeen() {
    if (this.settings.seenVersion !== appVersion) this.setSettings({ seenVersion: appVersion });
  }

  go(r: Route) {
    this.navDir = r.level >= this.route.level ? 'in' : 'out';
    this.route = r;
    this.sel = null;
    if (r.level === 2) this.game.state.viewed[r.realm] = true;
    if (r.level === 3) {
      this.game.state.viewed[r.realm] = true;
      this.game.state.viewed[r.cat] = true;
    }
    this.emit();
  }

  back() {
    const r = this.route;
    if (r.level === 3) this.go({ level: 2, realm: r.realm });
    else if (r.level === 2) this.go({ level: 1 });
  }

  /** Zu einem Ziel springen (aus „Benötigt“ und „Wird gebraucht für“). */
  jump(t: import('./describe').JumpTarget) {
    if (!t) return;
    const g = this.game;
    if (t.kind === 'village') return this.select({ kind: 'village' });
    if (t.kind === 'residents') return this.select({ kind: 'residents' });
    if (t.kind === 'res') return this.select({ kind: 'res', id: t.id });
    if (t.kind === 'realm') return this.go({ level: 2, realm: t.id });
    const catId = t.kind === 'cat' ? t.id : t.kind === 'node' ? g.nodeById.get(t.id)?.category : g.researchById.get(t.id)?.category;
    const cat = catId ? g.catById.get(catId) : undefined;
    if (!cat || !g.isVisible(cat.id)) return;
    this.go({ level: 3, realm: cat.realm, cat: cat.id });
    if (t.kind === 'node') this.select({ kind: 'node', id: t.id });
  }

  select(s: Selection) {
    this.sel = s;
    if (s && s.kind === 'node') this.game.state.viewed[s.id] = true;
    this.emit();
  }

  buy(id: Id) {
    if (this.game.buy(id)) {
      navigator.vibrate?.(12);
      this.handleEvents();
      this.save();
    }
    this.emit();
  }

  setSettings(p: Partial<Settings>) {
    this.settings = { ...this.settings, ...p };
    ls?.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    this.applySettings();
    this.emit();
  }

  private dayTimer: ReturnType<typeof setInterval> | null = null;

  private applySettings() {
    if (typeof document !== 'undefined') {
      const t = this.settings.theme;
      if (t === 'auto') delete document.documentElement.dataset.theme;
      else if (t === 'time') document.documentElement.dataset.theme = isDaytime(new Date()) ? 'light' : 'dark';
      else document.documentElement.dataset.theme = t;
      // Nach Tageszeit: jede Minute nachsehen, ob die Sonne auf- oder untergegangen ist
      if (t === 'time' && !this.dayTimer) this.dayTimer = setInterval(() => this.settings.theme === 'time' && this.applySettings(), 60000);
    }
    setNumberFormat(this.settings.numberFormat);
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  emit() {
    for (const l of this.listeners) l();
  }
}

/** Runde 3, Phase 6.1: erstes Stück der Nachrechnung ohne Ladebildschirm, danach Stücke je Bild (ms). */
const LOAD_FIRST_MS = 40;
const LOAD_CHUNK_MS = 30;

function nextFrame(fn: () => void) {
  // Im Hintergrund laufen keine Bilder – dann mit setTimeout weiter
  if (typeof requestAnimationFrame !== 'undefined' && typeof document !== 'undefined' && document.visibilityState === 'visible') requestAnimationFrame(() => fn());
  else setTimeout(fn, 0);
}

export const store = new Store();

/** Komponente bei jeder Änderung neu zeichnen. */
export function useStore(): Store {
  const [, force] = useReducer((x: number, _a: void) => x + 1, 0);
  useEffect(() => store.subscribe(() => force()), []);
  return store;
}
