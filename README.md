# tide-ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/putriindahamelia28/tide-ledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/putriindahamelia28/tide-ledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tide Ledger — cast the reef, hold the green, fill the journal before the market bell.**
One dawn run of three minutes: choose your water (shallows, reef, deep), cast with
a power meter, watch the shadow fish circle the bobber, hook on the **!**, then fight
on a labelled tension meter — reel in the green, release when it runs and jumps, or
the line snaps. Every catch is counted toward the market quota (7 fish and 20 kg)
and written into a twelve-species journal; coins buy better bait, a stronger line,
and one coffee for twenty more seconds of dawn.

## Run it

```sh
# play: open game/index.html in desktop Chrome (no server, no network)
# hand in: node main.ts   (MAKEFUN_OUTPUT_DIR=out node main.ts locally)
```

Controls: Space / click cast, hook and reel · ← → choose water · 1/2/3 shop ·
P pause · M mute · R next morning.

Source layout: `game/src/species.js` (the twelve fish and fight maths),
`game/src/render.js` (dawn scene, HUD, journal, catch card),
`game/src/main.js` (run loop, input, shop), `game/src/audio.js`
(procedural WebAudio). No build step, no network, no external assets.

---

<sub>Entered on [make.fun](https://make.fun/?ref=th2a97eh&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
