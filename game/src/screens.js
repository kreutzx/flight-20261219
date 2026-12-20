// screens.js — Tailwind Ledger hangar board, pause, help and the
// graded landing debrief. The board prints every headline count from
// the registries as big tiles (144 sorties, 24 strips, 48 fronts, 96
// contracts, 40 refits, 60 feats) over the live 3D scene, so the
// screenshots show the game itself, never a bare menu on black.
import { MISSIONS, CHAPTERS, COUNTS, sortieById, biomeById, planeById } from './registry.js';
import { SEASONS, STRIPS, FRONTS, CONTRACTS, REFITS, LEDGER_COUNTS } from './ledger.js';
import { CONTROLS } from './input.js';

function dim(ctx, W, H, a = 0.42) { ctx.fillStyle = `rgba(6,12,24,${a})`; ctx.fillRect(0, 0, W, H); }
function card(ctx, x, y, w, h, fill = 'rgba(10,18,34,.93)') {
  ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(122,200,247,.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
}
function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) { if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ''; yy += lh; } line += w + ' '; }
  ctx.fillText(line, x, yy); return yy;
}

export function drawTitle(ctx, W, H, state) {
  dim(ctx, W, H, 0.34);
  ctx.textAlign = 'center';
  ctx.font = '900 64px system-ui'; ctx.fillStyle = '#ffd84d';
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 16;
  ctx.fillText('TAILWIND LEDGER', W / 2, 70); ctx.shadowBlur = 0;
  ctx.font = 'bold 22px system-ui'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('Bank the jet stream, drop the mail, grease the landing', W / 2, 100);
  // headline count tiles — every number a validated registry length
  const tiles = [
    [LEDGER_COUNTS.sorties, 'SORTIES'], [LEDGER_COUNTS.strips, 'STRIPS'],
    [LEDGER_COUNTS.fronts, 'FRONTS'], [LEDGER_COUNTS.contracts, 'CONTRACTS'],
    [LEDGER_COUNTS.refits, 'REFITS'], [LEDGER_COUNTS.feats, 'FEATS'],
    [COUNTS.aircraft, 'AIRCRAFT'], [COUNTS.biomes, 'BIOMES'],
  ];
  const tw = 138, tx = W / 2 - tiles.length * tw / 2;
  tiles.forEach(([n, label], i) => {
    const x = tx + i * tw;
    card(ctx, x + 4, 112, tw - 8, 62, i < 6 ? 'rgba(64,44,6,.94)' : 'rgba(10,18,34,.93)');
    ctx.fillStyle = '#ffd84d'; ctx.font = '900 34px system-ui';
    ctx.fillText(String(n), x + tw / 2, 148);
    ctx.fillStyle = '#bcd8f4'; ctx.font = 'bold 13px system-ui';
    ctx.fillText(label, x + tw / 2, 168);
  });
  // season selector: 36 missions x 4 seasons = the 144 sortie cards
  ctx.font = 'bold 17px system-ui';
  SEASONS.forEach((s, i) => {
    const x = W / 2 - 470 + i * 238, sel = state.seasonIdx === i;
    card(ctx, x, 182, 228, 34, sel ? 'rgba(255,216,77,.96)' : 'rgba(10,18,34,.9)');
    ctx.fillStyle = sel ? '#16283e' : '#eaf6ff';
    ctx.fillText(`${s.icon} ${s.name}`, x + 114, 205);
  });
  // mission grid: 6 chapters x 6, re-dealt by the chosen season
  const gx = 34, gy = 244, gw = (W - 68 - 356) / 6, gh = 58;
  CHAPTERS.forEach((ch, ci) => {
    ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(ch.toUpperCase(), gx + ci * gw + gw / 2, gy - 7);
  });
  MISSIONS.forEach((m, i) => {
    const col = Math.floor(i / 6), row = i % 6;
    const x = gx + col * gw + 3, y = gy + row * gh + 3, w = gw - 6, h = gh - 6;
    const sel = i === state.selected, done = state.progress[m.id];
    ctx.fillStyle = sel ? '#ffd84d' : done ? 'rgba(30,90,52,.94)' : 'rgba(16,30,54,.94)';
    ctx.strokeStyle = sel ? '#ffffff' : 'rgba(122,200,247,.4)'; ctx.lineWidth = sel ? 3 : 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#16283e' : '#eaf6ff';
    ctx.font = 'bold 13px system-ui';
    ctx.fillText(`${sortieById(m.sortie).icon} ${m.name}`, x + 7, y + 19, w - 12);
    ctx.font = '11.5px system-ui'; ctx.fillStyle = sel ? '#3a4a63' : '#9fc4e8';
    ctx.fillText(biomeById(m.biome).name, x + 7, y + 35, w - 12);
    ctx.fillText(done ? `★ ${done}` : `${m.targets} targets · par ${m.par}s`, x + 7, y + 49, w - 12);
  });
  // selected sortie card: front, contract, strip, refit, aircraft
  const m = MISSIONS[state.selected], plane = planeById(m.plane);
  const front = FRONTS[state.card.frontId], contract = CONTRACTS[state.card.contractId];
  const strip = STRIPS[state.card.stripId], refit = REFITS[state.refitIdx];
  const cx = W - 356, cy = 244;
  card(ctx, cx, cy, 322, 348);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 24px system-ui';
  ctx.fillText(m.name, cx + 16, cy + 34, 292);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(`${sortieById(m.sortie).name} · ${biomeById(m.biome).name} · ${SEASONS[state.seasonIdx].name}`, cx + 16, cy + 58, 292);
  ctx.fillStyle = '#bcd8f4'; ctx.font = '14px system-ui';
  wrap(ctx, m.brief + ' ' + sortieById(m.sortie).verb + '.', cx + 16, cy + 82, 290, 19);
  const lines = [
    ['🌦 Front', `${front.name} · wind ${front.wind}kt`],
    ['✉ Contract', `${contract.name} · +${contract.payout}`],
    ['▬ Strip', `${strip.name} · ${strip.surface} ${strip.length}m`],
    ['⚒ Refit [B]', `${refit.name} · ${refit.blurb}`],
    ['◎ Targets', `${m.targets} · par ${m.par}s · seed ${state.card.seed}`],
  ];
  lines.forEach(([k, v], i) => {
    const y = cy + 138 + i * 27;
    ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 13.5px system-ui'; ctx.fillText(k, cx + 16, y);
    ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 13.5px system-ui'; ctx.fillText(v, cx + 118, y, 192);
  });
  ctx.fillStyle = plane.body; ctx.beginPath(); ctx.roundRect(cx + 16, cy + 272, 290, 40, 10); ctx.fill();
  ctx.fillStyle = plane.wing; ctx.fillRect(cx + 16, cy + 302, 290, 10);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 16px system-ui';
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 4;
  ctx.fillText(`✈ ${plane.name} — ${plane.role} · ${plane.top}kt`, cx + 26, cy + 297, 272); ctx.shadowBlur = 0;
  const cleared = Object.keys(state.progress).length;
  ctx.fillStyle = '#4ade80'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(`Campaign: ${cleared}/${COUNTS.missions} missions · ${COUNTS.targets} targets · ${state.featsEarned || 0}/${LEDGER_COUNTS.feats} feats`, cx + 16, cy + 336, 292);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px system-ui';
  ctx.fillText('←→↑↓ pick sortie · T season (144 cards) · B refit (40) · ENTER take off · H help', W / 2, H - 22);
  if (state.problems.length) { ctx.fillStyle = '#ff9a5c'; ctx.font = 'bold 14px system-ui';
    ctx.fillText('Registry: ' + state.problems[0], W / 2, H - 48); }
}

