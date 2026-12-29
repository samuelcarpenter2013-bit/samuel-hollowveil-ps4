/* Drawing the Infinite world: painted parallax backgrounds, tiles, objects, actors, effects and the light map.
 * One screen pixel per world unit (the PSP screen is the size of the browser game's world view). */
#include "inf.h"
#include <stdlib.h>
#include <stdio.h>

static float CX, CY;   /* camera, rounded */
#define SX(x) ((x) - CX)
#define SY(y) ((y) - CY)
static Tex* T_LIGHT; static u8 LPX[64 * 64 * 4];
static Tex* T_VIG;

void stone_draw(int theme, int v, float x, float y) { gfx_img(T_STONES, v * 16, theme * 16, 16, 16, x, y, 16, 16, 0xFFFFFFFF, 0); }

static void draw_bg(void) {
    char n[32]; Theme* th = W.th;
    snprintf(n, 32, "bg_%s_0", th->name); Tex* sky = dat_tex(n);
    if(sky) gfx_img(sky, 0, 0, 480, 256, 0, 0, SW, SH, 0xFFFFFFFF, 0); else gfx_grad(0, 0, SW, SH, th->sky[0], th->sky[2], 0);
    float vspan = fmaxf(1, W.MH * T - SH);
    for(int j = 1; j <= 2; j++) {
        snprintf(n, 32, "bg_%s_%d", th->name, j); Tex* L = dat_tex(n); if(!L) continue;
        float sp = j == 1 ? .14f : .32f, dy = j == 1 ? 26 : 40;
        float off = fmodf(fmodf(CX * sp, SW) + SW, SW), y = clampf(-(CY - vspan) * sp * .2f, 0, dy);
        gfx_img(L, 0, 0, 480, 256, -off, y, SW, SH, 0xFFFFFFFF, 0); gfx_img(L, 0, 0, 480, 256, SW - off, y, SW, SH, 0xFFFFFFFF, 0);
    }
    if(th->storm && W.tick % 400 < 6 && W.tick % 400 != 2) gfx_rect(0, 0, SW, SH, 0x2EFFC8DC, 0);
}

static int pgate_type(int tx, int ty) { for(int i = 0; i < W.npg; i++) if(W.pg[i].type && W.pg[i].x == tx && W.pg[i].y == ty) return W.pg[i].type; return 0; }
static int pgate_t(int tx, int ty) { for(int i = 0; i < W.npg; i++) if(W.pg[i].type && W.pg[i].x == tx && W.pg[i].y == ty) return W.pg[i].t; return 0; }
static int sol(int tx, int ty) { return solid_t(tx, ty); }

