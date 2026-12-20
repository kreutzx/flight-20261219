import { SEASONS, STRIPS, FRONTS, CONTRACTS, REFITS } from './ledger.js';
// hud.js — instruments that look flown: compass ribbon, speed and
// altitude tapes, a six-gauge panel (airspeed, horizon, altimeter,
// heading, VSI, fuel), minimap with course, objective banner, warnings.
const D = Math.PI / 180;
function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(10,16,28,.78)'; ctx.strokeStyle = 'rgba(140,190,235,.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function gauge(ctx, cx, cy, r, label, frac, text, col = '#7ae8ff') {
  ctx.fillStyle = '#0d1524'; ctx.strokeStyle = '#546a8c'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke();
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#e8f2fc' : '#7a90b2'; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.3;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
    ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94); ctx.stroke(); }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = col; ctx.lineWidth = 3.4; ctx.beginPath();
  ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); ctx.stroke();
  ctx.fillStyle = '#e8f2fc'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
  ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#9fc4e8';
  ctx.fillText(label, cx, cy + r * 0.58);
  ctx.font = 'bold 13px system-ui'; ctx.fillStyle = '#ffffff'; ctx.fillText(text, cx, cy + r * 0.86);
}
function horizon(ctx, cx, cy, r, pitch, roll) {
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-roll * D); ctx.translate(0, pitch * r / 30);
  ctx.fillStyle = '#3a8ad8'; ctx.fillRect(-r * 1.6, -r * 1.8, r * 3.2, r * 1.8);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.8);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 1.6, 0); ctx.lineTo(r * 1.6, 0); ctx.stroke();
  ctx.lineWidth = 1.4;
  for (const p of [-20, -10, 10, 20]) { const y = -p * r / 30, w = p % 20 === 0 ? r * 0.5 : r * 0.3;
    ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#546a8c'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3.4; ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy); ctx.lineTo(cx - r * 0.16, cy); ctx.lineTo(cx, cy + r * 0.14);
  ctx.lineTo(cx + r * 0.16, cy); ctx.lineTo(cx + r * 0.55, cy); ctx.stroke();
  ctx.fillStyle = '#9fc4e8'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('HORIZON', cx, cy + r * 0.86);
}

