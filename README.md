# Rooftop Rumble

[![make.fun competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/helloworld-x3/best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/helloworld-x3/best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

A two-player fighting game on a night rooftop. Two fighters, one keyboard,
best of three rounds — built for the make.fun
**best-two-player-fighting-game-20261129-1200** bounty.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step, no assets to download:
the whole game is a canvas and its modules, with sound synthesised in
WebAudio.

| | Player 1 — VEX | Player 2 — MARA |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab (fast, short) | F | K |
| Heavy (slow, long, hard) | G | L |

Press any key on the title screen to fight, and again after the match for a
rematch.

## The fight

- **Health bars, a 60-second round clock and round pips** up top; first to
  two rounds takes the roof.
- **Two moves with different reach and recovery:** the jab comes out in 4
  frames and barely reaches; the heavy takes 11 frames, reaches further and
  hits for 11 with a big knockback. Whiff a heavy and you are open.
- **Blocking** holds the hit to 1 chip damage and a short blockstun — but
  only while you face your opponent.
- **Feel:** hits freeze the action for a few frames, heavy hits shake the
  screen, sparks fly, damage numbers pop, and a K.O. ends the round in
  slow motion with the loser flat on the roof.
- **The stage:** a night rooftop under a neon ROOFTOP RUMBLE sign — skyline,
  moon, water tower, string lights and puddles that catch the light.

## Layout

- `game/index.html` — the page, a full-window canvas.
- `game/src/config.js` — every tuning number in one place.
- `game/src/input.js` — the shared keyboard, one map per player.
- `game/src/moves.js` — the move table: reach, startup, recovery, damage.
- `game/src/fighter.js` — one fighter: position, state machine, hit
  resolution.
- `game/src/world.js` — the match: rounds, timer, hitstop, shake, banners.
- `game/src/particles.js` — hit sparks, dust, floating damage numbers.
- `game/src/audio.js` — synthesised sound effects, no audio files.
- `game/src/render.js` — the stage, the fighters, the HUD, the screens.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|end`).
- `game/src/main.js` — the fixed-step loop and the screens.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.

## Screenshots

`screenshots/` holds three real renders of the game's own code: the title
screen, a mid-fight exchange, and the K.O. finish. They are staged by
`game/src/shots.js`, which plays the real rules forward with a scripted
autopilot, so every frame is a frame a real game produces.

## License

MIT — see `LICENSE`.
