[![EMBERFALL](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=badge&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dian566/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=badge&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/dian566/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=badge&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# EMBERFALL — the battlefield burns away, one row every 2 rounds

A complete turn-based tactics game that plays offline in a desktop browser
from static files. One rule bends the genre: **the 9×7 battlefield itself
burns away** — every 2 rounds the southernmost standing row ignites forever
(-7 HP/round to anyone standing in it), so the map shrinks under both armies.
Command **4 heroes** (Knight, Archer, Mage, Scout) against **6 ashborn**
(Ember Hounds, Cinder Spitters, an Ash Brute and the EMBER LORD) and slay
them all **before round 14**, when the last row catches fire.

## How to play

- **Select a hero:** click / Tab. Blue tiles are its move range (BFS around
  rock and units); red ⚔ tiles are enemies in weapon range, with the exact
  damage previewed.
- **Move + attack:** each hero moves once and attacks once per round, in any
  order. Click the hero again to wait. **E** ends your turn; the ashborn AI
  then advances, focuses your weakest hero — and flees the fire north, just
  like you must.
- **Terrain:** forest gives cover (-2 damage taken), rock is impassable, the
  ✚ shrine heals 4 HP at round start.
- **The fire:** the smouldering row is bannered with its countdown
  ("THIS ROW IGNITES IN 2 ROUNDS — GET NORTH!"), the HUD tracks burning rows,
  kills, squad HP, the speed-ordered turn strip and a full battle log.
- **Keyboard:** arrows/WASD move the cursor, Enter/Space confirms, Tab cycles
  heroes, E ends turn, R restarts. Sounds are synthesised with WebAudio —
  no audio files, no network requests.

## The squad

Knight (blade 7, move 3), Archer (bow 6, range 3), Mage (nova 6 + splash 2
to neighbours, range 2), Scout (dagger 5, move 4). The ashborn answer with
fast hounds, range-3 spitters, a tank brute and the 18-HP Ember Lord whose
range-2 sceptre hits for 5. A scripted greedy playthrough wins in round 5
with the Knight fallen — every round of hesitation costs ground, literally.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to `/output` and writes `/output/dossier.json` (with a determinism
  self-check).
- `game/` — the playable game: `index.html` plus ES modules under `src/`
  (`config`, `world` rules/AI/fire, `render`, `audio`, `shots`, `main`).
- `screenshots/` — four real renders of the game's own code (see `shots.json`
  for the `?shot=` scene behind each one).
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

Built for the [Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
bounty on make.fun. MIT licensed.
