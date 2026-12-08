// Runde 3, Phase 3: Berufe und Berufslinien (UMBAU-PLAN Phase 3, SPIELDESIGN 9.2 und 9.5)
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import {
  buyResident,
  gainXp,
  jobCap,
  jobLevel,
  mainJob,
  mainJobCount,
  promote,
  promotionsFor,
  residentCap,
  workInfo,
} from '../src/engine/residents';
import { deserialize, SAVE_VERSION, serialize } from '../src/engine/state';
import type { Content } from '../src/engine/types';

const b = content.balance.residents;
const prof = (id: string) => content.professions.find((p) => p.id === id)!;
/** Minuten bis Level L (1–5). */
const minFor = (L: number) => (L <= 1 ? 0 : b.levelMin[L - 2]);

describe('Berufsbaum als Daten (SPIELDESIGN 9.5)', () => {
  it('Berufe je Epoche wie im Design, Startberufe nur in Epoche 1', () => {
    const per = (e: number) => content.professions.filter((p) => p.epoch === e).length;
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(per)).toEqual([3, 9, 12, 14, 15, 15, 15, 14, 15, 15]);
    expect(content.professions.filter((p) => p.root).map((p) => p.id).sort()).toEqual(['gatherer', 'hunter', 'woodcutter']);
  });

  it('Verzweigung (1–3 Nachfolger) und Zusammenführung (mehrere Vorberufe)', () => {
    const succ = (id: string) => content.professions.filter((p) => p.from?.includes(id)).map((p) => p.id);
    expect(succ('woodcutter').sort()).toEqual(['charcoaler', 'forester', 'stonemason']);
    expect(succ('hunter').sort()).toEqual(['herder', 'shaman', 'tanner']);
    expect(succ('gatherer').sort()).toEqual(['farmer', 'healer', 'storyteller']);
    expect(prof('carpenter').from).toEqual(['wheelwright', 'millwright']);
    expect(prof('gunsmith').from).toEqual(['bowyer', 'weaponsmith', 'armorsmith']);
  });

  it('Änderungen aus Plan 2.6/2.7: Priesterzweig, Parapsychologe, Datenanalyst und KI aus dem Professor', () => {
    expect(prof('preacher').from).toEqual(['monk']);
    expect(prof('theologian').from).toEqual(['counselor', 'professor']);
    expect(prof('highpriest').from).toEqual(['theologian']);
    expect(prof('parapsychologist').from).toEqual(['psychologist']);
    expect(prof('warlock').from).toEqual(['parapsychologist']);
    expect(content.professions.filter((p) => p.from?.includes('psychologist')).map((p) => p.id)).toEqual(['parapsychologist']);
    for (const id of ['analyst', 'airesearcher', 'aiwarden']) expect(prof(id).from).toEqual(['professor']);
    // Meister nur für Wurzel-Bewohner der passenden Startlinie
    expect(prof('druid').master).toEqual(['woodcutter']);
    expect(prof('beastmaster').master).toEqual(['hunter']);
    expect(prof('warlock').master).toEqual(['hunter']);
    expect(prof('archmage').master).toEqual(['gatherer']);
    expect(prof('highpriest').master).toEqual(['gatherer']);
  });

  it('Tätigkeiten der Urzeit und Jungsteinzeit nach SPIELDESIGN 9.5', () => {
    const job = (id: string) => content.nodes.find((n) => n.id === id)!.job;
    for (const id of ['gatherer', 'stonecollector', 'reedcutter', 'campfire']) expect(job(id), id).toBe('gatherer');
    expect(job('hunter')).toBe('hunter');
    expect(job('fisher')).toBe('hunter');
    expect(job('lumberjack')).toBe('woodcutter');
    expect(job('workbench')).toBe('woodcutter');
    expect(job('forester')).toBe('forester');
    expect(job('sawmill')).toBe('forester');
    expect(job('charcoal')).toBe('charcoaler');
    expect(job('quarry')).toBe('stonemason');
    expect(job('field')).toBe('farmer');
    expect(job('ropery')).toBe('farmer');
  });
});