export function drawHud(ctx, W, H, state) {
  const { plane, mission, targets, nextIdx, score, elapsed } = state;
  const heading = ((plane.heading % 360) + 360) % 360;
  // compass ribbon
  panel(ctx, W / 2 - 230, 14, 460, 44);
  ctx.save(); ctx.beginPath(); ctx.roundRect(W / 2 - 230, 14, 460, 44, 12); ctx.clip();
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 5) {
    const deg = Math.round((heading + d) / 5) * 5, x = W / 2 + (deg - heading) * 3.4;
    const norm = ((deg % 360) + 360) % 360;
    ctx.strokeStyle = '#7a90b2'; ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, norm % 30 === 0 ? 34 : 40); ctx.stroke();
    if (norm % 30 === 0) { ctx.fillStyle = norm % 90 === 0 ? '#ffd84d' : '#dcecfc';
      ctx.fillText(norm === 0 ? 'N' : norm === 90 ? 'E' : norm === 180 ? 'S' : norm === 270 ? 'W' : String(norm / 10), x, 31); }
  }
  ctx.restore();
  ctx.fillStyle = '#ffd84d'; ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 58); ctx.lineTo(W / 2 + 8, 58); ctx.lineTo(W / 2, 70); ctx.closePath(); ctx.fill();
  panel(ctx, W / 2 - 74, 62, 148, 34);
  ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
  ctx.fillText('HDG ' + String(Math.round(heading)).padStart(3, '0') + '°', W / 2, 86);

  // ledger strip: season, front, contract and refit you are flying
  panel(ctx, 14, 14, 392, 86);
  ctx.textAlign = 'left'; ctx.font = 'bold 15px system-ui'; ctx.fillStyle = '#ffd84d';
  ctx.fillText(`${SEASONS[state.seasonIdx].icon} ${SEASONS[state.seasonIdx].name} · ${FRONTS[state.card.frontId].system}`, 28, 40);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 14px system-ui';
  ctx.fillText(`✉ ${CONTRACTS[state.card.contractId].name} +${CONTRACTS[state.card.contractId].payout}`, 28, 64, 366);
  ctx.fillStyle = '#9fc4e8';
  ctx.fillText(`⚒ ${REFITS[state.refitIdx].name} (${REFITS[state.refitIdx].blurb}) · ▬ ${STRIPS[state.card.stripId].name}`, 28, 87, 366);

  // speed tape (left) and altitude tape (right)
  const tape = (x, value, unit, step, col) => {
    panel(ctx, x, H * 0.30, 92, H * 0.34);
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, H * 0.30, 92, H * 0.34, 12); ctx.clip();
    ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    for (let i = -4; i <= 4; i++) { const v = Math.round(value / step) * step + i * step;
      const y = H * 0.47 - (v - value) / step * 34;
      ctx.fillStyle = '#dcecfc'; ctx.fillText(String(Math.max(0, v)), x + 46, y + 5);
      ctx.strokeStyle = '#546a8c'; ctx.beginPath(); ctx.moveTo(x + 8, y); ctx.lineTo(x + 22, y); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 4, H * 0.47 - 19, 84, 38, 8); ctx.fill();
    ctx.fillStyle = '#0c1424'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(value)), x + 46, H * 0.47 + 7);
    ctx.fillStyle = '#9fc4e8'; ctx.font = 'bold 11px system-ui'; ctx.fillText(unit, x + 46, H * 0.30 + H * 0.34 + 18);
  };
  tape(16, plane.knots, 'KNOTS', 20, '#7ae8ff');
  tape(W - 108, plane.y * 3.281, 'FEET ALT', 200, '#ffd84d');

  // objective banner
  const done = targets.filter(t => t.done).length;
  panel(ctx, W / 2 - 168, H - 158, 600, 52);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = 'bold 21px system-ui';
  const verb = state.objectiveText;
  ctx.fillText(`${verb}   ${done}/${targets.length}`, W / 2 + 132, H - 126);
  ctx.fillStyle = '#bcd8f4'; ctx.font = 'bold 14px system-ui';
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0'), ss = String(Math.floor(elapsed % 60)).padStart(2, '0');
  ctx.fillText(`${mission.name} · ${state.biomeName} · ${state.weatherName} · ⏱ ${mm}:${ss}/${mission.par}s · SCORE ${score}`, W / 2 + 132, H - 108);

  // six-gauge instrument panel, bottom-left cluster
  panel(ctx, 14, H - 196, 404, 182);
  const gy = H - 128, r = 52;
  gauge(ctx, 74, gy, r, 'AIRSPEED KT', plane.knots / 220, String(Math.round(plane.knots)));
  horizon(ctx, 196, gy, r, plane.pitch, plane.roll);
  gauge(ctx, 318, gy, r, 'ALTIMETER FT', (plane.y * 3.281 % 1000) / 1000, String(Math.round(plane.y * 3.281)), '#ffd84d');
  const gy2 = H - 44;
  // second row is a strip of readouts: VSI, fuel bar, gear/flap lamps
  ctx.textAlign = 'left'; ctx.font = 'bold 14px system-ui';
  ctx.fillStyle = plane.vsi >= 0 ? '#4ade80' : '#ff9a5c';
  ctx.fillText(`VSI ${plane.vsi >= 0 ? '+' : ''}${Math.round(plane.vsi)} ft/min`, 26, gy2 + 16);
  ctx.fillStyle = '#9fc4e8'; ctx.fillText('FUEL', 196, gy2 + 16);
  ctx.fillStyle = '#22304a'; ctx.fillRect(240, gy2 + 4, 96, 13);
  const fuelFrac = plane.fuel / plane.spec.fuel;
  ctx.fillStyle = fuelFrac < 0.18 ? '#ff4d4d' : '#4ade80'; ctx.fillRect(240, gy2 + 4, 96 * fuelFrac, 13);
  ctx.fillStyle = plane.gear ? '#4ade80' : '#546a8c'; ctx.font = 'bold 13px system-ui';
  ctx.fillText(plane.gear ? '● GEAR DN' : '○ GEAR UP', 26, gy2 - 8);
  ctx.fillStyle = plane.flaps ? '#ffd84d' : '#546a8c';
  ctx.fillText(plane.flaps ? '● FLAPS ' + plane.flaps : '○ FLAPS', 128, gy2 - 8);
  ctx.fillStyle = '#9fc4e8';
  ctx.fillText(`THR ${Math.round(plane.throttle * 100)}%  WIND ${state.weather.wind}kt`, 226, gy2 - 8);

  drawMinimap(ctx, W, state);
  // warnings — dark backing pill so the text stays legible over bright
  // sky/snow, flashing border on the stall (the one that kills you).
  ctx.textAlign = 'center';
  const warn = (text, col, size, flash) => {
    ctx.font = `bold ${size}px system-ui`;
    const tw = ctx.measureText(text).width, y = H * 0.24;
    ctx.fillStyle = 'rgba(8,10,18,.72)';
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 18, y - size - 8, tw + 36, size + 24, 10); ctx.fill();
    if (flash && Math.floor(performance.now() / 320) % 2 === 0) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke(); }
    ctx.fillStyle = col; ctx.fillText(text, W / 2, y);
  };
  if (plane.stalled) warn('⚠ STALL — NOSE DOWN, ADD POWER', '#ff4d4d', 34, true);
  else if (plane.agl < 55 && plane.airborne && plane.vsi < -650)
    warn('⚠ SINK RATE', '#ffb84d', 27, false);
  else if (plane.airborne && plane.agl < 90 && state.weather.gust >= 0.7)
    warn(`⚠ WIND SHEAR — GUSTS ${state.weather.wind}KT, KEEP SPEED UP`, '#ffb84d', 24, false);
  if (plane.damage > 0) { ctx.fillStyle = '#ff9a5c'; ctx.font = 'bold 16px system-ui';
    ctx.fillText(`AIRFRAME DAMAGE ${Math.round(plane.damage)}%`, W / 2, 118); }
  if (state.flash && state.flashT > 0) { ctx.fillStyle = '#4ade80'; ctx.font = 'bold 30px system-ui';
    ctx.fillText(state.flash, W / 2, H * 0.30); }
}