/* pass: 1 = the parts that never move (cached on the 3DS), 2 = the moving parts, 3 = everything */
static void draw_tiles_area(int pass, int x0, int x1, int y0, int y1) {
    Theme* th = W.th; int ti = (int)(th - THM);
    u32 topEdge = alpha(mixc(th->top, 0xFFFFFFFF, .15f), .4f), lip = mixc(th->top, th->stone, .35f), lipHi = mixc(th->top, 0xFFFFFFFF, .35f), mossTip = mixc(th->top, 0xFFFFFFFF, .2f), drip = mixc(th->moss, 0xFF000000, .2f);
    int iron = !strcmp(th->name, "foundry") || !strcmp(th->name, "spire");
    u32 liq = !strcmp(th->liquid, "lava") ? 0xFFFF6A20 : !strcmp(th->liquid, "veil") ? 0xFF8B4FE0 : 0xFF2A6A8A, liqTop = !strcmp(th->liquid, "lava") ? 0xFFFFD27A : !strcmp(th->liquid, "veil") ? 0xFFD8B8FF : 0xFF9FE8FF;
    for(int ty = y0; ty <= y1; ty++) for(int tx = x0; tx <= x1; tx++) {
        if(tx < 0 || tx >= W.MW || ty < 0 || ty >= W.MH) continue;
        char c = tile_at(tx, ty); float X = SX(tx * T), Y = SY(ty * T);
        if(c == '#' || c == 'x') {
            int pt = c == 'x' ? pgate_type(tx, ty) : 0;
            if(pt) { if(!(pass & 2)) continue;
                float b = pgate_t(tx, ty) / 24.f;
                if(pt == 'v') { gfx_rect(X, Y, T, T, alpha(0xFF3A1A10, 1 - b), 0); for(int i = 0; i < 5; i++) gfx_rect(X + 1 + i * 3, Y + 2 + (i % 2) * 4, 2, 11, alpha(i % 2 ? 0xFFFF8A3A : 0xFF8A3A1A, 1 - b), 0); }
                else if(pt == 'G') { gfx_rect(X, Y, T, T, alpha(0xFF123A32, .75f - b * .6f), 0); for(int i = 0; i < 3; i++) { float yy = Y + fmodf(W.tick * .4f + i * 6 + tx * 5, 16); gfx_rect(X + 2 + i * 5, yy, 2, 3, 0xFF8AFFC8, 0); } }
                else { gfx_rect(X, Y, T, T, 0xFF2A2832, 0); gfx_rect(X, Y, T, 1, 0xFF5A5868, 0); gfx_rect(X + 7, Y, 2, T, 0xFF1A1820, 0); int on = 0; for(int i = 0; i < W.ncrys; i++) on |= W.crys[i].on; gfx_rect(X + 6, Y + 6, 4, 4, on ? 0xFFE8D8FF : 0xFF4A4070, 0); }
                continue;
            }
            if(!(pass & 1)) continue;
            int up = sol(tx, ty - 1) || tile_at(tx, ty - 1) == '|', dn = sol(tx, ty + 1), lf = sol(tx - 1, ty), rt = sol(tx + 1, ty);
            stone_draw(ti, (tx * 7 + ty * 13) % 9, X, Y);
            if(!lf) gfx_rect(X, Y, 1, 16, topEdge, 0);
            if(!rt) gfx_rect(X + 14.5f, Y, 1.5f, 16, 0x66000000, 0);
            if(!up) { gfx_rect(X, Y, 16, 3.5f, lip, 0); gfx_rect(X, Y, 16, 1, lipHi, 0); gfx_rect(X, Y + 3.5f, 16, 1, 0x88000000, 0);
                for(int i = 0; i < 6; i++) { float h = .8f + rnd(tx * 9 + i) * 2.2f; gfx_rect(X + i * 2.7f + .5f, Y - h + .5f, 1, h, i % 2 ? th->moss : mossTip, 0); }
                for(int i = 0; i < 3; i++) gfx_rect(X + 2 + i * 5, Y + 3.5f, 1.2f, 1 + rnd(tx + i * 7) * 4, drip, 0); }
            if(!dn && ty < W.MH - 1) { gfx_rect(X, Y + 15, 16, 1, 0xFF05030C, 0); gfx_rect(X, Y + 16, 16, 3, 0x59000000, 0); gfx_rect(X, Y + 19, 16, 3, 0x26000000, 0); }
            if(c == 'x') {
                static const float cr[10][2] = { { 7, 1 }, { 8, 3 }, { 7, 5 }, { 6, 7 }, { 7, 9 }, { 8, 11 }, { 9, 13 }, { 5, 8 }, { 4, 9 }, { 10, 12 } };
                int ice = 0; if(tile_at(tx, ty - 1) != '~' && 0) ice = 1;
                for(int i = 0; i < 10; i++) gfx_rect(X + cr[i][0], Y + cr[i][1], 1.5f, 2, ice ? 0x99BFF4FF : 0x99FFB347, 0);
            }
        } else if(c == '^') { if(!(pass & 1)) continue;
            gfx_rect(X, Y + 13, 16, 3, 0xFF120C1A, 0);
            for(int i = 0; i < 4; i++) { float h = 9 + (i % 2) * 3, bx = X + i * 4;
                gfx_rect(bx + .5f, Y + 16 - h * .45f, 1.5f, h * .45f, 0xFFE8ECFF, 0); gfx_rect(bx + 1.5f, Y + 16 - h, 1, h, 0xFFE8ECFF, 0);
                gfx_rect(bx + 2.5f, Y + 16 - h * .5f, 1.2f, h * .5f, 0xFF6A6F94, 0); gfx_rect(bx + 2, Y + 16 - h * .8f, .7f, h * .3f, 0xFF6A6F94, 0); }
        } else if(c == '=') { if(!(pass & 1)) continue;
            u32 w = iron ? 0xFF4A4250 : 0xFF5E3C24, wl = iron ? 0xFF7A7086 : 0xFF8A5A35;
            gfx_rect(X, Y, 16, 5, 0xFF0A0612, 0); gfx_rect(X, Y + .5f, 16, 4, w, 0); gfx_rect(X, Y + .5f, 16, 1, wl, 0); gfx_rect(X + (tx % 2 ? 11 : 3), Y + 1, 1, 3.5f, 0x66000000, 0);
            if(tile_at(tx - 1, ty) != '=' || tile_at(tx + 1, ty) != '=') { float sx = tile_at(tx - 1, ty) != '=' ? X + 1 : X + 13; gfx_rect(sx, Y + 4, 2, 5, w, 0); gfx_rect(sx - 1, Y + 8, 4, 1.5f, w, 0); }
        } else if(c == '~') {
            int surf = tile_at(tx, ty - 1) != '~';
            if(pass & 1) gfx_rect(X, Y + (surf ? 3 : 0), 16, surf ? 13 : 16, alpha(liq, .72f), 0);
            if(surf && (pass & 2)) { float w = sinf(W.tick / 14.f + tx) * 1.2f; gfx_rect(X, Y + 2 + w, 16, 1.5f, alpha(liqTop, .85f), 0); if(!strcmp(th->liquid, "lava")) glow(X + 8, Y + 4, 14, 0xFFFF8A3A, .25f); }
        } else if(c == '|' && W.gates[ty * W.MW + tx]) { if(!(pass & 2)) continue;
            gfx_rect(X + 2, Y, 12, 16, 0xFF1A1424, 0); for(int i = 0; i < 3; i++) gfx_rect(X + 3 + i * 4, Y, 2, 16, mixc(th->accent, 0xFF000000, .3f), 0);
            gfx_rect(X + 2, Y + 7, 12, 2, th->accent, 0);
        } else if(c == '*') { if(!(pass & 2)) continue;
            float x = X + 8, y = Y + 8 + sinf(W.tick / 12.f) * 2; glow(x, y, 26, 0xFF9FFCFF, .7f);
            for(int k = 0; k < 6; k++) { float a = W.tick / 40.f + k * 1.047f; gfx_rect(x + cosf(a) * 11, y + sinf(a) * 5, 1, 1, 0xFFD9FFFF, 0); }
            for(int i = 0; i < 14; i++) { float w = i < 8 ? i * .9f : (14 - i) * 1.2f; gfx_rect(x - w / 2, y - 8 + i, w / 2, 1, 0xFFB8FFFF, 0); gfx_rect(x, y - 8 + i, w / 2, 1, 0xFF2F9FB8, 0); }
        }
    }
}

static void draw_tiles(int pass) { draw_tiles_area(pass, (int)floorf(CX / T) - 1, (int)floorf((CX + SW) / T) + 1, (int)floorf(CY / T) - 1, (int)floorf((CY + SH) / T) + 1); }

/* ---- the 3DS keeps the still parts of the level painted in 256-pixel chunks: a few big pictures a frame
   instead of thousands of little ones. A chunk is repainted when a tile in or next to it changes. ---- */
