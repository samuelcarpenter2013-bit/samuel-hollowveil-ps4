/* Infinite: menus, chapter flow, the wheel (forms and inventory), pause, mods, HUD, dialogue, arcade. */
#include "inf.h"
#include <stdlib.h>
#include <stdio.h>

int inf_story_step;
enum { UI_MENU, UI_PLAY, UI_PAUSE, UI_MODS, UI_CHAPTERS, UI_BONUS, UI_ENDING, UI_CONTROLS, UI_SETTINGS };
static int ui = UI_MENU, sel, scroll, ret_ui;
static int wheel_open, wheel_inv, wheel_sel, inv_sel, wheel_changed;
static int bonus_ids[24], nbonus;
static int ending_t, arc_over_t;
static float nub_prevx, nub_prevy;
Talk* talk_cur(int* line, float* typed);
void inf_keys(int l, int r, int u, int d, int jump, int jumpP, int atkP, int dashP, int boltP, int heal, int veilP, int possP, int uP);

static const u32 C_GOLD = 0xFFFFD27A, C_TEXT = 0xFFF3EAD8, C_DIM = 0xFFA99AA8, C_CYAN = 0xFF7FF6FF;

/* ---------------- flow ---------------- */
static void show_banner(ChapDef* c) {
    snprintf(W.banner[0], 64, "%s", W.mode == 2 ? "INFINITE ARCADE" : c->num[0] == '~' ? "" : c->num);
    snprintf(W.banner[1], 64, "%s", c->title); snprintf(W.banner[2], 64, "%s", c->sub); W.bannerT = 240;
}
void inf_save_progress(void) {
    if(W.mode != 0) return;
    SV.chapter = inf_story_step; SV.shrine = W.shrine; SV.lit = W.lit; SV.cleared = W.cleared; SV.met = W.met; SV.shard = W.shard; SV.started = 1;
    if(inf_story_step > SV.reached) SV.reached = inf_story_step;
    save_write();
}
static void story_go(int step, int keep) {
    inf_story_step = step; ChapDef* c = chap_by_idx(ORDER[step]); if(!c) return;
    W.mode = 0;
    if(keep) { W.shrine = SV.shrine; W.lit = SV.lit; W.cleared = SV.cleared; W.met = SV.met; W.shard = SV.shard; }
    world_load(c, keep);
    if(!keep) { SV.shrine = -1; SV.lit = SV.cleared = SV.met = 0; SV.shard = 0; }
    inf_save_progress();
    show_banner(c); ui = UI_PLAY;
    if(!keep && c->intro.n) talk_start(&c->intro, NULL);
}
static void bonus_go(int idx) { ChapDef* c = chap_by_idx(idx); if(!c) return; W.mode = 1; W.shrine = -1; W.lit = W.cleared = W.met = 0; W.shard = 0; world_load(c, 0); show_banner(c); ui = UI_PLAY; }
void next_chapter(void) {
    if(W.mode == 3) { inf_enter(); return; }
    if(W.mode == 2) { arc_next(); return; }
#ifdef HV_PLUS
    if(W.mode == 0) plus_glim(15, me.x, me.y - 14);
#endif
    if(W.mode == 1) { for(int i = 0; i < nbonus; i++) if(bonus_ids[i] == W.cd->idx) SV.bonus_done |= 1u << i; save_write(); ui = UI_BONUS; snd_music("title"); return; }
    if(W.cd->idx == 4) grant_power(3, 1);
    if(inf_story_step + 1 >= NORDER) return;
    story_go(inf_story_step + 1, 0);
}
void inf_ending(void) { ui = UI_ENDING; ending_t = 0; SV.reached = NORDER; save_write(); snd_music("ending"); }

/* ---------------- arcade: three sparks, heal up to five, one life ---------------- */
#define ARC_START 3
#define ARC_MAX 5
static void arc_load(int seg) {
    ChapDef* c = &ARCS[(seg * 7 + (SV.arcade_best % 5)) % (NARC ? NARC : 1)];
    int hp = me.hp; float mana = me.mana;
    W.mode = 2; world_load(c, 0); W.arc_seg = seg;
    me.maxHp = ARC_MAX; me.hp = seg == 0 ? ARC_START : (hp + 1 > ARC_MAX ? ARC_MAX : hp + 1); me.mana = seg == 0 ? 0 : mana;
    /* more foes each stretch, tougher kinds further in */
    static const char pool[] = "addbwbekcyznq"; int nk = 4 + (seg >= 2 ? 3 : 0) + (seg >= 4 ? 3 : 0) + (seg >= 6 ? 1 : 0);
    int n = 3 + (int)(seg * 1.2f); if(n > 12) n = 12; int placed = 0;
    for(int tries = 0; tries < 400 && placed < n; tries++) {
        int x = 18 + (int)(rnd(seg * 31.7f + tries * 3.3f) * (W.MW - 26)), y = 2 + (int)(rnd(seg * 11.1f + tries * 7.9f) * (W.MH - 4));
        if(tile_at(x, y) != '.' || tile_at(x, y - 1) != '.' || !(solid_t(x, y + 1) || tile_at(x, y + 1) == '=')) continue;
        if(fabsf(x * T - me.x) < 140) continue;
        char k = pool[(int)(rnd(seg * 5.3f + tries) * nk) % nk]; if(spawn_foe(k, x * T + 8, (y + 1) * T, 0)) placed++;
    }
    snprintf(W.banner[0], 64, "STRETCH %d", seg + 1); snprintf(W.banner[1], 64, "%s", THM[c->theme].name); for(char* p = W.banner[1]; *p; p++) if(*p >= 'a' && *p <= 'z') *p -= 32;
    snprintf(W.banner[2], 64, "%s", seg == 0 ? "Three sparks. Heal to five. One life." : seg % 4 == 3 ? "The land grows angry" : ""); W.bannerT = 200;
    snd_music("gauntlet");
#ifdef HV_PLUS
    plus_arcade_seers(seg);
#endif
}
void arc_start(void) { W.arc_seg = 0; W.arc_kills = 0; W.arc_base = 0; W.arc_t = 0; W.arc_over = 0; arc_over_t = 0; me.hp = ARC_START; arc_load(0); ui = UI_PLAY; }
void arc_next(void) { W.arc_base += W.MW - 10; int seg = W.arc_seg + 1; int k = W.arc_kills, b = W.arc_base, t = W.arc_t; arc_load(seg); W.arc_kills = k; W.arc_base = b; W.arc_t = t; snd_sfx("select"); }
static int arc_dist(void) { int d = W.arc_base + (int)(me.x / T) - 4; return d < 0 ? 0 : d; }
static int arc_score(void) { return arc_dist() * 10 + W.arc_kills * 50; }
void arc_end(void) {
    if(W.arc_over) return; W.arc_over = 1; arc_over_t = 1; int sc = arc_score(); int best = sc > SV.arcade_best; if(best) SV.arcade_best = sc; save_write();
    snprintf(W.card[0], 64, "THE RUN ENDS"); snprintf(W.card[1], 64, "%dM  ·  SCORE %d  ·  %s %d", arc_dist(), sc, best ? "NEW BEST" : "BEST", SV.arcade_best); W.cardT = 230; snd_sfx("death");
}

