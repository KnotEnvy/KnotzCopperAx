// Gorrim — STORM, 3 tiers: Crackle · Chain Tempest · Thunder Anvil.
import { baselineCast } from './_common.js';

export default {
  id: 'gorrim',
  element: 'storm',
  maxTier: 3,
  tiers: { 1: { name: 'Crackle' }, 2: { name: 'Chain Tempest' }, 3: { name: 'Thunder Anvil' } },
  cast(ctx, hero, tier) {
    return baselineCast(ctx, hero, tier, { element: 'storm', maxTier: 3, pattern: 'targets', color: '#d0ecff' });
  },
};
