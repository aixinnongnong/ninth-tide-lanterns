# ninth-tide-lanterns

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/aixinnongnong/ninth-tide-lanterns/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/aixinnongnong/ninth-tide-lanterns/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Lanterns of the Ninth Tide** — a complete dueling card game in the browser:
**60 collectible cards** across **4 factions** (Ember ▲, Tide ●, Thorn ◆, Star ★,
told apart by colour and shape), **11 keywords** (Guard, Rush, Ward, Venom,
Frostbite, Lifedrain, Frenzy, Echo, Bloom, Pierce, Thorns), a **12-rival
campaign** ladder with three AI personalities (aggro, control, balanced),
quick duels, a 30-card **Deck Forge**, a full collection browser, synthesised
sound and music, and a painted lantern-lit harbour backdrop. Every victory
unlocks two new cards. Mouse and keyboard (1–9, Enter, Esc, M). No build
step, no libraries, no network requests — plain static files under `game/`.

Source layout: `game/src/cards.js` (the 60-card collection), `rivals.js`
(the 12 duelists), `engine.js` (rules, combat, effects), `ai.js` (the rival
brain), `render.js` (table and card faces), `screens.js` (title, campaign,
forge, victory, defeat), `fx.js` (backdrop and effects), `audio.js`
(synthesised sound), `main.js` (boot and duel flow).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (copies `game/` + `screenshots/` to `/output` and writes
`dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=xhh2wh2q&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