function drawMinimap(ctx, W, state) {
  const { plane, targets, nextIdx } = state;
  const mx = W - 196, my = 14, mw = 182, mh = 182;
  panel(ctx, mx, my, mw, mh);
  ctx.save(); ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.clip();
  ctx.fillStyle = 'rgba(18,42,66,.9)'; ctx.fillRect(mx, my, mw, mh);
  const scale = mw / 5200, cx = mx + mw / 2, cy = my + mh / 2;
  const px = (x, z) => [cx + (x - plane.x) * scale, cy - (z - plane.z) * scale];
  for (const strip of STRIPS) { const [x, y] = px(strip.x, strip.z);
    if (x < mx + 4 || x > mx + mw - 4 || y < my + 4 || y > my + mh - 4) continue;
    ctx.fillStyle = strip.id === state.card.stripId ? '#ffd84d' : 'rgba(180,220,255,.75)';
    ctx.fillRect(x - 3, y - 1.4, 6, 2.8); }
  // runway
  const [rx, ry] = px(0, 110); ctx.fillStyle = '#e8f2fc'; ctx.fillRect(rx - 2.4, ry - 26, 4.8, 52);
  ctx.fillStyle = '#9fc4e8'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('RWY', rx, ry + 40);
  targets.forEach((tg, i) => { const [x, y] = px(tg.x, tg.z);
    ctx.fillStyle = tg.done ? '#4ade80' : i === nextIdx ? '#ffd84d' : '#5eeaff';
    ctx.beginPath(); ctx.arc(x, y, i === nextIdx ? 6 : 4, 0, 7); ctx.fill();
    if (i === nextIdx) { ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 10 + Math.sin(performance.now() / 240) * 2.4, 0, 7); ctx.stroke(); } });
  // course line — remaining legs only (completed ones just clutter the
  // map), bright dashed yellow over a dark underlay so it reads against
  // both the sea fill and the target dots.
  const remaining = targets.slice(nextIdx).filter(tg => !tg.done);
  if (remaining.length) {
    const trace = () => { ctx.beginPath(); ctx.moveTo(cx, cy);
      remaining.forEach(tg => { const [x, y] = px(tg.x, tg.z); ctx.lineTo(x, y); }); };
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(6,12,22,.85)'; ctx.lineWidth = 4.2; trace(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,216,77,.95)'; ctx.lineWidth = 2.2; trace(); ctx.stroke();
    ctx.setLineDash([]);
  }
  // own ship arrow
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(plane.heading * D);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.restore();
  ctx.fillStyle = '#9fc4e8'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('MAP · N↑', mx + 10, my + 17);
}
