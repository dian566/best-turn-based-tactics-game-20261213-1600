// EMBERFALL rendering: burning grid, unit tokens with HP bars, move/attack
// highlights, turn-order strip, objective + fire countdown, battle log.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, KINDS, W, H } from './config.js';
import { terrainAt, isBurning, nextFireRow, roundsToFire, alive, turnOrder, moveTiles, attackTargets, damagePreview } from './world.js';

const tileXY = (x, y) => [BOARD_X + x * TILE, BOARD_Y + y * TILE];

function flame(ctx, cx, cy, s, t, seed) {
  const wob = Math.sin(t / 90 + seed * 7) * 4;
  const grad = ctx.createRadialGradient(cx, cy + s * 0.3, 2, cx, cy, s);
  grad.addColorStop(0, '#ffe08a'); grad.addColorStop(0.45, '#ff8c42'); grad.addColorStop(1, 'rgba(200,30,20,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.55, cy + s * 0.5);
  ctx.quadraticCurveTo(cx - s * 0.3, cy - s * 0.2, cx + wob, cy - s * 0.95);
  ctx.quadraticCurveTo(cx + s * 0.35, cy - s * 0.15, cx + s * 0.55, cy + s * 0.5);
  ctx.closePath(); ctx.fill();
}
function tree(ctx, cx, cy) {
  ctx.fillStyle = '#5b3a1e'; ctx.fillRect(cx - 3, cy + 8, 6, 14);
  for (const [dy, r] of [[-16, 15], [-2, 19], [10, 23]]) {
    ctx.fillStyle = dy === -2 ? '#2e7d46' : '#256b3a';
    ctx.beginPath(); ctx.moveTo(cx, cy + dy - r); ctx.lineTo(cx - r, cy + dy + r * 0.7); ctx.lineTo(cx + r, cy + dy + r * 0.7); ctx.closePath(); ctx.fill();
  }
}
function unitToken(ctx, u, t, selected) {
  const [tx, ty] = tileXY(u.x, u.y);
  const cx = tx + TILE / 2, cy = ty + TILE / 2 - 4;
  const k = KINDS[u.kind];
  const done = u.side === 'player' && u.acted;
  ctx.save();
  if (done) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 27, 24, 7, 0, 0, 7); ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 30 + Math.sin(t / 160) * 2, 0, 7); ctx.stroke();
  }
  const g = ctx.createRadialGradient(cx - 8, cy - 12, 4, cx, cy, 30);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, k.color); g.addColorStop(1, u.side === 'player' ? '#1d3557' : '#5c1020');
  ctx.fillStyle = u.flash > 0 ? '#ffffff' : g;
  ctx.beginPath(); ctx.arc(cx, cy, 27, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#bde0fe' : '#ffb3c1'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#14100c'; ctx.font = '900 27px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(k.glyph, cx, cy + 1);
  // HP bar + numbers
  ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(tx + 7, ty + TILE - 15, TILE - 14, 11);
  ctx.fillStyle = u.hp / u.maxHp > 0.4 ? '#51e07a' : '#ff5964';
  ctx.fillRect(tx + 8, ty + TILE - 14, (TILE - 16) * Math.max(0, u.hp) / u.maxHp, 9);
  ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui';
  ctx.fillText(`${Math.max(0, u.hp)}/${u.maxHp}`, cx, ty + TILE - 9);
  ctx.restore();
}

