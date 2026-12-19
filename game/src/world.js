// world.js — procedural terrain. A seeded value-noise heightfield per
// biome, flattened around the runway, with a river/lake water level,
// scattered trees, houses and city towers placed by the same seed so a
// mission always looks the same. No assets: every hill is arithmetic.
import { biomeById } from './registry.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash2 = (x, z, s) => { const n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
function noise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return hash2(xi, zi, s) * (1 - u) * (1 - v) + hash2(xi + 1, zi, s) * u * (1 - v)
       + hash2(xi, zi + 1, s) * (1 - u) * v + hash2(xi + 1, zi + 1, s) * u * v;
}

export class World {
  constructor(mission) {
    this.mission = mission;
    this.biome = biomeById(mission.biome);
    this.seed = mission.seed;
    this.runway = { x: 0, z: 0, heading: 0, length: 420, width: 34 };
    this.props = this.scatterProps();
  }
  heightAt(x, z) {
    const b = this.biome, s = this.seed;
    let h = noise(x / 900, z / 900, s) * 0.62 + noise(x / 340, z / 340, s + 9) * 0.27
          + noise(x / 130, z / 130, s + 21) * 0.11;
    h = Math.pow(h, 1.35) * b.amp * (0.55 + b.rough * 0.6);
    if (b.id === 'canyon' || b.id === 'storm') { // carve a flyable gorge along +z
      const gorge = Math.exp(-Math.pow((x - Math.sin(z / 700) * 260) / 230, 2));
      h *= 1 - gorge * 0.78;
    }
    if (b.id === 'volcano') { // cone with a crater, off to the east
      const d = Math.hypot(x - 1500, z - 2600);
      h += Math.max(0, 300 - d * 0.16) - Math.max(0, 90 - d * 0.55);
    }
    if (b.id === 'islands') h -= 34; // sink the field so the sea shows
    // flatten a pad around the runway so takeoffs and landings are fair
    const rd = Math.hypot(x * 1.6, (z - 210) * 0.62);
    const flat = Math.min(1, Math.max(0, (rd - 260) / 520));
    return h * flat + 8 * (1 - flat);
  }
  isWater(x, z) { return this.heightAt(x, z) < this.biome.waterLevel; }
  scatterProps() {
    const rnd = mulberry(this.seed * 31 + 7), b = this.biome, props = [];
    for (let i = 0; i < 900; i++) {
      const x = (rnd() - 0.5) * 7000, z = rnd() * 7600 - 900;
      if (Math.abs(x) < 90 && z > -320 && z < 760) continue; // keep the strip clear
      const h = this.heightAt(x, z);
      if (h < b.waterLevel + 1) continue;
      const roll = rnd();
      if (b.id === 'city' && roll < 0.62) props.push({ kind: 'tower', x, z, h, w: 26 + rnd() * 30, tall: 60 + rnd() * 190, lit: rnd() });
      else if (roll < b.treeRate) props.push({ kind: 'tree', x, z, h, w: 7 + rnd() * 8, tall: 16 + rnd() * 22 });
      else if (roll < b.treeRate + 0.05) props.push({ kind: 'house', x, z, h, w: 16 + rnd() * 14, tall: 10 + rnd() * 8, lit: rnd() });
      else if (roll < b.treeRate + 0.075) props.push({ kind: 'rock', x, z, h, w: 10 + rnd() * 18, tall: 8 + rnd() * 16 });
    }
    return props;
  }
  // Objective layout: a winding course ahead of the strip, altitude
  // following the terrain so rings sit in flyable air.
  course(count, kind) {
    const rnd = mulberry(this.seed * 17 + 3), pts = [];
    let x = 0, z = 650;
    for (let i = 0; i < count; i++) {
      z += 520 + rnd() * 260;
      x += (rnd() - 0.5) * 950; x = Math.max(-1500, Math.min(1500, x));
      const ground = this.heightAt(x, z);
      const alt = kind === 'cargo' || kind === 'rescue' ? ground + 6
        : Math.max(ground + 90, 150 + rnd() * 190);
      pts.push({ x, z, y: alt, done: false, r: kind === 'rings' || kind === 'canyon' ? 46 : 60 });
    }
    return pts;
  }
}
