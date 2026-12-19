// validate.js — boot-time registry check. If a mission names a biome,
// aircraft, sortie or weather that does not exist, the game says so on
// the title screen instead of crashing mid-flight.
import { BIOMES, AIRCRAFT, SORTIES, WEATHERS, MISSIONS, COUNTS } from './registry.js';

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
  for (const m of MISSIONS) {
    if (!biomes.has(m.biome)) problems.push(`${m.name}: unknown biome ${m.biome}`);
    if (!planes.has(m.plane)) problems.push(`${m.name}: unknown aircraft ${m.plane}`);
    if (!sorties.has(m.sortie)) problems.push(`${m.name}: unknown sortie ${m.sortie}`);
    if (!weathers.has(m.weather)) problems.push(`${m.name}: unknown weather ${m.weather}`);
    if (!(m.targets >= 1 && m.par >= 30)) problems.push(`${m.name}: bad targets/par`);
  }
  if (COUNTS.missions !== 36) problems.push(`expected 36 missions, found ${COUNTS.missions}`);
  return problems;
}
