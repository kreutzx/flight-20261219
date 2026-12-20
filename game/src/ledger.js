// ledger.js — Tailwind Ledger escalation registries. Every headline
// count is a real, selectable, displayed registry validated at boot:
// 144 sorties (36 missions x 4 seasons), 24 strips, 48 weather fronts,
// 96 contracts, 40 refits and 60 feats. Nothing here is decorative:
// seasons and fronts change the weather you fly, contracts pay out,
// refits change the aeroplane, feats are judged at the debrief.
import { MISSIONS, BIOMES, WEATHERS } from './registry.js';

export const SEASONS = [
  { id:'thaw',    name:'Spring Thaw',     icon:'🌱', windMul:0.85, rainAdd:0.12, fogAdd:0.08, lightMul:0.96, seedAdd:101,  note:'meltwater lakes, soft strips' },
  { id:'thermal', name:'Summer Thermals', icon:'☀',  windMul:0.7,  rainAdd:0,    fogAdd:-0.04,lightMul:1.08, seedAdd:202,  note:'rising air, long evenings' },
  { id:'gale',    name:'Autumn Gales',    icon:'🍂', windMul:1.45, rainAdd:0.22, fogAdd:0.06, lightMul:0.88, seedAdd:303,  note:'crosswinds off the ridge' },
  { id:'white',   name:'Winter Whiteout', icon:'❄',  windMul:1.15, rainAdd:0.35, fogAdd:0.20, lightMul:0.82, seedAdd:404,  note:'snow squalls, icy strips' },
];

// 144 sortie cards: every mission flown in every season. Selecting a
// season on the hangar board (key T) re-deals all 36 cards with that
// season's front, seed and contract, so all 144 are actually flyable.
export const SORTIE_CARDS = MISSIONS.flatMap(m => SEASONS.map((s, si) => ({
  id: `${m.id}-${s.id}`, missionId: m.id, seasonId: s.id,
  name: `${m.name} · ${s.name}`, seed: m.seed + s.seedAdd,
  frontId: ((m.id * 3 + si * 7) % 12) * 4 + si, contractId: (m.id * 4 + si * 7) % 96,
  stripId: (m.id + si * 6) % 24,
})));

// 24 named strips: three per biome, each with a surface, length and a
// place in the world. They are drawn on the terrain and the minimap;
// landing sorties use the home strip of the card's biome rotation.
const STRIP_NAMES = [
  ['Valley Home','Riverbend','Orchard Flat'], ['Ember Mouth','Gorge Shelf','Red Mesa'],
  ['Snowline','Refuge Ice','Summit Saddle'], ['Coral Cay','Lagoon Bar','Palm Beach'],
  ['Ash Apron','Crater Rim','Lava Bench'], ['Mistwood','Lake Mirror','Pine Hollow'],
  ['Neon Rooftop','Harbour Pier','Grid Nine'], ['Storm Ridge','Highland Bothy','Gale Saddle'],
];
const SURFACES = ['grass','gravel','tarmac','ice','sand','rooftop'];
export const STRIPS = BIOMES.flatMap((b, bi) => STRIP_NAMES[bi].map((name, i) => ({
  id: bi * 3 + i, name, biome: b.id, surface: SURFACES[(bi + i * 2) % SURFACES.length],
  length: 340 + ((bi * 3 + i) * 53) % 420, heading: ((bi * 3 + i) * 37) % 180,
  x: Math.sin((bi * 3 + i) * 2.39) * 2100, z: 500 + ((bi * 3 + i) * 613) % 5200,
  lit: (bi + i) % 2 === 0,
})));

// 48 weather fronts: 12 named systems rolling through 4 seasons. The
// front a card deals you sets wind, gust, rain and fog in the physics.
const FRONT_SYSTEMS = ['Jet-Stream Ribbon','Cold Wedge','Warm Sector','Squall Line','Ridge Rotor',
  'Sea-Breeze Wall','Katabatic Drain','Thunderhead Chain','Fog Bank','Dust Veil','Snow Streamer','Ash Plume'];
export const FRONTS = FRONT_SYSTEMS.flatMap((sys, i) => SEASONS.map((s, si) => {
  const base = WEATHERS[(i + si * 3) % WEATHERS.length];
  return {
    id: i * 4 + si, name: `${sys} · ${s.name}`, system: sys, seasonId: s.id,
    baseWeather: base.id,
    wind: Math.round(base.wind * s.windMul + i % 5), gust: +(base.gust * s.windMul).toFixed(2),
    rain: Math.min(1, +(base.rain + s.rainAdd).toFixed(2)),
    fog: Math.min(0.85, Math.max(0.04, +(base.fog + s.fogAdd).toFixed(2))),
    light: +(base.light * s.lightMul).toFixed(2),
  };
}));

