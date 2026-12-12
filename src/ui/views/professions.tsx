// Runde 3, Phase 3: Berufsbaum im Gilden-Reich – radialer Baum mit Epochenringen (Anordnung aus Phase 2.7).
// Startberufe in Ring 1, jeder Beruf an seinem ersten Vorberuf; weitere Vorberufe (Wege treffen sich) als dünne Linie.
import type { Game } from '../../engine/game';
import { hasWorkplace, jobLevel, profession, promotable, promotionsFor } from '../../engine/residents';
import { centerTip } from './common';
import type { Id, ProfessionDef } from '../../engine/types';
import { RadialTree, type RItem } from '../RadialTree';
import { ResidentRow } from '../guilds';
import { store, useStore } from '../store';
import { rings } from './common';
import { arrange } from './tree';

const GREEN = '#5f8a3a';

/** Bewohner, die diesen Beruf in ihrer Laufbahn haben (Hauptberuf oder früher). */
function holders(g: Game, job: Id) {
  return g.state.residents.list.filter((r) => r.career?.some((c) => c.job === job));
}

/** Gezeigte Berufe: alle bis zur aktuellen Epoche, die nächste Epoche als „???“. Spätere bleiben verborgen. */
function shownProfs(g: Game): ProfessionDef[] {
  return g.content.professions.filter((p) => p.epoch !== undefined && p.epoch <= g.state.age + 1);
}

export function ProfessionTreeView() {
  const s = useStore();
  const g = s.game;
  const r = g.realmById.get('guilds')!;
  const profs = shownProfs(g);
  const ids = new Set(profs.map((p) => p.id));
  const items: RItem[] = profs.map((p) => {
    const tease = p.epoch! > g.state.age;
    const n = holders(g, p.id).length;
    const ready = !tease && g.state.residents.list.some((x) => promotionsFor(g, x).some((o) => o.job === p.id));
    const work = hasWorkplace(g, p.id);
    return {
      id: p.id,
      label: p.name,
      sub: tease ? undefined : n ? `${n} Bewohner` : work || p.root ? 'noch niemand' : 'noch keine Tätigkeit',
      color: r.color,
      icon: p.icon,
      ring: p.epoch!,
      angle: 0,
      tease,
      ready,
      badge: ready,
      owned: n > 0,
      parent: p.from?.find((f) => ids.has(f)),
    };
  });
  const links: Array<[Id, Id]> = profs.flatMap((p) => (p.from ?? []).slice(1).filter((f) => ids.has(f)).map((f): [Id, Id] => [f, p.id]));
  const fit = Math.max(1, ...items.filter((i) => !i.tease).map((i) => i.ring));
  const rs = rings(g, Math.max(...items.map((i) => i.ring)), fit);
  const t = arrange(items, rs.map((x) => x.n));
  return (
    <RadialTree
      ariaLabel="Berufsbaum"
      // Runde 3, Phase 6.3 (Einhandbedienung): Mitte zurück ins Gilden-Reich, Bewohner über den Knopf unten
      center={{ label: 'Berufe', sub: `‹ ${r.name}`, color: r.color }}
      onCenter={() => (s.settings.centerTip || s.setSettings({ centerTip: true }), s.go({ level: 2, realm: r.id }))}
      action={{ label: 'Bewohner', aria: 'Alle Bewohner', dot: promotable(g).length > 0, onClick: () => s.select({ kind: 'residents' }) }}
      tip={centerTip(s, 'Die Bewohner')}
      items={t.items}
      radii={t.radii}
      links={links}
      rings={rs}
      fitRing={fit}
      zoomOnTap={false}
      selected={s.sel?.kind === 'prof' ? s.sel.id : undefined}
      onItem={(id) => s.select({ kind: 'prof', id })}
      hint="Beförderung ab Level 4 im Vorberuf. Antippen zeigt, wer den Beruf hat und wer befördert werden kann."
    />
  );
}