/* ---------------- menus ---------------- */
static void menu_list(const char** items, int n, float y, float gap) {
    for(int i = 0; i < n; i++) { int on = i == sel; float sz = on ? 15.5f : 14; text_sh(F_SER14, items[i], SW / 2, y + i * gap, sz, on ? 0xFFFFFFFF : 0xFFC9B9B0, 0);
        if(on) { float w = text_w(F_SER14, items[i], sz) / 2 + 12, p = sinf(g_frame / 10.f) * 2; gfx_rect(SW / 2 - w - p - 6, y + i * gap - 6, 6, 2, 0xFFFF4560, 0); gfx_rect(SW / 2 + w + p, y + i * gap - 6, 6, 2, 0xFFFF4560, 0); } }
}
#define VROWS ((SH - 120) / 17)
static int nav(int n) { if(PRESSED(B_UP)) { sel = (sel + n - 1) % n; snd_sfx("menu"); } if(PRESSED(B_DOWN)) { sel = (sel + 1) % n; snd_sfx("menu"); } return PRESSED(B_X); }
static void backdrop_title(void) {
    Tex* t = dat_tex("bg_crypt_0"); if(t) gfx_img(t, 0, 0, 480, 256, 0, 0, SW, SH, 0xFFFFFFFF, 0);
    for(int j = 1; j <= 2; j++) { char n[24]; snprintf(n, 24, "bg_crypt_%d", j); Tex* L = dat_tex(n); float off = fmodf(g_frame * (j * .15f), SW); if(L) { gfx_img(L, 0, 0, 480, 256, -off, 0, SW, SH, 0xFFFFFFFF, 0); gfx_img(L, 0, 0, 480, 256, SW - off, 0, SW, SH, 0xFFFFFFFF, 0); } }
    gfx_rect(0, 0, SW, SH, 0x8C05030C, 0);
}
static const char* MENU_ITEMS[10]; static int menu_n;
static void build_menu(void) {
    menu_n = 0; if(SV.started && SV.chapter >= 0) MENU_ITEMS[menu_n++] = "CONTINUE";
    MENU_ITEMS[menu_n++] = "NEW JOURNEY";
#ifdef HV_PLUS
    if(SV.started) MENU_ITEMS[menu_n++] = "HOME ISLAND";
#endif
    MENU_ITEMS[menu_n++] = "CHAPTERS"; MENU_ITEMS[menu_n++] = "BONUS TRIALS"; MENU_ITEMS[menu_n++] = "INFINITE ARCADE";
    MENU_ITEMS[menu_n++] = "CONTROLS"; MENU_ITEMS[menu_n++] = "SETTINGS"; MENU_ITEMS[menu_n++] = "BACK TO VERSIONS";
}
void inf_enter(void) {
    ui = UI_MENU; sel = 0; nbonus = 0;
    for(int i = 0; i < NCH && nbonus < 24; i++) if(CHS[i].bonus) bonus_ids[nbonus++] = CHS[i].idx;
    snd_music("title"); build_menu();
}
static const char* CONTROL_LINES[] = {
    "D-PAD  ·  MOVE   (DOWN + ✕ DROPS THROUGH A BEAM,  UP READS STONES / OPENS CHESTS)",
    "✕  JUMP   (AGAIN IN THE AIR: DOUBLE JUMP,  HOLD: GLIDE)",
    "□  STRIKE   (UP + □ / DOWN + □ IN THE AIR: BOUNCE)",
    "△  WEAR THE VEIL     ○  SPECIAL (3 CHARGES)  ·  VEILED: POSSESS / LEAVE",
    "R  ·  DASH  (OR FLICK THE CIRCLE PAD)   ·   CIRCLE PAD UP: ARCANE BOLT",
    "CIRCLE PAD  ·  HOLD DOWN WHILE STANDING: MEND A WOUND (33 MANA)",
    "HOLD L  ·  FORM WHEEL,  R CYCLES,  LET GO OF L TO TAKE THE FORM",
    "HOLD L + △  ·  SWAP THE WHEEL TO YOUR BAG,  R CYCLES,  ✕ USES",
    "START  ·  PAUSE           SELECT  ·  MOD MENU",
};
static void draw_controls(void) {
    gfx_rect(0, 0, SW, SH, 0xE6080610, 0);
    text_sh(F_SER22, "Controls", SW / 2, 30, 22, C_GOLD, 0);
    for(int i = 0; i < 9; i++) { float sz = 9; while(sz > 6 && text_w(F_PIX9, CONTROL_LINES[i], sz) > SW - 12) sz -= .5f; text_sh(F_PIX9, CONTROL_LINES[i], SW / 2, 54 + i * (SH - 80) / 9.f, sz, i % 2 ? C_TEXT : 0xFFE8DCC8, 0); }
    text_sh(F_PIX9, "○  BACK", SW / 2, SH - 16, 9, C_DIM, 0);
}
static const char* SET_NAMES[5] = { "MUSIC", "SOUND EFFECTS", "SCREEN SHAKE", "CPU SPEED", "FPS COUNTER" };
static void settings_tick(void) {
    if(PRESSED(B_UP)) sel = (sel + 4) % 5; if(PRESSED(B_DOWN)) sel = (sel + 1) % 5;
    int d = PRESSED(B_RIGHT) || PRESSED(B_X) ? 1 : PRESSED(B_LEFT) ? -1 : 0; if(!d) return; snd_sfx("menu");
    if(sel == 0) SV.music_vol = (SV.music_vol + d + 11) % 11; else if(sel == 1) SV.sfx_vol = (SV.sfx_vol + d + 11) % 11; else if(sel == 2) SV.shake = !SV.shake;
    else if(sel == 3) { SV.cpu = SV.cpu == 333 ? (d > 0 ? 222 : 266) : SV.cpu == 266 ? (d > 0 ? 333 : 222) : (d > 0 ? 266 : 333); plat_set_cpu(SV.cpu); }
    else SV.fps_show = !SV.fps_show;
    snd_vol(SV.music_vol / 10.f, SV.sfx_vol / 10.f); save_write();
}
static void draw_settings(void) {
    gfx_rect(0, 0, SW, SH, 0xE6080610, 0); text_sh(F_SER22, "Settings", SW / 2, 40, 22, C_GOLD, 0);
    for(int i = 0; i < 5; i++) { char v[32];
        if(i == 0) snprintf(v, 32, "%d / 10", SV.music_vol); else if(i == 1) snprintf(v, 32, "%d / 10", SV.sfx_vol); else if(i == 2) snprintf(v, 32, "%s", SV.shake ? "ON" : "OFF");
        else if(i == 3) snprintf(v, 32, "%d MHZ%s", SV.cpu, SV.cpu == 333 ? "  (SMOOTHEST)" : SV.cpu == 222 ? "  (SAVES BATTERY)" : ""); else snprintf(v, 32, "%s", SV.fps_show ? "ON" : "OFF");
        u32 c = i == sel ? 0xFFFFFFFF : 0xFFC9B9B0; text_sh(F_PIX9, SET_NAMES[i], SW * .14f, 80 + i * 24, 9, c, -1); text_sh(F_PIX9, v, SW * .86f, 80 + i * 24, 9, i == sel ? C_GOLD : c, 1);
        if(i == sel) gfx_rect(SW * .14f - 12, 80 + i * 24 - 4, 4, 2, 0xFFFF4560, 0); }
    text_sh(F_PIX9, "◀ ▶ CHANGE     ○ BACK", SW / 2, SH - 16, 9, C_DIM, 0);
}

