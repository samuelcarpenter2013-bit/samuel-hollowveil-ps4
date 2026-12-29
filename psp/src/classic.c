/* HollowVeil Classic: the original four-chapter game, ported line for line from Hollowveil-original.html.
 * Its world is 320x192; on the PSP it is drawn 1.4167x larger so the 192 rows fill the 272-pixel screen. */
#include "hv.h"
#include <stdlib.h>
#include <stdio.h>

#define CT 16
#define ROWS 16
#define CVEIL (30 * 60)
#define CCOOL (3 * 60)
static const float K = 272.f / 192.f;
#define VWC (SW / (272.f / 192.f))

typedef struct { char who[12]; char* text; } CLine;
typedef struct { int w; u32 col[4]; char name[48]; char* rows; CLine story[12]; int ns; CLine after[8]; int na; } CLevel;
static CLevel LV[4]; static int NLV; static CLine ENDL[16]; static int NEND;

typedef struct { float x, y, vx, vy; int face, on, wall, coy, buf, dj, air, dash, dcd, lock, atk, atkDown, sprint, inv, walk; int hp, max, kind, alert, stun, flash, cd; float home, spd; float mana, safex, safey; int used; } CB;
static CB me, foes[16]; static int host = -1;
static char* map; static int MWc;
typedef struct { float x, y, vx, vy; u32 c; int t, from, dmg, pierce; u32 hit; int life; } CShot;
static CShot shots[32];
typedef struct { float x, y, vx, vy; u32 c; int t; } CPart;
static CPart parts[300]; static int npart;
typedef struct { float x, y; int face, down, t; } CSlash; static CSlash slashes[16];
typedef struct { float x, y; int face, t; } CGhost; static CGhost ghosts[24];
static float orbs[16][2]; static int norb;
static int L, shard, veil, cool, exposed, state, line, t, msgT, shake, fade, stopT, menuSel; static float typed; static char msg[64];
static float camx, camy;
static CLine* script; static int nscript; static void (*then)(void);
static int song = -1, step, clockv;
static int gmods[3];
enum { CS_TITLE, CS_HELP, CS_STORY, CS_PLAY, CS_PAUSE, CS_END, CS_MODS };
static const char* SONGN[6] = { "title", "talk", "sneak", "alert", "boss", "end" };
static const signed char NUL = -128;
static signed char SL[6][32], SB[6][32]; static int SLn[6], SBn[6], SSP[6] = { 12, 18, 11, 6, 8, 14 };
static void parse_notes(signed char* out, int* n, const char* s) { *n = 0; while(*s && *n < 32) { while(*s == ' ') s++; if(!*s) break; if(*s == '.') { out[(*n)++] = NUL; s++; } else { out[(*n)++] = (signed char)strtol(s, (char**)&s, 10); } } }
static void songs_init(void) {
    static const char* lead[6] = { "12 . 15 . 19 . 17 15 14 . . . 10 . 14 . 12 . 15 . 19 . 22 20 19 . . . . . . .", "15 . . 19 . . 17 . 14 . . 17 . . 15 .", ". . 12 . . . 13 12 . . 8 . . . . . . . 12 . . . 15 13 . . 12 . 7 . . .", "12 15 12 18 12 15 19 18 13 16 13 19 13 16 20 19", "12 . 12 15 17 . 18 17 15 . 12 . 10 12 . . 12 . 12 15 17 . 19 22 20 . 19 . 18 17 15 .", "15 . 19 . 22 . 24 . 22 . 19 . 17 . 19 . 20 . 19 . 15 . 17 . 15 . . . . . . ." };
    static const char* bass[6] = { "0 . 7 . 0 . 7 . -2 . 5 . -2 . 5 . -4 . 3 . -4 . 3 . -5 . 2 . -5 . 2 .", "3 . . . 10 . . . 2 . . . 7 . . .", "0 . . 0 3 . 0 . -1 . . -1 3 . -1 . 0 . . 0 3 . 0 . 1 . . 1 -1 . . .", "0 0 . 0 0 . 0 0 1 1 . 1 1 . 1 1", "0 0 12 0 0 12 0 0 -4 -4 8 -4 -2 -2 10 -2", "3 . 10 . 7 . 14 . 8 . 15 . 3 . 10 ." };
    for(int i = 0; i < 6; i++) { parse_notes(SL[i], &SLn[i], lead[i]); parse_notes(SB[i], &SBn[i], bass[i]); }
}
static void beep(float f, float d, int w) { snd_beep(f, d, w, .04f); }
static void say(const char* m) { snprintf(msg, 64, "%s", m); msgT = 150; }

static void load_data(void) {
    if(NLV) return;
    char* s = dat_text("classic"); if(!s) return; CLevel* C = NULL; int r = 0; char* sv;
    for(char* l = strtok_r(s, "\n", &sv); l; l = strtok_r(NULL, "\n", &sv)) {
        if(!strncmp(l, "CL ", 3) && NLV < 4) { C = &LV[NLV++]; memset(C, 0, sizeof *C); char c[4][16]; sscanf(l + 3, "%d %15s %15s %15s %15s", &C->w, c[0], c[1], c[2], c[3]); for(int i = 0; i < 4; i++) C->col[i] = hexcol(c[i]); C->rows = malloc(C->w * ROWS); memset(C->rows, '.', C->w * ROWS); r = 0; }
        else if(!strncmp(l, "ENDING ", 7) && NEND < 16) { char* b = strchr(l, '|'); if(b) { *b = 0; snprintf(ENDL[NEND].who, 12, "%s", l + 7); ENDL[NEND++].text = strdup(b + 1); } }
        else if(!C) continue;
        else if(!strncmp(l, "NAME ", 5)) snprintf(C->name, 48, "%s", l + 5);
        else if(!strncmp(l, "ROW ", 4)) { if(r < ROWS) { int n = (int)strlen(l + 4); if(n > C->w) n = C->w; memcpy(C->rows + r * C->w, l + 4, n); r++; } }
        else if(!strncmp(l, "STORY ", 6) || !strncmp(l, "AFTER ", 6)) { int st = l[0] == 'S'; char* b = strchr(l, '|'); if(!b) continue; *b = 0;
            CLine* dst = st ? &C->story[C->ns] : &C->after[C->na]; if(st ? C->ns >= 12 : C->na >= 8) continue; snprintf(dst->who, 12, "%s", l + 6); dst->text = strdup(b + 1); if(st) C->ns++; else C->na++; }
        else if(!strcmp(l, "END")) C = NULL;
    }
    free(s); songs_init();
}

