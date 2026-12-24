# Handoff notes (work in progress)

Branch `wip-editor-and-story`. `main` is unchanged and still has the last PS4 fix (hide the system splash screen).

## Where things are
- `game/src/*.js`: the game's source, one file per system. `game/build.py` joins them, in the order listed in that file, into `game/HollowVeil.html`.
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

## Expansion (Dec 2026)
- The title intro and the PS4 loading screen were removed (PS4 stuck on the loading screen since 452d9dd). Suspected cause: the private script heap (jsheap.h) returned 8-byte aligned blocks while PS4 clang code can assume 16; removed, back to JS_NewRuntime(). plat_splash now only draws boot errors; the system splash is hidden after the first game frame. PS4 helper threads are 0 (plat_worker_threads). If a header is deleted, clear build/linux and build/ps4 (stale .d files).
- `game/src/titlebg.js`: title background is a panning panorama built from every region's own sky/far/mid layers (one land per frame, pre-built during the intro), plus ridge, mist, birds, lightning, embers. Lands beyond the door join once unlocked.
- `src/workers.c`: the caller waits on rows left (and sleeps after a short spin), never on the helper threads, so an unscheduled helper can't hang a frame (suspected cause of the PS4 freeze on STARTING).
- `sce_sys/icon0.png`: text-only wordmark.
- `game/src/beyond.js`:
  - Five new foes (map letters k y n q z): Ash Knight, Veil Stalker, Bombardier, Iron Sentinel, Grave Hound. Built on existing bodies via `VARS`, tinted with `spr(...,'#rrggbb')`.
  - Three new guardians: `bell`, `shepherd`, `doorkeeper`. `BK[id].ai` picks the base AI, `tint`, `p2msg`, `song`.
  - Post-game arc "Beyond the Door", chapters VII–IX (`POST0`). Unlocked by the first ending (`CX.beyond`). Chapter IX ends with a second ending.
  - Modes: Boss Rush (`RUSH_CH`, best time) and Endless Survival (`SURV_CH`, best wave). Best scores are in localStorage `hollowveil-best`. Modes grant no unlocks.
  - EXTRAS title submenu.

## HollowVeil (Dec 23, 2026)
- PS4 apps so far, all installable side by side: HLWV00001 "Hollowveil Remastered", HLWV00002 "HollowVeil", HLWV00003 "HollowVeil v2.1" (current; CONTENT_ID IV0000-HLWV00003_00-HOLLOWVEILV21000, artifact HollowVeil-v2.1-PS4). All share /data/hollowveil saves.
- Build outputs: game/HollowVeil.html (browser/Mac, with editor), game/HollowVeil-PS4.html. CI artifact: HollowVeil-PS4.
- HollowVeil Classic: the original pre-remaster game (game/classic/Hollowveil-original.html) is wrapped by build.py into CLASSIC_BOOT(document, rAF, AudioContext, CLS). game/src/classic.js runs it (own canvas 320*CLS x 192*CLS, its clock = our 60 Hz steps, shared AudioContext, own save key 'hollowveil2'). Main-menu item HOLLOWVEIL CLASSIC shows the old logo card (game/classic/old_logo.b64, 144x144 RGBA). Hold OPTIONS / Esc 1.5 s to return.
- ROOT CAUSE of the PS4 start-up freeze (since 452d9dd): the heap lock in src/ps4_malloc.c was not re-entrant, and musl's realloc/calloc call malloc internally, which --wrap routes back into __wrap_malloc while the lock is held -> the game thread waited on itself forever. Now re-entrant (owner = pthread_self, depth count); stress-tested on Linux with a fake realloc that re-enters (old lock hangs, new passes, TSAN clean). Check with: llvm-objdump callers of __wrap_* (realloc/calloc -> __wrap_malloc is expected).
- Helper drawing threads are still 0 on PS4; turn back on (plat_worker_threads -> 3) once the console boots again.
- v2.2 (HLWV00004, artifact HollowVeil-v2.2-PS4): freeze report. plat_ps4 main thread now runs watch_game(): if hvr_beat (bumped every finished frame in core.c) stops for 5 s, or L1+R1+OPTIONS is held 3 s, it draws a report straight to the framebuffer: engine step (hvr_stage), script marker (N.mark, set by game/src/diag.js around step/draw/loadChapter/bgLayers/...), frame count, heap-lock owner/depth/long waits, controller count, last 14 log lines. No allocation in the watcher.
- CI now builds **Hollowveil Remastered** (HLWV00001, version 1.10, artifact Hollowveil-Remastered-PS4) - replaces the frozen Remastered app in place. PS4 build = no editor, no Classic, + game/src/remastered.js (REMASTERED subtitle, footer label). Icon/pic1 are the Remastered ones. The browser/Mac HollowVeil build keeps Classic.