/* ---------------- mods (SELECT) ---------------- */
static const char* MOD_NAMES[] = { "GOD MODE", "INFINITE MANA", "INFINITE ITEMS", "INFINITE VEIL", "ONE-HIT KILLS", "INFINITE SPECIALS", "UNLOCK EVERY FORM", "FILL THE BAG", "UNLOCK EVERY CHAPTER", "MAX OUT THE GAME", "SKIP THIS CHAPTER" };
#define NMODS 11
static void mods_tick(void) {
    if(PRESSED(B_UP)) sel = (sel + NMODS - 1) % NMODS; if(PRESSED(B_DOWN)) sel = (sel + 1) % NMODS;
    if(PRESSED(B_SELECT) || PRESSED(B_O) || PRESSED(B_START)) { ui = UI_PLAY; snd_muffle(0); return; }
    if(!PRESSED(B_X)) return; snd_sfx("select");
    if(sel < MOD_COUNT) { MODS[sel] = !MODS[sel]; for(int i = 0; i < MOD_COUNT; i++) SV.mods[i] = (u8)MODS[i]; }
    else if(sel == 6) { for(int f = 0; f < 9; f++) SV.powers |= 1u << f; say("EVERY FORM IS YOURS", 90); }
    else if(sel == 7) { for(int i = 0; i < 12; i++) SV.bag[i] = (u8)(1 + i % 4); say("THE BAG IS FULL", 90); }
    else if(sel == 8) { SV.reached = NORDER - 1; SV.bonus_done = 0xFFFFFF; say("EVERY CHAPTER IS OPEN", 90); }
    else if(sel == 9) { for(int f = 0; f < 9; f++) SV.powers |= 1u << f; SV.masks = 10; me.maxHp = 15; me.hp = 15; me.mana = 99; for(int i = 0; i < 12; i++) SV.bag[i] = (u8)(1 + i % 4); SV.reached = NORDER - 1; say("MAXED OUT", 90); }
    else if(sel == 10 && W.mode != 2) { ui = UI_PLAY; snd_muffle(0); if(W.mode == 0 && W.cd->ar[0].final) inf_ending(); else next_chapter(); }
    save_write();
}
static void draw_mods(void) {
    gfx_rect(0, 0, SW, SH, 0xD8060410, 0); text_sh(F_SER22, "Mod Menu", SW / 2, 34, 22, 0xFFFF7A9A, 0);
    for(int i = 0; i < NMODS; i++) { u32 c = i == sel ? 0xFFFFFFFF : 0xFFC9B9B0; float y = 52 + i * (SH - 72) / (float)NMODS; text_sh(F_PIX9, MOD_NAMES[i], SW * .22f, y, 9, c, -1);
        if(i < MOD_COUNT) text_sh(F_PIX9, MODS[i] ? "ON" : "OFF", SW * .78f, y, 9, MODS[i] ? 0xFF8AFFC8 : 0xFF7A7088, 1); else text_sh(F_PIX9, "✕", SW * .78f, y, 9, C_DIM, 1);
        if(i == sel) gfx_rect(SW * .22f - 14, y - 4, 4, 2, 0xFFFF4560, 0); }
    text_sh(F_PIX9, "✕ TOGGLE / DO     SELECT CLOSE", SW / 2, SH - 14, 9, C_DIM, 0);
}

