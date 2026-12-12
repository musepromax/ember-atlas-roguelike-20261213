# Ember Atlas

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/musepromax/ember-atlas-roguelike-20261213/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/musepromax/ember-atlas-roguelike-20261213/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

You are the last cartographer of a dying star. Chart a course across its
ash-sea on a branching atlas of twelve floors, drafting constellation-cards
into your deck, collecting relics from fallen shrines, and facing the
Ashen Sovereign who guards the final page. Every run is seeded: the same
seed always charts the same map, the same draws, the same fate.

A complete, offline, single-player roguelike deckbuilder in the browser:
branching map, turn-based card combat with enemy intents and status
effects, card rewards, shops, rest sites with upgrades, events, treasure,
elites, relics, and a phased boss. Mouse and keyboard (1–9 select a card,
E ends the turn). No network, no assets, no dependencies — sound is
synthesised with WebAudio.

## Run the game

Open `game/index.html` in any modern browser, or serve the folder:

```sh
cd game
python3 -m http.server 8000
# then visit http://localhost:8000/
```

Add `?seed=7` to replay a specific chart. Screenshot scenes used for the
dossier live at `?shot=battle|map|reward|boss&seed=7`.

## Run the make.fun program

```sh
MAKEFUN_OUTPUT_DIR=/tmp/ember-out node main.ts
```

This copies `game/` and `screenshots/` into the output directory and
writes `dossier.json` beside them. Without `MAKEFUN_OUTPUT_DIR` it writes
to `/output`, as the grader expects. Node 22+, standard library only.

Built for the [make.fun roguelike deckbuilder bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