## HollowVeil Collection (Dec 23, 2026, late)
- PS4 app: **HollowVeil Collection** (HLWV00006, CONTENT_ID IV0000-HLWV00006_00-HOLLOWVEILCOLL00, artifact HollowVeil-Collection-PS4). PS4 and browser/Mac builds are now the same page (editor included).
- Version selector (game/src/versions.js) is the first screen: CLASSIC (game/classic, CLASSIC_BOOT), REMASTERED v1.3 (game/remastered/Hollowveil-Remastered-1.3.html = the f3d44c3 PS4 build, wrapped by build.py as REMASTER_BOOT with its own document/window/addEventListener/rAF/localStorage/Storage; saves under 'rm:' keys, seeded once from the shared save; sound through its own gain bus), NEWEST (this game). Choice stored in 'hollowveil-version'. Title menu CHANGE VERSION; hold OPTIONS/Esc in Classic/Remastered to come back.
- NEWEST additions: Infinite Arcade (game/src/arcade.js: seeded generator arcLay + reachability check arcSolvable, 3 lives, best score 'arcade'); THE WILDS six side areas (game/src/wilds.js, fixed seeds + wave arena); baked level art (game/src/gfx2.js: depth shading, AO, worn corners, per-theme ledge decorations); level editor back on PS4 with GENERATE A LEVEL and the new foes.
- Crash fixes: two functions were named groundBelow (render's 1-arg one for falling-rock shadows, specials' 2-arg one); the specials one is now spGround (also patched inside the embedded v1.3). The main loop books the next frame before running, and step/render are try/caught, so an error can no longer stop the game. Corvin's phase-2 card is guarded (Boss Rush softlock).
- Tests used: /tmp/arcbot.js, /tmp/wildsbot.js (route-following bots), /tmp/bossstress.js (all six guardians 50 s each), /tmp/vs.js (selector flow), /tmp/sweep.js, tests/*.
- Collection 1.01: controller rumble (engine: N.rumble -> plat_rumble; PS4 scePadSetVibration with auto-stop in plat_poll_pads; shim exposes pad.vibrationActuator.playEffect like browsers). game/src/feel.js maps sounds to rumble patterns (RUMBLE_OF; personal ones go to the current co-op player's pad), adds new sounds (spikes, splash, chest, arena waves, arcade stretch/life/new best, editor) and per-land ambience (AMB). Settings rows: AMBIENT SOUND, CONTROLLER RUMBLE.
- Remastered launch now reports on screen if it fails or doesn't draw (step, frames, error). User saw a black screen on PS4 that doesn't reproduce here; waiting on what that report says.
- Collection 1.02: Survival/Boss Rush 'door loop' fixed (loadChapter now clears exitPos; arena modes ignore nextChapter). Selector: Newest is the big centre card (order Classic | Newest | Remastered), side cards smaller and dimmed.
- Collection 1.03: Remastered black screen ROOT CAUSE: v1.3's loop starts with last=performance.now(), but we fed it RMclock from 0, so acc started at -(time since launch) and it never stepped (fade stuck at 1). RMclock now starts at performance.now() when it boots. RM.api.dbg() exposes its state for tests.
- Collection 1.04: every player's form wheel draws full size (it used to draw only while player 1's was open; extras.js drawWheel/drawWheelAround(P,box) and split.js). In split-screen it sits in that player's view, label beside it when the view is full width. game/src/gather.js: when an arena (boss or waves) starts in multiplayer, everyone else is pulled in beside the player who triggered it.
- Release v1.04 on GitHub: PS4 pkg, Mac zip, cover/icon, screenshots, SHA256SUMS.
- Releases: push a tag vX.YY -> the 'Publish release' job in build.yml publishes the PS4 pkg, the Mac app (mac/HollowVeil.app + game/HollowVeil.html), release/media/* and release/notes/<tag>.md. Write the notes file before tagging.
- 1.05: removed coop.js's small in-world wheel ring for players 2-4 (the full-size drawWheel covers everyone); COLLECTION_BUILD shown on the selector. Keep COLLECTION_BUILD, Makefile.ps4 VERSION and release/notes/<tag>.md in step.
- 1.06: Far Isles (game/src/islands.js: ISLES become STOPS with .x; worldmap.js WH 320->440, old decorations use WH0; stopOpen/draw/panel/travel handle st.x; shrouded islands are skipped by left/right). Menus with many entries scroll (title.js NV window).
- 1.07: game/src/movers.js (M/V/O map chars -> MOVERS objects; riders carried; wheels have 3 platforms; landing on a mover never sets the respawn spot, and coop.js/game3.js never save a respawn spot on spikes or while riding). arcade.js pieces use them (pits are shallow now; wheel route point is on the orbit, not the axle). game/src/story3.js: four story parts (I·B, II·C, IV·C, V·C) appended to CHAPTERS, chained by PARTS_AFTER + nextOf wrapper; chapter list in main.js lists every part. game/src/finale.js: final boss film (opening shot, phase-2 memory, barks, slow-motion death, ending walk into the door + candle), fuller dialogue; all drawn in code. arcadeshow.js: arcade cabinet on the Infinite Arcade menu item and island. Islands now sit around the main map (ISLE_AT in islands.js), no ferry lines; you fly there (worldmap.js lift/wings). Newest card renamed INFINITE. Tests: /tmp/s3bot.js (new chapters), /tmp/fin.js (final fight start to end screen), /tmp/isles.js.
- 2.08 (numbering now follows the old 2.x app; COLLECTION_BUILD drives the INFINITE card's tag too): game/src/notes.js (OPTIONS on the selector opens a scroll of PATCHNOTES; add an entry each release). game/src/home.js: Home Island (CHAPTERS mode 'home', theme 'home', merchants MERCH, shop overlay SHOP intercepted in xStep), Glimmer CX.glim (+2 foe, +10 chest, +40 guardian, +15 chapter), bag CX.bag/CX.bagN (10..14, stacks of 5), ITEMS (10 kinds), upgrades CX.up (mask via CX.masks, edge, soles, bag). Bag ring: invWheel(k) from xStep and coop.js (hold L2, R2 toggles me.invMode, release uses). finale.js FBR: 4 stages of the final arena (veil-fire flood, rising platforms via MOVERS with .rise, falling rocks, new foes). Classic patch in build.py: Regent returns to his throne if knocked off the map (was a softlock). build.py gives Classic/Remastered APIs ev(s) for tests (/tmp/clscan.js, /tmp/clboss.js, /tmp/rmscan.js, /tmp/rmboss.js). Tests: /tmp/home.js, /tmp/fin2.js. User asked: new features go into Infinite only.
