import type { Content } from '../engine/types';
import { balance } from './balance';
import { resources, storageGroups } from './resources';
import { realms } from './realms';
import { categories } from './categories';
import { woodNodes } from './nodes/wood';
import { foodNodes } from './nodes/food';
import { stoneNodes } from './nodes/stone';
import { bronzeNodes, goldNodes, ironNodes } from './nodes/metal';
import { loreNodes } from './nodes/lore';
import { economyNodes } from './nodes/economy';
import { heroChoices, heroNodes } from './nodes/hero';
import { ages } from './ages';
import { combat } from './combat';

export const content: Content = {
  balance,
  resources,
  storageGroups,
  realms,
  categories,
  nodes: [...woodNodes, ...foodNodes, ...stoneNodes, ...bronzeNodes, ...loreNodes, ...ironNodes, ...goldNodes, ...economyNodes, ...heroNodes],
  choices: [...heroChoices],
  ages,
  combat,
  start: {},
};