static char tile(int x, int y) { if(x < 0 || x >= MWc) return '#'; if(y < 0 || y >= ROWS) return '.'; return map[y * MWc + x]; }
static char at(float x, float y) { return tile((int)floorf(x / CT), (int)floorf(y / CT)); }
static int solid(char c) { return c == '#' || c == 'x'; }
static int hit(float x, float y) { float a[3] = { -5, 0, 4.9f }, b[3] = { -9, 0, 8.9f }; for(int i = 0; i < 3; i++) for(int j = 0; j < 3; j++) if(solid(at(x + a[i], y + b[j]))) return 1; return 0; }
static int step1(CB* e, int axis, float d) { int s = sgnf(d); float left = fabsf(d); while(left > 0) { float m = (left < 1 ? left : 1) * s; if(hit(e->x + (axis == 0 ? m : 0), e->y + (axis == 1 ? m : 0))) return 0; if(axis == 0) e->x += m; else e->y += m; left -= 1; } return 1; }
static float dist(CB* a, CB* b) { return hypotf(a->x - b->x, a->y - b->y); }
static int los(CB* a, CB* b) { int n = (int)ceilf(dist(a, b) / 6); for(int i = 1; i < n; i++) if(solid(at(a->x + (b->x - a->x) * i / n, a->y + (b->y - a->y) * i / n))) return 0; return 1; }
static int sees(CB* f, CB* o) { float dx = o->x - f->x; return fabsf(dx) < 120 && fabsf(o->y - f->y) < 40 && (dx * f->face > 0 || fabsf(dx) < 18) && los(f, o); }
static CB* body(void) { return host >= 0 ? &foes[host] : &me; }
static void burst(float x, float y, u32 c, int n) { for(int i = 0; i < n; i++) { float a = i / (float)n * 6.28f; CPart* p = npart < 300 ? &parts[npart++] : &parts[rand() % 300]; p->x = x; p->y = y; p->vx = cosf(a) * (.5f + i % 3 * .6f); p->vy = sinf(a) * (.5f + i % 3 * .6f); p->c = c; p->t = 22 + i % 3 * 8; } }
static void addpart(float x, float y, float vx, float vy, u32 c, int tt) { CPart* p = npart < 300 ? &parts[npart++] : &parts[rand() % 300]; p->x = x; p->y = y; p->vx = vx; p->vy = vy; p->c = c; p->t = tt; }
static void mk_body(CB* b, float x, float y) { memset(b, 0, sizeof *b); b->x = x; b->y = y; b->face = 1; b->dj = b->air = 1; b->used = 1; }

static void load(int i) {
    L = i; CLevel* v = &LV[i]; MWc = v->w; free(map); map = malloc(MWc * ROWS); memcpy(map, v->rows, MWc * ROWS);
    memset(foes, 0, sizeof foes); memset(shots, 0, sizeof shots); npart = 0; memset(slashes, 0, sizeof slashes); memset(ghosts, 0, sizeof ghosts); norb = 0; shard = 0; veil = cool = 0; host = -1; exposed = 0;
    int nf = 0;
    for(int y = 0; y < ROWS; y++) for(int x = 0; x < MWc; x++) { char c = map[y * MWc + x];
        if((c == 'a' || c == 'b' || c == 'c' || c == 'k') && nf < 16) { CB* f = &foes[nf++]; mk_body(f, x * CT + 8, y * CT + 7); f->kind = c; f->hp = c == 'a' ? 4 : c == 'b' ? 3 : c == 'c' ? 8 : 30; f->max = f->hp; f->spd = c == 'a' ? .7f : c == 'b' ? .6f : c == 'c' ? .5f : .9f; f->face = -1; f->home = f->x; f->cd = 60; map[y * MWc + x] = '.'; }
        if(c == 'o' && norb < 16) { orbs[norb][0] = x * CT + 8; orbs[norb][1] = y * CT + 8; norb++; map[y * MWc + x] = '.'; } }
    mk_body(&me, 40, 13 * CT - 9); me.hp = 5; me.max = 5; me.mana = 100; me.safex = 40; me.safey = 13 * CT - 9; camx = 0; camy = 64;
}
static void talk(CLine* l, int n, void (*after)(void)) { script = l; nscript = n; then = after; line = 0; typed = 0; state = CS_STORY; }
static void to_play(void) { state = CS_PLAY; fade = 40; }
static void level(int i) { load(i); SV.classic_saved = i; save_write(); fade = 40; talk(LV[i].story, LV[i].ns, to_play); }
static void ended(void) { state = CS_END; SV.classic_saved = 0; save_write(); }
static void after_done(void) { state = CS_PLAY; }

