// EMBERFALL entry: canvas loop, mouse + keyboard orders, enemy phase with
// paced animation, floating combat text. Rules live in world.js.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, W, H } from './config.js';
import { newGame, unitAt, moveTiles, attackTargets, doAttack, enemyAct, nextRound, alive } from './world.js';
import { draw } from './render.js';
import { sfx } from './audio.js';
import { shotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
}
addEventListener('resize', fit); fit();

const params = new URLSearchParams(location.search);
let s, ui;
function reset(shot) {
  if (shot) {
    const r = shotState(shot);
    s = r.state;
    ui = freshUi();
    if (r.select) ui.selected = s.units.find(u => u.kind === r.select);
  } else { s = newGame(); ui = freshUi(); }
  announce();
}
function freshUi() {
  return { selected: null, hover: null, cursor: { x: 4, y: 5 }, floaters: [],
           endBtn: { x: 792, y: 700, w: 430, h: 54 }, enemyQueue: [], enemyTimer: 0, ended: false };
}
function announce() {
  status.textContent = `EMBERFALL round ${s.round}, ${s.phase} phase, kills ${s.kills} of 6, ${s.burnedRows} rows burning.`;
}
function addFloaters(events) {
  for (const e of events) if (e.text) ui.floaters.push({ ...e, age: 0 });
  if (events.some(e => e.type === 'fire')) sfx.fire();
  if (events.some(e => e.type === 'hit')) sfx.hit();
}
function afterAction() {
  announce();
  if ((s.phase === 'won' || s.phase === 'lost') && !ui.ended) {
    ui.ended = true;
    (s.phase === 'won' ? sfx.win : sfx.lose)();
  }
  if (s.phase === 'player' && alive(s, 'player').every(u => u.acted)) endTurn();
}
function clickTile(x, y) {
  if (s.phase === 'won' || s.phase === 'lost') { reset(); return; }
  if (s.phase !== 'player') return;
  ui.cursor = { x, y };
  const clicked = unitAt(s, x, y);
  const sel = ui.selected;
  if (sel && !sel.acted && clicked && clicked.side === 'enemy' && attackTargets(s, sel).includes(clicked)) {
    addFloaters(doAttack(s, sel, clicked));
    if (sel.hp > 0 && !sel.moved) { /* may still move after attacking */ }
    else ui.selected = null;
    afterAction(); return;
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) {
    ui.selected = clicked; sfx.select(); return;
  }
  if (sel && !sel.moved && !sel.acted && moveTiles(s, sel).some(m => m.x === x && m.y === y)) {
    sel.x = x; sel.y = y; sel.moved = true; sfx.move();
    if (!attackTargets(s, sel).length) { sel.acted = true; ui.selected = null; }
    afterAction(); return;
  }
  if (sel && sel.x === x && sel.y === y) { sel.acted = true; ui.selected = null; afterAction(); }
}
function endTurn() {
  if (s.phase !== 'player') return;
  ui.selected = null;
  s.phase = 'enemy';
  ui.enemyQueue = alive(s, 'enemy').slice();
  ui.enemyTimer = 350;
  s.log.push('— Ashborn turn —');
  announce();
}
function stepEnemy(dt) {
  if (s.phase !== 'enemy') return;
  ui.enemyTimer -= dt;
  if (ui.enemyTimer > 0) return;
  const u = ui.enemyQueue.shift();
  if (u) { addFloaters(enemyAct(s, u)); ui.enemyTimer = 520; afterAction(); return; }
  if (s.phase === 'enemy') { addFloaters(nextRound(s)); afterAction(); }
}
function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const px = (e.clientX - r.left) * W / r.width, py = (e.clientY - r.top) * H / r.height;
  const b = ui.endBtn;
  if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return 'end';
  const x = Math.floor((px - BOARD_X) / TILE), y = Math.floor((py - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}
canvas.addEventListener('pointermove', (e) => {
  const t = tileFromEvent(e);
  ui.hover = t && t !== 'end' ? unitAt(s, t.x, t.y) || null : null;
  if (t && t !== 'end') ui.cursor = t;
});
canvas.addEventListener('pointerdown', (e) => {
  const t = tileFromEvent(e);
  if (t === 'end') { endTurn(); return; }
  if (t) clickTile(t.x, t.y);
  else if (s.phase === 'won' || s.phase === 'lost') reset();
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'r') { reset(); return; }
  if (k === 'e') { endTurn(); return; }
  if (k === 'tab') {
    e.preventDefault();
    const ready = alive(s, 'player').filter(u => !u.acted);
    if (ready.length) {
      const i = ready.indexOf(ui.selected);
      ui.selected = ready[(i + 1) % ready.length];
      ui.cursor = { x: ui.selected.x, y: ui.selected.y };
      sfx.select();
    }
    return;
  }
  const moves = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
  if (moves[k]) {
    e.preventDefault();
    ui.cursor.x = Math.max(0, Math.min(COLS - 1, ui.cursor.x + moves[k][0]));
    ui.cursor.y = Math.max(0, Math.min(ROWS - 1, ui.cursor.y + moves[k][1]));
    ui.hover = unitAt(s, ui.cursor.x, ui.cursor.y) || null;
  }
  if (k === 'enter' || k === ' ') { e.preventDefault(); clickTile(ui.cursor.x, ui.cursor.y); }
});

reset(params.get('shot'));
let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last); last = now;
  stepEnemy(dt);
  for (const u of s.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 260);
  for (const f of ui.floaters) f.age += dt;
  ui.floaters = ui.floaters.filter(f => f.age < 1100);
  draw(ctx, s, ui, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