/* ---------------- the wheel: hold L ---------------- */
static int wheel_forms[4], nwheel;
static void wheel_build(void) { nwheel = 0; wheel_forms[nwheel++] = 0; for(int i = 0; i < 3; i++) if(SV.powers & (1u << SV.loadout[i])) wheel_forms[nwheel++] = SV.loadout[i];
    /* any other unlocked forms join too, so nothing earned is out of reach */
    for(int f = 1; f < 9 && nwheel < 4; f++) if(SV.powers & (1u << f)) { int have = 0; for(int k = 0; k < nwheel; k++) if(wheel_forms[k] == f) have = 1; if(!have) wheel_forms[nwheel++] = f; } }
static void wheel_tick(void) {
    if(!wheel_open && PRESSED(B_L)) { wheel_open = 1; wheel_inv = 0; wheel_changed = 0; wheel_build(); wheel_sel = 0; for(int i = 0; i < nwheel; i++) if(wheel_forms[i] == SV.form) wheel_sel = i; snd_sfx("menu"); snd_muffle(1); }
    if(!wheel_open) return;
    if(PRESSED(B_TRI)) { wheel_inv = !wheel_inv; snd_sfx("select"); }
    if(PRESSED(B_R)) { snd_sfx("menu"); if(wheel_inv) inv_sel = (inv_sel + 1) % 12; else { wheel_sel = (wheel_sel + 1) % nwheel; wheel_changed = 1; } }
    if(wheel_inv && PRESSED(B_X)) { if(SV.bag[inv_sel]) use_item(inv_sel); else snd_sfx("deny"); }
    if(!HELD(B_L)) {
        wheel_open = 0; snd_muffle(0);
        if(!wheel_inv && wheel_changed && wheel_forms[wheel_sel] != SV.form) { SV.form = wheel_forms[wheel_sel]; snd_sfx("possess"); burst(me.x, me.y, FORMS[SV.form].col, 20, 1.8f, 26, 0, 1, 1.5f); save_write(); }
    }
}
static void draw_wheel(void) {
    if(!wheel_open) return;
    float cx = body_x() - W.camx, cy = body_y() - W.camy - 6; cx = clampf(cx, 90, SW - 90); cy = clampf(cy, 80, SH - 110);
    gfx_rect(0, 0, SW, SH, 0x66000000, 0);
    glow(cx, cy, 70, wheel_inv ? 0xFFFFD27A : 0xFFC9A0FF, .35f);
    if(!wheel_inv) {
        static const float ang[4] = { -1.5708f, .5236f, 1.5708f, 2.618f };
        for(int i = 0; i < nwheel; i++) { int f = wheel_forms[i]; float x = cx + cosf(ang[i]) * 46, y = cy + sinf(ang[i]) * 46; int on = i == wheel_sel;
            gfx_rect(x - 15, y - 15, 30, 30, on ? 0xE02A2040 : 0xB0100C18, 0); gfx_rect(x - 15, y - 15, 30, 1, on ? FORMS[f].col : 0x66FFFFFF, 0); gfx_rect(x - 15, y + 14, 30, 1, on ? FORMS[f].col : 0x66FFFFFF, 0);
            sigil(form_id(f), x, y, on ? 1.15f : .9f, on ? 0xFFFFFFFF : 0xB0FFFFFF); if(f == SV.form) gfx_rect(x - 2, y + 17, 4, 2, 0xFFFFFFFF, 0); }
        int f = wheel_forms[wheel_sel];
        text_sh(F_SER14, FORMS[f].name, cx, cy + 88, 15, FORMS[f].col, 0); text_sh(F_PIX9, FORMS[f].sub, cx, cy + 102, 9, C_DIM, 0);
        text_sh(F_PIX9, "R  NEXT     L+△  BAG     RELEASE L  TAKE IT", SW / 2, SH - 10, 9, 0xFFE8DCC8, 0);
    } else {
        int page = inv_sel / 4;
        static const float ang[4] = { -1.5708f, 0, 1.5708f, 3.14159f };
        for(int k = 0; k < 4; k++) { int i = page * 4 + k; float x = cx + cosf(ang[k]) * 46, y = cy + sinf(ang[k]) * 46; int on = i == inv_sel, it = SV.bag[i];
            gfx_rect(x - 15, y - 15, 30, 30, on ? 0xE02A2040 : 0xB0100C18, 0); gfx_rect(x - 15, y - 15, 30, 1, on ? 0xFFFFD27A : 0x66FFFFFF, 0);
            if(it) { u32 c = ITEM_COL[it]; gfx_rect(x - 4, y - 8, 8, 4, 0xFF8A6A50, 0); gfx_rect(x - 6, y - 4, 12, 12, c, 0); gfx_rect(x - 4, y - 2, 3, 6, 0xAAFFFFFF, 0); glow(x, y + 2, 14, c, .4f); }
            else text(F_PIX9, "·", x, y + 3, 9, 0x66FFFFFF, 0); }
        char pg[32]; snprintf(pg, 32, "BAG  ·  PAGE %d / 3", page + 1); text_sh(F_PIX9, pg, cx, cy - 72, 9, C_GOLD, 0);
        int it = SV.bag[inv_sel];
        text_sh(F_SER14, it ? ITEM_NAME[it] : "EMPTY", cx, cy + 88, 15, it ? ITEM_COL[it] : C_DIM, 0); if(it) text_sh(F_PIX9, ITEM_DESC[it], cx, cy + 102, 9, C_TEXT, 0);
        text_sh(F_PIX9, "R  NEXT     ✕  USE     L+△  FORMS", SW / 2, SH - 10, 9, 0xFFE8DCC8, 0);
    }
}