describe('Bewohner-Level, Hauptberuf, kein Quereinstieg', () => {
  it('Level 1–5 nach Arbeitsminuten; Leistung nach Level', () => {
    const g = new Game(content);
    const r = g.state.residents.list[0];
    expect(r.origin).toBe('root');
    for (let L = 1; L <= 5; L++) {
      r.xp.hunter = minFor(L);
      expect(jobLevel(g, r, 'hunter')).toBe(L);
    }
    expect(b.levelMult).toEqual([1, 1.05, 1.13, 1.27, 1.5]);
  });

  it('wer zuerst in einem Startberuf Level 4 erreicht, hat seinen Hauptberuf; andere gehen nur bis Level 3', () => {
    const g = new Game(content);
    const r = g.state.residents.list[0];
    gainXp(g, r, 'gatherer', minFor(3) + 1);
    expect(mainJob(r)).toBeUndefined();
    gainXp(g, r, 'woodcutter', minFor(4));
    expect(mainJob(r)).toBe('woodcutter');
    expect(g.drainEvents().some((e) => e.type === 'residentLevel' && e.job === 'woodcutter' && e.level === 4)).toBe(true);
    expect(jobCap(g, r, 'gatherer')).toBe(3);
    gainXp(g, r, 'gatherer', 500);
    expect(jobLevel(g, r, 'gatherer')).toBe(3);
    expect(r.xp.gatherer).toBe(minFor(4)); // keine verborgene Erfahrung über der Grenze
    gainXp(g, r, 'woodcutter', 500);
    expect(jobLevel(g, r, 'woodcutter')).toBe(5);
    expect(mainJobCount(g)).toBe(1);
  });

  it('kein Quereinstieg: Berufe späterer Epochen nur als Hilfskraft (Level 1), bis zur Beförderung', () => {
    const g = new Game(content);
    const r = g.state.residents.list[0];
    gainXp(g, r, 'forester', 300);
    expect(jobLevel(g, r, 'forester')).toBe(1);
    expect(r.xp.forester).toBe(minFor(2));
    // Die Miliz steht außerhalb des Baums: frei bis Level 5 (0.9.12: Erfahrung aus der Tabelle statt fest 300 min)
    gainXp(g, r, 'militia', minFor(5));
    expect(jobLevel(g, r, 'militia')).toBe(5);
  });
});

