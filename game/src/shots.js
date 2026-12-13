// Deterministic screenshot scenes (?shot=cover|battle|fire|victory).
// Each arranges a real mid-game state through the same rules the player uses.
import { newGame, doAttack, nextRound } from './world.js';

export function shotState(name) {
  const s = newGame();
  const by = (kind) => s.units.find(u => u.kind === kind);
  if (name === 'battle') {
    return { state: s, select: 'scout' };
  }
  if (name === 'cover') {
    // Round 5: two southern rows already burning, heroes pushed north,
    // archer selected with move + attack highlights on the Ember Lord.
    s.round = 5; s.burnedRows = 2; s.kills = 2;
    const dead = s.units.filter(u => u.kind === 'hound');
    dead.forEach(u => { u.hp = 0; u.counted = true; });
    Object.assign(by('scout'), { x: 2, y: 3, hp: 8 });
    Object.assign(by('knight'), { x: 4, y: 3, hp: 13 });
    Object.assign(by('archer'), { x: 4, y: 4, hp: 10 });
    Object.assign(by('mage'), { x: 6, y: 3, hp: 7 });
    Object.assign(by('lord'), { x: 4, y: 1, hp: 15 });
    Object.assign(by('brute'), { x: 5, y: 2, hp: 11 });
    s.units.filter(u => u.kind === 'spitter').forEach((u, i) => Object.assign(u, i ? { x: 7, y: 2, hp: 9 } : { x: 3, y: 2, hp: 5 }));
    s.log = ['Round 5 — row 5 ignites in 2 rounds.', 'Archer hits Cinder Spitter for 6.', '🔥 Row 6 ignites! The battlefield shrinks.', 'Knight hits Ash Brute for 7.', 'EMBER LORD hits Knight for 5.'];
    return { state: s, select: 'archer' };
  }
  if (name === 'fire') {
    s.round = 9; s.burnedRows = 4; s.kills = 4;
    s.units.filter(u => ['hound', 'spitter'].includes(u.kind)).forEach(u => { u.hp = 0; u.counted = true; });
    Object.assign(by('scout'), { x: 3, y: 2, hp: 6 });
    Object.assign(by('knight'), { x: 4, y: 2, hp: 9 });
    Object.assign(by('archer'), { x: 5, y: 2, hp: 10 });
    Object.assign(by('mage'), { x: 6, y: 1, hp: 4 });
    Object.assign(by('lord'), { x: 4, y: 0, hp: 8 });
    Object.assign(by('brute'), { x: 3, y: 1, hp: 6 });
    s.log = ['Round 9 — only 3 rows stand!', 'Mage nova splashes EMBER LORD for 2.', '🔥 Row 4 ignites! The battlefield shrinks.', 'Ash Brute burns for 7 🔥'];
    return { state: s, select: 'knight' };
  }
  if (name === 'victory') {
    s.round = 8; s.burnedRows = 3; s.kills = 5;
    s.units.filter(u => u.side === 'enemy' && u.kind !== 'lord').forEach(u => { u.hp = 0; u.counted = true; });
    Object.assign(by('scout'), { x: 2, y: 3, hp: 11 });
    Object.assign(by('knight'), { x: 4, y: 2, hp: 9 });
    Object.assign(by('archer'), { x: 4, y: 3, hp: 10 });
    Object.assign(by('mage'), { x: 6, y: 3, hp: 8 });
    Object.assign(by('lord'), { x: 4, y: 1, hp: 5 });
    doAttack(s, by('archer'), by('lord')); // real killing blow through the rules
    return { state: s, select: null };
  }
  return { state: s, select: null };
}
export { nextRound };