/* ---------------- HUD ---------------- */
void hud_draw(void) {
    int host = W.host >= 0; Foe* h = host ? &W.foes[W.host] : NULL;
    int hp = host ? h->hp : me.hp, mx = host ? h->max : me.maxHp;
    if(W.mode == 2) { /* sparks */
        for(int i = 0; i < mx; i++) { float x = 14 + i * 15, y = 14; u32 c = i < hp ? 0xFF7FF6FF : 0xFF2A2A40; if(i < hp) glow(x, y, 10, 0xFF7FF6FF, .35f);
            gfx_rect(x - 2, y - 6, 4, 12, c, 0); gfx_rect(x - 5, y - 2, 10, 4, c, 0); gfx_rect(x - 1, y - 4, 2, 2, i < hp ? 0xFFFFFFFF : 0xFF404060, 0); }
    } else for(int i = 0; i < mx; i++) { float x = 12 + i * 12, y = 9; u32 c = i < hp ? (host ? 0xFFC9A0FF : 0xFFE0455A) : 0xFF332838;
        gfx_rect(x, y, 9, 8, c, 0); gfx_rect(x + 1, y + 8, 7, 2, c, 0); gfx_rect(x + 3, y + 10, 3, 1, c, 0); if(i < hp) gfx_rect(x + 1, y + 1, 3, 2, 0x88FFFFFF, 0); }
    /* mana and veil */
    gfx_rect(12, 24, 92, 5, 0xFF1A1424, 0); gfx_rect(12, 24, 92 * me.mana / 99.f, 5, 0xFF7FF6FF, 0); for(int k = 1; k < 3; k++) gfx_rect(12 + 92 * k * 33 / 99.f, 24, 1, 5, 0xFF0A0812, 0);
    const char* vs; char vb[32];
    if(host) vs = W.exposed ? "EXPOSED" : "DISGUISED"; else if(W.veil) { snprintf(vb, 32, "VEILED %d", (W.veil + 59) / 60); vs = vb; } else if(W.cool) { snprintf(vb, 32, "VEIL IN %d", (W.cool + 59) / 60); vs = vb; } else vs = "VEIL READY  △";
    text_sh(F_PIX9, vs, 12, 41, 9, host && W.exposed ? 0xFFFF6060 : 0xFF9FE8E8, -1);
    /* special charges, under the veil line */
    if(!host) for(int i = 0; i < 3; i++) { float x = 16 + i * 13, y = 50; int full = MODS[MOD_SPECIAL] || i < me.spc; u32 c = FORMS[SV.form].col;
        if(full) glow(x, y, 8, c, .35f); gfx_rect(x - 4, y - 4, 8, 8, full ? c : 0xFF2A2438, 0); gfx_rect(x - 2, y - 2, 4, 4, full ? 0xFFFFFFFF : 0xFF14101C, 0);
        if(!full && i == me.spc && !MODS[MOD_SPECIAL]) gfx_rect(x - 4, y + 5, 8 * me.spT / 180.f, 1, c, 0); }
    /* form */
    gfx_rect(SW - 38, 6, 30, 30, 0x99100C18, 0); sigil(form_id(SV.form), SW - 23, 21, 1, 0xFFFFFFFF);
    text_sh(F_PIX9, "L", SW - 42, 34, 9, C_DIM, 1);
    if(W.mode == 2) { char s[64]; snprintf(s, 64, "%dM   ·   SCORE %d   ·   SPARKS %d / %d", arc_dist(), arc_score(), me.hp < 0 ? 0 : me.hp, me.maxHp);
        gfx_rect(SW / 2 - 110, 4, 220, 16, 0xBF06030A, 0); gfx_rect(SW / 2 - 110, 19, 220, 1, 0x99C9A46A, 0); text_sh(F_PIX9, s, SW / 2, 15, 9, 0xFFFFD27A, 0); }
    /* boss bar */
    if(W.boss.on && !W.boss.intro) { Boss* b = &W.boss; const char* nm = !strcmp(b->id, "warden") ? "THE WARDEN" : !strcmp(b->id, "colossus") ? "THE CROWNFORGED" : "REGENT CORVIN";
        gfx_rect(SW / 2 - 150, SH - 22, 300, 6, 0xFF300010, 0); gfx_rect(SW / 2 - 150, SH - 22, 300 * fmaxf(0, b->hp) / b->max, 6, 0xFFFF4060, 0); text_sh(F_SER14, nm, SW / 2, SH - 27, 13, 0xFFFFFFFF, 0); }
    if(W.toastT) { float a = fminf(1, W.toastT / 20.f); float w = text_w(F_PIX9, W.toast, 9) / 2 + 10; gfx_rect(SW / 2 - w, SH - 46, w * 2, 16, alpha(0xFF05030C, .7f * a), 0); text_sh(F_PIX9, W.toast, SW / 2, SH - 35, 9, alpha(0xFFFFFFFF, a), 0); }
    if(W.bannerT) { float a = W.bannerT > 200 ? (240 - W.bannerT) / 40.f : fminf(1, W.bannerT / 40.f);
        text_sh(F_SER14, W.banner[0], SW / 2, 90, 15, alpha(0xFFE9B9A8, a), 0); text_sh(F_SER22, W.banner[1], SW / 2, 118, 26, alpha(0xFFFFF7EA, a), 0);
        gfx_rect(SW / 2 - 90, 127, 180, 1, alpha(0xFFE8DCC4, a * .7f), 0); text_sh(F_SERI14, W.banner[2], SW / 2, 145, 14, alpha(0xFFE8DCC8, a), 0); }
    if(W.cardT) { float a = W.cardT > 190 ? (W.cardT > 200 ? 0 : (200 - W.cardT) / 10.f) : fminf(1, W.cardT / 30.f); if(W.cardT > 200) a = (230 - W.cardT) / 30.f;
        gfx_rect(0, SH / 2 - 34, SW, 60, alpha(0xFF05030C, .65f * a), 0); text_sh(F_SER22, W.card[0], SW / 2, SH / 2 - 6, 24, alpha(0xFFFFE6C0, a), 0); text_sh(F_SERI14, W.card[1], SW / 2, SH / 2 + 16, 14, alpha(0xFFE8DCC8, a), 0); }
}