#ifdef HV_TILECACHE
#define CK 256
#define NCK 10
typedef struct { int cx, cy, valid, used; const char* lvl; Tex* t; u32* argb; u8* rgba; } Chunk;
static Chunk CKS[NCK]; static int ck_clock;
void tiles_changed(int tx, int ty) {
    for(int i = 0; i < NCK; i++) { Chunk* c = &CKS[i]; if(!c->valid) continue;
        int x0 = c->cx * 16 - 1, x1 = c->cx * 16 + 16, y0 = c->cy * 16 - 1, y1 = c->cy * 16 + 16;
        if(tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1) c->valid = 0; }
}
static void chunk_paint(Chunk* c) {
    if(!c->argb) { c->argb = malloc(CK * CK * 4); c->rgba = hv_alloc(CK * CK * 4); }
    memset(c->argb, 0, CK * CK * 4);
    float sx = CX, sy = CY; CX = c->cx * CK; CY = c->cy * CK;
    gfx_capture(c->argb, CK, CK);
    draw_tiles_area(1, c->cx * 16 - 1, c->cx * 16 + 16, c->cy * 16 - 1, c->cy * 16 + 16);
    gfx_capture_end();
    CX = sx; CY = sy;
    for(int i = 0; i < CK * CK; i++) { u32 v = c->argb[i]; u8* p = c->rgba + i * 4; p[0] = (v >> 16) & 255; p[1] = (v >> 8) & 255; p[2] = v & 255; p[3] = v >> 24; }
    if(!c->t) c->t = tex_rgba(CK, CK, c->rgba); else tex_update(c->t);
    c->valid = 1; c->lvl = W.map;
}
static void draw_chunks(void) {
    int cx0 = (int)floorf(CX / CK), cx1 = (int)floorf((CX + SW - 1) / CK), cy0 = (int)floorf(CY / CK), cy1 = (int)floorf((CY + SH - 1) / CK);
    for(int cy = cy0; cy <= cy1; cy++) for(int cx = cx0; cx <= cx1; cx++) {
        if(cx < 0 || cy < 0 || cx * CK >= W.MW * T || cy * CK >= W.MH * T) continue;
        Chunk* c = NULL;
        for(int i = 0; i < NCK; i++) if(CKS[i].valid && CKS[i].lvl == W.map && CKS[i].cx == cx && CKS[i].cy == cy) c = &CKS[i];
        if(!c) { int best = 0; for(int i = 0; i < NCK; i++) { if(!CKS[i].valid || CKS[i].lvl != W.map) { best = i; break; } if(CKS[i].used < CKS[best].used) best = i; }
            c = &CKS[best]; c->cx = cx; c->cy = cy; chunk_paint(c); }
        c->used = ++ck_clock;
        gfx_img(c->t, 0, 0, CK, CK, cx * CK - CX, cy * CK - CY, CK, CK, 0xFFFFFFFF, 0);
    }
}
#else
void tiles_changed(int tx, int ty) { (void)tx; (void)ty; }
#endif

