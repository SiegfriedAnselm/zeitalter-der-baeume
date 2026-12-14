// Runde 3, Phase 8: Festung – Reihen-Tabs (Kern, Stadt, Ring), Turmplatz-Block (Typ, Spezialisierung, Munition),
// Schaden und Reparatur für jeden beschädigten Knoten, Schadensliste nach der Welle.
import { useState } from 'preact/hooks';
import { slotStats } from '../engine/combat';
import { fmt, fmtTime, D } from '../engine/num';
import type { Id } from '../engine/types';
import { resName } from './describe';
import { store, useStore } from './store';
import { CostChips } from './sheets/cost';

/** Tabs über dem Baum einer Festungsreihe: Kern / Stadt / Ring (gesperrte Reihen mit Schloss-Text). */
export function FortTabs({ cat }: { cat: Id }) {
  const s = useStore();
  const g = s.game;
  const c = g.catById.get(cat)!;
  const rows = g.content.combat.fort.rows;
  return (
    <div class="forttabs" role="tablist" aria-label="Festungsreihen" style={{ '--c': g.realmById.get(c.realm)?.color } as any}>
      {rows.map((row) => {
        const rc = g.catById.get(row.cat);
        const open = !!rc && g.isVisible(row.cat);
        const on = row.cat === c.id;
        return (
          <button
            role="tab"
            aria-selected={on}
            class={'forttab' + (on ? ' on' : '')}
            disabled={!open}
            onClick={() => open && !on && s.go({ level: 3, realm: c.realm, cat: row.cat })}
          >
            {row.name}
            {!open && <small> · gesperrt</small>}
          </button>
        );
      })}
    </div>
  );
}

function pct(x: number) {
  return Math.round(x * 100) + ' %';
}

/** Turmplatz im Knoten-Blatt: Typ wählen, Werte, stark/schwach, Munition, Spezialisierung. */
export function SlotBlock({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id);
  const [pick, setPick] = useState<Id | null>(null);
  if (!def?.towerSlot) return null;
  const st = g.node(id);
  const t = g.slotType(id);
  const types = g.towerTypes();
  const pinned = g.slotPinned(id);
  const spec = g.slotSpec(id);
  const stats = slotStats(g, id);
  const color = g.realmById.get(g.catById.get(def.category)!.realm)!.color;
  if (!t) return <p class="hint">Noch kein Turmtyp freigeschaltet.</p>;
  const choose = (type: Id | undefined) => {
    if (g.setSlotType(id, type)) (s.save(), s.emit());
  };
  return (
    <div class="slotblock" style={{ '--c': color } as any}>
      <h4 class="foe-title">Turmtyp</h4>
      <div class="slottypes">
        <button class={'btn small' + (!pinned ? ' on' : '')} aria-pressed={!pinned} onClick={() => choose(undefined)}>
          Automatisch
          <small class="btn-sub"> · stärkster</small>
        </button>
        {types.map((x) => (
          <button class={'btn small' + (pinned && x.id === t.id ? ' on' : '')} aria-pressed={pinned && x.id === t.id} onClick={() => choose(x.id)}>
            {x.name}
          </button>
        ))}
      </div>
      <dl class="kv">
        <dt>Jetzt</dt>
        <dd>
          {t.name}
          {spec ? ` · ${spec.name}` : ''}
        </dd>
        {stats && (
          <>
            {t.support ? (
              <>
                <dt>Wirkung</dt>
                <dd>{supportText(t.id, stats)}</dd>
              </>
            ) : (
              <>
                <dt>Schaden</dt>
                <dd>
                  {fmt(D(stats.dps))}/s · {stats.targets} {stats.targets === 1 ? 'Ziel' : 'Ziele'} · Reichweite {Math.round(stats.range)} m
                  {stats.armorPen > 0 ? ` · Durchschlag ${pct(stats.armorPen)}` : ''}
                </dd>
                <dt>Luft</dt>
                <dd>{t.airOnly ? 'nur Fliegende' : t.antiAir ? (t.airMult && t.airMult < 1 ? 'eingeschränkt' : 'trifft Fliegende') : 'trifft keine Fliegenden'}</dd>
              </>
            )}
            {t.strong && (<><dt>Stark gegen</dt><dd>{t.strong}</dd></>)}
            {t.weak && (<><dt>Schwach gegen</dt><dd>{t.weak}</dd></>)}
            {t.ammo && (
              <>
                <dt>Munition</dt>
                <dd>
                  {Object.entries(t.ammo).map(([r, v]) => `${v} ${resName(g, r)}`).join(', ')} je Welle
                  {Object.keys(t.ammo).some((r) => g.res(r).lt(t.ammo![r])) && (
                    <span class="bad"> · fehlt – nur {pct(g.balance.fort.noAmmo)} Schaden</span>
                  )}
                </dd>
              </>
            )}
          </>
        )}
      </dl>
      {(t.specs?.length ?? 0) > 0 && (
        <>
          <h4 class="foe-title">Spezialisierung</h4>
          {spec ? (
            <p class="small">
              <b>{spec.name}</b> – {spec.desc} <span class="mute">(Typwechsel verwirft sie)</span>
            </p>
          ) : (
            <>
              <div class="options">
                {t.specs!.map((o) => {
                  const lock = st.level < o.minLevel;
                  return (
                    <button
                      class={'option' + (pick === o.id ? ' pick' : '') + (lock ? ' dim' : '')}
                      aria-pressed={pick === o.id}
                      onClick={() => setPick(o.id)}
                    >
                      <b>{o.name}</b>
                      <small>{o.desc}</small>
                      {lock && <span class="tagline">ab Level {o.minLevel}</span>}
                    </button>
                  );
                })}
              </div>
              {pick && t.specs!.some((o) => o.id === pick) && (() => {
                const info = g.specInfo(id, pick);
                const o = t.specs!.find((x) => x.id === pick)!;
                return (
                  <>
                    <CostChips cost={info.cost} />
                    <button
                      class="btn wide color"
                      disabled={!info.ok}
                      onClick={() => {
                        if (g.buySpec(id, pick)) {
                          navigator.vibrate?.(30);
                          setPick(null);
                          s.save();
                          s.emit();
                        }
                      }}
                    >
                      {info.block === 'level' ? `${o.name} ab Level ${o.minLevel}` : `${o.name} kaufen – legt den Typ fest`}
                    </button>
                  </>
                );
              })()}
            </>
          )}
        </>
      )}
    </div>
  );
}

