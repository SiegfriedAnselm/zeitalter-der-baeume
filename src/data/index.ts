import type { Content } from '../engine/types';
import { balance } from './balance';
import { resources, storageGroups } from './resources';
import { realms } from './realms';
import { categories } from './categories';
import { woodNodes } from './nodes/wood';
import { economyNodes } from './nodes/economy';
import { ages } from './ages';

export const content: Content = {
  balance,
  resources,
  storageGroups,
  realms,
  categories,
  nodes: [...woodNodes, ...economyNodes],
  ages,
  start: {},
};
