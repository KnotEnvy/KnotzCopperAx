// Brann — EARTH, 4 tiers (DESIGN.md §2). Baseline choreography; the magic specialist makes each tier bespoke
// (Tremor Shards · Stone Pillars · Boulder Rain · Mountain's Wrath).
import { baselineCast } from './_common.js';

export default {
  id: 'brann',
  element: 'earth',
  maxTier: 4,
  tiers: { 1: { name: 'Tremor Shards' }, 2: { name: 'Stone Pillars' }, 3: { name: 'Boulder Rain' }, 4: { name: "Mountain's Wrath" } },
  cast(ctx, hero, tier) {
    return baselineCast(ctx, hero, tier, { element: 'earth', maxTier: 4, pattern: tier === 2 ? 'row' : 'targets', color: '#ffd9a0' });
  },
};