export function draw(ctx, s, ui, t) {
  // backdrop: dusk sky + ember glow from the south
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#191230'); sky.addColorStop(0.55, '#33204a'); sky.addColorStop(1, '#571f16');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { // drifting embers
    const ex = (i * 173 + t / 22 * (1 + i % 3)) % W, ey = H - ((i * 97 + t / 14) % H);
    ctx.fillStyle = `rgba(255,${140 + i % 80},60,${0.25 + (i % 5) / 10})`;
    ctx.fillRect(ex, ey, 3, 3);
  }
  // title
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffb347'; ctx.font = '900 44px system-ui';
  ctx.fillText('EMBERFALL', 36, 52);
  ctx.fillStyle = '#f1e6ff'; ctx.font = '700 19px system-ui';
  ctx.fillText('the battlefield burns away, one row every 2 rounds', 318, 52);
  ctx.font = '600 15px system-ui'; ctx.fillStyle = '#cbb8e8';
  ctx.fillText('Kill all 6 ashborn before the fire takes the last row — round 14 is the end.', 36, 80);

  // turn-order strip (by speed)
  ctx.font = '800 13px system-ui'; ctx.fillStyle = '#ffd166';
  ctx.fillText('TURN ORDER', 820, 34);
  turnOrder(s).forEach((u, i) => {
    const cx = 838 + i * 42, cy = 62;
    ctx.globalAlpha = u.side === 'player' && u.acted ? 0.4 : 1;
    ctx.fillStyle = KINDS[u.kind].color;
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? '#bde0fe' : '#ff2e63'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#14100c'; ctx.font = '900 16px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(KINDS[u.kind].glyph, cx, cy + 6);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  });

  // board tiles
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const [tx, ty] = tileXY(x, y);
    const burning = isBurning(s, y), warning = y === nextFireRow(s);
    ctx.fillStyle = burning ? '#3a0d08' : warning ? ((x + y) % 2 ? '#7a4a22' : '#8a5527') : ((x + y) % 2 ? '#3d5a3a' : '#47684a');
    ctx.fillRect(tx, ty, TILE, TILE);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.strokeRect(tx + .5, ty + .5, TILE - 1, TILE - 1);
    const ter = terrainAt(x, y);
    if (!burning && ter === 'f') tree(ctx, tx + TILE / 2, ty + TILE / 2);
    if (ter === '#') {
      ctx.fillStyle = burning ? '#2a2a2e' : '#6b7280';
      ctx.beginPath(); ctx.moveTo(tx + 12, ty + TILE - 12); ctx.lineTo(tx + 26, ty + 18); ctx.lineTo(tx + 50, ty + 12); ctx.lineTo(tx + TILE - 12, ty + TILE - 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(tx + 26, ty + 18); ctx.lineTo(tx + 50, ty + 12); ctx.lineTo(tx + 44, ty + 34); ctx.closePath(); ctx.fill();
    }
    if (!burning && ter === '+') {
      ctx.fillStyle = '#ffe08a'; ctx.font = '900 34px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('✚', tx + TILE / 2, ty + TILE / 2 + 12); ctx.textAlign = 'left';
    }
    if (warning && !burning) { // smouldering next row
      flame(ctx, tx + 16, ty + TILE - 14, 13, t, x * 3 + y);
      flame(ctx, tx + TILE - 16, ty + TILE - 12, 10, t, x * 5 + y);
    }
    if (burning) {
      flame(ctx, tx + 20, ty + TILE / 2 + 8, 30, t, x * 3 + y * 7);
      flame(ctx, tx + TILE - 20, ty + TILE / 2 + 12, 36, t, x * 5 + y * 3);
      flame(ctx, tx + TILE / 2, ty + TILE / 2 + 16, 26, t, x + y * 11);
    }
  }
  // highlights for the selected hero
  const sel = ui.selected;
  if (sel && sel.hp > 0 && s.phase === 'player') {
    if (!sel.moved) for (const m of moveTiles(s, sel)) {
      const [tx, ty] = tileXY(m.x, m.y);
      ctx.fillStyle = isBurning(s, m.y) ? 'rgba(255,90,40,.45)' : 'rgba(80,170,255,.42)';
      ctx.fillRect(tx + 3, ty + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = '#bde0fe'; ctx.lineWidth = 2; ctx.strokeRect(tx + 3, ty + 3, TILE - 6, TILE - 6);
    }
    for (const tgt of attackTargets(s, sel)) {
      const [tx, ty] = tileXY(tgt.x, tgt.y);
      ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 4;
      ctx.strokeRect(tx + 4, ty + 4, TILE - 8, TILE - 8);
    }
  }
  // cursor
  if (ui.cursor) {
    const [tx, ty] = tileXY(ui.cursor.x, ui.cursor.y);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.strokeRect(tx + 2, ty + 2, TILE - 4, TILE - 4); ctx.setLineDash([]);
  }
  for (const u of s.units) if (u.hp > 0) unitToken(ctx, u, t, sel && u.id === sel.id);
  // fire countdown banner over the warning row
  if (s.burnedRows < ROWS && s.phase !== 'won' && s.phase !== 'lost') {
    const [, wy] = tileXY(0, nextFireRow(s));
    ctx.fillStyle = 'rgba(120,20,5,.82)';
    ctx.fillRect(BOARD_X, wy, COLS * TILE, 26);
    ctx.fillStyle = '#ffe08a'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`🔥 THIS ROW IGNITES IN ${roundsToFire(s)} ROUND${roundsToFire(s) > 1 ? 'S' : ''} — GET NORTH! 🔥`, BOARD_X + COLS * TILE / 2, wy + 19);
    ctx.textAlign = 'left';
  }
  if (sel && sel.hp > 0 && s.phase === 'player') for (const tgt of attackTargets(s, sel)) {
    const [tx, ty] = tileXY(tgt.x, tgt.y);
    ctx.fillStyle = '#ff2e63'; ctx.font = '900 18px system-ui'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    ctx.strokeText('⚔ -' + damagePreview(s, sel, tgt), tx + TILE / 2, ty + 18);
    ctx.fillText('⚔ -' + damagePreview(s, sel, tgt), tx + TILE / 2, ty + 18);
    ctx.textAlign = 'left';
  }
  // floating combat text
  for (const f of ui.floaters) {
    const [tx, ty] = tileXY(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    ctx.fillStyle = f.color; ctx.font = '900 26px system-ui'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
    const fy = ty + 30 - f.age / 22;
    ctx.strokeText(f.text, tx + TILE / 2, fy); ctx.fillText(f.text, tx + TILE / 2, fy);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }

  // ---- right HUD panel ----
  const px = 770;
  ctx.fillStyle = 'rgba(16,10,28,.88)';
  ctx.beginPath(); ctx.roundRect(px, 96, 474, 668, 16); ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = '900 30px system-ui';
  ctx.fillText(`ROUND ${s.round} / 14`, px + 22, 140);
  ctx.fillStyle = s.phase === 'enemy' ? '#ff7a59' : '#7ee08a'; ctx.font = '800 19px system-ui';
  ctx.fillText(s.phase === 'player' ? '▶ YOUR TURN' : s.phase === 'enemy' ? '▶ ASHBORN TURN…' : '', px + 250, 140);
  ctx.fillStyle = '#f1e6ff'; ctx.font = '700 18px system-ui';
  ctx.fillText(`Objective: slay 6 ashborn   Kills ${s.kills}/6   Heroes ${alive(s, 'player').length}/4`, px + 22, 172);
  ctx.fillStyle = '#ff9f43'; ctx.font = '900 19px system-ui';
  ctx.fillText(s.burnedRows >= ROWS ? '🔥 THE WHOLE FIELD BURNS' :
    `🔥 Fire: ${s.burnedRows} row${s.burnedRows === 1 ? '' : 's'} burning · next row in ${roundsToFire(s)}`, px + 22, 202);
  // fire progress bar: 7 row pips
  for (let i = 0; i < ROWS; i++) {
    ctx.fillStyle = i < s.burnedRows ? '#ff5a28' : i === s.burnedRows ? '#ffb347' : '#3d5a3a';
    ctx.beginPath(); ctx.roundRect(px + 22 + i * 62, 216, 54, 16, 5); ctx.fill();
  }
  // selected / hovered unit card
  const card = ui.hover || sel;
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  ctx.beginPath(); ctx.roundRect(px + 22, 246, 430, 104, 12); ctx.fill();
  if (card) {
    const k = KINDS[card.kind];
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(px + 62, 298, 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#14100c'; ctx.font = '900 30px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(k.glyph, px + 62, 309); ctx.textAlign = 'left';
    ctx.fillStyle = '#fff'; ctx.font = '900 24px system-ui';
    ctx.fillText(`${k.name}  ${card.side === 'player' ? '(hero)' : '(ashborn)'}`, px + 108, 284);
    ctx.font = '700 17px system-ui'; ctx.fillStyle = '#cbb8e8';
    ctx.fillText(k.desc || `Damage ${k.dmg} · Move ${k.move} · Range ${k.range}`, px + 108, 310);
    ctx.fillText(`HP ${Math.max(0, card.hp)}/${card.maxHp}${terrainAt(card.x, card.y) === 'f' ? ' · forest cover -2' : ''}${isBurning(s, card.y) ? ' · BURNING -7/round!' : ''}`, px + 108, 334);
  } else {
    ctx.fillStyle = '#cbb8e8'; ctx.font = '700 18px system-ui';
    ctx.fillText('Click a hero — blue tiles = move, red ⚔ = attack.', px + 42, 292);
    ctx.fillText('Forest cover -2 dmg · ✚ shrine heals 4 · rock blocks.', px + 42, 322);
  }
  // roster
  ctx.font = '800 15px system-ui'; ctx.fillStyle = '#ffd166';
  ctx.fillText('SQUAD', px + 22, 382);
  alive(s, 'player').concat(s.units.filter(u => u.side === 'player' && u.hp <= 0)).forEach((u, i) => {
    const y = 392 + i * 30;
    ctx.globalAlpha = u.hp <= 0 ? 0.35 : 1;
    ctx.fillStyle = KINDS[u.kind].color; ctx.beginPath(); ctx.arc(px + 36, y + 8, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#14100c'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(KINDS[u.kind].glyph, px + 36, y + 13); ctx.textAlign = 'left';
    ctx.fillStyle = '#fff'; ctx.font = '700 16px system-ui';
    ctx.fillText(`${KINDS[u.kind].name}  HP ${Math.max(0, u.hp)}/${u.maxHp}${u.hp <= 0 ? '  ✕ fallen' : u.acted ? '  ✓ done' : ''}`, px + 58, y + 14);
    ctx.globalAlpha = 1;
  });
  // battle log
  ctx.font = '800 15px system-ui'; ctx.fillStyle = '#ffd166';
  ctx.fillText('BATTLE LOG', px + 22, 532);
  ctx.font = '600 15px system-ui'; ctx.fillStyle = '#e8ddff';
  s.log.slice(-6).forEach((line, i) => ctx.fillText(line.slice(0, 58), px + 22, 556 + i * 22));
  // end-turn button
  const btn = ui.endBtn;
  ctx.fillStyle = s.phase === 'player' ? '#ff8c42' : '#5a4a6a';
  ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
  ctx.fillStyle = '#1c0f08'; ctx.font = '900 22px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(s.phase === 'player' ? 'END TURN  (E)' : s.phase === 'enemy' ? 'ASHBORN MOVING…' : 'PLAY AGAIN  (R)', btn.x + btn.w / 2, btn.y + 36);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbb8e8'; ctx.font = '600 14px system-ui';
  ctx.fillText('Mouse: select → move → attack · Arrows+Enter · Tab next hero · R restart', 36, 700);
  ctx.fillText('A hero may move once and attack once, in any order. Standing in flame: -7 HP/round.', 36, 724);

  if (s.phase === 'won' || s.phase === 'lost') {
    ctx.fillStyle = 'rgba(10,5,20,.78)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'won' ? '#ffd166' : '#ff5964'; ctx.font = '900 84px system-ui';
    ctx.fillText(s.phase === 'won' ? '🏆 FIELD HELD!' : '🔥 EMBERFALL', W / 2, 320);
    ctx.fillStyle = '#fff'; ctx.font = '700 28px system-ui';
    ctx.fillText(s.phase === 'won'
      ? `All 6 ashborn slain in ${s.round} rounds — ${alive(s, 'player').length} heroes standing, ${s.burnedRows} rows burned.`
      : `The fire wins in round ${s.round}. Kills ${s.kills}/6 — push north faster next time.`, W / 2, 380);
    ctx.font = '700 22px system-ui'; ctx.fillStyle = '#ffb347';
    ctx.fillText('Press R or click to play again', W / 2, 440);
    ctx.textAlign = 'left';
  }
}