/* ---------------- dialogue ---------------- */
static void who_of(const char* w, const char** name, u32* col, const char** spr, const char** pose) {
    *spr = NULL; *pose = "idle";
    if(!strcmp(w, "hero")) { *name = "VAEL"; *col = 0xFF7FF6FF; *spr = "hero"; }
    else if(!strcmp(w, "raven")) { *name = "SABLE"; *col = 0xFFC0C0FF; *spr = "raven"; *pose = "fly"; }
    else if(!strcmp(w, "king")) { *name = "CORVIN"; *col = 0xFFFF6A7A; *spr = "corvin"; }
    else if(!strcmp(w, "warden")) { *name = "MAREN"; *col = 0xFFFFD27A; *spr = "warden"; }
    else if(!strcmp(w, "guard")) { *name = "GUARD"; *col = 0xFFFF9AA8; *spr = "sword"; }
    else if(!strcmp(w, "echo")) { *name = "ECHO STONE"; *col = 0xFF9FB4FF; }
    else if(!strcmp(w, "hob")) { *name = "OLD HOB"; *col = 0xFF6A8AA8; }
    else if(!strcmp(w, "edda")) { *name = "GRAN EDDA"; *col = 0xFFC8B8E8; }
    else if(!strcmp(w, "nell")) { *name = "NELL"; *col = 0xFFE8A0B0; }
    else if(!strcmp(w, "pip")) { *name = "PIP"; *col = 0xFFFFD27A; }
    else if(!strcmp(w, "marek")) { *name = "MAREK"; *col = 0xFF8AD8A0; }
    else if(!strcmp(w, "N")) { *name = ""; *col = 0xFFA8A0C0; }
    else { static char up[16]; int i = 0; for(; w[i] && i < 15; i++) up[i] = (w[i] >= 'a' && w[i] <= 'z') ? w[i] - 32 : w[i]; up[i] = 0; *name = up; *col = 0xFFE8DCC8; }
}
static void draw_talk(void) {
    int line; float typed; Talk* t = talk_cur(&line, &typed); if(!t) return;
    Line* L = &t->l[line]; const char *name, *spr, *pose; u32 col; who_of(L->who, &name, &col, &spr, &pose);
    float y = SH - 92; gfx_rect(10, y, SW - 20, 84, 0xE6050309, 0); gfx_rect(10, y, SW - 20, 1, alpha(col, .8f), 0); gfx_rect(10, y + 83, SW - 20, 1, 0x55FFFFFF, 0);
    float tx = 24;
    if(spr) { const Frame* f = spr_find(spr, pose, (g_frame >> 3) % 3); if(!f) f = spr_find(spr, "idle", 0);
        float s = f ? fminf(1.6f, 60.f / (f->h > 0 ? f->h : 60)) : 1; gfx_rect(18, y + 8, 68, 68, 0x401A1428, 0); spr_draw(f, 52, y + 72, 1, s, 0xFFFFFFFF, 0); tx = 96; }
    if(name[0]) text_sh(F_PIX9, name, tx, y + 16, 9, col, -1);
    char buf[512]; int n = (int)typed; snprintf(buf, sizeof buf, "%.*s", n, L->text);
    char lines[5][160]; int nl = text_wrap(F_SER14, buf, 14, SW - tx - 24, lines, 5);
    for(int i = 0; i < nl; i++) text_sh(L->who[0] == 'N' && !L->who[1] ? F_SERI14 : F_SER14, lines[i], tx, y + (name[0] ? 34 : 24) + i * 15, 14, 0xFFF3EAD8, -1);
    if(typed >= strlen(L->text) && (g_frame / 20) % 2) text(F_PIX9, "✕ ▶", SW - 22, y + 78, 9, C_DIM, 1);
}

