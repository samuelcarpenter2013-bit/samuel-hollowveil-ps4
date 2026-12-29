/* Boot, the version selector (Original or Infinite only), input and the 60 Hz loop. */
#include "hv.h"
#include "inf.h"
#include <stdio.h>
#include <stdlib.h>

Input IN; int g_mode = MODE_BOOT, g_frame;
static int vsel, boot_t, tips;
void go_select(void) { g_mode = MODE_SELECT; snd_music("title"); }

static void read_input(void) {
    Pad p; memset(&p, 0, sizeof p); plat_pad(&p); IN.prev = IN.now; IN.now = p.btn; IN.ax = p.ax; IN.ay = p.ay; IN.ptouch = IN.touch; IN.touch = p.touch; IN.tx = p.tx; IN.ty = p.ty;
}
static const char* TIPS[] = {
    "KEEP IT SMOOTH",
    #ifdef __3DS__
    "·  New 3DS: the game runs at full 804 MHz by itself; nothing to set.",
    "·  For sound, run DSP1 once (it makes sd:/3ds/dspfirm.cdc).",
    "·  Install the .cia with FBI to keep it on the HOME Menu.",
    "·  Close other apps (the browser, Miiverse) before you play.",
    "·  Turning screen shake off makes busy fights easier to read.",
    "·  The touch screen has the map, your bag and the controls.",
#else
    "·  Settings → CPU SPEED 333 MHZ is the default and the smoothest.",
    "·  Run it from the Memory Stick, not over USB; close any plugins you don't need.",
    "·  The game streams music from the data file: keep HOLLOWVEIL.DAT next to EBOOT.PBP.",
    "·  On a PSP-1000 (32 MB), avoid running it from a game-plugin menu.",
    "·  In PPSSPP: leave CPU clock on Auto, rendering at 2x or more, frameskip off.",
    "·  Turning screen shake off makes busy fights easier to read.",
#endif
};
static void draw_select(void) {
    Tex* sky = dat_tex("bg_spire_0"); if(sky) gfx_img(sky, 0, 0, 480, 256, 0, 0, SW, SH, 0xFFFFFFFF, 0);
    Tex* far = dat_tex("bg_spire_1"); float off = fmodf(g_frame * .2f, SW); if(far) { gfx_img(far, 0, 0, 480, 256, -off, 0, SW, SH, 0xFFFFFFFF, 0); gfx_img(far, 0, 0, 480, 256, SW - off, 0, SW, SH, 0xFFFFFFFF, 0); }
    gfx_rect(0, 0, SW, SH, 0x99040208, 0);
    text_sh(F_SER22, "HollowVeil", SW / 2, SH * .18f, 32, 0xFFFFF7EA, 0);
    text_sh(F_SER14, "PORTABLE  ·  CHOOSE A VERSION", SW / 2, SH * .26f, 13, 0xFFE9B9A8, 0);
    static const char* name[2] = { "ORIGINAL", "INFINITE" };
    static const char* sub[2] = { "The first HollowVeil: four chapters, the Veil, possession and the Regent. As it was.", "The full journey to Chapter X: forms, bosses, bonus trials, the bag and the Infinite Arcade." };
    float cw = SW * .44f, hw = cw / 2;
    for(int i = 0; i < 2; i++) { float x = SW / 2 + (i ? 1 : -1) * SW * .235f, y = SH * .52f; int on = i == vsel;
        gfx_rect(x - hw, y - 44, cw, 88, on ? 0xD0201830 : 0x90100C18, 0); gfx_rect(x - hw, y - 44, cw, 1, on ? 0xFFFFD27A : 0x55FFFFFF, 0); gfx_rect(x - hw, y + 43, cw, 1, on ? 0xFFFFD27A : 0x55FFFFFF, 0);
        if(on) glow(x, y - 18, 60, i ? 0xFFC9A0FF : 0xFF7FF6FF, .25f);
        text_sh(F_SER22, name[i], x, y - 14, on ? 24 : 21, on ? 0xFFFFFFFF : 0xFFC9B9B0, 0);
        char ls[4][160]; int n = text_wrap(F_PIX9, sub[i], 9, cw - 14, ls, 4); for(int k = 0; k < n; k++) text_sh(F_PIX9, ls[k], x, y + 6 + k * 11, 9, on ? 0xFFE8DCC8 : 0xFF8A8090, 0); }
    if(tips) { gfx_rect(8, SH - 84, SW - 16, 78, 0xE0080610, 0); for(int i = 0; i < 7; i++) text_sh(F_PIX9, TIPS[i], 16, SH - 72 + i * 10, i ? 8 : 9, i ? 0xFFE8DCC8 : 0xFFFFD27A, -1); }
    else text_sh(F_PIX9, "◀ ▶ CHOOSE     ✕ PLAY     △ TIPS FOR SMOOTH PLAY", SW / 2, SH - 28, 9, 0xFFA99AA8, 0);
    char v[48]; snprintf(v, 48, "v%s  ·  NO NETWORK FEATURES", HV_VERSION); if(!tips) text_sh(F_PIX9, v, SW / 2, SH - 8, 8, 0xFF6A6070, 0);
}
static void tick(void) {
    read_input();
    switch(g_mode) {
    case MODE_BOOT: if(++boot_t > 45 || PRESSED(B_X) || PRESSED(B_START)) go_select(); break;
    case MODE_SELECT:
        if(PRESSED(B_LEFT) || PRESSED(B_RIGHT)) { vsel = !vsel; snd_sfx("menu"); }
        if(PRESSED(B_TRI)) tips = !tips;
        if(PRESSED(B_X)) { snd_sfx("select"); tips = 0; if(vsel) { g_mode = MODE_INF; inf_enter(); } else { g_mode = MODE_CLASSIC; cl_enter(); } }
        break;
    case MODE_INF: inf_tick();
#ifdef HV_PLUS
        plus_touch_tick();
#endif
        break;
    case MODE_CLASSIC: cl_tick(); break;
    }
}
static float fps_v = 60, fps_t0; static int fps_n;
static void draw(void) {
    gfx_begin(0xFF05030A);
    if(g_mode == MODE_BOOT) { float a = boot_t < 12 ? boot_t / 12.f : boot_t > 33 ? (45 - boot_t) / 12.f : 1; text_sh(F_SER22, "HollowVeil", SW / 2, SH / 2, 32, alpha(0xFFFFF7EA, a), 0); text_sh(F_PIX9, "PORTABLE EDITION", SW / 2, SH / 2 + 22, 9, alpha(0xFFA99AA8, a), 0); }
    else if(g_mode == MODE_SELECT) draw_select();
    else if(g_mode == MODE_INF) inf_draw();
    else cl_draw();
#if defined(HV_PLUS)
    plus_bottom();
#elif defined(__3DS__)
    { extern void draw_bottom(void); draw_bottom(); }
#endif
    if(SV.fps_show) { char b[16]; snprintf(b, 16, "%.0f FPS", fps_v); text_sh(F_PIX9, b, SW - 4, SH - 4, 9, 0xFF8AFFC8, 1); }
    gfx_end();
    fps_n++; float now = plat_ms(); if(now - fps_t0 >= 1000) { fps_v = fps_n * 1000.f / (now - fps_t0); fps_n = 0; fps_t0 = now; }
}