function supportText(type: Id, stats: NonNullable<ReturnType<typeof slotStats>>) {
  const parts: string[] = [];
  if (stats.slow > 0) parts.push(`verlangsamt um ${pct(stats.slow)}`);
  if ((stats.shred ?? 0) > 0) parts.push(`senkt Rüstung um ${pct(stats.shred!)}`);
  if ((stats.detect ?? 0) > 0) parts.push(`erkennt Getarnte im Umkreis ${Math.round(stats.detect!)} m`);
  if (type === 'stone') parts.push('stärkt die Mauer seiner Reihe');
  return parts.join(' · ') || 'unterstützt die Türme in Reichweite';
}

/** Schaden und Reparatur im Knoten-Blatt (Mauer, Turm, Produktionsgebäude). */
export function RepairBlock({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const info = g.repairInfo(id);
  if (!info) return null;
  const order = g.buildOrder(info.id);
  const isRepair = order?.repair;
  return (
    <div class="repairblock">
      <p class="hint">
        <b>Beschädigt: {pct(info.dmg)}</b> –{' '}
        {g.nodeById.get(id)?.towerSlot || g.content.combat.fort.rows.some((r) => r.wall === (g.nodeById.get(id)?.base ?? id))
          ? 'wirkt entsprechend schwächer.'
          : 'produziert entsprechend langsamer.'}{' '}
        Die Ausbesserung repariert nach und nach von selbst.
      </p>
      {isRepair ? null : (
        <>
          <CostChips cost={info.cost} />
          <button class="btn wide" disabled={!info.ok} onClick={() => g.repair(id) && (s.save(), s.emit())}>
            Reparieren{info.sec > 0 ? <small class="btn-sub"> · {fmtTime(info.sec)}</small> : null}
          </button>
          {info.block === 'queue' && <p class="hint">Die Bauschlange ist voll.</p>}
          {info.block === 'building' && <p class="hint">Wird gerade gebaut – danach reparieren.</p>}
        </>
      )}
    </div>
  );
}

function rowOf(g: typeof store.game, id: Id) {
  const row = g.nodeById.get(id)?.towerSlot?.row;
  return row ? ` (${g.content.combat.fort.rows.find((r) => r.id === row)?.name ?? row})` : '';
}

/** Nach der Welle: beschädigte Knoten mit Sprung, dazu fehlende Munition. */
export function DamageReport({ damaged, ammoShort }: { damaged?: Array<{ id: Id; dmg: number; was: number }>; ammoShort?: Record<Id, number> }) {
  const s = store;
  const g = s.game;
  const list = (damaged ?? []).filter((d) => g.nodeById.has(d.id));
  const short = Object.entries(ammoShort ?? {}).filter(([, v]) => v > 0);
  if (!list.length && !short.length) return null;
  return (
    <dl class="kv wp-loot">
      {short.length > 0 && (
        <>
          <dt>Munition</dt>
          <dd class="warn">
            Es fehlten {short.map(([r, v]) => `${fmt(D(v))} ${resName(g, r)}`).join(', ')} – diese Türme schossen schwächer.
          </dd>
        </>
      )}
      {list.length > 0 && (
        <>
          <dt>Schäden</dt>
          <dd>
            {list.slice(0, 8).map((d, i) => (
              <>
                {i > 0 ? ', ' : ''}
                <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => s.jump({ kind: 'node', id: g.repairInfo(d.id)?.id ?? d.id })}>
                  {g.nodeName(d.id)}{rowOf(g, d.id)} {d.dmg >= 1 ? 'zerstört' : pct(d.dmg)}
                </button>
              </>
            ))}
            {list.length > 8 ? ` und ${list.length - 8} weitere` : ''}
          </dd>
        </>
      )}
    </dl>
  );
}