static void hurt(CB* o, int n, float from) {
    if(o == &me) { if(me.inv || me.dash > 6 || gmods[0]) return; me.hp -= n; me.inv = 60; me.vx = sgnf(me.x - from) * 3; me.vy = -3; me.lock = 10; shake = 14; stopT = 5; burst(me.x, me.y, 0xFFE0455A, 10); beep(110, .2f, 2); if(me.hp <= 0) { load(L); say("YOU FELL. TRY AGAIN"); } return; }
    int oi = (int)(o - foes);
    o->hp -= n; o->flash = 10; shake = 6; stopT = 3; burst(o->x, o->y, 0xFFFFFFFF, 8); beep(180, .1f, 0);
    if(oi != host && o->kind != 'k') { o->alert = 180; o->face = sgnf(from - o->x) ? sgnf(from - o->x) : o->face; }
    if(o->hp <= 0) { o->used = 0; burst(o->x, o->y, 0xFFC9A0FF, 24);
        if(oi == host) { host = -1; exposed = 0; cool = CCOOL; me.x = o->x; me.y = o->y; me.vx = 0; me.vy = -3; me.inv = 60; say("YOUR HOST FELL"); }
        if(o->kind == 'k') { shake = 40; talk(ENDL, NEND, ended); } }
}
static void swing(CB* b, int down) {
    int isme = b == &me, bi = (int)(b - foes);
    b->atk = 18; b->atkDown = down; int dmg = isme ? 2 : b->kind == 'c' ? 4 : 2; float hx = b->x + (down ? 0 : b->face * 17), hy = b->y + (down ? 18 : 0);
    for(int i = 0; i < 16; i++) if(slashes[i].t <= 0) { slashes[i].x = hx; slashes[i].y = hy; slashes[i].face = b->face; slashes[i].down = down; slashes[i].t = 10; break; }
    beep(down ? 420 : 330, .05f, 0);
    int bounce = 0;
    if(!(!isme && bi == host && b->kind == 'b')) for(int i = 0; i < 16; i++) { CB* f = &foes[i]; if(!f->used || f == b) continue; if(fabsf(f->x - hx) < 18 && fabsf(f->y - hy) < 17) { hurt(f, dmg, b->x); bounce = 1; } }
    if(!isme && bi == host && b->kind == 'b') for(int i = 0; i < 32; i++) if(!shots[i].life) { CShot* s = &shots[i]; memset(s, 0, sizeof *s); s->x = b->x; s->y = b->y; s->vx = b->face * 5; s->from = bi; s->life = 60; s->dmg = 2; s->c = 0xFFF4E2B0; break; }
    if(down && isme) { for(int i = 0; i < norb; i++) if(fabsf(orbs[i][0] - hx) < 13 && fabsf(orbs[i][1] - hy) < 16) { bounce = 1; burst(orbs[i][0], orbs[i][1], 0xFF7FF6FF, 10); beep(880, .1f, 0); }
        if(at(hx, hy) == '^') bounce = 1; if(bounce) { b->vy = -5.6f; b->dj = 1; b->air = 1; b->dash = 0; } }
    if(!isme && bi == host && b->kind == 'c') for(int d = 10; d <= 20; d += 10) for(int dy = -6; dy <= 6; dy += 12) { int gx = (int)floorf((b->x + b->face * d) / CT), gy = (int)floorf((b->y + dy) / CT);
        if(tile(gx, gy) == 'x') { map[gy * MWc + gx] = '.'; burst(gx * CT + 8, gy * CT + 8, 0xFFFFD24A, 20); shake = 20; beep(70, .3f, 2); } }
    if(!isme && bi == host) { int seen = 0; for(int i = 0; i < 16; i++) if(foes[i].used && i != bi && !foes[i].stun && sees(&foes[i], b)) seen = 1; if(seen) { if(!exposed) say("THEY SAW YOU!"); exposed = 1; } }
}
typedef struct { int l, r, u, d, jump, jumpP, dash, dashP, atkP, boltP, veilP, possP; } CK;
static void control(CB* b, CK* k) {
    int full = b == &me, dir = (k->r ? 1 : 0) - (k->l ? 1 : 0); float boost = full && veil ? 1.5f : 1;
    if(b->lock) b->lock--; else { if(dir) b->face = dir; float want = dir * (full ? (b->sprint ? 3.4f : 2.2f) : 1.6f) * boost; b->vx += (want - b->vx) * (b->on ? .45f : .25f); }
    if(full && k->dashP && !b->dcd && b->air) { if(b->wall) b->face = -b->wall; b->dash = 11; b->dcd = 24; if(!b->on) b->air = 0; burst(b->x, b->y, 0xFF7FF6FF, 8); beep(520, .08f, 2); }
    b->sprint = full && k->dash && dir != 0 && (b->sprint || b->dash > 0 || b->on);
    if(k->jumpP) b->buf = 8; else if(b->buf) b->buf--;
    b->coy = b->on ? 7 : (b->coy > 0 ? b->coy - 1 : 0);
    if(b->buf) { if(b->coy) { b->vy = full ? -5.2f : -4.6f; b->coy = b->buf = 0; b->dash = 0; beep(300, .05f, 0); }
        else if(full && b->wall) { b->vy = -5.1f; b->face = -b->wall; b->vx = b->face * 3.2f; b->lock = 9; b->buf = 0; b->dj = b->air = 1; b->dash = 0; burst(b->x + b->wall * 6, b->y, 0xFFAAAAAA, 7); beep(360, .06f, 0); }
        else if(full && b->dj) { b->vy = -4.8f; b->dj = 0; b->buf = 0; b->dash = 0; burst(b->x, b->y + 8, 0xFFC9A0FF, 12); beep(460, .08f, 1); } }
    if(!k->jump && b->vy < -2) b->vy = -2;
    if(b->dash) { b->dash--; b->vx = b->face * 6 * boost; b->vy = 0; if(t % 2 == 0) for(int i = 0; i < 24; i++) if(ghosts[i].t <= 0) { ghosts[i].x = b->x; ghosts[i].y = b->y; ghosts[i].face = b->face; ghosts[i].t = 14; break; } }
    else b->vy = fminf(b->vy + .28f, 5.5f);
    b->wall = 0;
    if(full && !b->on && dir && hit(b->x + dir * 1.5f, b->y)) { b->wall = dir; if(b->vy > 1) { b->vy = 1; if(t % 5 == 0) addpart(b->x + dir * 5, b->y + 8, 0, .3f, 0xFFAAAAAA, 16); } b->dj = b->air = 1;
        if(!solid(at(b->x + dir * 8, b->y - 9)) && solid(at(b->x + dir * 8, b->y + 2)) && b->vy >= 0) { b->vy = -4; b->wall = 0; } }
    if(full && k->jump && !b->dj && b->vy > 1.2f && !b->wall) { b->vy = 1.2f; if(t % 4 == 0) addpart(b->x - b->face * 6, b->y, -b->face * .3f, .2f, 0xFFC9A0FF, 18); }
    if(!step1(b, 0, b->vx)) { b->vx = 0; b->dash = 0; }
    b->on = 0; if(!step1(b, 1, b->vy)) { if(b->vy > 0) { b->on = 1; b->dj = b->air = 1; } b->vy = 0; }
    if(!b->on && b->vy >= 0 && hit(b->x, b->y + 1)) { b->on = 1; b->vy = 0; b->dj = b->air = 1; }
    if(fabsf(b->vx) > .3f && b->on) b->walk = 8; else if(b->walk) b->walk--;
}
static void respawn(void) { me.x = me.safex; me.y = me.safey; me.vx = me.vy = 0; me.dash = 0; me.inv = 60; }
static void update(CK* k) {
    t++; if(msgT) msgT--; if(stopT) { stopT--; return; } if(me.inv) me.inv--; if(me.dcd) me.dcd--; me.mana = fminf(100, me.mana + .25f); if(gmods[1]) me.mana = 100;
    if(veil && !--veil) { cool = CCOOL; say("THE VEIL FADES"); } else if(cool) cool--;
    if(k->veilP && host < 0) { if(veil) { veil = 0; cool = CCOOL; beep(250, .08f, 0); } else if(!cool) { veil = CVEIL; burst(me.x, me.y, 0xFF8B4FE0, 20); beep(900, .2f, 3); } else say("VEIL RECHARGING"); }
    if(k->possP) {
        if(host >= 0) { CB* h = &foes[host]; host = -1; exposed = 0; h->stun = 240; h->alert = 0; h->vx = 0; me.x = h->x; me.y = h->y; me.vx = 0; me.vy = -2; me.inv = 60; cool = CCOOL; beep(300, .15f, 3); }
        else if(veil) { int best = -1; float bd = 28; for(int i = 0; i < 16; i++) if(foes[i].used && foes[i].kind != 'k') { float d = dist(&foes[i], &me); if(d < bd) { bd = d; best = i; } }
            if(best >= 0) { CB* f = &foes[best]; burst(me.x, me.y, 0xFF7FF6FF, 12); burst(f->x, f->y, 0xFFC9A0FF, 20); host = best; f->stun = 0; f->alert = 0; f->atk = 0; f->lock = 0; f->vx = 0; veil = 0; exposed = 0;
                say(f->kind == 'a' ? "YOU WEAR THE SWORDSMAN" : f->kind == 'b' ? "YOU WEAR THE ARCHER" : "YOU WEAR THE BRUTE"); beep(500, .25f, 1); } else say("GET CLOSER"); }
        else say("VEIL FIRST (TRIANGLE)"); }
    CB* b = body(); if(b->atk) b->atk--;
    control(b, k);
    if(k->atkP && !b->atk) { if(veil) { veil = 0; cool = CCOOL; } swing(b, k->d && !b->on); }
    if(k->boltP && b == &me) { if(me.mana >= 34) { me.mana -= 34; if(veil) { veil = 0; cool = CCOOL; }
            for(int i = 0; i < 32; i++) if(!shots[i].life) { CShot* s = &shots[i]; memset(s, 0, sizeof *s); s->x = me.x + me.face * 10; s->y = me.y - 2; s->vx = me.face * 7; s->from = -2; s->life = 50; s->dmg = 3; s->c = 0xFF7FF6FF; s->pierce = 1; break; }
            shake = 5; beep(1100, .15f, 2); } else say("NOT ENOUGH MANA"); }
    CB* bb = body();
    if(bb->y > ROWS * CT + 20) { if(host >= 0) hurt(&foes[host], 99, foes[host].x); else { me.inv = 0; me.dash = 0; hurt(&me, 1, me.x); respawn(); } }
    if(at(bb->x, bb->y + 7) == '^' && !(bb->atk > 8 && bb->atkDown)) { if(host >= 0) hurt(&foes[host], 99, foes[host].x); else { me.inv = 0; me.dash = 0; hurt(&me, 1, me.x); if(me.hp > 0) respawn(); } }
    if(host < 0 && me.on && solid(at(me.x - 12, me.y + 14)) && solid(at(me.x, me.y + 14)) && solid(at(me.x + 12, me.y + 14))) { me.safex = me.x; me.safey = me.y; }
    for(int i = 0; i < 16; i++) { CB* f = &foes[i]; if(!f->used || i == host) continue; if(f->flash) f->flash--; if(f->cd) f->cd--;
        f->vy = fminf(f->vy + .28f, 5); if(!step1(f, 1, f->vy)) { f->vy = 0; f->on = 1; }
        if(f->y > ROWS * CT) { f->used = 0; continue; }
        if(f->stun) { f->stun--; continue; }
        CB* target = host >= 0 ? (exposed ? &foes[host] : NULL) : (veil ? NULL : &me);
        if(f->kind == 'k') { if(!target) continue; f->face = sgnf(target->x - f->x) ? sgnf(target->x - f->x) : 1; if(dist(f, target) > 260) continue;
            int rage = f->hp < 15; if(!f->cd) { f->cd = rage ? 55 : 85;
                for(int s = -1; s <= 1; s++) { if(!rage && s) continue; float a = atan2f(target->y - f->y, target->x - f->x) + s * .3f;
                    for(int q = 0; q < 32; q++) if(!shots[q].life) { CShot* sh = &shots[q]; memset(sh, 0, sizeof *sh); sh->x = f->x; sh->y = f->y - 4; sh->vx = cosf(a) * 2.6f; sh->vy = sinf(a) * 2.6f; sh->from = i; sh->life = 110; sh->dmg = 1; sh->c = 0xFFFF6060; break; } }
                beep(200, .2f, 2); }
            if(fabsf(target->x - f->x) > 40 && step1(f, 0, f->face * f->spd * (rage ? 1.3f : .6f))) f->walk = 8; if(rage && f->on && t % 150 == 0) { f->vy = -5.5f; f->on = 0; }
            if(fabsf(f->x - target->x) < 12 && fabsf(f->y - target->y) < 16) hurt(target, 1, f->x); continue; }
        if(target && sees(f, target)) { if(!f->alert) beep(700, .06f, 0); f->alert = 150; if(host >= 0) exposed = 1; }
        if(!target) f->alert = 0;
        #define AHEAD(d) (solid(at(f->x + (d) * 9, f->y + 14)) && !solid(at(f->x + (d) * 9, f->y)))
        if(f->alert && target) { f->alert--; float dx = target->x - f->x; f->face = sgnf(dx) ? sgnf(dx) : f->face; float range = f->kind == 'b' ? 110 : f->kind == 'c' ? 22 : 19;
            if(fabsf(dx) < range && fabsf(target->y - f->y) < 20 && los(f, target)) { if(!f->cd) { f->cd = f->kind == 'b' ? 80 : 60; f->atk = 18;
                    if(f->kind == 'b') { for(int q = 0; q < 32; q++) if(!shots[q].life) { CShot* sh = &shots[q]; memset(sh, 0, sizeof *sh); sh->x = f->x; sh->y = f->y - 2; sh->vx = f->face * 3; sh->from = i; sh->life = 70; sh->dmg = 1; sh->c = 0xFFF4E2B0; break; } }
                    else { for(int q = 0; q < 16; q++) if(slashes[q].t <= 0) { slashes[q].x = f->x + f->face * 15; slashes[q].y = f->y; slashes[q].face = f->face; slashes[q].down = 0; slashes[q].t = 10; break; } hurt(target, f->kind == 'c' ? 2 : 1, f->x); } } }
            else if(AHEAD(f->face)) { step1(f, 0, f->face * f->spd * 1.6f); f->walk = 8; } }
        else { if(AHEAD(f->face) && fabsf(f->x + f->face * 9 - f->home) < 56) { step1(f, 0, f->face * f->spd * .6f); f->walk = 8; } else if(t % 50 == 0) f->face = -f->face; }
        #undef AHEAD
        if(f->walk) f->walk--; if(f->atk) f->atk--; }
    for(int i = 0; i < 32; i++) { CShot* a = &shots[i]; if(!a->life) continue; a->x += a->vx; a->y += a->vy; if(--a->life < 0 || solid(at(a->x, a->y))) { a->life = 0; continue; } if(t % 2 == 0) addpart(a->x, a->y, 0, 0, a->c, 10);
        CB* o = body(); int obi = host;
        int mine = (a->from == -2 && o == &me) || (a->from >= 0 && a->from == obi);
        if(mine) { for(int q = 0; q < 16; q++) { CB* f = &foes[q]; if(!f->used || f == o) continue; if(fabsf(f->x - a->x) < 9 && fabsf(f->y - a->y) < 13) { if(a->pierce) { if(!(a->hit & (1u << q))) { a->hit |= 1u << q; hurt(f, a->dmg, a->x - a->vx * 4); } } else { hurt(f, a->dmg, a->x - a->vx * 4); a->life = 0; break; } } } continue; }
        if(!(o == &me && veil) && fabsf(o->x - a->x) < 6 && fabsf(o->y - a->y) < 10) { hurt(o, a->dmg, a->x - a->vx * 4); a->life = 0; } }
    CB* p = body(); char c = at(p->x, p->y);
    if(c == '*') { map[(int)floorf(p->y / CT) * MWc + (int)floorf(p->x / CT)] = '.'; shard = 1; me.hp = 5; burst(p->x, p->y, 0xFF5EE7E7, 30); say("SHARD TAKEN. FIND THE GATE"); beep(1200, .3f, 1); talk(LV[L].after, LV[L].na, after_done); }
    if(c == '>') { if(!shard) { if(!msgT) say("THE GATE WANTS THE SHARD"); } else level(L + 1); }
    camx += (fmaxf(0, fminf(p->x - VWC / 2 + p->face * 30, MWc * CT - VWC)) - camx) * .1f; camy += (fmaxf(0, fminf(p->y - 110, ROWS * CT - 192)) - camy) * .12f;
}
static void music(void) {
    int want = state == CS_TITLE || state == CS_HELP ? 0 : state == CS_END ? 5 : state == CS_STORY ? 1 : L == 3 ? 4 : 2;
    if(state == CS_STORY) for(int i = 0; i < nscript; i++) if(!strcmp(script[i].who, "king")) want = 4;
    if(state == CS_PLAY && L != 3) for(int i = 0; i < 16; i++) if(foes[i].used && foes[i].alert && i != host) want = 3;
    if(want != song) { song = want; step = clockv = 0; }
    if(state == CS_PAUSE || state == CS_MODS || SV.music_vol == 0) return;
    if(clockv-- <= 0) { int sp = SSP[song]; signed char a = SL[song][step % SLn[song]], b = SB[song][step % SBn[song]]; float d = sp / 60.f, mv = SV.music_vol / 10.f;
        if(a != NUL) snd_beep(220 * powf(2, a / 12.f), d * 1.8f, 0, .022f * mv); if(b != NUL) snd_beep(220 * powf(2, (b - 12) / 12.f), d * 1.5f, 1, .07f * mv);
        if((song == 3 || song == 4) && step % 2 == 0) snd_beep(step % 4 ? 900 : 70, .04f, step % 4 ? 0 : 3, (step % 4 ? .008f : .08f) * mv);
        step++; clockv = sp - 1; }
}

