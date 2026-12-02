[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200&ref=e9k2541y)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/rank.svg?owner=farcasteralpha&repo=makefun-best-gardening-game-20261201-2200)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200&ref=e9k2541y)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/reward.svg?owner=farcasteralpha&repo=makefun-best-gardening-game-20261201-2200)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200&ref=e9k2541y)

# 🌻 Taman Musim — Gardening Game

A complete gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). Pure canvas, no libraries, no network — just you, twenty days and a garden that needs you.

## How to play

You have **20 days** (four seasons of five days) to reach **500 🪙**.

- **🌱 Plant** — pick a seed in the shop (Q–T), click a bed to plant it. Seeds cost coins; each crop takes a different number of watered days to ripen.
- **💧 Water** — a crop only grows on days its soil is damp enough. Rain waters every bed for free; hot days dry the soil fast.
- **🧺 Harvest** — pick ripe crops for coins. Harvesting several in one day builds a **combo** that raises every sale price.
- **🍂 Seasons matter** — every crop has a favourite season that pays **1.5×**. Winter growth is half speed, so plan ahead: plant long crops before the cold comes.
- **🐌 Pests & withering** — snails block growth until you catch them with the glove; a ripe crop left unpicked for two days withers and must be hoed clear.

Crops: **Wortel** (2 days, cheap and fast), **Stroberi** (3 days), **Tomat** (3 days, loves summer), **Cabai** (4 days, spicy prices), **Labu** (5 days, the autumn giant).

## Controls

- Mouse: click beds, tools, seeds and buttons
- `1–5`: tools (plant / water / harvest / hoe / catch pests)
- `Q W E R T`: pick a seed
- `Enter`: end the day • `P`: pause • `M`: mute • `R`: restart after the season ends

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own code in a browser (menu, a mid-season garden with the watering can in hand, a full harvest with combo running, and the final day). They are reproducible with `shots.json`: serve `game/` and open `?shot=start|play|harvest|end&seed=7`.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/`.

## License

MIT — see `LICENSE`.
