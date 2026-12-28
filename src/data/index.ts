import type { DataRegistries } from '../core/defs.ts';
import { BOSSES } from './bosses.ts';
import { CONSUMABLES } from './consumables.ts';
import { GUESTS } from './guests.ts';
import { RELICS } from './relics.ts';
import { SNACKS } from './snacks.ts';
import { STAGES } from './stages.ts';

export const DEFAULT_REGISTRIES: DataRegistries = {
  guests: GUESTS, snacks: SNACKS, relics: RELICS,
  consumables: CONSUMABLES, bosses: BOSSES, stages: STAGES,
};
export { DEFAULT_GUEST_ORDER } from './guests.ts';