/* ---------------- drawing (in the original's 320x192 units, scaled) ---------------- */
static float ox, oy;
static void R(float x, float y, float w, float h, u32 c) { gfx_rect((x - ox) * K, (y - oy) * K, w * K, h * K, c, 0); }
static void Rs(float x, float y, float w, float h, u32 c) { gfx_rect(x * K, y * K, w * K, h * K, c, 0); }
static void G(float x, float y, float r, u32 c, float a) { glow((x - ox) * K, (y - oy) * K, r * K, c, a); }
static void T(const char* s, float x, float y, u32 c, int al, float sz) { text_sh(F_PIX9, s, x * K, y * K, sz, c, al); }
static void actor(CB* f, const char* spr, float a, int isHero) {
    int fr = f->walk ? (t >> (2 + (f->sprint ? 0 : 1))) % 4 : (!f->on && isHero) ? 2 : isHero ? ((t >> 5) & 1) : 0;
    float size = !strcmp(spr, "brute") ? 34 : !strcmp(spr, "king") ? 40 : 28;
    char nm[16]; snprintf(nm, 16, "c_%s", spr); const Frame* F = spr_find(nm, "f", fr); if(!F) return;
    float k = size / 40.f; float sx = f->dash ? 1.25f : 1, sy = f->dash ? .85f : (!f->on && fabsf(f->vy) > 3 ? 1.14f : 1);
    float X = (f->x - ox) * K, Yb = (f->y + 9 - oy) * K; float s = k * K;
    float dx = f->face >= 0 ? X + (-20 + F->ox) * s * sx : X - (-20 + F->ox + F->w) * s * sx;
    float dy = Yb + (-size * .96f / k + F->oy) * s * sy;
    extern void spr_raw(const Frame* f, float dx, float dy, float dw, float dh, u32 col, int fl);
    spr_raw(F, dx, dy, F->w * s * sx, F->h * s * sy, alpha(0xFFFFFFFF, a), (f->face < 0 ? D_FLIPX : 0) | (f->flash % 2 == 1 ? D_FLASH : 0));
}
static void dialog(float y) {
    CLine* l = &script[line]; const char* name = ""; u32 col = 0xFF8B93A7; const char* spr = NULL;
    if(!strcmp(l->who, "hero")) { name = "VAEL"; col = 0xFF7FF6FF; spr = "hero"; } else if(!strcmp(l->who, "raven")) { name = "SABLE"; col = 0xFFB9B9FF; spr = "raven"; }
    else if(!strcmp(l->who, "king")) { name = "REGENT CORVIN"; col = 0xFFFF6060; spr = "king"; } else if(!strcmp(l->who, "sword")) { name = "GUARD"; col = 0xFFFF9AA8; spr = "sword"; }
    Rs(10, y, 300, 74, 0xFFFFFFFF); Rs(11, y + 1, 298, 72, 0xFF000000);
    float x = spr ? 68 : 22;
    if(spr) { char nm[16]; snprintf(nm, 16, "c_%s", spr); const Frame* F = spr_find(nm, "f", !strcmp(spr, "raven") ? (t >> 3) % 4 : 0); extern void spr_raw(const Frame*, float, float, float, float, u32, int);
        if(F) spr_raw(F, (18 + F->ox * 42 / 40.f) * K, (y + 14 + F->oy * 42 / 40.f) * K, F->w * 42 / 40.f * K, F->h * 42 / 40.f * K, 0xFFFFFFFF, 0); }
    if(name[0]) T(name, x, y + 14, col, -1, 9);
    char buf[400]; snprintf(buf, sizeof buf, "%.*s", (int)typed, l->text);
    char lines[5][160]; int nl = text_wrap(F_PIX9, buf, 9, (300 - x - 6) * K, lines, 5);
    for(int i = 0; i < nl; i++) text_sh(F_PIX9, lines[i], x * K, (y + (name[0] ? 28 : 20) + i * 11) * K, 9, 0xFFFFFFFF, -1);
}
static void tiles(void) {
    u32 wall = LV[L].col[0], top = LV[L].col[1]; int x0 = (int)floorf(camx / CT), x1 = (int)floorf((camx + VWC) / CT) + 1;
    for(int x = (x0 - 2 > 2 ? x0 - 2 : 2); x <= (x1 + 2 < MWc - 1 ? x1 + 2 : MWc - 1); x++) if(x % 9 == 4) for(int y = 12; y > 2; y--) if(!solid(tile(x, y)) && !solid(tile(x, y - 1)) && solid(tile(x, y + 1)) && tile(x, y) != '>') {
        float X = x * CT, Y = (y - 2) * CT, f = sinf(t / 4.f + X) * 1.2f; R(X + 7, Y + 6, 2, 8, 0xFF5A3820); R(X + 5, Y + 6, 6, 2, 0xFFC9A23A); G(X + 8, Y + 2, 34 + f * 2, 0xFFFF9A3C, .8f);
        R(X + 5, Y - 2 - f * .5f, 6, 8, 0xFFFF5A1F); R(X + 6, Y - 1 - f, 4, 6, 0xFFFF9A3C); R(X + 7, Y + 2 - f, 2, 3, 0xFFFFF0A0); break; }
    for(int y = 0; y < ROWS; y++) for(int x = x0; x <= x1; x++) { char c = tile(x, y); if(x < 0 || x >= MWc) continue; float X = x * CT, Y = y * CT;
        if(solid(c)) { gfx_img(T_STONES, 144 + ((x * 7 + y * 13) % 4) * 16, L * 16, 16, 16, (X - ox) * K, (Y - oy) * K, 16 * K, 16 * K, 0xFFFFFFFF, 0);
            if(!solid(tile(x, y - 1))) { R(X, Y, 16, 4, mixc(top, wall, .3f)); R(X, Y, 16, 1.5f, mixc(top, 0xFFFFFFFF, .45f)); R(X, Y + 4, 16, 1, 0x99000000);
                for(int i = 0; i < 5; i++) { float h = .5f + rnd(x * 9 + i) * 1.5f; R(X + i * 3.2f + 1, Y - h + 1, 1, h, i % 2 ? top : mixc(top, 0xFFFFFFFF, .3f)); }
                for(int i = 0; i < 3; i++) R(X + 2 + i * 5, Y + 4, 1.5f, 1 + rnd(x + i * 7) * 4, mixc(top, wall, .5f)); }
            if(!solid(tile(x, y + 1)) && y < ROWS - 1) { R(X, Y + 15, 16, 1, 0xFF05030C); R(X, Y + 16, 16, 3, 0x66000000); R(X, Y + 19, 16, 3, 0x33000000); }
            if(!solid(tile(x - 1, y))) R(X, Y, 1, 16, mixc(top, 0xFFFFFFFF, .25f)); if(!solid(tile(x + 1, y))) { R(X + 14, Y, 2, 16, 0x77000000); R(X + 16, Y + 2, 3, 14, 0x33000000); }
            if(c == 'x') { G(X + 8, Y + 8, 16, 0xFFFFB347, .6f); static const float cr[10][2] = { { 7, 1 }, { 8, 3 }, { 7, 5 }, { 6, 7 }, { 7, 9 }, { 8, 11 }, { 9, 13 }, { 5, 8 }, { 4, 9 }, { 10, 12 } }; for(int i = 0; i < 10; i++) { R(X + cr[i][0], Y + cr[i][1], 1.5f, 2, 0xFFFFD24A); R(X + cr[i][0] + .5f, Y + cr[i][1], .5f, 2, 0xFFFFF6C0); } } }
        if(c == '^') { R(X, Y + 14, 16, 2, 0xFF2A2438); for(int i = 0; i < 4; i++) { float h = 9 + (i % 2) * 3; R(X + i * 4 + .5f, Y + 16 - h * .45f, 1.5f, h * .45f, 0xFFEEF0FF); R(X + i * 4 + 1.5f, Y + 16 - h, 1, h, 0xFFEEF0FF); R(X + i * 4 + 2.5f, Y + 16 - h * .5f, 1.2f, h * .5f, 0xFF6A6F94); } }
        if(c == '*') { float o = sinf(t / 12.f) * 2; G(X + 8, Y + 8 + o, 30, 0xFF5EE7E7, .9f); for(int k = 0; k < 6; k++) { float a = t / 40.f + k * 1.047f; R(X + 8 + cosf(a) * 11, Y + 8 + o + sinf(a) * 11, 1, 1, 0xFFD9FFFF); }
            for(int i = 0; i < 22; i++) { float w = i < 9 ? i * .8f : (22 - i) * .55f; R(X + 8 - w / 2, Y + 2 + i * .55f + o, w / 2, .6f, 0xFFB8FFFF); R(X + 8, Y + 2 + i * .55f + o, w / 2, .6f, 0xFF2F9FB8); } }
        if(c == '>') { if(shard) G(X + 8, Y, 46, 0xFFFFD24A, .9f); R(X - 4, Y - 19, 24, 35, 0xFF05030C); R(X - 3, Y - 18, 22, 34, mixc(wall, 0xFFFFFFFF, .15f)); R(X - 1, Y - 16, 18, 32, 0xFF05030C);
            for(int i = 0; i < 8; i++) R(X + 1 + i * .5f, Y - 14 + i * .5f, 14 - i, 29 - i * .5f, shard ? mixc(0xFF8A5A10, 0xFFFFF6C0, i / 7.f) : mixc(0xFF111018, 0xFF2A2838, i / 7.f)); } }
    for(int i = 0; i < norb; i++) { float x = orbs[i][0], y = orbs[i][1] + sinf(t / 20.f + orbs[i][0]) * 1.5f; G(x, y, 24, 0xFF7FF6FF, .85f); R(x - .5f, y - 14, 1, 9, 0xFF666677); R(x - 3, y - 4, 6, 8, 0xFF3FBFD8); R(x - 3, y - 4, 3, 8, 0xFF9FF6FF); R(x - 4, y - 5.5f, 8, 2, 0xFFC9A23A); R(x - 3, y + 4, 6, 1.5f, 0xFF8A6A20); R(x - 1, y - 2, 2, 3, 0xFFFFFFFF); }
}
static void backdrop(void) {
    char n[16]; snprintf(n, 16, "cbg_%d_0", L); Tex* sky = dat_tex(n); if(sky) gfx_img(sky, 0, 0, 480, 256, 0, 0, SW, SH, 0xFFFFFFFF, 0);
    for(int j = 1; j <= 2; j++) { snprintf(n, 16, "cbg_%d_%d", L, j); Tex* I = dat_tex(n); if(!I) continue; float sp = j == 1 ? .18f : .4f, dy = j == 1 ? 0 : 10;
        float off = fmodf(camx * sp, 320), y = dy - (camy - 32) * sp * .3f; gfx_img(I, 0, 0, 480, 256, -off * K, y * K, 320 * K, 192 * K, 0xFFFFFFFF, 0); gfx_img(I, 0, 0, 480, 256, (320 - off) * K, y * K, 320 * K, 192 * K, 0xFFFFFFFF, 0); }
    u32 top = LV[L].col[1]; for(int i = 0; i < 34; i++) Rs(fmodf(i * 83 - camx * .3f + 3200, VWC), 192 - fmodf(i * 47 + t * .18f * (1 + i % 3), 192), 1, 1, alpha(top, i % 3 ? .5f : .8f));
}
static void title_bg(void) { Tex* c = dat_tex("ccover"); if(c) gfx_img(c, 0, 0, 480, 256, 0, 0, SW, SH, 0xFFFFFFFF, 0);
    for(int i = 0; i < 60; i++) { float y = 192 - fmodf(i * 47 + t * (.15f + i % 4 * .08f), 200), x = fmodf(i * 83 + sinf(t / 50.f + i) * 9 + 320, 320); Rs(x, y, i % 9 ? .5f : 1.25f, i % 9 ? .5f : 1.25f, i % 3 ? 0xFFFF8A70 : 0xFFFFF1E0); }
    text_sh(F_SER22, "H O L L O W V E I L", 104 * K, 46 * K, 26, 0xFFFFF7EA, 0); text_sh(F_SER14, "T H E   A R C H M A G E ' S   D E B T", 104 * K, 68 * K, 11, 0xFFE9B9A8, 0); }
