// screens.js — title / hangar (36 missions, 12 aircraft, counts read
// from the registry), pause, help, victory checklist and crash report.
// Every screen is drawn over the live 3D scene so screenshots always
// show the game itself, never a bare menu on black.
import { MISSIONS, AIRCRAFT, BIOMES, SORTIES, CHAPTERS, COUNTS, sortieById, biomeById, planeById, weatherById } from './registry.js';
import { CONTROLS } from './input.js';

function dim(ctx, W, H, a = 0.42) { ctx.fillStyle = `rgba(6,12,24,${a})`; ctx.fillRect(0, 0, W, H); }
function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,18,34,.92)'; ctx.strokeStyle = 'rgba(122,200,247,.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill(); ctx.stroke();
}
export function drawTitle(ctx, W, H, state) {
  dim(ctx, W, H, 0.30);
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui'; ctx.fillStyle = '#ffd84d';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 14;
  ctx.fillText('WINGLINE COURIER', W / 2, 92); ctx.shadowBlur = 0;
  ctx.font = 'bold 23px system-ui'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('Thread the rings, drop the mail, land her gently', W / 2, 126);
  ctx.font = 'bold 19px system-ui'; ctx.fillStyle = '#ffd84d';
  ctx.fillText(`${COUNTS.missions} missions · ${COUNTS.biomes} biomes · ${COUNTS.aircraft} aircraft · ${COUNTS.sorties} sortie types · ${COUNTS.weathers} weathers · ${COUNTS.targets} targets`, W / 2, 152);
  // mission grid: 6 chapters x 6
  const gx = 46, gy = 186, gw = (W - 92 - 330) / 6, gh = 62;
  CHAPTERS.forEach((ch, ci) => {
    ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(ch.toUpperCase(), gx + ci * gw + gw / 2, gy - 8);
  });
  MISSIONS.forEach((m, i) => {
    const col = Math.floor(i / 6), row = i % 6;
    const x = gx + col * gw + 3, y = gy + row * gh + 3, w = gw - 6, h = gh - 6;
    const sel = i === state.selected, done = state.progress[m.id];
    ctx.fillStyle = sel ? '#ffd84d' : done ? 'rgba(30,90,52,.92)' : 'rgba(16,30,54,.92)';
    ctx.strokeStyle = sel ? '#ffffff' : 'rgba(122,200,247,.4)'; ctx.lineWidth = sel ? 3 : 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#16283e' : '#eaf6ff';
    ctx.font = 'bold 13.5px system-ui';
    ctx.fillText(`${sortieById(m.sortie).icon} ${m.name}`, x + 8, y + 20, w - 14);
    ctx.font = '12px system-ui'; ctx.fillStyle = sel ? '#3a4a63' : '#9fc4e8';
    ctx.fillText(`${biomeById(m.biome).name}`, x + 8, y + 38, w - 14);
    ctx.fillText(done ? `★ ${done}` : `${m.targets} targets · par ${m.par}s`, x + 8, y + 52, w - 14);
  });
  // selected mission + aircraft card
  const m = MISSIONS[state.selected], plane = planeById(m.plane);
  const cx = W - 322, cy = 186;
  card(ctx, cx, cy, 276, 372);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 25px system-ui';
  ctx.fillText(m.name, cx + 18, cy + 38, 242);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 16px system-ui';
  ctx.fillText(`${sortieById(m.sortie).name} · ${biomeById(m.biome).name}`, cx + 18, cy + 64, 242);
  ctx.fillStyle = '#bcd8f4'; ctx.font = '14.5px system-ui';
  wrap(ctx, m.brief, cx + 18, cy + 90, 240, 20);
  wrap(ctx, sortieById(m.sortie).verb + '.', cx + 18, cy + 138, 240, 20);
  ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(`Weather: ${weatherById(m.weather).name} · wind ${weatherById(m.weather).wind}kt`, cx + 18, cy + 196, 242);
  ctx.fillText(`Targets: ${m.targets} · Par: ${m.par}s · Seed ${m.seed}`, cx + 18, cy + 220, 242);
  // aircraft silhouette swatch + stats
  ctx.fillStyle = plane.body; ctx.beginPath(); ctx.roundRect(cx + 18, cy + 238, 240, 44, 10); ctx.fill();
  ctx.fillStyle = plane.wing; ctx.fillRect(cx + 18, cy + 272, 240, 10);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 17px system-ui';
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 4;
  ctx.fillText(`✈ ${plane.name} — ${plane.role}`, cx + 28, cy + 264, 222); ctx.shadowBlur = 0;
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 14px system-ui';
  ctx.fillText(`Top ${plane.top}kt · Agility ${plane.agility.toFixed(2)} · Fuel ${plane.fuel}`, cx + 18, cy + 306, 242);
  ctx.fillText(`Stall ${plane.stall}kt · Climb ${plane.climb.toFixed(2)} · ${plane.prop}-blade prop`, cx + 18, cy + 330, 242);
  const cleared = Object.keys(state.progress).length;
  ctx.fillStyle = '#4ade80'; ctx.font = 'bold 16px system-ui';
  ctx.fillText(`Campaign: ${cleared}/${COUNTS.missions} cleared · ${COUNTS.targets} targets total`, cx + 18, cy + 358, 242);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 21px system-ui';
  ctx.fillText('Click a mission or use ←→↑↓ · ENTER to take off · H help · 14 instruments on the panel', W / 2, H - 26);
  if (state.problems.length) { ctx.fillStyle = '#ff9a5c'; ctx.font = 'bold 14px system-ui';
    ctx.fillText('Registry: ' + state.problems[0], W / 2, H - 52); }
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) { if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ''; yy += lh; } line += w + ' '; }
  ctx.fillText(line, x, yy);
}
export function drawHelp(ctx, W, H) {
  dim(ctx, W, H, 0.55); card(ctx, W / 2 - 380, 56, 760, H - 112);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 38px system-ui';
  ctx.fillText('HOW TO FLY WINGLINE', W / 2, 112);
  ctx.font = '16px system-ui'; ctx.fillStyle = '#bcd8f4';
  ctx.fillText('Throttle and turn discipline win sorties. Watch fuel, stall speed and sink rate;', W / 2, 142);
  ctx.fillText('a gentle touchdown on the strip ends every mission in glory.', W / 2, 164);
  CONTROLS.forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = W / 2 - 340 + col * 370, y = 208 + row * 40;
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd84d'; ctx.font = 'bold 16px system-ui'; ctx.fillText(k, x, y);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '16px system-ui'; ctx.fillText(v, x + 118, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('Press H or Esc to return', W / 2, H - 84);
}
export function drawPause(ctx, W, H, state) {
  dim(ctx, W, H, 0.5); card(ctx, W / 2 - 300, H / 2 - 170, 600, 340);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 44px system-ui';
  ctx.fillText('⏸ PAUSED', W / 2, H / 2 - 100);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 19px system-ui';
  ctx.fillText(state.mission.name + ' · ' + state.objectiveText, W / 2, H / 2 - 58);
  ctx.font = '17px system-ui'; ctx.fillStyle = '#bcd8f4';
  ctx.fillText('P resume · R restart sortie · Esc hangar · C camera · M sound', W / 2, H / 2 - 6);
  ctx.fillText(`Score ${state.score} · Fuel ${Math.round(state.plane.fuel)} · Damage ${Math.round(state.plane.damage)}%`, W / 2, H / 2 + 34);
  ctx.fillText(`${COUNTS.missions} missions · ${COUNTS.biomes} biomes · ${COUNTS.aircraft} aircraft waiting in the hangar`, W / 2, H / 2 + 74);
}
export function drawEnd(ctx, W, H, state) {
  dim(ctx, W, H, 0.38);
  const win = state.screen === 'victory';
  card(ctx, W / 2 - 360, 64, 720, H - 128);
  ctx.textAlign = 'center';
  ctx.font = '900 52px system-ui'; ctx.fillStyle = win ? '#4ade80' : '#ff6a5c';
  ctx.fillText(win ? '🏆 SORTIE COMPLETE' : '💥 DOWN IN THE FIELD', W / 2, 132);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 22px system-ui';
  ctx.fillText(`${state.mission.name} · ${state.medal}`, W / 2, 170);
  const done = state.targets.filter(t => t.done).length;
  const rows = [
    [`Objectives`, `${done}/${state.targets.length}`, done === state.targets.length],
    [`Time vs par`, `${Math.round(state.elapsed)}s / ${state.mission.par}s`, state.elapsed <= state.mission.par],
    [`Fuel remaining`, `${Math.round(state.plane.fuel)} / ${state.plane.spec.fuel}`, state.plane.fuel > state.plane.spec.fuel * 0.25],
    [`Airframe`, state.plane.damage === 0 ? 'Pristine' : `${Math.round(state.plane.damage)}% damage`, state.plane.damage < 25],
    [`Landing`, state.landingNote, state.landingGood],
    [`Score`, String(state.score), state.score > 0],
  ];
  rows.forEach(([k, v, ok], i) => {
    const y = 222 + i * 46;
    ctx.textAlign = 'left'; ctx.font = 'bold 20px system-ui';
    ctx.fillStyle = ok ? '#4ade80' : '#ff9a5c'; ctx.fillText(ok ? '✓' : '✗', W / 2 - 300, y);
    ctx.fillStyle = '#bcd8f4'; ctx.fillText(k, W / 2 - 262, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.fillText(v, W / 2 + 300, y);
  });
  const cleared = Object.keys(state.progress).length;
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = 'bold 21px system-ui';
  ctx.fillText(`Campaign ${cleared}/${COUNTS.missions} missions cleared · ${COUNTS.targets} targets in the book`, W / 2, 222 + rows.length * 46 + 16);
  ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 18px system-ui';
  ctx.fillText(win ? 'ENTER next mission · R fly it again · Esc hangar' : 'R try again · Esc hangar', W / 2, H - 92);
}
export { BIOMES, AIRCRAFT, SORTIES };