/* ---------------- per-frame ---------------- */
static void play_input(void) {
    float ax = IN.ax, ay = IN.ay;
    int dashP = 0, boltP = 0, heal = ay > .6f;
    if(fabsf(ax) > .7f && fabsf(nub_prevx) <= .7f) { dashP = 1; if(W.host < 0 && !me.atk) me.face = ax > 0 ? 1 : -1; }
    if(ay < -.7f && nub_prevy >= -.7f) boltP = 1;
    /* R on its own dashes (while L is held, R cycles the wheel instead) */
    if(PRESSED(B_R) && !HELD(B_L) && !wheel_open) dashP = 1;
    nub_prevx = ax; nub_prevy = ay;
    int l = HELD(B_LEFT) != 0, r = HELD(B_RIGHT) != 0, u = HELD(B_UP) != 0, d = HELD(B_DOWN) != 0;
    if(wheel_open) { inf_keys(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); return; }
    inf_keys(l, r, u, d, HELD(B_X) != 0, PRESSED(B_X), PRESSED(B_SQ), dashP, boltP, heal, PRESSED(B_TRI), PRESSED(B_O), PRESSED(B_UP));
}
void inf_tick(void) {
    switch(ui) {
    case UI_MENU: build_menu(); if(nav(menu_n)) { const char* m = MENU_ITEMS[sel]; snd_sfx("select");
            if(!strcmp(m, "CONTINUE")) story_go(SV.chapter, 1);
            else if(!strcmp(m, "NEW JOURNEY")) { SV.chapter = 0; story_go(0, 0); }
            else if(!strcmp(m, "CHAPTERS")) { ui = UI_CHAPTERS; sel = 0; }
#ifdef HV_PLUS
            else if(!strcmp(m, "HOME ISLAND")) { extern ChapDef* plus_home_cd(void); W.mode = 3; W.shrine = -1; W.lit = W.cleared = W.met = 0; W.shard = 1; world_load(plus_home_cd(), 0);
                snprintf(W.banner[0], 64, "HOME ISLAND"); snprintf(W.banner[1], 64, "Merchants  ·  rest  ·  your bag"); snprintf(W.banner[2], 64, "%d GLIMMER", plus_glimmer()); W.bannerT = 220; ui = UI_PLAY; }
#endif
            else if(!strcmp(m, "BONUS TRIALS")) { ui = UI_BONUS; sel = 0; }
            else if(!strcmp(m, "INFINITE ARCADE")) arc_start();
            else if(!strcmp(m, "CONTROLS")) { ret_ui = UI_MENU; ui = UI_CONTROLS; }
            else if(!strcmp(m, "SETTINGS")) { ret_ui = UI_MENU; ui = UI_SETTINGS; sel = 0; }
            else go_select(); }
        else if(PRESSED(B_O)) go_select();
        break;
    case UI_CHAPTERS: { int n = SV.reached + 1; if(n > NORDER) n = NORDER;
        if(PRESSED(B_UP)) sel = (sel + n - 1) % n; if(PRESSED(B_DOWN)) sel = (sel + 1) % n;
        if(sel < scroll) scroll = sel; if(sel >= scroll + VROWS) scroll = sel - VROWS + 1;
        if(PRESSED(B_X)) { snd_sfx("select"); story_go(sel, 0); } if(PRESSED(B_O)) { ui = UI_MENU; sel = 0; } break; }
    case UI_BONUS: { int n = nbonus; if(!n) { ui = UI_MENU; break; }
        int open = SV.reached + 1 >= 4 ? n : (SV.reached + 1) * 2; if(open > n) open = n; if(open < 2) open = 2;
        if(PRESSED(B_UP)) sel = (sel + n - 1) % n; if(PRESSED(B_DOWN)) sel = (sel + 1) % n;
        if(sel < scroll) scroll = sel; if(sel >= scroll + VROWS) scroll = sel - VROWS + 1;
        if(PRESSED(B_X)) { if(sel < open) { snd_sfx("select"); bonus_go(bonus_ids[sel]); } else { snd_sfx("deny"); } }
        if(PRESSED(B_O)) { ui = UI_MENU; sel = 0; snd_music("title"); } break; }
    case UI_CONTROLS: if(PRESSED(B_O) || PRESSED(B_X) || PRESSED(B_START)) { ui = ret_ui; sel = 0; } break;
    case UI_SETTINGS: settings_tick(); if(PRESSED(B_O) || PRESSED(B_START)) { ui = ret_ui; sel = 0; } break;
    case UI_PAUSE: { static const int N = 5;
        if(PRESSED(B_START) || PRESSED(B_O)) { ui = UI_PLAY; snd_muffle(0); break; }
        if(nav(N)) { snd_sfx("select");
            if(sel == 0) { ui = UI_PLAY; snd_muffle(0); }
            else if(sel == 1) { ret_ui = UI_PAUSE; ui = UI_CONTROLS; }
            else if(sel == 2) { ret_ui = UI_PAUSE; ui = UI_SETTINGS; sel = 0; }
            else if(sel == 3) { ui = UI_PLAY; snd_muffle(0); if(W.mode == 2) arc_start(); else { TALKING = 0; inf_respawn(); } }
            else { snd_muffle(0); TALKING = 0; if(W.mode == 0) inf_save_progress(); inf_enter(); } }
        break; }
    case UI_MODS: mods_tick(); break;
    case UI_ENDING: ending_t++; if(ending_t > 120 && PRESSED(B_X)) { inf_enter(); } break;
    case UI_PLAY:
        if(W.arc_over) { arc_over_t++; W.arc_t++; if(arc_over_t > 220 || (arc_over_t > 60 && PRESSED(B_X))) inf_enter(); else { int st = W.tick; world_update(); (void)st; } break; }
        if(!TALKING && !wheel_open && PRESSED(B_START)) { ui = UI_PAUSE; sel = 0; snd_muffle(1); break; }
        if(!TALKING && !wheel_open && PRESSED(B_SELECT)) { ui = UI_MODS; sel = 0; snd_muffle(1); break; }
#ifdef HV_PLUS
        if(!wheel_open && plus_play_tick()) { inf_keys(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); break; }
#endif
        if(!TALKING) wheel_tick();
        play_input();
        if(wheel_open) { if(g_frame % 4 == 0) world_update(); }
        else world_update();
        if(W.mode == 2) W.arc_t++;
        break;
    }
}
void inf_draw(void) {
    if(ui == UI_MENU || ui == UI_CHAPTERS || ui == UI_BONUS || ((ui == UI_CONTROLS || ui == UI_SETTINGS) && ret_ui == UI_MENU)) {
        backdrop_title();
        text_sh(F_SER22, "HollowVeil", SW / 2, SH * .2f, 32, 0xFFFFF7EA, 0); text_sh(F_SER14, "INFINITE", SW / 2, SH * .28f, 14, 0xFFE9B9A8, 0);
        if(ui == UI_MENU) { build_menu(); float my = SH * .4f; menu_list(MENU_ITEMS, menu_n, my, fminf(19, (SH - 22 - my) / menu_n)); text_sh(F_PIX9, "✕ SELECT     ○ BACK", SW / 2, SH - 10, 9, C_DIM, 0); }
        else if(ui == UI_CHAPTERS) { int n = SV.reached + 1; if(n > NORDER) n = NORDER;
            for(int i = scroll; i < n && i < scroll + VROWS; i++) { ChapDef* c = chap_by_idx(ORDER[i]); char b[96]; snprintf(b, 96, "%s   %s", c ? c->num : "?", c ? c->title : "?"); text_sh(F_SER14, b, SW / 2, SH * .4f + (i - scroll) * 17, i == sel ? 15 : 13, i == sel ? 0xFFFFFFFF : 0xFFC9B9B0, 0); }
            text_sh(F_PIX9, "✕ PLAY FROM THE START OF THE CHAPTER     ○ BACK", SW / 2, SH - 10, 9, C_DIM, 0); }
        else if(ui == UI_BONUS) { int open = SV.reached + 1 >= 4 ? nbonus : (SV.reached + 1) * 2; if(open < 2) open = 2;
            for(int i = scroll; i < nbonus && i < scroll + VROWS; i++) { ChapDef* c = chap_by_idx(bonus_ids[i]); char b[96]; snprintf(b, 96, "%s%s", i < open ? c->title : "LOCKED  ·  GO FURTHER IN THE STORY", (SV.bonus_done >> i) & 1 ? "   ✦" : "");
                text_sh(F_SER14, b, SW / 2, SH * .4f + (i - scroll) * 17, i == sel ? 15 : 13, i >= open ? 0xFF6A6070 : i == sel ? 0xFFFFFFFF : 0xFFC9B9B0, 0); }
            text_sh(F_PIX9, "✕ ENTER     ○ BACK", SW / 2, SH - 10, 9, C_DIM, 0); }
        else if(ui == UI_CONTROLS) draw_controls(); else draw_settings();
        return;
    }
    if(ui == UI_ENDING) {
        gfx_rect(0, 0, SW, SH, 0xFF05030A, 0); float a = fminf(1, ending_t / 120.f);
        text_sh(F_SER22, "The world is freed", SW / 2, 100, 26, alpha(0xFFFFE6C0, a), 0);
        { char el[3][160]; int n = text_wrap(F_SERI14, "The Regent falls. The door closes. A candle burns at the foot of the tower.", 14, SW - 40, el, 3); for(int i = 0; i < n; i++) text_sh(F_SERI14, el[i], SW / 2, 128 + i * 16, 14, alpha(0xFFE8DCC8, a), 0); }
        text_sh(F_SER14, "THE END", SW / 2, 170, 16, alpha(0xFFFFD27A, a), 0);
        if(ending_t > 120) text_sh(F_PIX9, "✕ CONTINUE", SW / 2, SH - 14, 9, C_DIM, 0);
        return;
    }
    world_draw();
    hud_draw();
#ifdef HV_PLUS
    plus_hud();
#endif
    draw_wheel();
    draw_talk();
#ifdef HV_PLUS
    plus_ui_draw();
#endif
    if(ui == UI_PAUSE) { gfx_rect(0, 0, SW, SH, 0xB0000000, 0); text_sh(F_SER22, "Paused", SW / 2, 70, 26, C_CYAN, 0);
        static const char* P[5] = { "RESUME", "CONTROLS", "SETTINGS", "RESTART FROM THE CANDLE", "QUIT TO MENU" }; static const char* PA[5] = { "RESUME", "CONTROLS", "SETTINGS", "START A NEW RUN", "QUIT TO MENU" };
        menu_list(W.mode == 2 ? PA : P, 5, SH * .4f, 20);
        char st[96]; snprintf(st, 96, "%s  %s   ·   FORMS %d / 9   ·   MASKS %d", W.cd->num, W.cd->title, __builtin_popcount(SV.powers), SV.masks); text_sh(F_PIX9, st, SW / 2, SH - 12, 9, C_DIM, 0); }
    else if(ui == UI_MODS) draw_mods();
    else if(ui == UI_CONTROLS) draw_controls();
    else if(ui == UI_SETTINGS) draw_settings();
}

/* test hook: start a story step, a bonus trial (100+n) or the arcade (-1) directly */
void inf_debug_start(int what) {
    inf_enter();
#ifdef HV_PLUS
    if(what == 200) { extern ChapDef* plus_home_cd(void); W.mode = 3; W.shrine = -1; W.shard = 1; world_load(plus_home_cd(), 0); ui = UI_PLAY; return; }
#endif
    if(what < 0) arc_start(); else if(what >= 100) { if(what - 100 < nbonus) bonus_go(bonus_ids[what - 100]); } else story_go(what < NORDER ? what : 0, 0);
}

int inf_in_play(void) { return ui == UI_PLAY || ui == UI_PAUSE || ui == UI_MODS; }