describe('Beförderung', () => {
  function ready(): Game {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.charcoal = { tier: 1, level: 1 };
    g.recompute();
    g.checkDiscoveries(true);
    return g;
  }

  it('nur mit Level 4 im Vorberuf, nur in erreichter Epoche und mit Tätigkeit', () => {
    const g = ready();
    const r = g.state.residents.list[0];
    gainXp(g, r, 'woodcutter', minFor(3));
    expect(promotionsFor(g, r)).toEqual([]);
    gainXp(g, r, 'woodcutter', minFor(4));
    const opts = promotionsFor(g, r).map((o) => o.job).sort();
    // Steinmetz hat noch keine sichtbare Tätigkeit (kein Steinbruch) – erst Förster und Köhler
    expect(opts).toEqual(['charcoaler', 'forester']);
    g.state.age = 1;
    expect(promotionsFor(g, r)).toEqual([]);
  });

  it('der neue Beruf wird Hauptberuf (Level 1), lernt bis 5; aus einem Beruf nur einmal (Verzweigung ist eine Wahl)', () => {
    const g = ready();
    const r = g.state.residents.list[0];
    gainXp(g, r, 'woodcutter', minFor(4));
    gainXp(g, r, 'forester', 100); // als Hilfskraft vorher
    expect(promote(g, r.id, 'forester')).toBe(true);
    expect(mainJob(r)).toBe('forester');
    expect(r.career!.map((c) => c.job)).toEqual(['woodcutter', 'forester']);
    expect(r.career![1].from).toBe('woodcutter');
    expect(jobLevel(g, r, 'forester')).toBe(2); // die Hilfskraft-Erfahrung zählt bis zur Grenze
    expect(g.stat('promotions').toNumber()).toBe(1);
    expect(g.drainEvents().some((e) => e.type === 'promotion' && e.job === 'forester')).toBe(true);
    expect(promote(g, r.id, 'charcoaler')).toBe(false); // Holzfäller wurde schon befördert
    gainXp(g, r, 'forester', minFor(5)); // 0.9.12: aus der Tabelle statt fest 500 min
    expect(jobLevel(g, r, 'forester')).toBe(5);
    expect(jobLevel(g, r, 'woodcutter')).toBe(4); // der alte Hauptberuf bleibt
    expect(g.check({ promotions: 1 })).toBe(true);
    expect(g.check({ jobLevel: 'forester', gte: 5 })).toBe(true);
    expect(g.check({ mainJobs: 1 })).toBe(true);
  });

  it('Spielstand: Laufbahn und Herkunft bleiben beim Speichern und Laden', () => {
    const g = ready();
    const r = g.state.residents.list[0];
    gainXp(g, r, 'woodcutter', minFor(4));
    promote(g, r.id, 'forester');
    const h = new Game(content, deserialize(serialize(g.state), content));
    const q = h.state.residents.list[0];
    expect(q.career).toEqual(r.career);
    expect(q.origin).toBe('root');
    expect(mainJob(q)).toBe('forester');
  });
});

describe('Teamjobs (Engine-Regel, Inhalte ab Phase 10)', () => {
  it('Hauptkraft + Gehilfe: Tempo nach dem Durchschnitt beider Level, einer allein = Stillstand', () => {
    const c: Content = { ...content, nodes: content.nodes.map((n) => (n.id === 'forester' ? { ...n, team: true } : n)) };
    const g = new Game(c);
    g.state.residents.auto = false;
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.granary = { tier: 1, level: 5 };
    g.recompute();
    g.setRes('food', D(1e5));
    buyResident(g);
    const [a, h] = g.state.residents.list;
    expect(workInfo(g, 'forester').slots).toBe(2);
    expect(workInfo(g, 'forester').factor).toBe(0); // leer: nichts
    a.at = 'forester';
    a.career = [{ job: 'woodcutter', t: 0 }, { job: 'forester', from: 'woodcutter', t: 0 }];
    a.xp.forester = minFor(5);
    g.recompute();
    expect(workInfo(g, 'forester').factor).toBe(0); // allein: Stillstand
    h.at = 'forester';
    g.recompute();
    expect(workInfo(g, 'forester').factor).toBeCloseTo((b.levelMult[4] + b.levelMult[0]) / 2);
  });
});

describe('Wohnhaus ohne Obergrenze', () => {
  it('Platz je Level steigend (+5, +6, +7 …), höhere Level brauchen Güter späterer Epochen', () => {
    const g = new Game(content);
    const house = content.nodes.find((n) => n.id === 'house')!;
    expect(house.maxLevel).toBeGreaterThanOrEqual(999);
    const cap = (L: number) => {
      g.state.nodes.house = { tier: 1, level: L };
      g.recompute();
      return residentCap(g) - b.baseCap;
    };
    expect([1, 2, 3, 4].map(cap)).toEqual([5, 11, 18, 26]);
    // Level n = n Ressourcen: Level 6 erst mit Brettern (Jungsteinzeit), Level 15 erst mit Chips (Zukunft)
    const goods = (L: number) => {
      g.state.nodes.house = { tier: 1, level: L - 1 };
      g.recompute();
      return Object.keys(g.buyInfo('house').cost);
    };
    expect(goods(5)).toHaveLength(5);
    expect(goods(6)).toContain('planks');
    expect(goods(15)).toContain('chips');
    expect(goods(15)).toContain('logs');
    // flacher Anstieg als früher (×1,55 je Level)
    expect(house.cost.levelMult).toBeLessThan(1.4);
    // und weit über Level 20 hinaus kaufbar (endliche Kosten)
    g.state.nodes.house = { tier: 1, level: 30 };
    g.recompute();
    expect(Object.values(g.buyInfo('house').cost).every((v) => v.gt(0) && Number.isFinite(v.toNumber()))).toBe(true);
  });
});

