// Militär (Phase 5): Ausbildung im Blatt einer Einheit, Warteschlange, Nachschub; Miliz-Übersicht.
import { armyCap, armyUsed, cancelOrder, dismiss, militiaDef, militiaStats, promoteBlock, promoteCost, promoteSec, promoteUnits, setRefill, soldierCost, successor, train, trainBlock, trainSec, troop, unitDef } from '../engine/army';
import { D, fmt, fmtTime } from '../engine/num';
import { canRankUp, isWounded, militiaRank, nextRank, rankBonus, rankName, rankUp, rankUpMissing } from '../engine/residents';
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
      {block?.kind === 'cap' && <p class="hint">{bName} ist voll – ein höheres Level bringt mehr Plätze, oder du beförderst bzw. entlässt Soldaten einer älteren Einheit.</p>}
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
            const total = o.from ? promoteSec(g, ud, o.geared) : trainSec(g, ud, o.geared);
            const p = k === 0 ? Math.max(0, Math.min(1, 1 - o.left / total)) : 0;
            return (
              <div class="trainorder">
                <span class="qbar" style={{ '--p': `${Math.round(p * 100)}%` } as any}>
                  {o.n} × {ud.name} {o.geared ? '(ausgerüstet)' : ''}{o.from ? ` · Beförderung aus ${unitDef(g, o.from)?.name ?? o.from}` : ''}{k === 0 ? ` · noch ${fmtTime(o.left)}` : ''}
                </span>
                <button class="linkbtn" onClick={() => (cancelOrder(g, i), s.emit())}>Abbrechen</button>
              </div>
            );
          })}
        </div>
      )}
      <PromoteRows id={u.id} />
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
      <p class="mute small" style={{ margin: '6px 0 0' }}>Soldaten kosten einmalig und können fallen. Während einer Welle essen sie (Feldküche), danach wird verschlissene Ausrüstung aus dem Lager ersetzt.</p>
    </div>
  );
}

/**
 * Runde 3, Phase 6.3: Soldaten in die Nachfolger-Einheit befördern (Keulenkrieger → Speerträger …) – mit Ausbildungszeit,
 * Kosten = Unterschied der Ausrüstung plus etwas Nahrung. Steht im Blatt der alten Einheit.
 */
function PromoteRows({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const u = unitDef(g, id);
  const to = successor(g, id);
  const t = troop(g, id);
  if (!u || !to || t.plain + t.geared === 0) return null;
  const locked = promoteBlock(g, id, t.geared > 0, 1)?.kind === 'locked';
  if (locked) {
    return (
      <p class="mute small" style={{ margin: '6px 0' }}>
        Befördern zu <b>{g.nodeName(to.node ?? to.id)}</b> geht, sobald {to.name} gedrillt {g.state.age < to.ring ? `sind (Epoche ${to.ring})` : 'sind (Level 1)'}.
      </p>
    );
  }
  const row = (geared: boolean) => {
    const have = geared ? t.geared : t.plain;
    if (!have) return null;
    const one = !promoteBlock(g, id, geared, 1);
    let all = have;
    while (all > 1 && promoteBlock(g, id, geared, all)) all--;
    const canAll = all > 1 && !promoteBlock(g, id, geared, all);
    const go = (n: number) => {
      if (promoteUnits(g, id, geared, n)) navigator.vibrate?.(30);
      s.emit();
    };
    return (
      <div class="trainrow">
        <div>
          <b>{geared ? 'Ausgerüstete' : 'Einfache'} ({have})</b>
          <span class="mute small"> · {fmtTime(promoteSec(g, to, geared))} je Soldat</span>
          <CostChips cost={promoteCost(g, u, to, geared)} />
        </div>
        <div class="trainbtns">
          <button class="btn" disabled={!one} onClick={() => go(1)} aria-label={`1 ${u.name} befördern`}>+1</button>
          <button class="btn" disabled={!canAll} onClick={() => go(all)} aria-label={`${all} ${u.name} befördern`}>{canAll ? `+${all}` : 'alle'}</button>
        </div>
      </div>
    );
  };
  return (
    <div class="promo-units" style={{ margin: '8px 0' }}>
      <p style={{ margin: '0 0 2px' }}>
        <b>Befördern zu {to.name}</b>{' '}
        <span class="mute small">– statt entlassen: Platz und Erfahrung bleiben, nur die bessere Ausrüstung kostet.</span>
      </p>
      {row(false)}
      {row(true)}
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
      <MilitiaRanks id={id} />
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
        {/* Runde 3, Phase 7: Klasse und Schadensart (AS B.3) – was sie gut kontert, lernt der Spieler im Kampfbericht */}
        {` · ${g.content.combat.classes[u.cls] ?? u.cls} · ${g.content.combat.dmgTypes[u.dmg]?.name ?? u.dmg}`}
      </span>
    </div>
  );
}

/**
 * Runde 3, Phase 6.3: Ränge der Miliz – je Milizionär Rang und mitgekämpfte Wellen, Befördern durch den Spieler.
 * Befördern lässt sich, wer genug Wellen mitgekämpft hat (Ränge und Boni in `balance.army.militiaRanks`).
 */
function MilitiaRanks({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const ranks = g.balance.army.militiaRanks ?? [];
  const all = g.state.residents.list.filter((r) => r.at === id);
  if (!ranks.length || !all.length) return null;
  const sorted = [...all].sort((a, b) => Number(canRankUp(g, b)) - Number(canRankUp(g, a)) || (b.mrank ?? 0) - (a.mrank ?? 0) || (b.battles ?? 0) - (a.battles ?? 0));
  return (
    <div class="stack tight" style={{ margin: '8px 0' }}>
      <p style={{ margin: 0 }}>
        <b>Ränge</b>{' '}
        <span class="mute small">– Erfahrung aus mitgekämpften Wellen; {ranks.slice(1).map((k) => `${k.name} ab ${k.battles} (+${Math.round(k.bonus * 100)} %)`).join(', ')}.</span>
      </p>
      {sorted.map((r) => {
        const k = nextRank(g, r);
        const ready = canRankUp(g, r);
        const missing = ready ? rankUpMissing(g, r) : [];
        return (
          <div class="trainrow">
            <div>
              <b>{r.name}</b>
              <span class="mute small">
                {' '}· {rankName(g, militiaRank(g, r), r.female)}{rankBonus(g, r) ? ` (+${Math.round(rankBonus(g, r) * 100)} %)` : ''} · {r.battles ?? 0} {(r.battles ?? 0) === 1 ? 'Welle' : 'Wellen'}
                {k && !ready ? ` · ${rankName(g, k.rank, r.female)} ab ${k.battles}` : ''}
                {isWounded(g, r) ? ' · verwundet' : ''}
              </span>
              {ready && k?.cost && <CostChips cost={Object.fromEntries(Object.entries(k.cost).map(([res, v]) => [res, D(v)]))} />}
            </div>
            {ready && k && (
              <div class="trainbtns">
                <button
                  class="btn color"
                  style={{ '--c': '#5f8a3a' } as any}
                  disabled={missing.length > 0}
                  onClick={() => (rankUp(g, r.id) && navigator.vibrate?.(30), s.emit())}
                  aria-label={`${r.name} zu ${rankName(g, k.rank, r.female)} befördern`}
                >
                  {rankName(g, k.rank, r.female)}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
