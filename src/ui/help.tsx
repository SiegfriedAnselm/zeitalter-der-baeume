// Runde 3, Phase 3.5: Hilfe überall – ?-Knopf, „Woher?“, Quellen-Liste und fehlende Kosten mit Sprung zur Quelle.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Game } from '../engine/game';
import type { MissingCost, Source } from '../engine/game/sources';
import { D, fmt, type Decimal } from '../engine/num';
import type { Id } from '../engine/types';
import { resName } from './describe';
import { store } from './store';
import { openWaves } from './waves';

export interface SourceLabel {
  text: string;
  /** Antippen: dorthin springen (fehlt bei gesperrten Quellen). */
  go?: () => void;
  reach: 'now' | 'next' | 'later';
}

/** Sprungziel einer Linie: die höchste sichtbare Stufe (dort arbeitet man gerade). */
export function jumpTarget(g: Game, base: Id): Id {
  const vis = (g.stagesOf.get(base) ?? []).filter((n) => g.isVisible(n.id));
  return vis.length ? vis[vis.length - 1].id : base;
}

/** Gesperrte Quelle: aus der laufenden/früheren Epoche „noch gesperrt“, aus der nächsten „kommt mit … in der …“. */
function lockedText(g: Game, name: string, epoch: number): string {
  return epoch > g.state.age ? `kommt mit ${name} in der ${ageName(g, epoch)}` : `noch gesperrt: ${name}`;
}

/** Lager-Knoten (höchste sichtbare Stufe) für einen Rohstoff – Ziel bei „Lager zu klein“. */
export function storageNodeOf(g: Game, res: Id): Id | undefined {
  const group = g.resById.get(res)?.storage;
  if (!group) return undefined;
  const n = g.content.nodes.find((x) => (x.stage ?? 1) === 1 && x.effects.some((e) => e.type === 'storage' && e.group === group) && g.isVisible(x.id));
  return n ? jumpTarget(g, n.id) : undefined;
}

const ageName = (g: Game, n: number) => g.content.ages.find((a) => a.n === n)?.name ?? `Epoche ${n}`;

/** Text und Sprungziel einer Quelle – gesperrt höchstens eine Epoche voraus mit Namen, sonst nur „später“. */
export function sourceLabel(g: Game, s: Source): SourceLabel {
  const reach = g.sourceReach(s);
  if (reach === 'later') return { text: 'später', reach };
  switch (s.kind) {
    case 'make':
    case 'byproduct': {
      const name = g.baseName(s.node!);
      const what = s.kind === 'byproduct' ? `Nebenprodukt: ${name}` : name;
      if (reach === 'next') return { text: lockedText(g, name, s.epoch), reach };
      return { text: what, reach, go: () => store.jump({ kind: 'node', id: jumpTarget(g, s.node!) }) };
    }
    case 'pool':
      if (reach === 'next') return { text: lockedText(g, resName(g, s.res!), s.epoch), reach };
      return { text: `Sorte: ${resName(g, s.res!)}`, reach, go: () => store.select({ kind: 'res', id: s.res! }) };
    case 'loot':
      return { text: 'Beute aus gewonnenen Wellen', reach, go: s.visible ? openWaves : undefined };
    case 'fame':
      return { text: 'jede Welle (Sieg mehr als Niederlage)', reach, go: s.visible ? openWaves : undefined };
    case 'prestige':
      if (reach === 'next') return { text: `kommt mit dem neuen Zeitalter der Menschheit in der ${ageName(g, s.epoch)}`, reach };
      return { text: 'Neues Zeitalter der Menschheit (Prestige im Dorf)', reach, go: () => store.select({ kind: 'village' }) };
    case 'start':
      return { text: 'Startbestand', reach };
    case 'text':
      return { text: s.text!, reach };
  }
}