/** Blatt eines Berufs: Epoche, Vorberufe, Nachfolger, wer ihn hat, wer befördert werden kann, Gilde. */
export function ProfessionSheet({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const p = profession(g.content, id);
  if (!p) return null;
  const tease = (p.epoch ?? 1) > g.state.age;
  const age = g.content.ages.find((a) => a.n === p.epoch);
  const name = (j: Id) => {
    const q = profession(g.content, j)!;
    return (q.epoch ?? 1) > g.state.age + 1 ? '???' : q.name;
  };
  const succ = g.content.professions.filter((q) => q.from?.includes(id));
  const have = holders(g, id);
  const can = g.state.residents.list.filter((x) => promotionsFor(g, x).some((o) => o.job === id));
  // Wer ist am nächsten dran? Bewohner mit einem Vorberuf in der Laufbahn, nach Level im Vorberuf
  const near = g.state.residents.list
    .filter((x) => !have.includes(x) && !can.includes(x) && (p.from ?? []).some((f) => x.career?.some((c) => c.job === f)))
    .sort((a, b) => Math.max(...(p.from ?? []).map((f) => jobLevel(g, b, f))) - Math.max(...(p.from ?? []).map((f) => jobLevel(g, a, f))))
    .slice(0, 3);
  const guild = 'gj_' + id;
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: GREEN }}>Beruf · {age?.name ?? 'Epoche ' + p.epoch}</span>
          <h3 style={{ marginTop: 4 }}>{tease ? '???' : p.name}</h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      {tease ? (
        <p class="mute small">Ein Beruf der nächsten Epoche ({age?.name}). Mehr erfährst du nach dem Aufstieg.</p>
      ) : (
        <>
          {/* Runde 3, Phase 6.2: Handlung oben – wer jetzt befördert werden kann */}
          {can.length > 0 && (
            <>
              <h4 style={{ margin: '4px 0' }}>Kann befördert werden</h4>
              <div class="stack tight">{can.map((x) => <ResidentRow r={x} />)}</div>
            </>
          )}
          <p class="small" style={{ margin: '4px 0 8px' }}>{p.desc}</p>
          <dl class="kv">
            <dt>Entsteht aus</dt>
            <dd>{p.root ? 'Startberuf – jeder neue Bewohner kann ihn lernen' : `${(p.from ?? []).map(name).join(' oder ')} (Level ${g.balance.residents.mainLevel})`}</dd>
            {succ.length > 0 && (
              <>
                <dt>Führt zu</dt>
                <dd>{succ.map((q) => name(q.id)).join(', ')}</dd>
              </>
            )}
            <dt>Tätigkeit</dt>
            <dd>
              {hasWorkplace(g, id)
                ? g.content.nodes.filter((n) => n.job === id && (n.stage ?? 1) === 1 && g.isVisible(n.id)).map((n) => n.name).join(', ')
                : 'noch keine – kommt mit späteren Inhalten'}
            </dd>
          </dl>
          <h4 style={{ margin: '12px 0 4px' }}>Haben den Beruf <span class="mute small">{have.length}</span></h4>
          {have.length ? (
            <div class="stack tight">{have.map((x) => <ResidentRow r={x} job={id} />)}</div>
          ) : (
            <p class="mute small">{p.root ? `Noch niemand mit Level ${g.balance.residents.mainLevel} als ${p.name}.` : 'Noch niemand befördert.'}</p>
          )}
          {near.length > 0 && (
            <>
              <h4 style={{ margin: '12px 0 4px' }}>Am nächsten dran</h4>
              <div class="stack tight">
                {near.map((x) => (
                  <ResidentRow r={x} job={(p.from ?? []).find((f) => x.career?.some((c) => c.job === f))} />
                ))}
              </div>
            </>
          )}
          {g.isVisible(guild) && (
            <button class="btn wide" style={{ marginTop: 10 }} onClick={() => store.go({ level: 3, realm: 'guilds', cat: guild })}>
              Zur Gilde: {p.name}
            </button>
          )}
        </>
      )}
    </>
  );
}