export function drawHelp(ctx, W, H) {
  dim(ctx, W, H, 0.55); card(ctx, W / 2 - 400, 44, 800, H - 88);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 38px system-ui';
  ctx.fillText('HOW TO FLY THE LEDGER', W / 2, 102);
  ctx.font = '16px system-ui'; ctx.fillStyle = '#bcd8f4';
  ctx.fillText('144 sorties = 36 missions in 4 seasons, dealt 48 fronts, 96 contracts,', W / 2, 134);
  ctx.fillText('40 refits and 60 feats. Throttle discipline and a gentle touchdown win.', W / 2, 157);
  CONTROLS.forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = W / 2 - 356 + col * 386, y = 198 + row * 38;
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd84d'; ctx.font = 'bold 16px system-ui'; ctx.fillText(k, x, y);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '16px system-ui'; ctx.fillText(v, x + 124, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('Press H or Esc to return', W / 2, H - 72);
}

export function drawPause(ctx, W, H, state) {
  dim(ctx, W, H, 0.5); card(ctx, W / 2 - 330, H / 2 - 180, 660, 360);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 44px system-ui';
  ctx.fillText('⏸ PAUSED', W / 2, H / 2 - 108);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 19px system-ui';
  ctx.fillText(state.mission.name + ' · ' + state.objectiveText, W / 2, H / 2 - 64);
  ctx.font = '17px system-ui'; ctx.fillStyle = '#bcd8f4';
  ctx.fillText('P resume · R restart sortie · Esc hangar · C camera · M sound', W / 2, H / 2 - 10);
  ctx.fillText(`Score ${state.score} · Fuel ${Math.round(state.plane.fuel)} · Damage ${Math.round(state.plane.damage)}%`, W / 2, H / 2 + 30);
  ctx.fillText(`${LEDGER_COUNTS.sorties} sorties · ${LEDGER_COUNTS.contracts} contracts · ${LEDGER_COUNTS.feats} feats in the ledger`, W / 2, H / 2 + 70);
}