/** Quellen als Zeilen; alles, was weiter als eine Epoche entfernt ist, steht zusammen als „später“. */
export function sourceLabels(g: Game, res: Id): SourceLabel[] {
  const all = g.sourcesOf(res).map((s) => sourceLabel(g, s));
  const near = all.filter((l) => l.reach !== 'later');
  const later = all.length - near.length;
  // Doppelte Texte (z. B. zwei Stufen derselben Quelle) nur einmal
  const seen = new Set<string>();
  const out = near.filter((l) => (seen.has(l.text) ? false : (seen.add(l.text), true)));
  if (later) out.push({ text: near.length ? `+ ${later} später` : 'später', reach: 'later' });
  return out;
}

/** Ein Chip für eine Quelle – antippbar, wenn es ein Ziel gibt. */
export function SourceChip({ l }: { l: SourceLabel }) {
  if (!l.go) return <span class={'usechip dim' + (l.reach === 'now' ? ' plain' : '')}>{l.text}</span>;
  return (
    <button class="usechip" onClick={l.go}>
      {l.text}
    </button>
  );
}

/** Kurze Zeile „Woher?“: die nächstliegende Quelle. */
export function WhereLine({ res }: { res: Id }) {
  const g = store.game;
  const ls = sourceLabels(g, res);
  const best = ls[0];
  return (
    <>
      <dt>Woher?</dt>
      <dd>
        {best ? (best.go ? <button class="linkbtn" onClick={best.go}>{best.text}</button> : best.text) : 'unbekannt'}
        {ls.length > 1 && ls[1].reach !== 'later' && <span class="mute small"> (+{ls.filter((l) => l.reach !== 'later').length - 1})</span>}
      </dd>
    </>
  );
}

/** Volle Liste der Quellen (hinter dem ?). */
export function SourceList({ res }: { res: Id }) {
  const g = store.game;
  const ls = sourceLabels(g, res);
  return (
    <div class="usechips" aria-label={`Quellen für ${resName(g, res)}`}>
      {ls.length ? ls.map((l) => <SourceChip l={l} />) : <span class="mute small">Noch keine Quelle bekannt.</span>}
    </div>
  );
}

/** ?-Knopf für die Kopfzeile eines Blatts. */
export function HelpButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button class={'x help' + (open ? ' on' : '')} aria-label={open ? 'Hilfe schließen' : 'Hilfe'} aria-expanded={open} onClick={onToggle}>
      ?
    </button>
  );
}

/** Inhalt des ?-Fensters. */
export function HelpBox({ children }: { children: ComponentChildren }) {
  return (
    <div class="helpbox" role="note">
      {children}
    </div>
  );
}

/** Eine Zeile „fehlt: 120 Bretter · Quelle: Sägewerk“ – springt zur Quelle. */
function MissingRow({ m }: { m: MissingCost }) {
  const g = store.game;
  const cap = g.cap(m.res);
  const over = cap && m.need.gt(cap);
  const l = m.source ? sourceLabel(g, m.source) : undefined;
  const text = (
    <>
      <span>fehlt: <b>{fmt(m.missing)} {resName(g, m.res)}</b></span>
      <span class="mute">
        {' · '}
        {over ? `Lager zu klein${storageNodeOf(g, m.res) ? `: ${g.baseName(storageNodeOf(g, m.res)!)} ausbauen` : ''}` : l ? (l.reach === 'now' ? `Quelle: ${l.text}` : l.text) : 'Quelle unbekannt'}
      </span>
    </>
  );
  if (over) {
    const st = storageNodeOf(g, m.res);
    return (
      <li>
        <button class="missrow" onClick={() => (st ? store.jump({ kind: 'node', id: st }) : store.select({ kind: 'res', id: m.res }))}>
          {text} <span aria-hidden="true">›</span>
        </button>
      </li>
    );
  }
  return (
    <li>
      {l?.go ? (
        <button class="missrow" onClick={l.go}>{text} <span aria-hidden="true">›</span></button>
      ) : (
        <span class="missrow dim">{text}</span>
      )}
    </li>
  );
}

