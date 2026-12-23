# Handoff notes (work in progress)

Branch `wip-editor-and-story`. `main` is unchanged and still has the last PS4 fix (hide the system splash screen).

## Where things are
- `game/src/*.js`: the game's source, one file per system. `game/build.py` joins them, in the order listed in that file, into `game/Hollowveil-Remastered.html`.
- `src/`: the PS4 engine (QuickJS + Canvas/Web Audio in C) and its platform layers. `Makefile` builds the PC test runner `hvr-linux`. `Makefile.ps4` builds the `.pkg`.
- To rebuild after changing the game: `python3 game/build.py && make`, then `./hvr-linux --test tests/smoke.js --frames 1400` (must print `SMOKE PASS`). Delete `hvr-save.json` first for a clean start.

## Changes on this branch (not yet merged)
1. **Easier bosses** (`game3.js`): about 25% less health (Warden 64, Crownforged 150, Corvin 180), slower attack wind-ups (`fast` 1.25 / 0.92), and the one 2-damage hit is now 1.
2. **Four new story levels** (`story2.js`): II·B The Rookery, III·B The Sunken Archive, IV·B The Slag Road, V·B The Candle Bridge. They play after chapters II–V. They're appended to `CHAPTERS`, so bonus and chest indices and old saves keep working. `nextOf()` and `mainOf()` handle the order, with small edits in `main.js`, `extras.js`, `worldmap.js` and `regions.js`.
3. **Multiplayer mod menu** (`modmp.js`): each player has their own mods, anyone can open and drive the menu, ◀▶ picks a player or EVERYONE, and there's a new REVIVE EVERYONE action.
4. **Level editor** (`editor.js`): LEVEL EDITOR on the title menu. Paint tiles, test-play with △/T, and save to 3 slots. Options/Esc in a test level returns to the editor.

## Verified
- Smoke test passes. No script errors when loading the new levels.
- `tests/bot_story_parts.js` (a waypoint bot using the real physics) clears **II·B and III·B**, arenas included.

## Not yet verified
- **IV·B and V·B**: the bot stalls in the closing arena (x≈103–115). This is probably bot steering, but it hasn't been confirmed.
- The level editor and the multiplayer mod menu haven't been exercised by a test yet.
- Nothing on this branch has been run on a PS4. The splash-screen fix on `main` (commit `e0994f9`) is also still unconfirmed on hardware.