#ifdef __3DS__
/* bottom screen: who you are and what the buttons do */
void draw_bottom(void) {
    gfx_screen(1);
    gfx_grad(0, 0, 320, 240, 0xFF120C1E, 0xFF05030A, 0);
    text_sh(F_SER22, "HollowVeil", 160, 30, 24, 0xFFFFF7EA, 0);
    if(g_mode == MODE_INF && SV.started) {
        extern Hero me; char b[64]; snprintf(b, 64, "FORMS %d / 9    MASKS %d    BAG %d / 12", __builtin_popcount(SV.powers), SV.masks, 0); int n = 0; for(int i = 0; i < 12; i++) n += SV.bag[i] != 0;
        snprintf(b, 64, "FORMS %d / 9    MASKS %d    BAG %d / 12", __builtin_popcount(SV.powers), SV.masks, n); text_sh(F_PIX9, b, 160, 50, 9, 0xFFFFD27A, 0);
    }
    static const char* L[] = { "A  JUMP  ·  HOLD TO GLIDE", "Y  STRIKE", "X  WEAR THE VEIL", "B  SPECIAL  ·  VEILED: POSSESS / LEAVE", "R / ZR  DASH", "CIRCLE PAD UP / C-STICK UP  BOLT", "ZL / HOLD CIRCLE PAD DOWN  MEND",
        "HOLD L  FORM WHEEL  ·  R CYCLES", "HOLD L + X  BAG  ·  R CYCLES  ·  A USES", "START  PAUSE      SELECT  MODS" };
    for(int i = 0; i < 10; i++) text_sh(F_PIX9, L[i], 16, 74 + i * 16, 9, i % 2 ? 0xFFE8DCC8 : 0xFFF3EAD8, -1);
    gfx_screen(0);
}
#endif
int main(int argc, char** argv) {
    if(!plat_init(argc, argv)) return 1;
    if(!dat_open(plat_data_file())) { plat_log("HOLLOWVEIL.DAT not found next to the game"); return 1; }
    save_load();
#ifdef HV_PLUS
    plus_load();
#endif
    for(int i = 0; i < MOD_COUNT; i++) MODS[i] = SV.mods[i];
    plat_set_cpu(SV.cpu ? SV.cpu : 333);
    gfx_init(); inf_data_load(); snd_init(); snd_vol(SV.music_vol / 10.f, SV.sfx_vol / 10.f);
    while(plat_running()) { tick(); draw(); g_frame++; }
    save_write();
    plat_quit();
    return 0;
}
