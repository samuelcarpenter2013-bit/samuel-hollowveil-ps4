# Hollowveil Remastered — PS4

A native PS4 port of *Hollowveil Remastered*. The game itself is the same code as the browser and Mac versions; this project is a small engine that runs that code on the console:

- **QuickJS** runs the game's JavaScript.
- **plutovg** (patched) draws everything: a Canvas 2D implementation in `src/canvas.c`.
- A small **Web Audio** engine in `src/audio.c` plays the synthesised music and sound effects.
- `src/shim.js` provides the browser pieces the game expects (canvas elements, gamepads, `localStorage`, timers).
- `src/plat_ps4.c` talks to the console: 1080p video out, up to four DualShock 4 controllers, audio out, saves.

The game renders at 640×360 and is scaled ×3 to 1080p.

## Installing on a PS4

You need a PS4 that can run homebrew (a jailbroken console with a package installer, e.g. GoldHEN).

1. Download `IV0000-HLWV00001_00-HOLLOWVEILREMAST.pkg` (from the latest GitHub Actions run, under **Artifacts**, or from a release).
2. Copy it to the root of a USB drive formatted as exFAT or FAT32.
3. On the PS4: **Settings → Debug Settings → Game → Package Installer**, pick the file and install. (Or use your homebrew's remote package installer.)
4. Start **Hollowveil Remastered** from the home screen.

Saves are written to `/data/hollowveil/save.json`. A log, including a frame-rate line every 10 seconds, is written to `/data/hollowveil/log.txt` — useful if something goes wrong.

### Controls

| Button | Action |
|---|---|
| Left stick / D-pad | Move |
| ✕ | Jump (hold to glide) |
| □ | Strike |
| R2 | Dash |
| R1 | Arcane bolt |
| L1 (hold) | Mend a wound |
| △ | Wear the veil |
| ○ | Possess / leave |
| L2 (hold) | Form wheel |
| OPTIONS | Pause (map, world, equip, settings…) |
| Touchpad | Mod menu |

Multiplayer: each player signs in to their own PS4 user with their own controller, then presses ✕ on the character screen.

## Building

The GitHub Actions workflow (`.github/workflows/build.yml`) builds everything on every push:

1. **Engine test (PC)** builds the engine for Linux and plays the start of the game headlessly with a simulated controller.
2. **PS4 package** downloads the [OpenOrbis PS4 toolchain](https://github.com/OpenOrbis/OpenOrbis-PS4-Toolchain) and builds `eboot.bin` and the `.pkg`.

To build by hand on Linux:

```sh
make                       # Linux test build: ./hvr-linux --assets assets
export OO_PS4_TOOLCHAIN=/path/to/OpenOrbis/PS4Toolchain
make -f Makefile.ps4       # PS4 .pkg (needs clang, ld.lld, libssl1.1 and libicu for the packaging tools)
```

The headless build is handy for testing: `./hvr-linux --test tests/smoke.js --frames 1300` drives the game from a script, and `N.shot('file.png')` inside a test saves a screenshot.

### Updating the game

The game comes from the single-file browser build. Edit the source in `game/src/`, run `python3 game/build.py`, and push; the console build uses `game/Hollowveil-Remastered-PS4.html` (the game without the level editor). `assets/text_patches.txt` swaps keyboard prompts for PlayStation buttons when the game loads.

## Credits and licences

- QuickJS — Fabrice Bellard and Charlie Gordon (MIT)
- plutovg — Samuel Ugochukwu (MIT); modified to add the `lighter` and `saturation` blend modes and smooth image scaling
- Fonts: Cormorant Garamond and Silkscreen (SIL Open Font License), DejaVu Sans symbols (Bitstream Vera licence) — licence files are in `assets/fonts`
- OpenOrbis toolchain (GPL-3.0), used to build; its stub modules are copied into the package at build time
