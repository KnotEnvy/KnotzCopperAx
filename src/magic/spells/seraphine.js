// Seraphine — FIRE, 6 tiers: Flare Burst · Fire Serpents · Pillar Blaze · Inferno Wave · Drake of Cinders · Phoenix Sun.
import { baselineCast } from './_common.js';

export default {
  id: 'seraphine',
  element: 'fire',
  maxTier: 6,
  tiers: { 1: { name: 'Flare Burst' }, 2: { name: 'Fire Serpents' }, 3: { name: 'Pillar Blaze' }, 4: { name: 'Inferno Wave' }, 5: { name: 'Drake of Cinders' }, 6: { name: 'Phoenix Sun' } },
  cast(ctx, hero, tier) {
    return baselineCast(ctx, hero, tier, { element: 'fire', maxTier: 6, pattern: tier === 4 ? 'row' : 'targets', color: '#ffc070' });
  },
};