static const char* MENU[5]; static int nmenu;
static void build_menu(void) { static char cont[32]; nmenu = 0; if(SV.classic_saved) { snprintf(cont, 32, "CONTINUE - CHAPTER %d", SV.classic_saved + 1); MENU[nmenu++] = cont; } MENU[nmenu++] = "NEW GAME"; MENU[nmenu++] = "HOW TO PLAY"; MENU[nmenu++] = "BACK TO VERSIONS"; }
static void list(const char** items, int n, float y, float x) { for(int i = 0; i < n; i++) { int on = i == menuSel % n; text_sh(F_SER14, items[i], x * K, (y + i * 12) * K, on ? 15 : 13, on ? 0xFFFFFFFF : 0xFFC9B9B0, 0);
    if(on) { float w = text_w(F_SER14, items[i], 15) / 2 + 10; gfx_rect(x * K - w - 8, (y + i * 12 - 3.5f) * K - 1, 7, 2, 0xFFFF4560, 0); gfx_rect(x * K + w + 1, (y + i * 12 - 3.5f) * K - 1, 7, 2, 0xFFFF4560, 0); } } }

void cl_enter(void) { load_data(); state = CS_TITLE; menuSel = 0; song = -1; snd_music(""); load(SV.classic_saved < NLV ? SV.classic_saved : 0); }
static float pax, pay;
void cl_tick(void) {
    music(); t++;
    CK k; memset(&k, 0, sizeof k);
    k.l = HELD(B_LEFT) != 0; k.r = HELD(B_RIGHT) != 0; k.u = HELD(B_UP) != 0; k.d = HELD(B_DOWN) != 0; k.jump = HELD(B_X) != 0; k.jumpP = PRESSED(B_X);
    int nub = fabsf(IN.ax) > .7f; k.dashP = nub && fabsf(pax) <= .7f; if(k.dashP && host < 0) me.face = IN.ax > 0 ? 1 : -1; if(nub) { if(IN.ax > 0) k.r = 1; else k.l = 1; }
    k.dash = nub || HELD(B_R); if(PRESSED(B_R)) k.dashP = 1;   /* R dashes, hold it to sprint */
    k.boltP = IN.ay < -.7f && pay >= -.7f; pax = IN.ax; pay = IN.ay;
    k.atkP = PRESSED(B_SQ); k.veilP = PRESSED(B_TRI); k.possP = PRESSED(B_O);
    if(state == CS_PLAY) { if(PRESSED(B_START)) { state = CS_PAUSE; menuSel = 0; } else if(PRESSED(B_SELECT)) { state = CS_MODS; menuSel = 0; } else update(&k); return; }
    if(state == CS_MODS) { if(PRESSED(B_UP)) menuSel = (menuSel + 3) % 4; if(PRESSED(B_DOWN)) menuSel = (menuSel + 1) % 4; if(PRESSED(B_SELECT) || PRESSED(B_O)) { state = CS_PLAY; return; }
        if(PRESSED(B_X)) { beep(880, .08f, 0); if(menuSel < 2) gmods[menuSel] = !gmods[menuSel]; else if(menuSel == 2) { me.hp = 5; me.mana = 100; } else { state = CS_PLAY; if(L + 1 < NLV) level(L + 1); } } return; }
    if(state == CS_TITLE || state == CS_PAUSE) { const char* P[4] = { "RESUME", "RESTART CHAPTER", "MAIN MENU", "BACK TO VERSIONS" }; build_menu(); int n = state == CS_TITLE ? nmenu : 4;
        if(PRESSED(B_UP)) { menuSel = (menuSel + n - 1) % n; beep(440, .08f, 0); } if(PRESSED(B_DOWN)) { menuSel = (menuSel + 1) % n; beep(440, .08f, 0); }
        if(state == CS_PAUSE && (PRESSED(B_START) || PRESSED(B_O))) { state = CS_PLAY; return; }
        if(state == CS_TITLE && PRESSED(B_O)) { go_select(); return; }
        if(!PRESSED(B_X)) return; beep(880, .08f, 0); const char* m = state == CS_TITLE ? MENU[menuSel % n] : P[menuSel % n];
        if(!strncmp(m, "CONTINUE", 8)) level(SV.classic_saved); else if(!strcmp(m, "NEW GAME")) level(0); else if(!strcmp(m, "HOW TO PLAY")) state = CS_HELP;
        else if(!strcmp(m, "RESUME")) state = CS_PLAY; else if(!strcmp(m, "RESTART CHAPTER")) { load(L); state = CS_PLAY; } else if(!strcmp(m, "MAIN MENU")) { state = CS_TITLE; menuSel = 0; } else go_select();
        return; }
    if(!PRESSED(B_X) && !PRESSED(B_O)) return;
    if(state == CS_HELP) { state = CS_TITLE; return; } if(state == CS_END) { state = CS_TITLE; menuSel = 0; return; }
    if(state == CS_STORY) { if(typed < strlen(script[line].text)) { typed = 999; return; } if(++line >= nscript) { line = 0; if(then) then(); } else typed = 0; }
}
void cl_draw(void) {
    ox = 0; oy = 0;
    if(state == CS_TITLE) { title_bg(); build_menu(); list(MENU, nmenu, 100, 104); text_sh(F_PIX9, "UP / DOWN  ·  ✕", 104 * K, 184 * K, 9, 0xFFA9939A, 0); return; }
    if(state == CS_HELP) { title_bg(); Rs(14, 70, 292, 118, 0xEE000000);
        static const char* H[] = { "D-PAD MOVE     ✕ JUMP (AGAIN: DOUBLE, HOLD: GLIDE)", "R: DASH (HOLD TO SPRINT)  ·  OR FLICK THE CIRCLE PAD", "WALLS: SLIDE + KICK OFF     □ STRIKE     DOWN+□ IN AIR: BOUNCE", "CIRCLE PAD UP: ARCANE BOLT", "△ VEIL (30 SEC, 3 SEC COOLDOWN)     ○ POSSESS / LEAVE", "START PAUSE     SELECT MODS" };
        for(int i = 0; i < 6; i++) text_sh(F_PIX9, H[i], 160 * K, (86 + i * 15) * K, 9, 0xFFFFFFFF, 0); text_sh(F_PIX9, "✕ TO GO BACK", 160 * K, 182 * K, 9, 0xFFFFD24A, 0); return; }
    if(state == CS_END) { title_bg(); text_sh(F_SER22, "THE END", 104 * K, 112 * K, 26, 0xFFFFD9A0, 0); text_sh(F_SER14, "Thank you for playing", 104 * K, 130 * K, 14, 0xFFF3EAD8, 0); return; }
    if(state == CS_STORY) { gfx_rect(0, 0, SW, SH, 0xFF0C0914, 0); for(int i = 0; i < 40; i++) Rs(fmodf(i * 71, 320), fmodf(fmodf(192 - (t * (.2f + i % 3 * .1f) + i * 29), 192) + 192, 192), 1, 1, 0xFF3A3A82);
        CLine* l = &script[line]; if(strcmp(l->who, "N")) { char nm[16]; snprintf(nm, 16, "c_%s", !strcmp(l->who, "king") ? "king" : l->who); const Frame* F = spr_find(nm, "f", !strcmp(l->who, "raven") ? (t >> 3) % 4 : 0);
            extern void spr_raw(const Frame*, float, float, float, float, u32, int); if(F) { float s = 88 / 40.f * K; spr_raw(F, 116 * K + F->ox * s, (22 + sinf(t / 20.f) * 3) * K + F->oy * s, F->w * s, F->h * s, 0xFFFFFFFF, 0); } }
        if(typed < strlen(l->text)) typed += .7f;
        dialog(112); text_sh(F_PIX9, "✕ ▶", 308 * K, 12 * K, 9, 0xFF8B93A7, 1); return; }
    backdrop();
    float sx = 0, sy = 0; if(shake) { shake--; sx = (shake % 3 - 1) * 1.5f; sy = ((shake >> 1) % 3 - 1) * 1.5f; }
    ox = roundf(camx * 4) / 4 - sx; oy = roundf(camy * 4) / 4 - sy;
    tiles();
    for(int i = 0; i < 24; i++) if(ghosts[i].t > 0) { const Frame* F = spr_find("c_hero", "f", 2); extern void spr_raw(const Frame*, float, float, float, float, u32, int); float s = 28 / 40.f * K;
        float X = (ghosts[i].x - ox) * K, Y = (ghosts[i].y + 9 - oy) * K; if(F) spr_raw(F, ghosts[i].face >= 0 ? X + (-20 + F->ox) * s : X - (-20 + F->ox + F->w) * s, Y + (-27 / (28 / 40.f) + F->oy) * s, F->w * s, F->h * s, alpha(0xFFFFFFFF, ghosts[i].t / 55.f), ghosts[i].face < 0 ? D_FLIPX : 0); ghosts[i].t--; }
    if(host < 0) G(me.x, me.y - 4, 34, 0xFF4AA8FF, .45f);
    for(int i = 0; i < 16; i++) { CB* f = &foes[i]; if(!f->used) continue; const char* spr = f->kind == 'a' ? "sword" : f->kind == 'b' ? "archer" : f->kind == 'c' ? "brute" : "king";
        if(f->kind == 'k') G(f->x, f->y - 8, 54, 0xFFFF4060, .7f); actor(f, spr, 1, 0);
        if(f->stun) T("z", f->x + 6 - ox, f->y - 14 - (t % 40) / 10.f - oy, 0xFFC9A0FF, 0, 9); else if(f->alert && i != host && f->kind != 'k') T("!", f->x - ox, f->y - 20 - oy, 0xFFFF5050, 0, 13); }
    if(host >= 0) R(foes[host].x - 2, foes[host].y - 23 + sinf(t / 8.f), 4, 3, 0xFF7FF6FF); else actor(&me, "hero", veil ? .28f + sinf(t / 8.f) * .08f : me.inv % 8 > 4 ? .35f : 1, 1);
    for(int i = 0; i < 32; i++) { CShot* a = &shots[i]; if(!a->life) continue; G(a->x, a->y, 18, a->c, .9f); R(a->x - 4, a->y - 2, 8, 4, a->c); R(a->x - 2, a->y - 1, 4, 2, 0xFFFFFFFF); }
    for(int i = 0; i < 16; i++) { CSlash* e = &slashes[i]; if(e->t <= 0) continue; u32 c = e->t > 5 ? 0xFFFFFFFF : 0xFF7FF6FF; float a0 = e->down ? 1.57f : e->face > 0 ? 0 : 3.14159f, cx = e->x - (e->down ? 0 : e->face * 8), cy = e->y - (e->down ? 8 : 0), w = e->t / 2.5f;
        for(int j = -6; j <= 6; j++) { float a = a0 + j * .2f; R(cx + cosf(a) * 14 - w / 2, cy + sinf(a) * 14 - w / 2, w, w, c); } e->t--; }
    int n = 0; for(int i = 0; i < npart; i++) { CPart* q = &parts[i]; q->x += q->vx; q->y += q->vy; float s = q->t > 14 ? 2 : 1; R(q->x, q->y, s, s, q->c); if(--q->t > 0) parts[n++] = *q; } npart = n;
    ox = oy = 0;
    for(int i = 0; i < 7; i++) { float x = fmodf(fmodf(i * 71 + t * (.12f + i % 3 * .05f) - camx * 1.1f, 440) + 440, 440) - 60; glow(x * K, (186 + sinf(t / 60.f + i) * 5) * K, 44 * K, LV[L].col[1], .22f); }
    if(veil) { gfx_rect(0, 0, SW, SH, 0x40706878, 0); gfx_rect(0, 0, SW, SH, 0x1F3C286E, 0); }
    Rs(0, 0, VWC, 20, 0xAA000000); int hp = host >= 0 ? foes[host].hp : me.hp, mx = host >= 0 ? foes[host].max : 5;
    for(int i = 0; i < mx; i++) Rs(4 + i * 8, 3, 6, 6, i < hp ? (host >= 0 ? 0xFFC9A0FF : 0xFFE0455A) : 0xFF333333); Rs(4, 12, 50, 4, 0xFF222222); Rs(4, 12, me.mana / 2, 4, 0xFF7FF6FF);
    char vs[32]; if(host >= 0) snprintf(vs, 32, "%s", exposed ? "EXPOSED" : "DISGUISED"); else if(veil) snprintf(vs, 32, "VEILED %d", (veil + 59) / 60); else if(cool) snprintf(vs, 32, "WAIT %d", (cool + 59) / 60); else snprintf(vs, 32, "VEIL READY");
    T(vs, 120, 12, exposed && host >= 0 ? 0xFFFF6060 : 0xFF5EE7E7, 0, 9); T(LV[L].name, VWC - 4, 12, 0xFFFFD24A, 1, 9);
    for(int i = 0; i < 16; i++) if(foes[i].used && foes[i].kind == 'k' && fabsf(foes[i].x - body()->x) < 220) { Rs(60, 176, 200, 5, 0xFF330000); Rs(60, 176, 200.f * foes[i].hp / foes[i].max, 5, 0xFFFF4060); T("REGENT CORVIN", 160, 172, 0xFFFFFFFF, 0, 9); }
    if(msgT) T(msg, VWC / 2, 188, 0xFFFFFFFF, 0, 9);
    if(state == CS_PAUSE) { gfx_rect(0, 0, SW, SH, 0xBB000000, 0); text_sh(F_SER22, "PAUSED", SW / 2, 60 * K, 26, 0xFF5EE7E7, 0); const char* P[4] = { "RESUME", "RESTART CHAPTER", "MAIN MENU", "BACK TO VERSIONS" }; list(P, 4, 92, VWC / 2); }
    if(state == CS_MODS) { gfx_rect(0, 0, SW, SH, 0xCC060410, 0); text_sh(F_SER22, "Mods", SW / 2, 60, 24, 0xFFFF7A9A, 0); const char* M[4] = { "GOD MODE", "INFINITE MANA", "FULL HEALTH AND MANA", "SKIP THIS CHAPTER" };
        for(int i = 0; i < 4; i++) { char b[48]; snprintf(b, 48, "%s%s", M[i], i < 2 ? (gmods[i] ? "   ON" : "   OFF") : ""); text_sh(F_PIX9, b, SW / 2, 100 + i * 22, 9, i == menuSel ? 0xFFFFFFFF : 0xFFC9B9B0, 0); } }
    if(fade) { gfx_rect(0, 0, SW, SH, alpha(0xFF000000, fade / 40.f), 0); fade--; }
}
