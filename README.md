# Thornwall Rebellion

[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/yamamoto78/thornwall-rebellion/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/yamamoto78/thornwall-rebellion/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261214-1600)

An original turn-based tactics game for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261214-1600).

Five rebels — Bram the knight, Wren the archer, Sola the pyromancer, Mira the
cleric and Fenn the rogue — fight the Ashen Empire across three chapters: a
burning village, the Thornwater river crossing, and the throne hall of the
Ember Captain.

## How it plays

- **Grid tactics with real terrain.** Thornwood and forts grant defense and
  evasion, hills extend archer range, rivers block movement except at the
  bridge, roads are fast. Movement uses terrain costs, not raw distance.
- **Forecast before you commit.** Clicking an enemy in range shows damage,
  hit, crit, doubling and the counterattack both ways; click again to strike.
- **Five distinct rebels.** Bulwark knight, longshot archer, ember-splash
  pyromancer, mending cleric with wards, and a venom rogue who hits harder
  from the flank. Enemies answer with soldiers, piercing crossbowmen, brutes,
  hexfire warlocks and a boss who counters at any range.
- **Status effects that matter.** Burn and poison tick each phase, wards
  absorb damage, forts heal their holder.
- **A campaign, not a skirmish.** Draft one of three relics after each
  chapter, then earn an S/A/B/C rating from losses and pace.
- **Enemy AI** picks the best expected-damage attack it can reach, prefers
  lethal blows and cover, and advances on the nearest rebel otherwise.

## Controls

Click a blue rebel to see its movement (blue tiles) and targets (red frames).
Click a tile to move, click an enemy to preview the forecast, click again (or
press F) to strike. E ends the turn, Tab cycles ready rebels, arrow keys move
the cursor, Enter selects, Esc cancels.

## Run it

Open `game/index.html` in a desktop browser, or:

```sh
node serve.ts   # then open http://localhost:8080
```

Fully offline: no network requests, no dependencies, canvas rendering only.
`main.ts` stages `game/` and `screenshots/` into `/output` (or
`MAKEFUN_OUTPUT_DIR`) and writes the make.fun dossier.

## Layout

- `game/index.html` — page shell
- `game/src/main.js` — the whole game (rules, AI, rendering, input)
- `main.ts` — dossier entry program
- `serve.ts` — local static server
- `screenshots/` — staged captures (`?shot=1` … `?shot=4`)
- `vendor/makefun-game.ts` — vendored make.fun dossier library

MIT licensed. See `LICENSE`.