static void draw_objects(void) {
    Theme* th = W.th;
    /* exit gate */
    if(W.has_exit) { float X = SX(W.exitx - 8), Y = SY(W.exity - 8); int open = W.shard || W.cd->bonus || W.mode == 2;
        if(open) glow(X + 8, Y, 46, 0xFFFFD24A, .7f);
        gfx_rect(X - 4, Y - 19, 24, 35, 0xFF05030C, 0); gfx_rect(X - 3, Y - 18, 22, 34, mixc(th->stone, 0xFFFFFFFF, .15f), 0); gfx_rect(X - 1, Y - 16, 18, 32, 0xFF05030C, 0);
        for(int i = 0; i < 8; i++) gfx_rect(X + 1 + i * .5f, Y - 14 + i * .5f, 14 - i, 29 - i * .5f, open ? mixc(0xFF8A5A10, 0xFFFFF6C0, i / 7.f) : mixc(0xFF111018, 0xFF2A2838, i / 7.f), 0); }
    for(int i = 0; i < W.ntorch; i++) { float X = SX(W.torches[i][0]), Y = SY(W.torches[i][1]); if(X < -40 || X > SW + 40) continue;
        float f = sinf(W.tick / 4.f + W.torches[i][0]) * 1.2f; gfx_rect(X - 1, Y, 2, 8, 0xFF5A3820, 0); gfx_rect(X - 3, Y, 6, 2, 0xFFC9A23A, 0);
        gfx_rect(X - 3, Y - 6 - f * .5f, 6, 6, 0xFFFF5A1F, 0); gfx_rect(X - 2, Y - 7 - f, 4, 6, 0xFFFF9A3C, 0); gfx_rect(X - 1, Y - 5 - f, 2, 3, 0xFFFFF0A0, 0); glow(X, Y - 4, 30, 0xFFFF8A3A, .45f); }
    for(int i = 0; i < W.nshrine; i++) { Shrine* s = &W.shrines[i]; float X = SX(s->x), Y = SY(s->y);
        gfx_rect(X - 6, Y + 4, 12, 4, 0xFF3A3040, 0); gfx_rect(X - 4, Y - 2, 8, 6, 0xFF5A4A50, 0); gfx_rect(X - 1, Y - 8, 2, 6, 0xFFF0E6D0, 0);
        if(s->lit) { float f = sinf(W.tick / 5.f + i) * .8f; gfx_rect(X - 1.5f, Y - 13 - f, 3, 5, 0xFFFFD27A, 0); gfx_rect(X - .5f, Y - 12 - f, 1, 3, 0xFFFFFFFF, 0); glow(X, Y - 10, 30, 0xFFFFD27A, .5f); } }
    for(int i = 0; i < W.nstone; i++) { Stone* s = &W.stones[i]; float X = SX(s->x), Y = SY(s->y);
        gfx_rect(X - 4, Y - 6, 8, 14, 0xFF3A4060, 0); gfx_rect(X - 3, Y - 8, 6, 2, 0xFF3A4060, 0); gfx_rect(X - 1, Y - 3, 2, 6, 0xFF9FB4FF, 0); glow(X, Y, 16, 0xFF9FB4FF, .35f + sinf(W.tick / 20.f + i) * .1f);
        if(s->near) text_sh(F_PIX9, "▲ READ", X, Y - 14, 9, 0xFFF0ECFF, 0); }
    for(int i = 0; i < W.nchest; i++) { Chest* c = &W.chests[i]; float X = SX(c->x), Y = SY(c->y);
        gfx_rect(X - 8, Y - 10, 16, 10, 0xFF5A3820, 0); gfx_rect(X - 8, Y - 10, 16, 2, 0xFFC9A23A, 0); gfx_rect(X - 1, Y - 7, 2, 3, 0xFFFFE58A, 0);
        float l = c->lid; gfx_rect(X - 8, Y - 14 - l * 4, 16, 4, 0xFF6A4428, 0); gfx_rect(X - 8, Y - 14 - l * 4, 16, 1, 0xFFC9A23A, 0);
        if(!c->open) { glow(X, Y - 8, 18, 0xFFFFD27A, .3f + sinf(W.tick / 15.f) * .1f); if(fabsf(me.x - c->x) < 16 && fabsf(me.y - (c->y - 8)) < 18) text_sh(F_PIX9, "▲ OPEN", X, Y - 20, 9, 0xFFFFE8B0, 0); } }
    for(int i = 0; i < W.ncrys; i++) { Crystal* k = &W.crys[i]; float X = SX(k->x), Y = SY(k->y); u32 c = k->on ? 0xFFE8D8FF : 0xFF6A5A9A;
        gfx_rect(X - 3, Y - 6, 6, 12, c, 0); gfx_rect(X - 1, Y - 8, 2, 16, c, 0); if(k->on) glow(X, Y, 22, 0xFFD8C8FF, .6f); }
    for(int i = 0; i < W.nmover; i++) { Mover* m = &W.movers[i]; float X = SX(m->x), Y = SY(m->y);
        if(m->k == 2) { float hx = SX(m->ax), hy = SY(m->ay); gfx_rect(hx - 2, hy - 2, 4, 4, 0xFFFFD27A, 0); }
        gfx_rect(X, Y, 40, 6, 0xFF0A0612, 0); gfx_rect(X, Y + .5f, 40, 4.5f, 0xFFB07A40, 0); gfx_rect(X, Y + .5f, 40, 1, 0xFFE0B070, 0); }
    for(int i = 0; i < W.nfall; i++) { Fall* F = &W.falls[i]; if(F->st == 0) continue; float sh = F->st == 1 ? (rnd(W.tick + i) - .5f) * 1.5f : 0;
        for(int x = F->x0; x <= F->x1; x++) { float X = SX(x * T) + sh, Y = SY(F->y * T) + F->dy; if(F->st == 1) continue; gfx_rect(X, Y, 16, 5, 0xFF0A0612, 0); gfx_rect(X, Y + .5f, 16, 4, 0xFF5E3C24, 0); }
        if(F->st == 1) for(int x = F->x0; x <= F->x1; x++) gfx_rect(SX(x * T) + sh, SY(F->y * T) + 5, 16, 1, 0xFFFFD27A, 0); }
    /* hints */
    for(int i = 0; i < W.cd->nh; i++) { float X = W.cd->hint[i].x * T, Y = W.cd->hint[i].y * T, d = fabsf(me.x - X), a = clampf(1 - (d - 60) / 80, 0, 1) * .9f;
        if(a <= 0) continue; float w = text_w(F_PIX9, W.cd->hint[i].t, 9) / 2 + 6; float cx = clampf(X, W.camx + w, W.camx + SW - w);
        text_sh(F_PIX9, W.cd->hint[i].t, SX(cx), SY(Y), 9, alpha(0xFFF0ECFF, a), 0); }
}

