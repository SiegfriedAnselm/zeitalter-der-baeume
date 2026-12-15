import type { Content } from '../engine/types';
import { balance } from './balance';
import { resources, storageGroups } from './resources';
import { barGroups } from './bargroups';
import { realms } from './realms';
import { categories } from './categories';
import { woodNodes } from './nodes/wood';
import { foodNodes, herdingNodes } from './nodes/food';
import { saveMigrations } from './migrations';
import { stoneNodes } from './nodes/stone';
import { armoryNodes, reedNodes } from './nodes/items';
import { bronzeNodes, goldNodes, ironNodes } from './nodes/metal';
import { loreNodes } from './nodes/lore';
import { toolNodes } from './nodes/tools';
import { economyNodes } from './nodes/economy';
import { heroChoices, heroNodes } from './nodes/hero';
import { defenseChoices, defenseNodes } from './nodes/defense';
import { buildingNodes, militaryNodes } from './nodes/military';
import { laterNodes } from './nodes/later';
import { medievalNodes } from './nodes/medieval';
import { faithNodes } from './nodes/faith';
import { research } from './research';
import { legacyChoices, legacyNodes } from './nodes/legacy';
import { ages } from './ages';
import { energy } from './energy';
import { combat } from './combat';
import { hospitalNode, names, withJobs } from './guilds';
import { weave } from './weave';
import { makeRecipes } from './recipes';
import { fitGatesToEpochs, withLevels } from './levels';
import { rewriteConds, splitStages } from './stages';

const baseNodes = [...woodNodes, ...foodNodes, ...stoneNodes, ...reedNodes, ...toolNodes, ...armoryNodes, ...bronzeNodes, ...herdingNodes, ...loreNodes, ...ironNodes, ...goldNodes, ...economyNodes, ...heroNodes, ...defenseNodes, ...buildingNodes, hospitalNode, ...militaryNodes, ...laterNodes, ...medievalNodes, ...faithNodes, ...legacyNodes];
// Verflechtung (Kostenleitern, Hürden, Verschleiß, Querverbindungen) vor den Gilden, damit deren Stufen-Hürde dazukommt
const guilds = withJobs(weave(baseNodes), categories);

const allCategories = [...categories, ...guilds.categories];
// Level n = n Ressourcen (Runde 3): aus Grundkosten und Leiter die Güter-Reihenfolge je Stufe bauen
// und Hürden, die nach dem Umhängen auf spätere Epochen zeigen, kürzen
const leveled = fitGatesToEpochs(withLevels([...guilds.nodes, ...weave(guilds.guildNodes)], allCategories), allCategories, research);
// Runde 3, Phase 2.8: jede Stufe ein eigener Knoten (Stufe I behält die Kennung, Stufe T = `<id>_t<T>`)
const staged = splitStages(leveled, allCategories, balance);
const allNodes = staged.nodes;
const fix = <T,>(x: T): T => rewriteConds(x, staged.count, balance);

export const content: Content = {
  balance,
  professions: guilds.professions,
  names,
  resources,
  barGroups,
  storageGroups,
  realms: fix(realms),
  categories: fix(allCategories),
  nodes: allNodes,
  recipes: makeRecipes(allNodes, allCategories),
  research: fix(research),
  choices: fix([...heroChoices, ...defenseChoices, ...legacyChoices]),
  ages: fix(ages),
  energy,
  combat: fix(combat),
  // Runde 3, Phase 2: Der Wald steht von Anfang an (voll: 40 + 360 Bäume); der Sammler ist der gratis Startberuf
  // Runde 3, Phase 8: Den Turmtyp Palisade mit Speerstellung gibt es von Anfang an – gebaut wird auf den Turmplätzen
  start: { nodes: { forest: { tier: 1, level: 1 }, tw_wood: { tier: 1, level: 1 } }, resources: { trees: 400 } },
  saveMigrations,
};
