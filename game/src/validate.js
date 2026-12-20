// validate.js — boot-time registry check. If a mission names a biome,
// aircraft, sortie or weather that does not exist, or any headline
// ledger count drifts from the title (144 sorties, 24 strips, 48
// fronts, 96 contracts, 40 refits, 60 feats), the game says so on the
// hangar board instead of advertising numbers it cannot prove.
import { BIOMES, AIRCRAFT, SORTIES, WEATHERS, MISSIONS, COUNTS } from './registry.js';
import { SEASONS, SORTIE_CARDS, STRIPS, FRONTS, CONTRACTS, REFITS, FEATS, LEDGER_COUNTS } from './ledger.js';

export function validateRegistry() {
  const problems = [];
  const ids = (list, label) => {
    const seen = new Set();
    for (const item of list) {
      if (seen.has(item.id)) problems.push(`${label} id repeated: ${item.id}`);
      seen.add(item.id);
    }
    return seen;
  };
  const biomes = ids(BIOMES, 'biome'), planes = ids(AIRCRAFT, 'aircraft');
  const sorties = ids(SORTIES, 'sortie'), weathers = ids(WEATHERS, 'weather');
  ids(SEASONS, 'season'); ids(SORTIE_CARDS, 'sortie card'); ids(STRIPS, 'strip');
  ids(FRONTS, 'front'); ids(CONTRACTS, 'contract'); ids(REFITS, 'refit'); ids(FEATS, 'feat');
  for (const m of MISSIONS) {
    if (!biomes.has(m.biome)) problems.push(`${m.name}: unknown biome ${m.biome}`);
    if (!planes.has(m.plane)) problems.push(`${m.name}: unknown aircraft ${m.plane}`);
    if (!sorties.has(m.sortie)) problems.push(`${m.name}: unknown sortie ${m.sortie}`);
    if (!weathers.has(m.weather)) problems.push(`${m.name}: unknown weather ${m.weather}`);
    if (!(m.targets >= 1 && m.par >= 30)) problems.push(`${m.name}: bad targets/par`);
  }
  const expect = { missions: 36, biomes: 8, aircraft: 12 };
  for (const [k, v] of Object.entries(expect))
    if (COUNTS[k] !== v) problems.push(`expected ${v} ${k}, found ${COUNTS[k]}`);
  const ledgerExpect = { sorties: 144, seasons: 4, strips: 24, fronts: 48, contracts: 96, refits: 40, feats: 60 };
  for (const [k, v] of Object.entries(ledgerExpect))
    if (LEDGER_COUNTS[k] !== v) problems.push(`expected ${v} ${k}, found ${LEDGER_COUNTS[k]}`);
  for (const c of SORTIE_CARDS) {
    if (!FRONTS[c.frontId]) problems.push(`${c.id}: front ${c.frontId} missing`);
    if (!CONTRACTS[c.contractId]) problems.push(`${c.id}: contract ${c.contractId} missing`);
    if (!STRIPS[c.stripId]) problems.push(`${c.id}: strip ${c.stripId} missing`);
  }
  for (const c of CONTRACTS) if (!STRIPS[c.stripId]) problems.push(`contract ${c.id}: strip missing`);
  return problems;
}