/* ---- actors ---- */
static const char* hero_pose(int* i) {
    *i = 0;
    if(W.deadT) return "hurt"; if(me.heal) { *i = (W.tick >> 3) & 1; return "heal"; } if(me.hurtT > 8) return "hurt"; if(me.cast > 6) return "cast";
    if(me.atk) { static const char* A[6][2] = { { "", "" }, { "atk1a", "atk1b" }, { "atk2a", "atk2b" }, { "atk3a", "atk3b" }, { "upa", "upb" }, { "dna", "dnb" } }; return A[me.atkK][me.atk > me.atkHit ? 0 : 1]; }
    if(me.dash) return "dash"; if(me.wall) return "wall"; if(!me.on) return me.vy < -.4f ? "rise" : "fall";
    if(fabsf(me.vx) > .4f) { *i = (me.walk >> 2) % 8; return "run"; }
    *i = (W.tick >> 4) % 4; return "idle";
}
static void draw_hero(void) {
    int i; const char* pose = hero_pose(&i); int face = !strcmp(pose, "wall") ? -me.wall : me.face;
    float sy = 1; if(me.land) sy = 1 - me.land * .02f; else if(!me.on && me.vy < -3) sy = 1.07f;
    float a = W.veil ? .3f + sinf(W.tick / 8.f) * .08f : (me.inv && (me.inv >> 2) % 2 && !W.deadT) ? .35f : 1;
    if(me.heal) glow(SX(me.x), SY(me.y), 28 + sinf(W.tick / 5.f) * 3, 0xFF7FF6FF, .5f);
    const Frame* f = spr_find("hero", pose, i);
    if(W.veil) spr_draw(f, SX(me.x), SY(me.y + me.hh), face, 1, alpha(0xFFD8B0FF, a), 0);
    else spr_draw(f, SX(me.x), SY(me.y + me.hh), face, sy < 1.01f && sy > .99f ? 1 : 1, alpha(0xFFFFFFFF, a), 0);
}
static const char* foe_pose(Foe* f, int* i) {
    char k = f->k->base ? f->k->base : f->kind; *i = 0; int host = (int)(f - W.foes) == W.host;
    if(host) { int at = f->atkT > 0;
        if(k == 'a') { if(at) return "lunge"; if(f->walk) { *i = (f->walk >> 3) % 6; return "walk"; } *i = (W.tick >> 5) & 1; return "idle"; }
        if(k == 'b') { if(at) return "loose"; if(f->walk) { *i = (f->walk >> 3) % 6; return "walk"; } return "idle"; }
        if(k == 'e') { if(at) return "bash"; if(f->walk) { *i = (f->walk >> 3) % 6; return "walk"; } return "idle"; }
        if(k == 'c') { if(at) return "slam"; if(f->walk) { *i = (f->walk >> 3) % 6; return "walk"; } return "idle"; }
        if(k == 'd') { if(at) return "leap"; if(f->walk) { *i = (f->walk >> 2) % 6; return "run"; } return "idle"; }
        if(at) { *i = (W.tick >> 3) & 1; return "flare"; } *i = (W.tick >> 3) % 4; return "float";
    }
    if((f->flash > 5 || f->kb) && k != 'c') return "hurt";
    int st = f->st;
    switch(k) {
    case 'a': if(st == ST_WIND) return "wind"; if(st == ST_ATK) return "lunge"; if(st == ST_REC) return "rec"; break;
    case 'b': if(st == ST_WIND) return "aim"; if(st == ST_ATK || st == ST_REC) return "loose"; break;
    case 'e': if(st == ST_WIND) return "wind"; if(st == ST_ATK) return "bash"; break;
    case 'c': if(st == ST_WIND) return "wind"; if(st == ST_ATK || (st == ST_REC && f->at < 18)) return "slam"; break;
    case 'd': if(st == ST_WIND) return "crouch"; if(st == ST_ATK) return "leap"; if(f->moved) { *i = (f->walk >> 2) % 6; return "run"; } *i = (W.tick >> 5) & 1; return "idle";
    case 'w': if(st == ST_WIND) { *i = (W.tick >> 3) & 1; return "flare"; } *i = (W.tick >> 3) % 4; return "float";
    }
    if(f->moved) { *i = (f->walk >> 3) % 6; return "walk"; }
    *i = (W.tick >> 5) & 1; return "idle";
}
static void draw_foe(Foe* f) {
    int i; const char* pose = foe_pose(f, &i); float a = f->spawnT ? 1 - f->spawnT / 30.f : 1; int host = (int)(f - W.foes) == W.host;
    if(SX(f->x) < -60 || SX(f->x) > SW + 60 || SY(f->y) < -60 || SY(f->y) > SH + 60) return;
    if((f->k->base ? f->k->base : f->kind) == 'w') glow(SX(f->x), SY(f->y), 30, f->k->tinted ? f->k->tint : 0xFF7FF6FF, .55f);
    if(f->st == ST_WIND && !host && W.tick % 6 < 3) glow(SX(f->x + f->face * 6), SY(f->y - 4), 14, 0xFFFF6A6A, .7f);
    const Frame* fr = spr_find(f->k->spr, pose, i); float s = f->k->scale > 0 ? f->k->scale : 1;
    u32 col = f->k->tinted ? mixc(0xFFFFFFFF, f->k->tint, .5f) : 0xFFFFFFFF;
    if(f->frz) col = mixc(col, 0xFFBFF4FF, .6f);
    if(f->stun) { spr_draw(fr, SX(f->x), SY(f->y + f->hh), f->face, s, alpha(mixc(col, 0xFF8A80A0, .4f), a), 0); text(F_PIX9, "z", SX(f->x + 5 + sinf(W.tick / 10.f) * 2), SY(f->y - f->hh - 4 - (W.tick % 40) / 10.f), 9, 0xFFC9A0FF, 0); }
    else if(f->flash % 4 > 1) spr_draw_flash(fr, SX(f->x), SY(f->y + f->hh), f->face, s, alpha(0xFFFFFFFF, a));
    else spr_draw(fr, SX(f->x), SY(f->y + f->hh), f->face, s, alpha(col, a), 0);
    if(f->burn > 0 && W.tick % 4 == 0) burst(f->x, f->y, 0xFFFF8A3A, 1, .6f, 16, -.05f, 1, 1.5f);
    if(host) { gfx_rect(SX(f->x - 2), SY(f->y - f->hh - 8 + sinf(W.tick / 8.f)), 4, 3, W.exposed ? 0xFFFF6060 : 0xFF7FF6FF, 0); }
    else if(!f->stun && (f->st == ST_NOTICE || (f->alert > 230 && f->st == ST_CHASE && f->at < 20))) text_sh(F_PIX13, "!", SX(f->x), SY(f->y - f->hh - 6 - fabsf(sinf(W.tick / 6.f)) * 2), 13, 0xFFFF5050, 0);
}
static void draw_boss(void) {
    Boss* b = &W.boss; if(!b->on) return; const char* pose = "idle"; int i = 0; int st = b->st;
    if(!strcmp(b->id, "warden")) { pose = b->dead ? "kneel" : b->flash > 6 ? "hurt" : st == 3 ? "swW" : st == 4 ? "sw" : st == 5 ? "crouch" : st == 6 ? "air" : st == 7 ? "slam" : st == 8 ? "thW" : b->walk ? "walk" : "idle"; i = b->walk ? (b->walk >> 3) % 6 : (W.tick >> 4) % 8; }
    else if(!strcmp(b->id, "colossus")) { pose = b->dead ? "fall" : b->flash > 6 ? "hurt" : st == 10 ? "slW" : st == 11 ? "sl" : st == 12 ? "spew" : st == 13 ? "chW" : st == 14 ? "ch" : b->walk ? "walk" : "idle"; i = st == 12 || st == 14 ? (W.tick >> 2) % 8 : b->walk ? (b->walk >> 3) % 4 : (W.tick >> 4) % 3; }
    else { int p2 = b->phase == 2; pose = b->dead ? "kneel" : b->flash > 6 ? "hurt" : st == 22 ? "dashW" : st == 23 ? "dash" : (st == 16 || st == 17 || st == 18 || st == 19) ? (p2 ? "p2cast" : "cast") : p2 ? "p2" : "idle"; i = (W.tick >> 3) % 8; }
    const Frame* f = spr_find(b->id, pose, i); if(!f) f = spr_find(b->id, "idle", 0);
    float a = 1 - b->ghost;
    if(!strcmp(b->id, "corvin")) glow(SX(b->x), SY(b->y), 40, 0xFFFF4A5E, .5f);
    if(b->flash % 4 > 1) spr_draw_flash(f, SX(b->x), SY(b->y + b->hh), b->face, 1, alpha(0xFFFFFFFF, a));
    else spr_draw(f, SX(b->x), SY(b->y + b->hh), b->face, 1, alpha(0xFFFFFFFF, a), 0);
    if((st == 3 || st == 10 || st == 13 || st == 22 || st == 5) && W.tick % 6 < 3) glow(SX(b->x + b->face * 12), SY(b->y - b->hh * .4f), 20, 0xFFFF6A6A, .7f);
}
static void draw_shots(void) {
    for(int i = 0; i < MAXSHOT; i++) { Shot* s = &W.shots[i]; if(!s->used) continue; float X = SX(s->x), Y = SY(s->y);
        if(s->tele > 0) { /* warning marker */
            if(s->k == SH_PILLAR) { gfx_rect(X - 8, Y - 2, 16, 2, alpha(0xFFFFB347, .4f + (W.tick % 8 < 4) * .4f), 0); }
            else gfx_rect(X - 1, SY(W.camy) + 2, 2, 10, alpha(s->c, .6f), 0);
            continue; }
        switch(s->k) {
        case SH_ARROW: { float a = atan2f(s->vy, s->vx); for(int k = 0; k < 4; k++) gfx_rect(X - cosf(a) * k * 2 - 1, Y - sinf(a) * k * 2 - .5f, 2, 1, s->c, 0); break; }
        case SH_PILLAR: gfx_rect(X - 7, Y - 80, 14, 80, alpha(0xFFFFB347, .55f), D_ADD); gfx_rect(X - 3, Y - 80, 6, 80, 0xCCFFF0C0, D_ADD); break;
        case SH_WAVE: glow(X, Y, 12, s->c, .8f); gfx_rect(X - 4, Y - 6, 8, 10, alpha(s->c, .8f), D_ADD); break;
        case SH_ROCK: gfx_rect(X - 6, Y - 6, 12, 12, 0xFF6A5040, 0); gfx_rect(X - 5, Y - 5, 6, 4, 0xFF8A7060, 0); break;
        case SH_STAR: glow(X, Y, 20, s->c, .9f); gfx_rect(X - 3, Y - 3, 6, 6, 0xFFFFFFFF, 0); for(int k = 1; k < 5; k++) gfx_rect(X - 1, Y - 3 - k * 5, 2, 3, alpha(s->c, 1 - k * .2f), D_ADD); break;
        case SH_ORB: if(s->me) { glow(X, Y, 26, 0xFFB070FF, .8f); gfx_rect(X - 6, Y - 6, 12, 12, 0xFF0A0414, 0); gfx_rect(X - 4, Y - 4, 8, 8, 0xFF2A1040, 0); break; } /* fallthrough */
        default: glow(X, Y, s->r * 3.5f, s->c, .9f); gfx_rect(X - s->r * .8f, Y - s->r * .5f, s->r * 1.6f, s->r, s->c, 0); gfx_rect(X - s->r * .4f, Y - s->r * .25f, s->r * .8f, s->r * .5f, 0xFFFFFFFF, 0); break;
        } }
}
static void draw_parts(int glowpass) {
    for(int i = 0; i < W.npart; i++) { Part* q = &W.parts[i]; if((q->glow != 0) != glowpass) continue; float a = q->m ? (float)q->t / q->m : 1;
        gfx_rect(SX(q->x) - q->s / 2, SY(q->y) - q->s / 2, q->s, q->s, alpha(q->c, glowpass ? a : fminf(1, a * 1.4f)), glowpass ? D_ADD : 0); }
}
static void draw_fx(void) {
    for(int i = 0; i < MAXFX; i++) { Fx* f = &W.fxs[i]; if(f->t <= 0) continue; float X = SX(f->x), Y = SY(f->y);
        if(f->k == 0) { /* slash arc */
            float a0 = f->K == 4 ? -1.57f : f->K == 5 ? 1.57f : (f->face > 0 ? 0 : 3.14159f), r = f->K == 3 ? 19 : 15, k = f->t / 10.f;
            u32 c = f->c ? f->c : (k > .5f ? 0xFFFFFFFF : 0xFF7FF6FF);
            for(int j = -6; j <= 6; j++) { float a = a0 + j * .2f, rr = r * (1 - fabsf(j) * .03f), w = (3.5f - fabsf(j) * .4f) * k + .5f; gfx_rect(X + cosf(a) * rr - (f->K == 4 || f->K == 5 ? 0 : f->face * 6) - w / 2, Y + sinf(a) * rr - w / 2, w, w, alpha(c, k), D_ADD); }
        } else if(f->k == 1) spr_draw_flash(spr_find("hero", "dash", 0), X, Y + me.hh, f->face, 1, alpha(0xFF7FF6FF, f->t / 40.f));
        else spr_draw_flash(spr_find("corvin", "dash", 0), X, Y + W.boss.hh, f->face, 1, alpha(0xFFFF4A5E, f->t / 40.f));
    }
}
/* ---- lighting: a coarse map of darkness, holes cut by every light, stretched over the screen ---- */
#define LW ((SW + 7) / 8)
#define LH ((SH + 7) / 8)
static void light_hole(float* D, float x, float y, float r, float a) {
    x = SX(x) / 8; y = SY(y) / 8; r /= 8; if(x < -r || x > LW + r || y < -r || y > LH + r) return;
    int x0 = (int)fmaxf(0, x - r), x1 = (int)fminf(LW - 1, x + r), y0 = (int)fmaxf(0, y - r), y1 = (int)fminf(LH - 1, y + r);
    for(int j = y0; j <= y1; j++) for(int i = x0; i <= x1; i++) { float d = hypotf(i + .5f - x, j + .5f - y) / r; if(d >= 1) continue; float L = d < .45f ? lerpf(1, .55f, d / .45f) : lerpf(.55f, 0, (d - .45f) / .55f); D[j * LW + i] *= 1 - a * L; }
}
static void draw_lighting(void) {
    static float D[60 * 34]; float amb = W.th->amb; if(!strcmp(W.th->name, "spire") && W.boss.on && W.boss.phase == 2) amb += .12f;
    for(int i = 0; i < LW * LH; i++) D[i] = amb;
    light_hole(D, body_x(), body_y() - 4, W.host >= 0 ? 60 : W.veil ? 50 : 84, .95f);
    for(int i = 0; i < W.ntorch; i++) light_hole(D, W.torches[i][0], W.torches[i][1], 64, .9f);
    for(int i = 0; i < W.nshrine; i++) light_hole(D, W.shrines[i].x, W.shrines[i].y, W.shrines[i].lit ? 70 : 30, W.shrines[i].lit ? .9f : .4f);
    for(int i = 0; i < W.nstone; i++) light_hole(D, W.stones[i].x, W.stones[i].y, 26, .5f);
    for(int i = 0; i < W.nchest; i++) if(!W.chests[i].open) light_hole(D, W.chests[i].x, W.chests[i].y - 8, 30, .5f);
    for(int i = 0; i < MAXSHOT; i++) if(W.shots[i].used && W.shots[i].tele <= 0) light_hole(D, W.shots[i].x, W.shots[i].y, W.shots[i].k == SH_PILLAR ? 60 : 24, .8f);
    for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && (W.foes[i].k->base ? W.foes[i].k->base : W.foes[i].kind) == 'w') light_hole(D, W.foes[i].x, W.foes[i].y, 44, .7f);
    if(W.boss.on) light_hole(D, W.boss.x, W.boss.y, !strcmp(W.boss.id, "colossus") ? 90 : 60, .7f);
    if(W.has_exit && (W.shard || W.cd->bonus)) light_hole(D, W.exitx, W.exity, 60, .8f);
    int x0 = (int)floorf(CX / T), y0 = (int)floorf(CY / T);
    for(int ty = y0; ty < y0 + 19; ty++) for(int tx = x0; tx < x0 + 32; tx++) { char c = tile_at(tx, ty);
        if(c == '*') light_hole(D, tx * T + 8, ty * T + 8, 60, .9f);
        else if(c == '~' && tile_at(tx, ty - 1) != '~' && !strcmp(W.th->liquid, "lava") && tx % 2 == 0) light_hole(D, tx * T + 8, ty * T, 46, .6f); }
    u32 c = W.th->amc;
    for(int j = 0; j < LH; j++) for(int i = 0; i < LW; i++) { u8* p = LPX + (j * 64 + i) * 4; p[0] = (c >> 16) & 255; p[1] = (c >> 8) & 255; p[2] = c & 255; p[3] = (u8)(clampf(D[j * LW + i], 0, 1) * 255); }
    /* repeat the last row/column so filtering does not bleed in transparent texels */
    for(int j = 0; j < LH; j++) memcpy(LPX + (j * 64 + LW) * 4, LPX + (j * 64 + LW - 1) * 4, 4);
    memcpy(LPX + LH * 64 * 4, LPX + (LH - 1) * 64 * 4, 64 * 4);
    tex_update(T_LIGHT);
    gfx_img(T_LIGHT, 0, 0, LW, LH, -4, -4, LW * 8 + 8, LH * 8 + 8, 0xFFFFFFFF, 0);
    for(int i = 0; i < W.ntorch; i++) glow(SX(W.torches[i][0]), SY(W.torches[i][1]), 30, 0xFFFF8A3A, .45f);
    for(int i = 0; i < W.nshrine; i++) if(W.shrines[i].lit) glow(SX(W.shrines[i].x), SY(W.shrines[i].y), 30, 0xFFFFD27A, .4f);
}
static void draw_weather(void) {
    for(int i = 0; i < 24; i++) { float x = fmodf(i * 83 - W.camx * .3f + 3200 + W.tick * .1f * (i % 3), SW), y = SH - fmodf(i * 47 + W.tick * .18f * (1 + i % 3), SH);
        gfx_rect(x, y, 1, 1, alpha(W.th->dust, i % 3 ? .5f : .8f), 0); }
}