describe('Spielstand v19 → v20 (Ladetest, kein Neustart)', () => {
  it('Erfahrung zieht zum neuen Beruf, Hauptberuf und Laufbahn entstehen, Gilden wandern mit', () => {
    const g = new Game(content);
    const r = g.state.residents.list[0];
    g.state.time = 1200;
    const raw = JSON.parse(serialize(g.state));
    raw.version = 19;
    raw.residents.list[0] = { id: r.id, name: r.name, female: r.female, at: null, xp: { fisher: 50, woodcutter: 20, toolmaker: 45, stonemason: 30, carpenter: 12 } };
    raw.nodes.guild_carpenter = { tier: 1, level: 3 };
    raw.nodes.guild_fisher = { tier: 1, level: 2 };
    raw.discovered.gj_carpenter = 100;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(SAVE_VERSION);
    const q = s.residents.list[0];
    // Fischer → Jäger, Werkzeugmacher → Holzfäller (größere Erfahrung zählt), Zimmermann am Sägewerk → Förster
    // 0.9.11: v24 → v25 rechnet alte Minuten auf die neue Lerntabelle um (gleiches Level und gleicher Fortschritt)
    const old = [0, 6, 16, 32, 80];
    const neu = [0, ...content.balance.residents.levelMin];
    const conv = (m: number) => {
      const i = old.findIndex((x, k) => k > 0 && m < x);
      if (i < 0) return neu[4] + (m - old[4]);
      return neu[i - 1] + ((m - old[i - 1]) / (old[i] - old[i - 1])) * (neu[i] - neu[i - 1]);
    };
    expect(q.xp.hunter).toBeCloseTo(conv(50));
    expect(q.xp.woodcutter).toBeCloseTo(conv(45));
    expect(q.xp.forester).toBeCloseTo(conv(12));
    expect(q.xp.fisher).toBeUndefined();
    expect(q.origin).toBe('root');
    // Hauptberuf: der Startberuf mit der meisten Erfahrung ab Level 4 (Jäger); Steinmetz kommt aus dem Holzfäller,
    // der kein Hauptberuf ist – bleibt außerhalb der Laufbahn
    expect(q.career!.map((c) => c.job)).toEqual(['hunter']);
    // Gilden: Zimmermann → Förster, Holzhandwerker (…); Fischer → Jäger
    expect(s.nodes.guild_forester.level).toBe(3);
    expect(s.nodes.guild_woodworker.level).toBe(3);
    expect(s.nodes.guild_hunter.level).toBe(2);
    expect(s.nodes.guild_carpenter).toBeUndefined();
    expect(s.discovered.gj_forester).toBe(100);
    expect(s.log[0].text).toContain('Berufe und Berufslinien');
    // Das Spiel läuft weiter
    const h = new Game(content, s);
    h.simulate(10);
    expect(mainJob(h.state.residents.list[0])).toBe('hunter');
  });

  it('spätere Berufe mit Erfahrung kommen in die Laufbahn, wenn der Vorberuf darin steht', () => {
    const g = new Game(content);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 19;
    raw.residents.list[0].xp = { woodcutter: 60, stonemason: 40 };
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.residents.list[0].career!.map((c) => c.job)).toEqual(['woodcutter', 'stonemason']);
    const h = new Game(content, s);
    expect(jobLevel(h, h.state.residents.list[0], 'stonemason')).toBe(4);
  });
});