/** Liste der fehlenden Kosten mit Sprung zur Quelle (nächstliegende sichtbare zuerst). */
export function MissingList({ cost }: { cost: Record<Id, Decimal> }) {
  const g = store.game;
  const ms = g.missingCosts(cost);
  if (!ms.length) return null;
  return (
    <ul class="missing" aria-label="Fehlende Kosten">
      {ms.map((m) => <MissingRow m={m} />)}
    </ul>
  );
}

/** Hilfe-Zustand für ein Blatt: offen/zu – gilt nur für den Inhalt `key` (neues Blatt = wieder zu). */
export function useHelp(key: string): [boolean, () => void] {
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === key;
  return [open, () => setOpenFor(open ? null : key)];
}

/** Kleiner Knopf „fehlt: 5 Wissen – woher?“, der die Liste aufklappt (für enge Karten, z. B. Forschung). */
export function MissingToggle({ cost }: { cost: Record<Id, Decimal> }) {
  const g = store.game;
  const [open, setOpen] = useState(false);
  const ms = g.missingCosts(cost);
  if (!ms.length) return null;
  return (
    <>
      <button class="costchip-inline" aria-expanded={open} onClick={(e) => (e.stopPropagation(), setOpen(!open))}>
        fehlt: {ms.map((m) => `${fmt(m.missing)} ${resName(g, m.res)}`).join(', ')} – woher?
      </button>
      {open && <MissingList cost={cost} />}
    </>
  );
}

/**
 * Runde 3, Phase 4: Rezept-Ampel. Jede Zutat mit Status grün (vorhanden), gelb (bekannt, aber nichts da und nichts
 * läuft), rot (fehlt, mit Epoche). Ein Tipp auf eine Zutat springt zu ihrer Quelle; „Zum ersten fehlenden“ springt zum
 * ersten fehlenden Knoten – auch in früheren Epochen, wenn dort etwas übersprungen wurde.
 */
export function RecipeLights({ id }: { id: Id }) {
  const g = store.game;
  const recipes = g.recipeIngredients(id);
  if (!recipes.length) return null;
  const built = g.isBuilt(id);
  const all = recipes.flat();
  // Läuft schon und alles da: nichts zeigen (die Knotenkarte bleibt ruhig, Phase 2.6)
  if (built && all.every((x) => x.light === 'green')) return null;
  const first = g.firstMissingIngredient(id);
  const word = { green: 'vorhanden', yellow: 'bekannt, nicht hergestellt', red: 'fehlt' } as const;
  const chip = (x: (typeof all)[number]) => {
    const l = x.source ? sourceLabel(g, x.source) : undefined;
    const later = x.light === 'red' && x.epoch > g.state.age;
    const title = `${resName(g, x.res)}: ${word[x.light]}${later ? ` (${ageName(g, x.epoch)})` : ''}`;
    const go = x.source?.node && (x.light !== 'red' || x.epoch <= g.state.age) ? () => store.jump({ kind: 'node', id: jumpTarget(g, x.source!.node!) }) : l?.go;
    return (
      <button class={`lightchip ${x.light}`} aria-label={title} title={title} disabled={!go} onClick={() => go?.()}>
        <i aria-hidden="true" />
        {fmt(D(x.amount))} {resName(g, x.res)}
        {later && <small> · {ageName(g, x.epoch)}</small>}
      </button>
    );
  };
  return (
    <div class="lights">
      <div class="lights-head">
        <b>Zutaten</b>
        <span class="mute small">grün da · gelb bekannt · rot fehlt</span>
      </div>
      {recipes.map((r, i) => (
        <div class="lights-row" key={i}>
          {recipes.length > 1 && <span class="mute small">{i + 1}.</span>}
          {r.map(chip)}
        </div>
      ))}
      {first?.source?.node && (
        <button class="linkbtn small" onClick={() => store.jump({ kind: 'node', id: jumpTarget(g, first.source!.node!) })}>
          Zum ersten fehlenden: {g.baseName(first.source.node)} ›
        </button>
      )}
    </div>
  );
}