static void draw_specials(void) {
    for(int i = 0; i < MAXSPEC; i++) { Spec* s = &SPX[i]; if(!s->used) continue; float X = SX(s->x), Y = SY(s->y); u32 c = s->col;
        switch(s->k) {
        case SP_NOVA: case SP_MOON: { float R = s->r, mx = s->k == SP_NOVA ? 78 : 70, a = 1 - R / mx; u32 cc = s->k == SP_MOON ? 0xFFFF3A5A : c;
            glow(X, Y, R + 20, cc, a * .6f); for(int k = 0; k < 40; k++) { float an = k / 40.f * 6.283f; gfx_rect(X + cosf(an) * R - 2, Y + sinf(an) * R - 2, 4, 4, alpha(cc, a), D_ADD); if(s->k == SP_NOVA) gfx_rect(X + cosf(an) * R * .8f - 1, Y + sinf(an) * R * .8f - 1, 2, 2, alpha(0xFFFFFFFF, a), 0); } break; }
        case SP_FIREBALL: glow(X, Y, 40, 0xFFFF8A3A, .9f); gfx_rect(X - 10, Y - 10, 20, 20, 0xFFFF5A1A, 0); gfx_rect(X - 7, Y - 7, 14, 14, 0xFFFFB347, 0); gfx_rect(X - 4, Y - 4, 8, 8, 0xFFFFF3C0, 0); break;
        case SP_SKY: if(s->t < s->warn) { gfx_rect(X - 1, 0, 2, Y, alpha(0xFFE8E0FF, .4f + .4f * sinf(s->t)), 0); glow(X, Y, 20, c, .6f); }
            else { float a = 1 - (s->t - s->warn) / 14.f; glow(X, Y - 20, 60, c, .9f * a); float py = 0, px = X; while(py < Y) { float ny = fminf(py + 14, Y), nx = X + (rnd(ny + s->t) - .5f) * 16; for(int k = 0; k < 7; k++) { float t = k / 7.f; gfx_rect(lerpf(px, nx, t) - 2, lerpf(py, ny, t) - 2, 4, 4, alpha(0xFFFFFFFF, a), D_ADD); } px = nx; py = ny; } } break;
        case SP_REAPER: glow(X, Y, 34, c, .7f); for(int k = -6; k <= 6; k++) { float an = k * .2f; float r = 22; gfx_rect(X + sgnf(s->vx) * cosf(an) * r - 3, Y + sinf(an) * r - 3, 6, 6, alpha(c, .85f), 0); } break;
        case SP_GLACIER: for(int k = 0; k < s->nb; k++) { SpBit* q = &s->b[k]; float age = s->t - q->ty, h = fminf(1, age / 4) * (age < 50 ? 1 : fmaxf(0, 1 - (age - 50) / 20)); float bx = SX(q->x), by = SY(q->y);
                gfx_rect(bx - 6, by - 22 * h, 12, 22 * h, 0xFFBFF4FF, 0); gfx_rect(bx - 2, by - 30 * h, 5, 8 * h, 0xFFBFF4FF, 0); gfx_rect(bx - 2, by - 26 * h, 2, 26 * h, 0xFFFFFFFF, 0); } break;
        case SP_HOLE: { float r = 16 + sinf(W.tick / 5.f) * 2; glow(X, Y, 56, 0xFFB070FF, .8f); gfx_rect(X - r, Y - r * .7f, r * 2, r * 1.4f, 0xFF05000A, 0); gfx_rect(X - r * .7f, Y - r, r * 1.4f, r * 2, 0xFF05000A, 0);
            for(int k = 0; k < 10; k++) { float an = W.tick / 6.f + k * .45f; gfx_rect(X + cosf(an) * (r + 2) - 1, Y + sinf(an) * (r + 2) - 1, 2, 2, 0xFFD8A0FF, 0); } break; }
        case SP_METEORS: for(int k = 0; k < s->nb; k++) { SpBit* m = &s->b[k]; if(m->done) continue; float mx = SX(m->x), my = SY(m->y); glow(mx, my, 22, 0xFFFFE6A0, .9f); gfx_rect(mx - 4, my - 4, 8, 8, 0xFFFFF3C0, 0); gfx_rect(mx - 1, my - 24, 2, 22, 0x73FFE6A0, 0); } break;
        case SP_DECREE: glow(X, Y - 10, 30, 0xFFFFD27A, .8f); for(int k = 0; k < 13; k++) { float w = (13 - k) * 1.2f; gfx_rect(X - w / 2, Y - k * 2 - 2, w, 2, 0xFFFFD27A, 0); } break;
        } }
}
void world_draw(void) {
    if(!T_LIGHT) { T_LIGHT = tex_rgba(64, 64, LPX);
        static u8 vp[64 * 64 * 4]; for(int y = 0; y < 64; y++) for(int x = 0; x < 64; x++) { float dx = (x - 31.5f) / 32, dy = (y - 31.5f) / 32, d = sqrtf(dx * dx + dy * dy); u8* p = vp + (y * 64 + x) * 4; p[0] = p[1] = p[2] = 0; p[3] = (u8)(clampf((d - .55f) / .6f, 0, 1) * 170); }
        T_VIG = tex_rgba(64, 64, vp); }
    CX = roundf(W.camx); CY = roundf(W.camy);
    if(W.shake) { W.shake--; CX += roundf((rnd(W.tick) - .5f) * W.shake * .35f); CY += roundf((rnd(W.tick + 9) - .5f) * W.shake * .35f); }
    draw_bg();
#ifdef HV_TILECACHE
    draw_chunks(); draw_tiles(2);
#else
    draw_tiles(3);
#endif
    draw_objects();
#ifdef HV_PLUS
    plus_draw_world(CX, CY);
#endif
    for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && i != W.host) draw_foe(&W.foes[i]);
    draw_boss();
    if(W.host >= 0) draw_foe(&W.foes[W.host]);
    draw_fx();
    if(W.host < 0) draw_hero();
    draw_shots();
    draw_specials();
    draw_parts(0); draw_parts(1);
    draw_lighting();
    draw_weather();
#ifdef HV_PLUS
    plus_draw_top(CX, CY);
#endif
    gfx_img(T_VIG, 0, 0, 64, 64, 0, 0, SW, SH, 0xFFFFFFFF, 0);
    if(W.veil) { gfx_rect(0, 0, SW, SH, 0x40706878, 0); gfx_rect(0, 0, SW, SH, 0x1F3C286E, 0); }
    if(W.hurtFlash) gfx_rect(0, 0, SW, SH, alpha(0xFFFF1E3C, W.hurtFlash / 40.f), 0);
}
