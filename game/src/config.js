// EMBERFALL tuning: one rule bends turn-based tactics — the battlefield
// itself burns away, one row every two rounds, from the south edge north.
// Kill all 6 ashborn before the fire takes the last row (round 14).
export const COLS = 9, ROWS = 7, TILE = 78;
export const BOARD_X = 36, BOARD_Y = 118;
export const FIRE_EVERY = 2;          // rounds between rows catching fire
export const FIRE_DAMAGE = 7;         // standing in flame at round start
export const W = 1280, H = 800;

// kind: glyph, colour, hp, move (tiles), range (Manhattan), damage, speed (turn-order strip)
export const KINDS = {
  knight: { name: 'Knight', glyph: 'K', color: '#ffd166', hp: 20, move: 3, range: 1, dmg: 7, speed: 5, desc: 'Blade 7 · Move 3 · Range 1' },
  archer: { name: 'Archer', glyph: 'A', color: '#7ee08a', hp: 13, move: 3, range: 3, dmg: 6, speed: 8, desc: 'Bow 6 · Move 3 · Range 3' },
  mage:   { name: 'Mage',   glyph: 'M', color: '#c39bff', hp: 13, move: 2, range: 2, dmg: 6, speed: 6, splash: true, desc: 'Nova 6 + splash 2 · Move 2 · Range 2' },
  scout:  { name: 'Scout',  glyph: 'S', color: '#6fd3e7', hp: 15, move: 4, range: 1, dmg: 5, speed: 10, desc: 'Dagger 5 · Move 4 · Range 1' },
  brute:  { name: 'Ash Brute',   glyph: 'B', color: '#ff7a59', hp: 14, move: 2, range: 1, dmg: 5, speed: 3 },
  spitter:{ name: 'Cinder Spitter', glyph: 'C', color: '#ffb347', hp: 9, move: 2, range: 3, dmg: 3, speed: 7 },
  hound:  { name: 'Ember Hound', glyph: 'H', color: '#ff5964', hp: 9, move: 4, range: 1, dmg: 3, speed: 9 },
  lord:   { name: 'EMBER LORD', glyph: '♛', color: '#ff2e63', hp: 18, move: 2, range: 2, dmg: 5, speed: 4 },
};
// terrain: '.' plain, 'f' forest (cover: -2 damage taken), '#' rock (impassable), '+' shrine (heal 4 at round start)
export const MAP = [
  '....#....',
  '.ff...ff.',
  '..#.+.#..',
  '.f.....f.',
  '....#....',
  '.ff...ff.',
  '.........',
];
export const PLAYER_START = [
  ['scout', 1, 5], ['knight', 3, 5], ['archer', 5, 5], ['mage', 7, 5],
];
export const ENEMY_START = [
  ['hound', 1, 2], ['spitter', 3, 1], ['lord', 4, 0],
  ['brute', 5, 1], ['spitter', 7, 2], ['hound', 7, 3],
];
