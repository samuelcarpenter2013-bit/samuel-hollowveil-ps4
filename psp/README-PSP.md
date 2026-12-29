# HollowVeil Portable (PSP)

A native PSP edition of HollowVeil, written in C to run at full speed on real hardware.
It holds two versions: **Original** (the first four-chapter game) and **Infinite** (the full story to
Chapter X, forms, bosses, bonus trials, the bag and the Infinite Arcade). Remastered is not included.
It has **no network features**: no updater, no level downloader.

## Installing (PSP with custom firmware)

1. Copy the `PSP` folder from this download to the root of your Memory Stick, so you end up with
   `ms0:/PSP/GAME/HollowVeil/EBOOT.PBP` and `ms0:/PSP/GAME/HollowVeil/HOLLOWVEIL.DAT`.
2. On the PSP: Game → Memory Stick → HollowVeil Portable.

Both files must stay together in that folder. Your save (`HOLLOWVEIL.SAV`) is written next to them.

## Controls

| Button | Action |
|---|---|
| D-pad | Move (Down + ✕ drops through a beam; Up reads echo stones and opens chests) |
| ✕ | Jump (again in the air: double jump; hold: glide) |
| □ | Strike (Up + □ strikes upward; Down + □ in the air bounces) |
| △ | Wear the Veil |
| ○ | Your form's special (3 charges, one returns every 3 seconds). While veiled: possess a foe / leave it |
| R | Dash (in Original, hold R to sprint). Flicking the circle pad left / right also dashes |
| Circle pad up | Arcane bolt |
| Circle pad down (hold, standing) | Mend a wound (33 mana) |
| Hold L | Form wheel; **R** cycles; let go of L to take the form |
| Hold L + △ | Switch the wheel to your bag; **R** cycles; **✕** uses the item |
| START | Pause |
| SELECT | Mod menu |

## Keeping it smooth

- **CPU speed 333 MHz** (Settings) is the default and the smoothest. 266 and 222 save battery.
- Run it from the Memory Stick, and turn off any game plugins you don't need (they take memory and CPU time).
- Keep `HOLLOWVEIL.DAT` beside `EBOOT.PBP`: music is streamed from it as you play.
- On a PSP-1000 (32 MB), don't launch it from inside a plugin menu or another homebrew.
- Turning screen shake off (Settings) makes big fights easier to read.
- The FPS counter (Settings) shows how it's running.
- In PPSSPP, defaults work; set rendering to 2× or more for a sharper picture.

## Infinite Arcade

You start with 3 sparks and can heal up to 5 (one comes back each stretch). There's one life:
losing your last spark, or spikes or a pit, ends the run. More enemies come each stretch.
