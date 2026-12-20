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
  // River centreline and the two roads every biome is threaded by;
  // render.js paints them, props cluster along them like real towns.
  riverX(z) { return Math.sin(z / 640 + this.seed) * 520 - 620; }
  roadX(z) { return Math.sin(z / 900 + this.seed * 0.7) * 340 + 430; }
  scatterProps() {
    const rnd = mulberry(this.seed * 31 + 7), b = this.biome, props = [];
    // a proper town beside the home strip: houses, a church spire,
    // hangars and a water tower, so the cover shot reads inhabited
    for (let i = 0; i < 150; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * (150 + rnd() * 620), z = -260 + rnd() * 1900;
      const h = this.heightAt(x, z);
      if (h < b.waterLevel + 1) continue;
      const roll = rnd();
      if (b.id === 'city') props.push({ kind: 'tower', x, z, h, w: 26 + rnd() * 34, tall: 70 + rnd() * 220, lit: rnd() });
      else if (roll < 0.58) props.push({ kind: 'house', x, z, h, w: 18 + rnd() * 18, tall: 11 + rnd() * 10, lit: rnd() });
      else if (roll < 0.66) props.push({ kind: 'hangar', x, z, h, w: 42 + rnd() * 30, tall: 16 + rnd() * 8, lit: rnd() });
      else props.push({ kind: 'tree', x, z, h, w: 8 + rnd() * 9, tall: 18 + rnd() * 24 });
    }
    props.push({ kind: 'spire', x: 330, z: 720, h: this.heightAt(330, 720), w: 22, tall: 74, lit: 1 });
    props.push({ kind: 'watertower', x: -360, z: 980, h: this.heightAt(-360, 980), w: 30, tall: 58, lit: 0 });
    for (let i = 0; i < 3200; i++) {
      const x = (rnd() - 0.5) * 7600, z = rnd() * 8200 - 1100;
      if (Math.abs(x) < 90 && z > -320 && z < 760) continue; // keep the strip clear
      const h = this.heightAt(x, z);
      if (h < b.waterLevel + 1) continue;
      const roll = rnd(), nearRoad = Math.abs(x - this.roadX(z)) < 130;
      if (b.id === 'city' && roll < 0.68) props.push({ kind: 'tower', x, z, h, w: 26 + rnd() * 34, tall: 60 + rnd() * 230, lit: rnd() });
      else if (nearRoad && roll < 0.34) props.push({ kind: 'house', x, z, h, w: 16 + rnd() * 16, tall: 10 + rnd() * 9, lit: rnd() });
      else if (roll < b.treeRate + 0.30) props.push({ kind: 'tree', x, z, h, w: 7 + rnd() * 9, tall: 16 + rnd() * 26 });
      else if (roll < b.treeRate + 0.40) props.push({ kind: 'house', x, z, h, w: 16 + rnd() * 15, tall: 10 + rnd() * 9, lit: rnd() });
      else if (roll < b.treeRate + 0.44) props.push({ kind: 'rock', x, z, h, w: 10 + rnd() * 20, tall: 8 + rnd() * 18 });
      else if (roll < b.treeRate + 0.47) props.push({ kind: 'windmill', x, z, h, w: 9, tall: 34 + rnd() * 16, lit: rnd() });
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
