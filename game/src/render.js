// render.js — a software 3D renderer on Canvas2D: projected terrain
// mesh with field patchwork and water, runway, rings, pads, flares,
// trees/houses/towers, sky, weather, and a built-looking aircraft in
// chase, cockpit and tower cameras. Zero image assets.
import { mulberry } from './world.js';
import { STRIPS } from './ledger.js';

const D = Math.PI / 180;
export function makeCamera(plane, mode, t) {
  const h = plane.heading * D, p = plane.pitch * D * 0.55;
  let pos, lookPitch = p;
  if (mode === 'cockpit') pos = { x: plane.x, y: plane.y + 2.2, z: plane.z };
  else if (mode === 'tower') pos = { x: plane.x + Math.cos(h) * 150, y: plane.y + 46, z: plane.z - Math.sin(h) * 150 };
  else pos = { x: plane.x - Math.sin(h) * 40, y: plane.y + 13.5, z: plane.z - Math.cos(h) * 40 };
  const f = { x: Math.sin(h) * Math.cos(lookPitch), y: Math.sin(lookPitch), z: Math.cos(h) * Math.cos(lookPitch) };
  const r = { x: Math.cos(h), y: 0, z: -Math.sin(h) };
  const u = { x: -Math.sin(h) * Math.sin(lookPitch), y: Math.cos(lookPitch), z: -Math.cos(h) * Math.sin(lookPitch) };
  return { pos, f, r, u, roll: mode === 'chase' ? plane.roll * D * 0.55 : plane.roll * D * 0.8 };
}
export function projector(cam, W, H) {
  const focal = H * 1.02, cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
  return (x, y, z) => {
    const dx = x - cam.pos.x, dy = y - cam.pos.y, dz = z - cam.pos.z;
    const cz = dx * cam.f.x + dy * cam.f.y + dz * cam.f.z;
    if (cz < 3) return null;
    let cx = dx * cam.r.x + dy * cam.r.y + dz * cam.r.z;
    let cy = dx * cam.u.x + dy * cam.u.y + dz * cam.u.z;
    const rx = cx * cr - cy * sr, ry = cx * sr + cy * cr;
    return { x: W / 2 + rx / cz * focal, y: H * 0.47 - ry / cz * focal, z: cz, s: focal / cz };
  };
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = v => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16 & 255)},${c(n >> 8 & 255)},${c(n & 255)})`;
}
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = s => Math.round((pa >> s & 255) * (1 - t) + (pb >> s & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export function drawSky(ctx, W, H, biome, weather, t, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, biome.sky[0]); g.addColorStop(1, biome.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rnd = mulberry(seed + 99);
  if (biome.night > 0.4) { // stars
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 170; i++) { const x = rnd() * W, y = rnd() * H * 0.5; ctx.fillRect(x, y, rnd() < 0.12 ? 2.4 : 1.3, 1.3); }
  }
  const sx = W * 0.78, sy = H * (biome.night > 0.7 ? 0.14 : 0.17);
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
  glow.addColorStop(0, biome.sun); glow.addColorStop(0.25, biome.sun + '88'); glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow; ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = biome.sun; ctx.beginPath(); ctx.arc(sx, sy, biome.night > 0.7 ? 21 : 30, 0, 7); ctx.fill();
  if (biome.night > 0.7) { ctx.fillStyle = biome.sky[0]; ctx.beginPath(); ctx.arc(sx + 11, sy - 6, 18, 0, 7); ctx.fill(); }
  // clouds: seeded puffs drifting with the wind
  const cloudCol = weather.rain > 0.4 ? 'rgba(70,82,98,.88)' : biome.night > 0.5 ? 'rgba(40,52,92,.8)' : 'rgba(255,255,255,.88)';
  ctx.fillStyle = cloudCol;
  for (let i = 0; i < 26; i++) {
    const cx = ((rnd() * 1.4 + t * 0.004 * (weather.wind / 8)) % 1.3 - 0.15) * W;
    const cy = 18 + rnd() * H * 0.22, cw = 64 + rnd() * 130;
    for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.ellipse(cx + (j - 2) * cw * 0.22, cy + Math.sin(j * 2.1) * 7, cw * 0.30, cw * 0.11, 0, 0, 7); ctx.fill(); }
  }
  // far ridge silhouette
  ctx.fillStyle = mix(biome.high, biome.fog, 0.55); ctx.beginPath(); ctx.moveTo(0, H * 0.52);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x, H * 0.52 - (Math.sin(x * 0.008 + seed) * 0.5 + Math.sin(x * 0.021 + seed * 2) * 0.5 + 1) * H * 0.075);
  ctx.lineTo(W, H * 0.56); ctx.lineTo(0, H * 0.56); ctx.closePath(); ctx.fill();
  // ground haze below the ridge so the horizon never shows bare sky
  const hg = ctx.createLinearGradient(0, H * 0.50, 0, H);
  hg.addColorStop(0, mix(biome.mid, biome.fog, 0.72)); hg.addColorStop(1, mix(biome.low, biome.fog, 0.25));
  ctx.fillStyle = hg; ctx.fillRect(0, H * 0.52, W, H * 0.48);
}

export function drawTerrain(ctx, W, H, world, plane, proj, weather) {
  const b = world.biome, step = 82, ext = 2050;
  const cx0 = Math.round(plane.x / step) * step, cz0 = Math.round(plane.z / step) * step;
  const quads = [];
  for (let gx = -ext; gx < ext; gx += step) for (let gz = -ext; gz < ext; gz += step) {
    const x = cx0 + gx, z = cz0 + gz;
    const corners = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]]
      .map(([px, pz]) => { const h = world.heightAt(px, pz); return { px, pz, h, p: proj(px, Math.max(h, b.waterLevel), pz) }; });
    if (corners.some(c => !c.p)) continue;
    const depth = corners.reduce((a, c) => a + c.p.z, 0) / 4;
    if (depth > 3300) continue;
    quads.push({ corners, depth, x, z });
  }
  quads.sort((a, b2) => b2.depth - a.depth);
  for (const q of quads) {
    const hAvg = q.corners.reduce((a, c) => a + c.h, 0) / 4;
    let col;
    if (hAvg < b.waterLevel) col = b.water;
    else if (hAvg > b.amp * 0.86) col = b.peak;
    else if (hAvg > b.amp * 0.55) col = b.high;
    else if (hAvg > b.amp * 0.28) col = b.mid;
    else { const fi = Math.abs(Math.floor(q.x / 246) * 7 + Math.floor(q.z / 246) * 13 + Math.floor(q.x/82)) % b.field.length; col = b.field[fi]; }
    const slope = Math.abs(q.corners[0].h - q.corners[2].h) / step;
    const fogT = Math.min(0.82, Math.max(0, (q.depth - 700) / 2600) * (0.5 + weather.fog));
    ctx.fillStyle = shade(col, 1 - Math.min(0.38, slope * 0.55));
    ctx.beginPath();
    q.corners.forEach((c, i) => i ? ctx.lineTo(c.p.x, c.p.y) : ctx.moveTo(c.p.x, c.p.y));
    ctx.closePath(); ctx.fill();
    if (fogT > 0.03) { ctx.globalAlpha = fogT; ctx.fillStyle = b.fog; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = 'rgba(20,40,30,.22)'; ctx.lineWidth = 1; ctx.stroke();
    if (hAvg >= b.waterLevel && hAvg < b.amp * 0.3 && q.depth < 1250) { // crop rows + hedgerow edge
      const c0 = q.corners[0].p, c1 = q.corners[1].p, c2 = q.corners[2].p, c3 = q.corners[3].p;
      ctx.strokeStyle = 'rgba(24,58,28,.30)'; ctx.lineWidth = Math.max(1, q.corners[0].p.s * 0.55);
      for (let r2 = 1; r2 < 4; r2++) { const f = r2 / 4; ctx.beginPath();
        ctx.moveTo(c0.x + (c3.x - c0.x) * f, c0.y + (c3.y - c0.y) * f);
        ctx.lineTo(c1.x + (c2.x - c1.x) * f, c1.y + (c2.y - c1.y) * f); ctx.stroke(); }
      if ((Math.floor(q.x / 246) + Math.floor(q.z / 246)) % 3 === 0) {
        ctx.strokeStyle = 'rgba(18,72,34,.75)'; ctx.lineWidth = Math.max(1.6, q.corners[0].p.s * 1.1);
        ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.stroke(); }
    }
    if (hAvg < b.waterLevel && q.depth < 1500) { // water sparkle
      ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.4; ctx.beginPath();
      const c0 = q.corners[0].p, c2 = q.corners[2].p;
      ctx.moveTo(c0.x + 6, (c0.y + c2.y) / 2); ctx.lineTo(c2.x - 6, (c0.y + c2.y) / 2 - 3); ctx.stroke();
    }
  }
}

export function drawRunway(ctx, world, proj, t) {
  const gy = (x, z) => world.heightAt(x, z) + 0.6;
  const strip = [[-17, -240], [17, -240], [17, 460], [-17, 460]].map(([x, z]) => proj(x, gy(x, z), z));
  if (strip.some(p => !p)) return;
  ctx.fillStyle = '#2c3038'; ctx.beginPath();
  strip.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f4f6f8'; ctx.lineWidth = 2.4; ctx.stroke();
  for (let z = -200; z < 450; z += 64) { // centreline dashes
    const a = proj(0, gy(0, z), z), b2 = proj(0, gy(0, z + 34), z + 34);
    if (!a || !b2) continue;
    ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = Math.max(1.4, a.s * 1.5);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) { // threshold piano keys
    const a = proj(i * 4.4, gy(i * 4.4, -228), -228), b2 = proj(i * 4.4, gy(i * 4.4, -168), -168);
    if (!a || !b2) continue;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.6, a.s * 2.1);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
  }
  for (let z = -240; z <= 460; z += 70) for (const sx of [-20, 20]) { // edge lights
    const p = proj(sx, gy(sx, z) + 1.2, z); if (!p) continue;
    ctx.fillStyle = Math.sin(t * 3 + z) > 0 ? '#ffe98a' : '#ffb84d';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, p.s * 1.1), 0, 7); ctx.fill();
  }
}

export function drawProps(ctx, world, plane, proj) {
  const b = world.biome;
  const near = world.props.filter(p => Math.hypot(p.x - plane.x, p.z - plane.z) < 2400)
    .map(p => ({ p, s: proj(p.x, p.h, p.z) })).filter(o => o.s).sort((a, b2) => b2.s.z - a.s.z);
  for (const { p, s } of near) {
    const w = p.w * s.s, tall = p.tall * s.s;
    if (w < 1.2) continue;
    if (p.kind === 'tree') {
      ctx.fillStyle = '#4a3421'; ctx.fillRect(s.x - w * 0.06, s.y - tall * 0.3, w * 0.12, tall * 0.3);
      ctx.fillStyle = b.tree;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - tall * 0.52, w * 0.62, tall * 0.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = shade(b.tree, 1.45);
      ctx.beginPath(); ctx.ellipse(s.x - w * 0.18, s.y - tall * 0.68, w * 0.34, tall * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = b.tree;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); const tw = w * (1 - i * 0.26), ty = s.y - tall * (0.25 + i * 0.26);
        ctx.moveTo(s.x - tw / 2, ty); ctx.lineTo(s.x + tw / 2, ty); ctx.lineTo(s.x, ty - tall * 0.42); ctx.closePath(); ctx.fill(); }
    } else if (p.kind === 'house') {
      ctx.fillStyle = b.night > 0.5 ? '#2a3350' : '#e8dcc4'; ctx.fillRect(s.x - w / 2, s.y - tall, w, tall);
      ctx.fillStyle = '#a8432e'; ctx.beginPath(); ctx.moveTo(s.x - w * 0.58, s.y - tall); ctx.lineTo(s.x + w * 0.58, s.y - tall); ctx.lineTo(s.x, s.y - tall * 1.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd84d'; ctx.fillRect(s.x - w * 0.28, s.y - tall * 0.62, w * 0.18, tall * 0.24); ctx.fillRect(s.x + w * 0.12, s.y - tall * 0.62, w * 0.18, tall * 0.24);
    } else if (p.kind === 'tower') {
      ctx.fillStyle = '#141c34'; ctx.fillRect(s.x - w / 2, s.y - tall, w, tall);
      ctx.fillStyle = '#232f52'; ctx.fillRect(s.x - w / 2, s.y - tall, w * 0.3, tall);
      const cols = 4, rows = Math.max(3, Math.floor(p.tall / 26));
      for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < rows; ry++) {
        if (Math.sin(p.lit * 91 + cx * 7 + ry * 13) < -0.1) continue;
        ctx.fillStyle = (cx + ry) % 5 === 0 ? '#7ae8ff' : '#ffd84d';
        ctx.fillRect(s.x - w / 2 + (cx + 0.25) * w / cols, s.y - tall + (ry + 0.3) * tall / rows, w / cols * 0.5, tall / rows * 0.45);
      }
      ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(s.x, s.y - tall - 2, Math.max(1.4, s.s), 0, 7); ctx.fill();
    } else if (p.kind === 'hangar') {
      ctx.fillStyle = '#8a94a4'; ctx.beginPath();
      ctx.moveTo(s.x - w / 2, s.y); ctx.lineTo(s.x - w / 2, s.y - tall * 0.55);
      ctx.quadraticCurveTo(s.x, s.y - tall * 1.25, s.x + w / 2, s.y - tall * 0.55);
      ctx.lineTo(s.x + w / 2, s.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#39445c'; ctx.fillRect(s.x - w * 0.3, s.y - tall * 0.62, w * 0.6, tall * 0.62);
      ctx.fillStyle = '#ffd84d'; ctx.fillRect(s.x - w * 0.3, s.y - tall * 0.68, w * 0.6, Math.max(2, tall * 0.07));
    } else if (p.kind === 'spire') {
      ctx.fillStyle = '#e8dcc4'; ctx.fillRect(s.x - w / 2, s.y - tall * 0.55, w, tall * 0.55);
      ctx.fillStyle = '#a8432e'; ctx.beginPath();
      ctx.moveTo(s.x - w * 0.62, s.y - tall * 0.55); ctx.lineTo(s.x + w * 0.62, s.y - tall * 0.55);
      ctx.lineTo(s.x, s.y - tall); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(s.x, s.y - tall * 0.72, Math.max(2, w * 0.16), 0, 7); ctx.fill();
    } else if (p.kind === 'watertower') {
      ctx.strokeStyle = '#5a4632'; ctx.lineWidth = Math.max(2, w * 0.09);
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s.x + sx * w * 0.42, s.y); ctx.lineTo(s.x + sx * w * 0.2, s.y - tall * 0.72); ctx.stroke(); }
      ctx.fillStyle = '#2e7fc2'; ctx.beginPath(); ctx.ellipse(s.x, s.y - tall * 0.85, w * 0.52, tall * 0.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#a8432e'; ctx.beginPath(); ctx.moveTo(s.x - w * 0.55, s.y - tall * 0.92);
      ctx.lineTo(s.x + w * 0.55, s.y - tall * 0.92); ctx.lineTo(s.x, s.y - tall * 1.18); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'windmill') {
      ctx.strokeStyle = '#6e5a42'; ctx.lineWidth = Math.max(1.6, w * 0.16);
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - tall); ctx.stroke();
      ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = Math.max(1.6, w * 0.2);
      for (let i = 0; i < 3; i++) { const a = performance.now() / 420 + i * 2.09 + (p.lit || 0) * 6;
        ctx.beginPath(); ctx.moveTo(s.x, s.y - tall);
        ctx.lineTo(s.x + Math.cos(a) * tall * 0.42, s.y - tall + Math.sin(a) * tall * 0.42); ctx.stroke(); }
    } else { // rock
      ctx.fillStyle = shade(b.high, 0.8); ctx.beginPath();
      ctx.moveTo(s.x - w / 2, s.y); ctx.lineTo(s.x - w * 0.2, s.y - tall); ctx.lineTo(s.x + w * 0.24, s.y - tall * 0.78); ctx.lineTo(s.x + w / 2, s.y); ctx.closePath(); ctx.fill();
    }
  }
}

export function drawObjectives(ctx, state, proj, t) {
  const { targets, nextIdx, mission } = state;
  targets.forEach((tg, i) => {
    if (i < nextIdx || i > nextIdx + 2) return; // only the live chain ahead
    const p = proj(tg.x, tg.y, tg.z); if (!p || p.z > 4200) return;
    const isNext = i === nextIdx, r = tg.r * p.s;
    if (mission.sortie === 'rings' || mission.sortie === 'canyon') {
      ctx.lineWidth = Math.max(2.5, r * 0.085);
      ctx.strokeStyle = tg.done ? 'rgba(74,222,128,.9)' : isNext ? '#ffd84d' : 'rgba(94,234,255,.75)';
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = isNext ? 18 : 7;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.96, 0, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.lineWidth = Math.max(1.2, r * 0.03); ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.88, r * 0.84, 0, 0, 7); ctx.stroke();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 0.8; // orbiting chevron studs
        ctx.fillStyle = isNext ? '#fff3b0' : 'rgba(190,240,255,.8)';
        ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.96, Math.max(2.4, r * 0.055), 0, 7); ctx.fill(); }
      if (isNext) { ctx.fillStyle = '#ffd84d'; ctx.font = `bold ${Math.max(15, r * 0.36)}px system-ui`;
        ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 6;
        ctx.fillText('◎ ' + (i + 1) + ' · ' + Math.round(p.z) + 'm', p.x, p.y - r - 12); ctx.shadowBlur = 0; }
      if (tg.done) { ctx.fillStyle = '#4ade80'; ctx.font = `bold ${Math.max(14, r * 0.5)}px system-ui`;
        ctx.textAlign = 'center'; ctx.fillText('✓', p.x, p.y + r * 0.18); }
    } else {
      // ground target: pad / flare / landmark with a light column
      const gy = state.world.heightAt(tg.x, tg.z);
      const g = proj(tg.x, gy + 1, tg.z), top = proj(tg.x, gy + 190, tg.z);
      if (!g || !top) return;
      const col = tg.done ? '#4ade80' : mission.sortie === 'rescue' ? '#ff8a3c' : isNext ? '#ffd84d' : '#5eeaff';
      const grad = ctx.createLinearGradient(g.x, g.y, top.x, top.y);
      grad.addColorStop(0, col + 'cc'); grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad; const bw = Math.max(3, tg.r * g.s * 0.5);
      ctx.fillRect(g.x - bw / 2, top.y, bw, g.y - top.y);
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, tg.r * g.s * 0.07);
      ctx.beginPath(); ctx.ellipse(g.x, g.y, tg.r * g.s, tg.r * g.s * 0.34, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(g.x, g.y, tg.r * g.s * 0.55, tg.r * g.s * 0.19, 0, 0, 7); ctx.stroke();
      if (mission.sortie === 'rescue' && !tg.done) {
        ctx.fillStyle = '#ff6a1e'; ctx.beginPath(); ctx.arc(g.x, g.y - 6, Math.max(3, g.s * 4), 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(60,60,66,.55)';
        for (let s2 = 0; s2 < 4; s2++) { ctx.beginPath(); ctx.arc(g.x + Math.sin(t + s2) * 7, g.y - 22 - s2 * 20, 7 + s2 * 4, 0, 7); ctx.fill(); }
      }
      if (isNext) { ctx.fillStyle = col; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('▼ ' + Math.round(p.z) + 'm', g.x, top.y + 6); }
    }
  });
  for (const c of state.crates || []) { // falling cargo
    const p = proj(c.x, c.y, c.z); if (!p) continue;
    const s = Math.max(3, 7 * p.s);
    ctx.fillStyle = '#c98a4a'; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    ctx.strokeStyle = '#7a5226'; ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.beginPath();
    ctx.arc(p.x, p.y - s * 0.9, s * 0.85, Math.PI, 0); ctx.stroke(); // parachute
  }
}

// The aircraft, drawn as a built machine: tapered fuselage, wing with
// ailerons, tail feathers, canopy glass, spinning prop, gear, nav lights.
export function drawAircraft(ctx, W, H, plane, mode, t) {
  if (mode === 'cockpit') return drawCockpit(ctx, W, H, plane, t);
  const spec = plane.spec, cx = W / 2, cy = H * 0.615 + Math.sin(plane.pitch * D) * -26;
  const scale = mode === 'tower' ? 0.42 : 1;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-plane.roll * D * 0.62); ctx.scale(scale * 1.08, scale * 0.66); // foreshortened chase view
  // shadow of the wing on nothing — exhaust puffs first
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-14 - i * 16, 26 + i * 5, 7 + i * 4, 4 + i * 2, 0, 0, 7); ctx.fill(); }
  // main wing (behind fuselage), dihedral from bank
  const wingY = 6, span = 252;
  ctx.fillStyle = spec.wing;
  ctx.beginPath(); ctx.moveTo(-span, wingY + 16); ctx.lineTo(-34, wingY - 8); ctx.lineTo(34, wingY - 8); ctx.lineTo(span, wingY + 16);
  ctx.lineTo(span - 12, wingY + 48); ctx.lineTo(30, wingY + 30); ctx.lineTo(-30, wingY + 30); ctx.lineTo(-span + 12, wingY + 48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.trim;
  ctx.fillRect(-span, wingY + 14, 36, 20); ctx.fillRect(span - 36, wingY + 14, 36, 20);
  ctx.strokeStyle = 'rgba(20,28,44,.35)'; ctx.lineWidth = 2;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 92, wingY + 2); ctx.lineTo(sx * 92, wingY + 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 168, wingY + 8); ctx.lineTo(sx * 168, wingY + 30); ctx.stroke(); }
  // fuselage: nose away from us, tail toward us, tapering both ways
  const fus = ctx.createLinearGradient(-34, 0, 34, 0);
  fus.addColorStop(0, shade(spec.body, 0.72)); fus.addColorStop(0.5, spec.body); fus.addColorStop(1, shade(spec.body, 0.8));
  ctx.fillStyle = fus; ctx.beginPath();
  ctx.moveTo(0, -96); ctx.bezierCurveTo(32, -78, 40, -30, 37, 22); ctx.bezierCurveTo(33, 62, 20, 92, 0, 100);
  ctx.bezierCurveTo(-20, 92, -33, 62, -37, 22); ctx.bezierCurveTo(-40, -30, -32, -78, 0, -96); ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.trim; ctx.fillRect(-37, 34, 74, 13); // cheatline
  // canopy glass with a sky reflection
  const glass = ctx.createLinearGradient(0, -72, 0, -6);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.55, '#3a6ea8'); glass.addColorStop(1, '#16283e');
  ctx.fillStyle = glass; ctx.beginPath(); ctx.ellipse(0, -40, 21, 29, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-7, -56, 5.5, 15, 0.35, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,24,40,.6)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(0, -40, 21, 29, 0, 0, 7); ctx.stroke();
  // horizontal stabiliser + fin with rudder stripe
  ctx.fillStyle = spec.wing; ctx.beginPath();
  ctx.moveTo(-86, 84); ctx.lineTo(0, 70); ctx.lineTo(86, 84); ctx.lineTo(76, 100); ctx.lineTo(-76, 100); ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.body; ctx.beginPath();
  ctx.moveTo(-5, 98); ctx.lineTo(0, 34); ctx.lineTo(9, 40); ctx.lineTo(8, 98); ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.trim; ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(9, 40); ctx.lineTo(8.6, 62); ctx.lineTo(0.6, 56); ctx.closePath(); ctx.fill();
  // registration on the wing
  ctx.fillStyle = 'rgba(22,34,54,.75)'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('WL-' + spec.id.slice(0, 3).toUpperCase(), -128, wingY + 24);
  // gear legs + wheels when down
  if (plane.gear) { ctx.strokeStyle = '#2a3038'; ctx.lineWidth = 5;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 26, 30); ctx.lineTo(sx * 42, 66); ctx.stroke();
      ctx.fillStyle = '#161a20'; ctx.beginPath(); ctx.ellipse(sx * 44, 74, 10, 13, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#c8ccd4'; ctx.beginPath(); ctx.arc(sx * 44, 74, 4.4, 0, 7); ctx.fill(); } }
  // prop disc + blades at the nose
  ctx.fillStyle = 'rgba(220,232,244,.16)'; ctx.beginPath(); ctx.ellipse(0, -98, 58, 13, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,36,48,.85)'; ctx.lineWidth = 5;
  for (let i = 0; i < spec.prop; i++) { const a = plane.propAngle + i * Math.PI * 2 / spec.prop;
    ctx.beginPath(); ctx.moveTo(0, -98); ctx.lineTo(Math.cos(a) * 56, -98 + Math.sin(a) * 12); ctx.stroke(); }
  ctx.fillStyle = spec.trim; ctx.beginPath(); ctx.ellipse(0, -98, 9, 7, 0, 0, 7); ctx.fill();
  // roundels, wing stripes, panel lines, antenna mast, pitot tube
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#2e5a9e'; ctx.beginPath(); ctx.ellipse(sx * 196, wingY + 27, 19, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(sx * 196, wingY + 27, 12.5, 7.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8452c'; ctx.beginPath(); ctx.ellipse(sx * 196, wingY + 27, 6, 3.6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = spec.body; ctx.fillRect(sx * 128 - 7, wingY + 2, 14, 34);
    ctx.strokeStyle = 'rgba(20,28,44,.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sx * 54, wingY - 4); ctx.lineTo(sx * 54, wingY + 30); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,28,44,.45)'; ctx.lineWidth = 1.8;
  for (const yy of [-62, -18, 20, 58]) { ctx.beginPath(); ctx.moveTo(-34, yy); ctx.quadraticCurveTo(0, yy + 7, 34, yy); ctx.stroke(); }
  ctx.strokeStyle = '#22304a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 30); ctx.stroke(); // antenna wire mast
  ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(0, -4, 3.4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(22,34,54,.8)'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(spec.name.toUpperCase(), 128, wingY + 24);
  // nav lights: red left, green right, white tail strobe
  const blink = Math.sin(t * 5.2) > 0.55;
  ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(-span + 4, wingY + 20, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#2ee66b'; ctx.beginPath(); ctx.arc(span - 4, wingY + 20, 5, 0, 7); ctx.fill();
  if (blink) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 101, 5.5, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawCockpit(ctx, W, H, plane, t) {
  // nose + spinning prop over the panel
  ctx.fillStyle = shade(plane.spec.body, 0.92); ctx.beginPath();
  ctx.moveTo(W / 2 - 120, H); ctx.quadraticCurveTo(W / 2, H * 0.66, W / 2 + 120, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(220,232,244,.15)'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.72, 150, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,36,48,.8)'; ctx.lineWidth = 7;
  for (let i = 0; i < plane.spec.prop; i++) { const a = plane.propAngle + i * Math.PI * 2 / plane.spec.prop;
    ctx.beginPath(); ctx.moveTo(W / 2, H * 0.72); ctx.lineTo(W / 2 + Math.cos(a) * 148, H * 0.72 + Math.sin(a) * 29); ctx.stroke(); }
  // glareshield + panel
  ctx.fillStyle = '#171d29'; ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H * 0.845); ctx.quadraticCurveTo(W / 2, H * 0.775, W, H * 0.845); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#39445c'; ctx.lineWidth = 3; ctx.stroke();
}


// River, roads, cloud shadows and the 24 ledger strips, painted on the
// terrain so the world reads inhabited from the chase camera.
export function drawGroundDetail(ctx, world, plane, proj, t) {
  const ribbon = (centreX, halfW, col, alpha) => {
    for (let z = Math.floor((plane.z - 500) / 160) * 160; z < plane.z + 3400; z += 160) {
      const pts = [[centreX(z) - halfW, z], [centreX(z) + halfW, z],
                   [centreX(z + 160) + halfW, z + 160], [centreX(z + 160) - halfW, z + 160]]
        .map(([x, zz]) => proj(x, Math.max(world.heightAt(x, zz), world.biome.waterLevel) + 0.8, zz));
      if (pts.some(p => !p)) continue;
      ctx.globalAlpha = alpha; ctx.fillStyle = col; ctx.beginPath();
      pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
  };
  if (world.biome.id !== 'city') {
    ribbon(z => world.riverX(z), 46, '#7ab648', 0.55);              // green banks
    ribbon(z => world.riverX(z), 34, world.biome.water, 0.95);      // the river itself
    ribbon(z => world.riverX(z) - 8, 7, 'rgba(255,255,255,.75)', 0.5); // sun glitter lane
  }
  ribbon(z => world.roadX(z), 13, '#4a4238', 0.92);                // coast road
  ribbon(z => world.roadX(z), 1.6, '#ffd84d', 0.9);                // its centreline
  ribbon(z => -world.roadX(z + 900) * 0.7, 10, '#5a5044', 0.85);   // inland lane
  // drifting cloud shadows: soft dark pools sliding over the fields
  const rnd = mulberry(world.seed + 555);
  for (let i = 0; i < 9; i++) {
    const x = plane.x + (rnd() - 0.5) * 3200 + Math.sin(t * 0.05 + i) * 120;
    const z = plane.z + rnd() * 3000 - 300;
    const p = proj(x, world.heightAt(x, z) + 1.5, z); if (!p) continue;
    ctx.fillStyle = 'rgba(16,34,52,.20)'; ctx.beginPath();
    ctx.ellipse(p.x, p.y, 190 * p.s, 52 * p.s, 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(16,34,52,.14)'; ctx.beginPath();
    ctx.ellipse(p.x + 90 * p.s, p.y + 14 * p.s, 130 * p.s, 38 * p.s, 0.2, 0, 7); ctx.fill();
  }
  // the 24 ledger strips in the world, labelled when close enough
  for (const strip of STRIPS.filter(st => st.biome === world.biome.id)) {
    const d = Math.hypot(strip.x - plane.x, strip.z - plane.z);
    if (d > 3600) continue;
    const a = strip.heading * D, dx = Math.sin(a), dz = Math.cos(a), px2 = Math.cos(a), pz2 = -Math.sin(a);
    const L = strip.length / 2, Wd = 17;
    const corners = [[-Wd, -L], [Wd, -L], [Wd, L], [-Wd, L]].map(([u, v]) => {
      const x = strip.x + px2 * u + dx * v, z = strip.z + pz2 * u + dz * v;
      return proj(x, world.heightAt(x, z) + 1, z);
    });
    if (corners.some(p => !p)) continue;
    ctx.fillStyle = strip.surface === 'ice' ? '#dfeaf2' : strip.surface === 'sand' ? '#e6d29a' : '#33383f';
    ctx.beginPath(); corners.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,216,77,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
    const c = proj(strip.x, world.heightAt(strip.x, strip.z) + 26, strip.z);
    if (c && d < 2400) { ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 5;
      ctx.fillText('▬ ' + strip.name, c.x, c.y); ctx.shadowBlur = 0; }
  }
}

// Traffic: two distant airliners with contrails and a bird flock, so
// the sky is shared, not empty.
export function drawTraffic(ctx, W, H, t, seed) {
  const rnd = mulberry(seed + 777);
  for (let i = 0; i < 3; i++) {
    const x = ((rnd() + t * (0.006 + i * 0.002)) % 1.25 - 0.12) * W;
    const y = H * (0.13 + rnd() * 0.2), s = 0.55 + rnd() * 0.8, dir = i % 2 ? -1 : 1;
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2.4 * s; ctx.beginPath();
    ctx.moveTo(x - dir * 130 * s, y + 4); ctx.lineTo(x - dir * 16 * s, y); ctx.stroke();
    ctx.fillStyle = 'rgba(240,246,252,.95)';
    ctx.beginPath(); ctx.ellipse(x, y, 17 * s, 4.4 * s, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 2 * s, y); ctx.lineTo(x - 12 * s, y + 11 * s); ctx.lineTo(x + 4 * s, y + 2 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8452c'; ctx.beginPath();
    ctx.moveTo(x - dir * 15 * s, y); ctx.lineTo(x - dir * 21 * s, y - 8 * s); ctx.lineTo(x - dir * 11 * s, y - 1); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(24,36,52,.85)'; ctx.lineWidth = 2;
  for (let i = 0; i < 11; i++) {
    const bx = W * 0.16 + (i % 6) * 30 + Math.sin(t * 0.7 + i) * 8, by = H * 0.24 + Math.floor(i / 6) * 20 + (i % 3) * 7;
    const flap = Math.sin(t * 9 + i * 1.7) * 4;
    ctx.beginPath(); ctx.moveTo(bx - 8, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx + 8, by - flap); ctx.stroke();
  }
}

// Soft aircraft shadow tracking over the fields below.
export function drawPlaneShadow(ctx, world, plane, proj) {
  const gy = world.heightAt(plane.x, plane.z);
  const p = proj(plane.x + 26, gy + 1.2, plane.z + 18); if (!p) return;
  const agl = Math.max(20, plane.y - gy), s = Math.max(0.35, 1 - agl / 900);
  ctx.fillStyle = `rgba(10,24,18,${0.34 * s})`;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 120 * p.s * s + 8, 26 * p.s * s + 3, 0.15, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 30 * p.s * s + 4, 62 * p.s * s + 4, 0.15, 0, 7); ctx.fill();
}

export function drawWeather(ctx, W, H, weather, t, seed) {
  if (weather.rain > 0) {
    const rnd = mulberry(seed + Math.floor(t * 14));
    const snow = weather.id === 'snow' || weather.id === 'ash';
    ctx.strokeStyle = snow ? 'rgba(255,255,255,.85)' : 'rgba(190,220,255,.55)';
    ctx.lineWidth = snow ? 2.6 : 1.6; ctx.beginPath();
    const n = Math.floor(weather.rain * 260);
    for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * H;
      if (snow) { ctx.moveTo(x, y); ctx.lineTo(x + 2, y + 2); }
      else { ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 26); } }
    ctx.stroke();
  }
  if (weather.id === 'storm' && Math.sin(t * 0.9) > 0.985) { // lightning flash
    ctx.fillStyle = 'rgba(235,242,255,.5)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#fff8c8'; ctx.lineWidth = 3.4; ctx.beginPath();
    let x = W * 0.66, y = 0; ctx.moveTo(x, y);
    while (y < H * 0.5) { x += Math.sin(y * 0.05 + t) * 26; y += 44; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}