// Graded debrief: landing card with sink/centreline grades, the
// contract ticked off by name, and the feats checklist.
export function drawEnd(ctx, W, H, state) {
  dim(ctx, W, H, 0.36);
  const win = state.screen === 'victory';
  card(ctx, 70, 46, W - 140, H - 92);
  ctx.textAlign = 'center';
  ctx.font = '900 50px system-ui'; ctx.fillStyle = win ? '#4ade80' : '#ff6a5c';
  ctx.fillText(win ? '🏆 SORTIE COMPLETE' : '💥 DOWN IN THE FIELD', W / 2, 112);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 22px system-ui';
  ctx.fillText(`${state.mission.name} · ${SEASONS[state.seasonIdx].name} · ${state.medal}`, W / 2, 146);
  const done = state.targets.filter(t => t.done).length;
  const grade = state.landingGrade || (state.landingGood ? 'A' : '—');
  // landing grade card, left
  card(ctx, 104, 172, 300, 300, 'rgba(64,44,6,.95)');
  ctx.fillStyle = '#ffd84d'; ctx.font = '900 96px system-ui';
  ctx.fillText(grade, 254, 292);
  ctx.font = 'bold 17px system-ui'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('LANDING GRADE', 254, 326);
  ctx.font = '15px system-ui'; ctx.fillStyle = '#bcd8f4';
  ctx.fillText(state.landingNote, 254, 356, 272);
  ctx.fillText(`Sink ${state.touchdownSink ?? '—'} ft/min · centreline ${state.centreline ?? '—'}m`, 254, 384, 272);
  ctx.fillText(`Strip: ${STRIPS[state.card.stripId].name}`, 254, 412, 272);
  ctx.fillStyle = '#4ade80'; ctx.font = 'bold 19px system-ui';
  ctx.fillText(`SCORE ${state.score}`, 254, 452);
  // checklist, middle
  const contract = CONTRACTS[state.card.contractId];
  const rows = [
    [`Objectives`, `${done}/${state.targets.length}`, done === state.targets.length],
    [`Time vs par`, `${Math.round(state.elapsed)}s / ${state.mission.par}s`, state.elapsed <= state.mission.par],
    [`Fuel remaining`, `${Math.round(state.plane.fuel)} / ${state.plane.spec.fuel}`, state.plane.fuel > state.plane.spec.fuel * 0.25],
    [`Airframe`, state.plane.damage === 0 ? 'Pristine' : `${Math.round(state.plane.damage)}% damage`, state.plane.damage < 25],
    [`Front flown`, FRONTS[state.card.frontId].system, true],
    [`Contract`, `${contract.name} +${win ? contract.payout : 0}`, win],
    [`Refit`, REFITS[state.refitIdx].name, true],
  ];
  rows.forEach(([k, v, ok], i) => {
    const y = 206 + i * 40;
    ctx.textAlign = 'left'; ctx.font = 'bold 18px system-ui';
    ctx.fillStyle = ok ? '#4ade80' : '#ff9a5c'; ctx.fillText(ok ? '✓' : '✗', 438, y);
    ctx.fillStyle = '#bcd8f4'; ctx.fillText(k, 470, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.fillText(v, 856, y, 300);
  });
  // feats checklist, right: earned first, then the nearest misses
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 19px system-ui';
  ctx.fillText(`FEATS ${state.featsEarned || 0}/${LEDGER_COUNTS.feats}`, 892, 196);
  const byLine = new Map();
  for (const f of state.featResults || []) if (!byLine.has(f.line) || f.earned) byLine.set(f.line, f);
  const feats = [...byLine.values()].sort((a, b) => b.earned - a.earned).slice(0, 9);
  feats.forEach((f, i) => {
    const y = 230 + i * 30;
    ctx.font = 'bold 15px system-ui';
    ctx.fillStyle = f.earned ? '#4ade80' : '#7a90b2';
    ctx.fillText(f.earned ? '★' : '☆', 892, y);
    ctx.fillStyle = f.earned ? '#eaf6ff' : '#7a90b2';
    ctx.fillText(f.name, 918, y, 258);
  });
  const cleared = Object.keys(state.progress).length;
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = 'bold 20px system-ui';
  ctx.fillText(`Campaign ${cleared}/${COUNTS.missions} missions · ${LEDGER_COUNTS.sorties} sortie cards · ${LEDGER_COUNTS.contracts} contracts in the book`, W / 2, H - 104);
  ctx.fillStyle = '#7ae8ff'; ctx.font = 'bold 18px system-ui';
  ctx.fillText(win ? 'ENTER next sortie · R fly it again · Esc hangar' : 'R try again · Esc hangar', W / 2, H - 72);
}
