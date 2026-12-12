// Militär (Phase 5): Ausbildung im Blatt einer Einheit, Warteschlange, Nachschub; Miliz-Übersicht.
import { armyCap, armyUsed, cancelOrder, dismiss, militiaDef, militiaStats, setRefill, soldierCost, train, trainBlock, trainSec, troop, unitDef } from '../engine/army';
import { D, fmt, fmtTime } from '../engine/num';
import { isWounded } from '../engine/residents';
import { WoundedList } from './wounded';
import type { Id } from '../engine/types';
import { CostChips } from './sheets';
import { store, useStore } from './store';
import { unitStats } from '../engine/combat';

/** Zahl mit deutschem Dezimalkomma. */
const de = (v: number, digits = 1) => v.toLocaleString('de-DE', { maximumFractionDigits: digits });

export function TrainControl({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const u = g.content.combat.units.find((x) => x.node === id);
  if (!u?.train) return null;
  const t = troop(g, u.id);
  const cap = armyCap(g, u.building);
  const used = armyUsed(g, u.building);
  const bName = g.nodeById.get(u.building)?.name ?? u.building;
  const ab = g.balance.army;
  const order = (geared: boolean, n: number) => (train(g, u.id, geared, n), s.emit());
  const row = (geared: boolean) => {
    const block = trainBlock(g, u.id, geared, 1);
    const five = !trainBlock(g, u.id, geared, 5);
    return (
      <div class="trainrow">
        <div>
          <b>{geared ? 'Ausgerüstet' : 'Einfach'}</b>
          <span class="mute small">
            {' '}· {fmtTime(trainSec(g, u, geared))} je Soldat
            {geared ? ` · Angriff ×${de(ab.gearAtk)}, Leben ×${de(ab.gearHp)}, fällt seltener` : ' · billig, schnell, fällt öfter'}
          </span>
          <CostChips cost={soldierCost(g, u, geared)} />
        </div>
        <div class="trainbtns">
          <button class="btn" disabled={!!block} onClick={() => order(geared, 1)}>+1</button>
          <button class="btn" disabled={!five} onClick={() => order(geared, 5)}>+5</button>
        </div>
      </div>
    );
  };
  const block = trainBlock(g, u.id, false, 1);
  const queue = g.state.army.queue.map((o, i) => ({ o, i })).filter(({ o }) => unitDef(g, o.unit)?.building === u.building);
  const refill = g.state.army.refill[u.id];
  const due = g.state.army.due[u.id] ?? 0;
  const setR = (m: 'plain' | 'geared' | null) => (setRefill(g, u.id, m), s.emit());
  return (
    <div class="train" style={{ margin: '10px 0' }}>
      {/* Runde 3, Phase 6.2: Ausbilden zuerst, Erklärungen darunter */}
      <p style={{ margin: '0 0 4px' }}>
        <b>Ausbildung</b>{' '}
        <span class="small">
          · Trupp <b>{t.plain + t.geared}</b> ({t.plain} einfach, {t.geared} ausgerüstet) · {bName}: {used} / {cap} Plätze
        </span>
      </p>
      {block?.kind === 'locked' && <p class="hint">Erst Level 1 drillen, dann lassen sich Soldaten ausbilden.</p>}
      {block?.kind === 'cap' && <p class="hint">{bName} ist voll – ein höheres Level bringt mehr Plätze, oder du entlässt Soldaten einer anderen Einheit.</p>}
      {block?.kind !== 'locked' && (
        <>
          {row(false)}
          {row(true)}
        </>
      )}
      {queue.length > 0 && (
        <div class="trainq">
          <p class="mute small" style={{ margin: '6px 0 2px' }}>Warteschlange {bName} (einer nach dem anderen)</p>
          {queue.map(({ o, i }, k) => {
            const ud = unitDef(g, o.unit)!;
            const total = trainSec(g, ud, o.geared);
            const p = k === 0 ? Math.max(0, Math.min(1, 1 - o.left / total)) : 0;
            return (
              <div class="trainorder">
                <span class="qbar" style={{ '--p': `${Math.round(p * 100)}%` } as any}>
                  {o.n} × {ud.name} {o.geared ? '(ausgerüstet)' : ''}{k === 0 ? ` · noch ${fmtTime(o.left)}` : ''}
                </span>
                <button class="linkbtn" onClick={() => (cancelOrder(g, i), s.emit())}>Abbrechen</button>
              </div>
            );
          })}
        </div>
      )}
      {t.plain + t.geared > 0 && (
        <div class="row" style={{ gap: 8, margin: '6px 0' }}>
          <button class="btn" onClick={() => (dismiss(g, u.id, 1), s.emit())} aria-label={`1 ${u.name} entlassen`}>
            1 entlassen
          </button>
          <span class="mute small">Macht einen Platz frei; Ausrüstung kommt zurück ins Lager.</span>
        </div>
      )}
      {block?.kind !== 'locked' && (
        <>
          <p style={{ margin: '8px 0 4px' }}>
            Nachschub <span class="mute small">– Gefallene automatisch nachbestellen, sobald bezahlbar{due ? ` (offen: ${due})` : ''}.</span>
          </p>
          <div class="seg seg3" role="radiogroup" aria-label="Nachschub">
            {([[null, 'Aus'], ['plain', 'Einfach'], ['geared', 'Ausgerüstet']] as const).map(([m, label]) => (
              <button role="radio" aria-checked={(refill ?? null) === m} class={(refill ?? null) === m ? 'on' : ''} onClick={() => setR(m)}>
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      <p class="mute small" style={{ margin: '6px 0 0' }}>Soldaten kosten einmalig, keinen Unterhalt, können aber fallen.</p>
    </div>
  );
}

/** Bürgerwehr: Stärke und Zustand der Miliz. */
export function MilitiaControl({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const m = militiaDef(g);
  if (!m || m.node !== id || !g.isBuilt(id)) return null;
  const ms = militiaStats(g);
  const all = g.state.residents.list.filter((r) => r.at === id);
  const wounded = all.filter((r) => isWounded(g, r)).length;
  const dead = g.stat('army.dead').toNumber();
  return (
    <div style={{ margin: '10px 0' }}>
      <p style={{ margin: '0 0 4px' }}>
        Miliz <span class="mute small">– kämpft ohne Kosten mit, lernt im Kampf, wird verwundet statt getötet.</span>
      </p>
      <p class="small" style={{ margin: 0 }}>
        Kampfbereit <b>{ms.count}</b>{wounded ? ` · verwundet ${wounded} (heilen im Krankenhaus schneller)` : ''}
        {ms.count > 0 && (
          <>
            {' '}· je Kopf Angriff <b>{fmt(D(ms.atk))}</b>, Leben <b>{fmt(D(ms.hp))}</b> · Erfahrung ×{de(ms.skill, 2)}
          </>
        )}
      </p>
      {wounded > 0 && <WoundedList at={id} />}
      <p class="mute small" style={{ margin: '4px 0 0' }}>
        Wer hier eingeteilt ist, arbeitet nicht in einer Kette. {dead > 0 ? `Bisher gefallene Berufssoldaten: ${fmt(D(dead))}.` : ''}
      </p>
    </div>
  );
}

/** Kopf einer Einheiten-Gruppe: Truppgröße und aktuelle Werte. */
export function UnitHead({ id }: { id: Id }) {
  const g = store.game;
  const u = g.content.combat.units.find((x) => x.id === id);
  if (!u) return null;
  const us = unitStats(g, u);
  const queued = g.state.army.queue.filter((o) => o.unit === u.id).reduce((n, o) => n + o.n, 0);
  return (
    <div class="unithead">
      <span class="mute small">
        Trupp <b>{us.size}</b>{queued ? ` (+${queued} in Ausbildung)` : ''} · {g.nodeById.get(u.building)?.name} {armyUsed(g, u.building)} / {armyCap(g, u.building)} Plätze · Angriff <b>{fmt(D(us.atk))}</b> · Verteidigung <b>{fmt(D(us.def))}</b> · Leben <b>{fmt(D(us.hp))}</b> · Tempo <b>{fmt(D(us.speed))}</b>
        {u.range ? ` · ${u.range} m` : ''}{u.antiAir ? ' · trifft Fliegende' : ''}
      </span>
    </div>
  );
}
