[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/abogobo-ai/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/abogobo-ai/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Floodlight Derby

A complete five-a-side football game in the browser, played under floodlights:
**Emberton Rovers** (amber and black) against **Kestrel Harbour** (teal and white) for the
Floodlight Cup. One match, a running 90-minute clock, and a full-time whistle — build an
attack with lead passes, press to win the ball back, and score rising shots before the
clock runs out.

![Competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/abogobo-ai/best-soccer-game-20261207-1600/rank.svg)
![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/abogobo-ai/best-soccer-game-20261207-1600/reward.svg)

Bounty: https://make.fun/bounty/best-soccer-game-20261207-1600

## How to play

- **WASD / arrow keys** — run (control switches to the Rover nearest the ball)
- **J or Z** — pass, played ahead of the receiver into space
- **K or X** — hold to charge a shot, release to fire; full power rises and can clear the bar
- **Shift** — sprint, while your stamina lasts
- **Enter** — kick off / play again

Goalkeepers track the ball and gather what they can, defenders press the carrier,
team-mates spread out to offer the pass, and the crowd in the stands jumps — with confetti —
whenever the ball crosses the line. Procedural WebAudio provides the whistle, the kicks
and the roar; there are no audio files and no libraries, just vanilla JavaScript on a
canvas.

## Running it

```sh
node serve.ts          # serves game/ at http://localhost:8080
node main.ts           # hands the entry in: copies game/ + screenshots/ and writes dossier.json
```

The deterministic frames in `screenshots/` are the game's own scenes, frozen with
`game/index.html?shot=cover|kickoff|goal|fulltime`.

## Source layout

The game is plain ES modules under `game/src/`, one job per file:

- `config.js` — pitch geometry, team identities, match tuning
- `pitch.js` — the stadium bowl, striped grass, markings and goals
- `crowd.js` — the animated stands and the goal confetti
- `ball.js` — ball physics, height, spin and motion trail
- `players.js` — footballers, kits, shirt numbers, formations
- `player-ai.js` — pressing, support runs, goalkeeping, AI carriers
- `passing.js` — lead passes and pass-target choice
- `shooting.js` — charged, rising shots
- `stamina.js` — the sprint meter with its exhausted latch
- `scoreboard.js` — names, score, clock, stamina and power bars
- `match-clock.js` — the 90-minute clock
- `sound.js` — procedural WebAudio whistle, kicks, roars and gasps
- `input.js` — keyboard state with tap/release edges
- `main.js` — the match state machine and the screenshot scenes