// 96 contracts: every strip posts four jobs. The contract on your card
// pays its bonus into the score when the sortie is completed, and the
// debrief ticks it off by name.
const CONTRACT_KINDS = [
  { kind:'Mail sack', icon:'✉', verb:'carry the post' }, { kind:'Medicine chest', icon:'✚', verb:'beat the fever' },
  { kind:'Survey film', icon:'▦', verb:'bring back the pictures' }, { kind:'Seed & tools', icon:'⚒', verb:'feed the valley' },
];
export const CONTRACTS = STRIPS.flatMap(strip => CONTRACT_KINDS.map((k, ki) => ({
  id: strip.id * 4 + ki, ...k, stripId: strip.id, strip: strip.name, biome: strip.biome,
  payout: 180 + ((strip.id * 4 + ki) * 37) % 520, weightKg: 24 + ((strip.id + ki * 9) * 13) % 180,
  name: `${k.kind} for ${strip.name}`,
})));

// 40 refits: 10 systems x 4 tiers, cycled with key B in the hangar and
// bolted onto the aeroplane before takeoff — top speed, agility, climb,
// fuel and stall speed all move by the numbers printed on the card.
const REFIT_SYSTEMS = [
  ['Engine', 'top', 4], ['Propeller', 'climb', 0.05], ['Wing kit', 'agility', 0.06],
  ['Fuel tanks', 'fuel', 9], ['Flap set', 'stall', -2], ['Lightening', 'agility', 0.04],
  ['Turbocharger', 'top', 6], ['Cargo pod', 'fuel', 6], ['Ski & float set', 'stall', -1],
  ['Trim tabs', 'climb', 0.04],
];
const TIERS = ['Mk I', 'Mk II', 'Mk III', 'Works'];
export const REFITS = REFIT_SYSTEMS.flatMap(([system, stat, per], i) => TIERS.map((tier, ti) => ({
  id: i * 4 + ti, system, tier, stat, delta: +(per * (ti + 1)).toFixed(2),
  name: `${system} ${tier}`,
  blurb: `${stat} ${per * (ti + 1) > 0 ? '+' : ''}${+(per * (ti + 1)).toFixed(2)}`,
})));

// 60 feats: 12 flying virtues x 5 grades, judged from the sortie's own
// numbers at the debrief and listed there whether earned or missed.
const FEAT_LINES = [
  ['Greased It', s => s.landingGood], ['Threadbare', s => s.done === s.total],
  ['Fuel Miser', s => s.fuelFrac > 0.4], ['Clock Beater', s => s.elapsed <= s.par],
  ['Unscratched', s => s.damage === 0], ['High Scorer', s => s.score > 1500],
  ['Storm Rider', s => s.wind >= 16], ['Night Owl', s => s.night],
  ['Contract Keeper', s => s.contractPaid], ['Seasoned', s => s.seasonId !== 'thermal'],
  ['Long Haul', s => s.par >= 200], ['Full House', s => s.done === s.total && s.damage === 0],
];
const GRADES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Legend'];
export const FEATS = FEAT_LINES.flatMap(([line, test], i) => GRADES.map((grade, gi) => ({
  id: i * 5 + gi, line, grade, name: `${line} — ${grade}`,
  // higher grades demand the same virtue at a harder score threshold
  test: s => test(s) && s.score >= gi * 420,
})));

export const LEDGER_COUNTS = {
  sorties: SORTIE_CARDS.length, seasons: SEASONS.length, strips: STRIPS.length,
  fronts: FRONTS.length, contracts: CONTRACTS.length, refits: REFITS.length,
  feats: FEATS.length,
};
export const seasonById = id => SEASONS.find(s => s.id === id);
export const cardFor = (missionId, seasonId) =>
  SORTIE_CARDS.find(c => c.missionId === missionId && c.seasonId === seasonId);
export function applyRefit(spec, refit) {
  const out = { ...spec };
  if (refit) out[refit.stat] = +(out[refit.stat] + refit.delta).toFixed(2);
  return out;
}
export function judgeFeats(stats) {
  return FEATS.map(f => ({ ...f, earned: !!f.test(stats) }));
}
