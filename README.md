# Stellar Drift — Deep Space Expedition

Original space exploration game built for the make.fun bounty
**"Make the best space exploration game"**
(https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Total prize $175 (1st $35, 50 places paid).
Deadline: **2026-12-07 20:00 CST (12:00 UTC)**.

## How to play

Open `game/index.html` in desktop Chrome (double-click works), or serve
the game folder: `node serve.ts`, then open http://localhost:8080.
No network requests, no external assets — all art and sound are generated
in code.

- **W / ↑** thrust · **A / D or ← / →** steer · **S / ↓** brake
- **Space** fire laser (destroys asteroids, +2 alloy each)
- **E** dock at Helios Station when slow (speed < 90) and inside the dashed ring
- **P** pause · **M** sound on/off
- On-screen buttons (thrust / turn / fire / dock) work with mouse or touch.

## The game

You pilot the survey ship **SS Kestrel** from Aurelia across a 4200×4200
star map with 5 planets (Aurelia, Vermilion, Thalassa, Kryos, Ember) and
Helios Station.

- **Collect** crystals, alloy and energy cells floating in the asteroid fields.
- **Fuel** drains when you thrust; **hull** takes damage from asteroids and
  planetary atmospheres. Run out of fuel far from the station and you're lost.
- **Dock at Helios Station** to sell cargo for credits, refuel (20 cr), repair
  (25 cr), and buy upgrades.
- **Upgrades (3 levels each):** Ion Engine (+thrust/top speed), Shield Plating
  (+25 max hull), Cargo Hold (+20 space), Fuel Tank (+40 fuel).
- **Random events** every ~25–35 s with a real choice: derelict freighter,
  solar flare, asteroid shower, distress call, strange signal.
- **Win:** earn **500 credits**. **Lose:** hull 0, or stranded with no fuel.
- HUD shows fuel/hull bars, crystal/alloy/cells, cargo, credits, speed and the
  mission objective; a minimap and a ship's log are always visible.

## Layout

| Path | What it is |
|---|---|
| `main.ts` | The hand-in program (kit starter, unchanged): copies `game/` + `screenshots/` to the output dir and writes `dossier.json` via `vendor/makefun-game.ts`. Run: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` |
| `vendor/makefun-game.ts` | The make.fun kit library, copied unchanged from the official kit for this bounty (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`) |
| `game/index.html` | The game page |
| `game/style.css` | All styling |
| `game/game.js` | All game logic (physics, events, shop, rendering, sound) |
| `screenshots/01-start-screen.png` | Start screen (1280×720, real render) |
| `screenshots/02-gameplay.png` | Flying near Aurelia, HUD + log + minimap (1280×720, real render) |
| `screenshots/03-station.png` | Docked at Helios Station, upgrade shop (1280×720, real render) |
| `screenshots/04-event.png` | Random event (solar flare) with choices (1280×720, real render) |
| `serve.ts` | Kit's tiny static server for local play (optional) |
| `LICENSE` | MIT (kit starter licence) |

## Test results

Playtested 2026-12-07 in headless Chrome (Playwright), 3 full runs,
zero console/page errors: launch and keyboard flight, resource collection,
docking and selling cargo at the station, upgrades, random events, laser fire.
Re-verified after repackaging into this layout (see SUBMISSION_CHECKLIST.md).

## Submitting

See `SUBMISSION_CHECKLIST.md`. Do **not** submit without the transcripts
bundle — it is a required deliverable and is not in this folder yet.
