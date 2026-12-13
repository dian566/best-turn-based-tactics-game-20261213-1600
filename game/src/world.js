// EMBERFALL rules, pure and testable: grid, BFS movement, attacks with
// forest cover + mage splash, enemy AI that flees the fire, and the fire
// itself — every 2 rounds the southernmost standing row ignites forever.
import { COLS, ROWS, KINDS, MAP, PLAYER_START, ENEMY_START, FIRE_EVERY, FIRE_DAMAGE } from './config.js';

let nextId = 1;
function makeUnit(kind, side, x, y) {
  const k = KINDS[kind];
  return { id: nextId++, kind, side, x, y, hp: k.hp, maxHp: k.hp, moved: false, acted: false, flash: 0 };
}
export function newGame() {
  nextId = 1;
  return {
    round: 1, phase: 'player', // player | enemy | won | lost
    units: [
      ...PLAYER_START.map(([k, x, y]) => makeUnit(k, 'player', x, y)),
      ...ENEMY_START.map(([k, x, y]) => makeUnit(k, 'enemy', x, y)),
    ],
    burnedRows: 0, // rows ignited from the south (row ROWS-1, then ROWS-2, ...)
    log: ['Round 1 — the south row smoulders. It ignites in 2 rounds!'],
    kills: 0,
  };
}
export const terrainAt = (x, y) => MAP[y][x];
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const isBurning = (s, y) => y >= ROWS - s.burnedRows;
export const nextFireRow = (s) => ROWS - 1 - s.burnedRows;
export const roundsToFire = (s) => FIRE_EVERY - ((s.round - 1) % FIRE_EVERY);
export const unitAt = (s, x, y) => s.units.find(u => u.hp > 0 && u.x === x && u.y === y);
export const alive = (s, side) => s.units.filter(u => u.hp > 0 && u.side === side);
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** BFS reachable tiles for a unit (rock + units block; burning tiles are enterable but hurt). */
export function moveTiles(s, u) {
  const seen = new Map([[u.x + ',' + u.y, 0]]);
  const q = [[u.x, u.y, 0]];
  const out = [];
  while (q.length) {
    const [x, y, d] = q.shift();
    if (d === KINDS[u.kind].move) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
      if (!inBounds(nx, ny) || seen.has(key) || terrainAt(nx, ny) === '#') continue;
      const occ = unitAt(s, nx, ny);
      if (occ && occ.id !== u.id) continue;
      seen.set(key, d + 1); q.push([nx, ny, d + 1]); out.push({ x: nx, y: ny, d: d + 1 });
    }
  }
  return out;
}
/** Enemy units this unit could attack from its current tile. */
export function attackTargets(s, u) {
  return alive(s, u.side === 'player' ? 'enemy' : 'player')
    .filter(t => dist(u, t) <= KINDS[u.kind].range);
}
export function damagePreview(s, attacker, target) {
  let dmg = KINDS[attacker.kind].dmg;
  if (terrainAt(target.x, target.y) === 'f') dmg = Math.max(1, dmg - 2); // forest cover
  return dmg;
}
export function doAttack(s, attacker, target) {
  const dmg = damagePreview(s, attacker, target);
  target.hp -= dmg; target.flash = 1;
  const events = [{ type: 'hit', x: target.x, y: target.y, text: '-' + dmg, color: '#fff' }];
  s.log.push(`${KINDS[attacker.kind].name} hits ${KINDS[target.kind].name} for ${dmg}${terrainAt(target.x, target.y) === 'f' ? ' (forest cover)' : ''}.`);
  if (KINDS[attacker.kind].splash) {
    for (const t of alive(s, target.side)) {
      if (t.id !== target.id && dist(t, target) === 1) {
        t.hp -= 2; t.flash = 1;
        events.push({ type: 'hit', x: t.x, y: t.y, text: '-2', color: '#c39bff' });
        s.log.push(`Nova splash burns ${KINDS[t.kind].name} for 2.`);
      }
    }
  }
  for (const u of s.units) if (u.hp <= 0 && !u.counted) {
    u.counted = true;
    if (u.side === 'enemy') s.kills++;
    s.log.push(`${KINDS[u.kind].name} falls!`);
    events.push({ type: 'death', x: u.x, y: u.y, text: '✕', color: KINDS[u.kind].color });
  }
  attacker.acted = true;
  checkEnd(s);
  return events;
}
export function checkEnd(s) {
  if (s.phase === 'won' || s.phase === 'lost') return;
  if (alive(s, 'enemy').length === 0) { s.phase = 'won'; s.log.push('All ashborn slain — the field is yours!'); }
  else if (alive(s, 'player').length === 0) { s.phase = 'lost'; s.log.push('Your squad has fallen.'); }
  else if (s.burnedRows >= ROWS) { s.phase = 'lost'; s.log.push('The fire took the last row.'); }
}
/** One enemy unit's whole turn: flee fire, close on nearest hero, hit the weakest in range. */
export function enemyAct(s, u) {
  const events = [];
  if (u.hp <= 0) return events;
  const heroes = alive(s, 'player');
  if (!heroes.length) return events;
  const tiles = [{ x: u.x, y: u.y }, ...moveTiles(s, u)];
  const score = (t) => {
    const nearest = Math.min(...heroes.map(h => Math.abs(h.x - t.x) + Math.abs(h.y - t.y)));
    const canHit = heroes.some(h => Math.abs(h.x - t.x) + Math.abs(h.y - t.y) <= KINDS[u.kind].range);
    return (canHit ? -100 : 0) + nearest * 4
      + (isBurning(s, t.y) ? 60 : 0)                       // never end a turn in flame
      + (t.y === nextFireRow(s) && roundsToFire(s) === 1 ? 30 : 0); // row ignites next round
  };
  tiles.sort((a, b) => score(a) - score(b));
  u.x = tiles[0].x; u.y = tiles[0].y; u.moved = true;
  const targets = attackTargets(s, u).sort((a, b) => a.hp - b.hp);
  if (targets.length) events.push(...doAttack(s, u, targets[0]));
  else u.acted = true;
  return events;
}
/** Advance to the next round: ignite a row every FIRE_EVERY rounds, burn/heal, reset flags. */
export function nextRound(s) {
  s.round++;
  const events = [];
  if ((s.round - 1) % FIRE_EVERY === 0 && s.burnedRows < ROWS) {
    s.burnedRows++;
    const row = ROWS - s.burnedRows;
    s.log.push(`🔥 Row ${row + 1} ignites! The battlefield shrinks.`);
    events.push({ type: 'fire', row });
  }
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    u.moved = false; u.acted = false;
    if (isBurning(s, u.y)) {
      u.hp -= FIRE_DAMAGE; u.flash = 1;
      s.log.push(`${KINDS[u.kind].name} burns for ${FIRE_DAMAGE}!`);
      events.push({ type: 'hit', x: u.x, y: u.y, text: '-' + FIRE_DAMAGE + ' 🔥', color: '#ff9f43' });
      if (u.hp <= 0 && !u.counted) { u.counted = true; if (u.side === 'enemy') s.kills++; s.log.push(`${KINDS[u.kind].name} is consumed by fire!`); }
    } else if (terrainAt(u.x, u.y) === '+') {
      const healed = Math.min(4, u.maxHp - u.hp);
      if (healed > 0) { u.hp += healed; s.log.push(`${KINDS[u.kind].name} rests at the shrine (+${healed} HP).`); }
    }
  }
  if (s.phase !== 'won' && s.phase !== 'lost') {
    s.phase = 'player';
    s.log.push(`Round ${s.round} — row ${nextFireRow(s) + 1} ignites in ${roundsToFire(s)} round${roundsToFire(s) > 1 ? 's' : ''}.`);
  }
  checkEnd(s);
  return events;
}
export function turnOrder(s) {
  return s.units.filter(u => u.hp > 0).slice().sort((a, b) => KINDS[b.kind].speed - KINDS[a.kind].speed);
}
