/* HollowVeil Infinite: world, physics, hero, foes, possession, bosses, arenas, puzzles.
 * A line-by-line port of the browser game's game.js / game2.js / game3.js / puzzles.js / movers.js / extras.js,
 * same constants, same frame timing (60 steps a second). */
#include "inf.h"
#include <stdlib.h>
#include <stdio.h>

World W; Hero me;
int MODS[8];
int TALKING;
static int hurt_boss(int n, float fromX);
static Talk* talkT; static int talkL; static float talkTyped; static void (*talkDone)(void);
extern int inf_story_step;   /* inf_ui.c */

/* ---------------- tiles ---------------- */
char tile_at(int tx, int ty) { if(tx < 0 || tx >= W.MW) return '#'; if(ty < 0 || ty >= W.MH) return '.'; return W.map[ty * W.MW + tx]; }
void tiles_changed(int tx, int ty);
static void set_tile(int tx, int ty, char c) { if(tx >= 0 && tx < W.MW && ty >= 0 && ty < W.MH) { W.map[ty * W.MW + tx] = c; tiles_changed(tx, ty); } }
int solid_t(int tx, int ty) { char c = tile_at(tx, ty); return c == '#' || c == 'x' || (c == '|' && tx >= 0 && tx < W.MW && ty >= 0 && ty < W.MH && W.gates[ty * W.MW + tx]); }
int solid_p(float x, float y) { return solid_t((int)floorf(x / T), (int)floorf(y / T)); }
char tile_p(float x, float y) { return tile_at((int)floorf(x / T), (int)floorf(y / T)); }

static int blocked(float x, float y, float hw, float hh) {
    int nx = (int)ceilf(hw * 2 / 7), ny = (int)ceilf(hh * 2 / 7);
    for(int i = 0; i <= nx; i++) for(int j = 0; j <= ny; j++) if(solid_p(x - hw + i * (hw * 2 - .01f) / nx, y - hh + j * (hh * 2 - .01f) / ny)) return 1;
    return 0;
}
static int one_way_below(float x, float hw, float hh, float y0, float y1) {
    int nx = (int)ceilf(hw * 2 / 7), r = (int)floorf((y1 + hh) / T); float top = r * T;
    if(y0 + hh > top + .01f || y1 + hh <= top) return 0;
    for(int i = 0; i <= nx; i++) if(tile_at((int)floorf((x - hw + i * (hw * 2 - .01f) / nx) / T), r) == '=') return 1;
    return 0;
}
static int move_x(float* x, float y, float hw, float hh, float d) { int s = sgnf(d); float l = fabsf(d); while(l > 0) { float m = (l < 1 ? l : 1) * s; if(blocked(*x + m, y, hw, hh)) return 0; *x += m; l -= 1; } return 1; }
static int move_y(float x, float* y, float hw, float hh, float d, int drop) {
    int s = sgnf(d); float l = fabsf(d);
    while(l > 0) { float m = (l < 1 ? l : 1) * s, ny = *y + m; if(blocked(x, ny, hw, hh) || (s > 0 && !drop && one_way_below(x, hw, hh, *y, ny))) return 0; *y = ny; l -= 1; }
    return 1;
}
static int grounded(float x, float y, float hw, float hh, int drop) { return blocked(x, y + 1, hw, hh) || (!drop && one_way_below(x, hw, hh, y, y + 1)); }
static int hazard_at(float x, float y, float hw, float hh) {
    float xs[3] = { -hw + 1, 0, hw - 1 }, ys[2] = { 0, hh - 1 };
    for(int i = 0; i < 3; i++) for(int j = 0; j < 2; j++) { char c = tile_p(x + xs[i], y + ys[j]); if(c == '^' || c == '~') return 1; }
    return 0;
}
static int los(float x0, float y0, float x1, float y1) { int n = (int)ceilf(hypotf(x1 - x0, y1 - y0) / 6); for(int i = 1; i < n; i++) if(solid_p(lerpf(x0, x1, (float)i / n), lerpf(y0, y1, (float)i / n))) return 0; return 1; }
static int in_rect(float ex, float ey, float ehw, float ehh, float x, float y, float w, float h) { return fabsf(ex - x) < w / 2 + ehw && fabsf(ey - y) < h / 2 + ehh; }

/* ---------------- effects ---------------- */
static Part* new_part(void) { if(W.npart < MAXPART) return &W.parts[W.npart++]; return &W.parts[rand() % MAXPART]; }
static void part(float x, float y, float vx, float vy, float g, int t, u32 c, int gl, float s) { Part* p = new_part(); p->x = x; p->y = y; p->vx = vx; p->vy = vy; p->g = g; p->t = t; p->m = t; p->c = c; p->glow = gl; p->s = s; }
void burst(float x, float y, u32 c, int n, float sp, int life, float g, int gl, float size) {
    for(int i = 0; i < n; i++) { float a = rnd(W.tick + i * 7.3f) * 6.283f, v = sp * (.3f + rnd(i * 3.1f + W.tick) * .9f);
        part(x, y, cosf(a) * v, sinf(a) * v, g, (int)(life * (.6f + rnd(i + W.tick * .7f) * .6f)), c, gl, size); }
}
static void sparks(float x, float y, float dir, u32 c, int n) { for(int i = 0; i < n; i++) { float a = dir + (rnd(W.tick + i) - .5f) * 1.4f, v = 1.5f + rnd(i + W.tick * .3f) * 3; part(x, y, cosf(a) * v, sinf(a) * v, .12f, 14 + i % 6, c, 1, 1); } }
static void fx(int k, float x, float y, int face, int t, int K, u32 c) { for(int i = 0; i < MAXFX; i++) if(W.fxs[i].t <= 0) { Fx* f = &W.fxs[i]; f->k = k; f->x = x; f->y = y; f->face = face; f->t = t; f->K = K; f->c = c; return; } }
static void dust(float x, float y, int n) { for(int i = 0; i < n; i++) part(x + (i - n / 2.f) * 2, y, (i - n / 2.f) * .25f, -.3f - rnd(i + W.tick) * .4f, .02f, 22, W.th->dust, 0, 1.5f); }
static void hit_stop(int n) { if(W.stopT < n) W.stopT = n; }
void add_shake(int n) { if(SV.shake && W.shake < n) W.shake = n; }
void say(const char* s, int t) { snprintf(W.toast, sizeof W.toast, "%s", s); W.toastT = t; }
static void slam_fx(float x, float y, int big) { add_shake(big ? 18 : 10); snd_sfx(big ? "slamBig" : "slam"); for(int i = 0; i < (big ? 20 : 12); i++) part(x + (rnd(i + W.tick) - .5f) * 30, y, (rnd(i * 3 + W.tick) - .5f) * 3, -1 - rnd(i * 5 + W.tick) * 2.5f, .15f, 30, W.th->dust, 0, 2); }

static Shot* shot(int k, float x, float y, float vx, float vy, float r, int dmg, int mine, int life, u32 c) {
    for(int i = 0; i < MAXSHOT; i++) if(!W.shots[i].used) { Shot* s = &W.shots[i]; memset(s, 0, sizeof *s); s->used = 1; s->k = k; s->x = x; s->y = y; s->vx = vx; s->vy = vy; s->r = r; s->dmg = dmg; s->me = mine; s->life = life; s->c = c; s->tele = -1; s->from = -1; return s; }
    static Shot dummy; return &dummy;
}

/* ---------------- forms ---------------- */
static const char* FIDS[9] = { "vael", "ember", "storm", "grave", "frost", "blood", "void", "star", "crown" };
const char* form_id(int f) { return f >= 0 && f < 9 ? FIDS[f] : "vael"; }
int form_index(const char* id) { for(int i = 0; i < 9; i++) if(!strcmp(FIDS[i], id)) return i; return 0; }
void grant_power(int f, int announce) {
    if(SV.powers & (1u << f)) return;
    SV.powers |= 1u << f;
    int put = 0; for(int i = 0; i < 3; i++) if(SV.loadout[i] == f) put = 1;
    if(!put) for(int i = 0; i < 3; i++) if(!(SV.powers & (1u << SV.loadout[i]))) { SV.loadout[i] = f; put = 1; break; }
    if(announce) { snprintf(W.card[0], 64, "POWER AWAKENED"); snprintf(W.card[1], 64, "%s", FORMS[f].name); W.cardT = 220; snd_sfx("shard"); }
    save_write();
}
static int bonus_dmg(void) { return SV.form == 1 || SV.form == 3 || SV.form == 8; }

/* ---------------- items ---------------- */
const char* ITEM_NAME[IT_COUNT] = { "", "HEALING DRAUGHT", "MANA VIAL", "VEIL INCENSE", "EMBER BOMB", "GREATER ELIXIR", "EMBER TONIC", "SWIFT FEATHER", "WARD CHARM", "THUNDER FLASK", "STILLWATER SAND", "PHOENIX PLUME" };
const char* ITEM_DESC[IT_COUNT] = { "", "Mends two hearts.", "Fills your mana for bolts and specials.", "Your veil is ready again at once.", "A flask of fire. Thrown ahead, it bursts on the first thing it meets.",
    "Mends every heart and fills your mana.", "Your strikes deal double damage for 20 seconds.", "Run much faster for 20 seconds.", "A shield that stops the next three hits.",
    "Lightning strikes every foe near you.", "Freezes nearby foes for 5 seconds (a guardian for 2).", "Carry it lit: the next blow that would end you, you rise again." };
const u32 ITEM_COL[IT_COUNT] = { 0, 0xFFFF5A6A, 0xFF5AA8FF, 0xFFC070FF, 0xFFFF8A3A, 0xFFFFD27A, 0xFFFF8A3A, 0xFFE8F4FF, 0xFF7FF6FF, 0xFFFFF08A, 0xFFD8C080, 0xFFFF6A3A };
int g_hero_hit;
#ifdef HV_PLUS
int bag_add(int item) { return plus_bag_add(item); }
#else
int bag_add(int item) { for(int i = 0; i < 12; i++) if(!SV.bag[i]) { SV.bag[i] = (u8)item; return 1; } return 0; }
#endif
void use_item(int slot) {
    if(slot < 0 || slot >= 12 || !SV.bag[slot] || W.deadT || TALKING) return;
    int it = SV.bag[slot];
    if(it == IT_DRAUGHT) { if(me.hp >= me.maxHp) { say("YOU ARE NOT WOUNDED", 60); snd_sfx("deny"); return; } me.hp = me.hp + 2 > me.maxHp ? me.maxHp : me.hp + 2; snd_sfx("heal"); burst(me.x, me.y, 0xFFFF6A8A, 20, 1.8f, 30, 0, 1, 1.5f); }
    else if(it == IT_PHIAL) { me.mana = 99; snd_sfx("heal"); burst(me.x, me.y, 0xFF7FF6FF, 20, 1.8f, 30, 0, 1, 1.5f); }
    else if(it == IT_ASH) { W.cool = 0; snd_sfx("veil"); burst(me.x, me.y, 0xFFC9A0FF, 20, 1.8f, 30, 0, 1, 1.5f); say("THE VEIL IS READY", 70); }
    else if(it == IT_BOMB) { Shot* s = shot(SH_BOMB, me.x + me.face * 10, me.y - 6, me.face * 4.2f, -2.6f, 5, 6, 1, 120, 0xFFFF8A3A); s->g = .16f; snd_sfx("throw"); }
    else if(it == IT_ELIXIR) { if(me.hp >= me.maxHp && me.mana >= 99) { say("YOU ARE ALREADY WHOLE", 60); snd_sfx("deny"); return; } me.hp = me.maxHp; me.mana = 99; snd_sfx("heal"); burst(me.x, me.y, 0xFFFFE0A0, 26, 2.4f, 30, 0, 1, 1.5f); }
    else if(it == IT_TONIC) { me.bTonic = 1200; snd_sfx("flare"); burst(me.x, me.y, 0xFFFFB060, 22, 2.4f, 26, 0, 1, 1.5f); }
    else if(it == IT_FEATHER) { me.bSwift = 1200; snd_sfx("swoop"); burst(me.x, me.y, 0xFFFFFFFF, 16, 2, 22, 0, 1, 1.5f); }
    else if(it == IT_WARD) { me.bWard = 3; snd_sfx("parry"); burst(me.x, me.y, 0xFF7FF6FF, 22, 2.2f, 26, 0, 1, 1.5f); }
    else if(it == IT_THUNDER) { int n = 0; for(int i = 0; i < MAXFOE; i++) { Foe* f = &W.foes[i]; if(f->used && i != W.host && fabsf(f->x - me.x) < 200 && fabsf(f->y - me.y) < 120) { burst(f->x, f->y - 30, 0xFFFFF08A, 12, 2, 16, 0, 1, 1.5f); hurt_foe(f, 6, me.x, 1, 1); n++; } }
        if(W.boss.on && !W.boss.dead && !W.boss.intro && fabsf(W.boss.x - me.x) < 220) { hurt_boss(10, me.x); n++; } add_shake(10); snd_sfx("bolt"); if(!n) { say("NOTHING TO STRIKE NEAR YOU", 70); return; } }
    else if(it == IT_SAND) { int n = 0; for(int i = 0; i < MAXFOE; i++) { Foe* f = &W.foes[i]; if(f->used && i != W.host && fabsf(f->x - me.x) < 240) { f->frz = 300; n++; } } if(W.boss.on && !W.boss.dead && !W.boss.intro) { W.boss.frz = 120; n++; } snd_sfx("tele"); if(!n) { say("NOTHING HERE TO FREEZE", 70); return; } }
    else if(it == IT_PLUME) { if(me.bPlume) { say("A PLUME ALREADY BURNS", 70); snd_sfx("deny"); return; } me.bPlume = 1; snd_sfx("shrine"); burst(me.x, me.y, 0xFFFF8A3A, 26, 2.4f, 30, 0, 1, 1.5f); }
    { char b[64]; snprintf(b, 64, "%s", ITEM_NAME[it]); say(b, 80); }
#ifdef HV_PLUS
    if(!MODS[MOD_ITEMS]) plus_bag_take(slot);
#else
    if(!MODS[MOD_ITEMS]) SV.bag[slot] = 0;
#endif
    save_write();
}

/* ---------------- foes ---------------- */
static int foe_slot(Foe* f) { return (int)(f - W.foes); }
Foe* spawn_foe(char c, float x, float feetY, int alert) {
    const EKind* k = ek_of(c); if(!k) return NULL;
    for(int i = 0; i < MAXFOE; i++) if(!W.foes[i].used) {
        Foe* f = &W.foes[i]; int gen = f->gen + 1; memset(f, 0, sizeof *f); f->gen = gen; f->used = 1; f->kind = c; f->k = k;
        f->x = x; f->hw = k->hw; f->hh = k->hh; f->y = feetY - k->hh - .5f; f->face = -1; f->hp = f->max = k->hp; f->st = ST_PATROL; f->home = x; f->homeY = f->y;
        f->alert = alert ? 240 : 0; f->cd = 40; f->lx = x; f->phase = rnd(x) * 6.28f; f->spawnT = alert ? 30 : 0; f->arena = -1; f->origin_x = (int)x; f->origin_y = (int)feetY; f->ride = -1;
        if(alert) { f->face = sgnf(me.x - x) ? sgnf(me.x - x) : 1; f->st = ST_CHASE; }
        return f;
    }
    return NULL;
}
static char base_kind(const Foe* f) { return f->k->base ? f->k->base : f->kind; }
static int target_is_me(void) { return W.host < 0; }
/* who the foes are after: the hero (unless veiled), or an exposed host */
static int foe_target(float* tx, float* ty, float* thw, float* thh) {
    if(W.host >= 0) { if(!W.exposed) return 0; Foe* h = &W.foes[W.host]; *tx = h->x; *ty = h->y; *thw = h->hw; *thh = h->hh; return 1; }
    if(W.veil) return 0;
    *tx = me.x; *ty = me.y; *thw = me.hw; *thh = me.hh; return 1;
}
float body_x(void) { return W.host >= 0 ? W.foes[W.host].x : me.x; }
float body_y(void) { return W.host >= 0 ? W.foes[W.host].y : me.y; }

void hero_hurt(int n, float fromX) {
    if(TALKING || me.inv > 0 || me.dash > 3 || W.deadT || MODS[MOD_GOD]) return;
    if(me.bWard > 0) { me.bWard--; me.inv = 50; snd_sfx("parry"); burst(me.x, me.y, 0xFF7FF6FF, 16, 2, 22, 0, 1, 1.5f); say(me.bWard ? "THE WARD HOLDS" : "THE WARD BREAKS", 80); return; }
    if(me.bPlume && me.hp - n <= 0) { me.bPlume = 0; me.hp = me.maxHp; me.inv = 150; add_shake(16); snd_sfx("shrine"); burst(me.x, me.y, 0xFFFF8A3A, 40, 3, 40, 0, 1, 1.5f); snprintf(W.card[0], 64, "THE PLUME BURNS"); snprintf(W.card[1], 64, "You rise again"); W.cardT = 180; return; }
    me.hp -= n; me.inv = 75; me.heal = 0; me.vx = (sgnf(me.x - fromX) ? sgnf(me.x - fromX) : -me.face) * 3.2f; me.vy = -3.4f; me.lock = 10; me.hurtT = 18;
    hit_stop(7); add_shake(12); W.hurtFlash = 14; burst(me.x, me.y, 0xFFFF3050, 14, 2.2f, 24, .05f, 1, 1.5f); snd_sfx("hurt");
    if(me.hp <= 0) { W.deadT = 1; me.hp = 0; snd_sfx("death"); hit_stop(12); SV.deaths++; }
}
static void hurt_target(int dmg, float fromX) { if(W.host >= 0) hurt_foe(&W.foes[W.host], dmg, fromX, 0, 0); else hero_hurt(dmg, fromX); }
static void foe_hit(Foe* f, float x, float y, float w, float h, int dmg) {
    float tx, ty, thw, thh; if(!foe_target(&tx, &ty, &thw, &thh)) return;
    if(in_rect(tx, ty, thw, thh, x, y, w, h)) hurt_target(dmg, f->x);
}
static void drop_loot(Foe* f) {
    if(W.mode == 2) return;
    if(rnd(W.tick * 1.37f + f->x) < .07f) { int it = 1 + (int)(rnd(f->x + W.tick) * 4); if(it >= IT_COUNT) it = IT_DRAUGHT; if(bag_add(it)) { char b[64]; snprintf(b, 64, "FOUND: %s", ITEM_NAME[it]); say(b, 90); } }
}
void kill_foe(Foe* f) {
    if(!f->used) return;
    int slot = foe_slot(f); f->used = 0;
    burst(f->x, f->y, 0xFFC9A0FF, 22, 2.4f, 34, .02f, 1, 1.5f); burst(f->x, f->y, 0xFF20142E, 14, 1.6f, 40, .04f, 0, 2); snd_sfx("kill");
    SV.kills++; if(W.mode == 2) W.arc_kills++;
    if(slot == W.host) {
        W.host = -1; W.exposed = 0; W.cool = COOL_T; me.x = f->x; me.y = fminf(f->y, f->y + f->hh - me.hh); me.vx = 0; me.vy = -3; me.inv = 60;
        if(blocked(me.x, me.y, me.hw, me.hh)) me.y -= 8; say("YOUR HOST FELL", 150);
    } else {
#ifdef HV_PLUS
        plus_on_kill(f);
#else
        me.mana = fminf(99, me.mana + 4);
#endif
        drop_loot(f); }
}
int hurt_foe(Foe* f, int n, float fromX, int bolt, int above) {
    if(!f->used || f->spawnT > 0) return 0;
    int host = foe_slot(f) == W.host;
    int front = sgnf(fromX - f->x) == f->face;
    if(base_kind(f) == 'e' && !host && front && !bolt && !above && f->st != ST_WIND && f->st != ST_ATK && f->st != ST_REC && !f->stun) {
        sparks(f->x + f->face * 8, f->y - 2, f->face > 0 ? 0 : 3.14159f, 0xFFDFE6FF, 10); snd_sfx("clang");
        if(!bolt) { me.vx = sgnf(me.x - f->x) * 2.8f; me.lock = 6; }
        return 0;
    }
    if(g_hero_hit && !host) { if(me.bTonic > 0) n *= 2;
#ifdef HV_PLUS
        n = plus_crit(n, f->x, f->y - f->hh);
#endif
    }
    if(MODS[MOD_ONEHIT] && !host) n = 999;
    f->hp -= n; f->flash = 10; sparks(f->x, f->y, fromX < f->x ? 0 : 3.14159f, 0xFFFFF4C0, 8);
    if(!f->k->armor) { f->kb = 7; f->kbv = sgnf(f->x - fromX) * 2.6f; if((f->st == ST_WIND || f->st == ST_NOTICE) && base_kind(f) != 'c') { f->st = ST_REC; f->at = 0; } }
    if(!host) { f->alert = 300; if(f->st == ST_PATROL) f->st = ST_CHASE; f->face = sgnf(fromX - f->x) ? sgnf(fromX - f->x) : f->face; }
    snd_sfx("hit");
    if(f->hp <= 0) kill_foe(f);
    return 1;
}
static void boss_defeat(void);
static void boss_phase_check(void);
static int hurt_boss(int n, float fromX) {
    Boss* b = &W.boss; if(!b->on || b->dead || b->intro || b->ghost > 0) return 0;
    if(g_hero_hit) { if(me.bTonic > 0) n *= 2;
#ifdef HV_PLUS
        n = plus_crit(n, b->x, b->y - b->hh);
#endif
    }
    if(MODS[MOD_ONEHIT]) n = b->hp;
    b->hp -= n; b->flash = 10; sparks(b->x + sgnf(fromX - b->x) * b->hw * .6f, b->y - b->hh * .3f, fromX < b->x ? 0 : 3.14159f, 0xFFFFF4C0, 10); snd_sfx("hitBoss");
    if(b->hp <= 0) boss_defeat(); else boss_phase_check();
    return 1;
}

static int edge_ahead(Foe* f, int d) {
    float ax = f->x + d * (f->hw + 3), ay = f->y + f->hh + 4; char c = tile_p(ax, ay);
    return (!solid_p(ax, ay) && c != '=') || solid_p(f->x + d * (f->hw + 2), f->y) || c == '^' || c == '~';
}
static int can_see(Foe* f, float ox, float oy) {
    float dx = ox - f->x, dy = oy - f->y;
    if(fabsf(dx) > (f->k->fly ? 150 : 170) || fabsf(dy) > (f->k->fly ? 110 : 56)) return 0;
    if(dx * f->face < 0 && fabsf(dx) > 22 && f->alert <= 0) return 0;
    return los(f->x, f->y - 4, ox, oy - 4);
}
static void steer(Foe* f, float tx, float ty, float s) {
    float dx = tx - f->x, dy = ty - f->y, d = hypotf(dx, dy); if(d < 1) d = 1;
    float sp = fminf(s, d * .1f); f->vx = lerpf(f->vx, dx / d * sp, .15f); f->vy = lerpf(f->vy, dy / d * sp, .15f);
    move_x(&f->x, f->y, f->hw, f->hh, f->vx); move_y(f->x, &f->y, f->hw, f->hh, f->vy, 1); if(fabsf(f->vx) > .1f) f->face = sgnf(f->vx);
}
static void foe_update(Foe* f) {
    if(foe_slot(f) == W.host) return;
    const EKind* k = f->k; char bk = base_kind(f);
    f->moved = 0; if(f->flash) f->flash--; if(f->cd) f->cd--; if(f->spawnT) f->spawnT--; f->at++;
    if(f->burn > 0) { f->burn--; if(f->burn % 30 == 0) { hurt_foe(f, 1, f->x - f->face, 1, 1); if(!f->used) return; } }
    if(!k->fly) { f->vy = fminf(f->vy + GRAV, 6); if(!move_y(f->x, &f->y, f->hw, f->hh, f->vy, 0)) f->vy = 0; f->on = grounded(f->x, f->y, f->hw, f->hh, 0); if(f->on && f->vy > 0) f->vy = 0; }
    if(f->y > W.MH * T + 40 || hazard_at(f->x, f->y, f->hw, f->hh)) { kill_foe(f); return; }
    if(f->frz > 0) { f->frz--; return; }
    if(f->kb) { f->kb--; move_x(&f->x, f->y, f->hw, f->hh, f->kbv * (f->kb / 7.f)); return; }
    if(f->stun) { f->stun--; return; }
    if(f->spawnT) return;
    float tx = 0, ty = 0, thw, thh; int has = foe_target(&tx, &ty, &thw, &thh);
#ifdef HV_PLUS
    if(!has && W.host < 0 && plus_seer_hunts(f)) { tx = me.x; ty = me.y; thw = me.hw; thh = me.hh; has = 1; }
#endif
    int seen = has && can_see(f, tx, ty);
    if(seen) { if(f->alert <= 0 && f->st == ST_PATROL) { f->st = ST_NOTICE; f->at = 0; snd_sfx("alert"); } f->alert = 260; f->lx = tx; f->ly = ty; }
    else if(f->alert > 0) f->alert -= has ? 1 : 4;
    if(W.host >= 0 && !W.exposed && seen) f->alert = 0;
    float dx = (has && f->alert > 0 ? tx : f->lx) - f->x, adx = fabsf(dx);
    #define WALK(d, s) do { if(!k->fly) { if(!edge_ahead(f, d)) { if(move_x(&f->x, f->y, f->hw, f->hh, (d) * (s))) { f->walk++; f->moved = 1; } } else if(f->st == ST_PATROL) { f->face = -f->face; f->idle = 30; } } } while(0)
    switch(f->st) {
    case ST_PATROL:
        if(f->alert > 0) { f->st = ST_CHASE; break; }
        if(k->fly) { steer(f, f->home + sinf(W.tick / 90.f + f->phase) * 26, f->homeY + cosf(W.tick / 55.f + f->phase) * 8, .6f); break; }
        if(f->idle > 0) { f->idle--; break; }
        if(fabsf(f->x + f->face * 8 - f->home) > 60 || edge_ahead(f, f->face)) { f->face = -f->face; f->idle = 40; break; }
        WALK(f->face, k->spd); if(rnd(f->at + f->phase * 99) < .004f) f->idle = 70; break;
    case ST_NOTICE: f->face = sgnf(dx) ? sgnf(dx) : f->face; if(f->at > 22) { f->st = ST_CHASE; f->at = 0; } break;
    case ST_CHASE: {
        if(f->alert <= 0) { f->st = ST_PATROL; f->home = f->x; f->homeY = f->y; break; }
        if(!has) { f->st = ST_PATROL; break; }
        f->face = sgnf(dx) ? sgnf(dx) : f->face; float dy = ty - f->y;
        if(k->fly) { steer(f, tx - sgnf(dx) * 20, ty - 38, k->chase); if(hypotf(dx, dy) < k->range && !f->cd && los(f->x, f->y, tx, ty)) { f->st = ST_WIND; f->at = 0; snd_sfx("flare"); } break; }
        if(bk == 'b') {
            if(adx < 64) { WALK(-f->face, k->chase * .9f); f->face = sgnf(dx) ? sgnf(dx) : f->face; } else if(adx > 140) WALK(f->face, k->chase);
            if(adx < k->range && adx > 36 && fabsf(dy) < 70 && !f->cd && los(f->x, f->y - 4, tx, ty - 4)) { f->st = ST_WIND; f->at = 0; f->aim = atan2f(clampf(dy, -adx * .4f, adx * .4f), dx); }
            break;
        }
        if(adx < k->range && fabsf(dy) < (bk == 'd' ? 26 : 30) && !f->cd) { f->st = ST_WIND; f->at = 0; if(bk == 'c') snd_sfx("bruteWind"); break; }
        if(adx > k->range * .6f) WALK(f->face, k->chase);
        break; }
    case ST_WIND: {
        int Wt = bk == 'a' ? 22 : bk == 'b' ? 34 : bk == 'e' ? 28 : bk == 'c' ? 40 : bk == 'd' ? 18 : 28;
        if(bk == 'w') f->vx = f->vy = 0;
        if(bk == 'b' && has) { float dy = ty - f->y; f->aim = atan2f(clampf(dy, -adx * .4f, adx * .4f), dx); f->face = sgnf(dx) ? sgnf(dx) : f->face; }
        if(f->at >= Wt) { f->st = ST_ATK; f->at = 0;
            if(bk == 'a') snd_sfx("swing"); if(bk == 'e') snd_sfx("bash");
            if(bk == 'b') { int bomb = f->kind == 'n'; Shot* s = shot(bomb ? SH_GLOB : SH_ARROW, f->x + f->face * 8, f->y - 3, cosf(f->aim) * 3.8f, sinf(f->aim) * 3.8f, 3, 1, 0, 110, bomb ? 0xFFFFB347 : 0xFFF4E2B0); s->parry = 1; s->from = foe_slot(f); if(bomb) { s->g = .12f; s->vy -= 2; } snd_sfx("arrow"); }
            if(bk == 'c') { foe_hit(f, f->x + f->face * 26, f->y + 4, 44, 34, 2); slam_fx(f->x + f->face * 24, f->y + f->hh, 0);
                for(int s = -1; s <= 1; s += 2) { Shot* w = shot(SH_WAVE, f->x + f->face * 24, f->y + f->hh - 5, s * 2.6f, 0, 5, 1, 0, 55, 0xFFFFD27A); w->ground = 1; w->from = foe_slot(f); } }
            if(bk == 'd') { f->vy = -3.8f; f->vx = f->face * 4.6f; f->on = 0; snd_sfx("bark"); }
            if(bk == 'w' && has) { float a = atan2f(ty - f->y, tx - f->x); f->vx = cosf(a) * 3.3f; f->vy = sinf(a) * 3.3f; snd_sfx("swoop"); }
        }
        break; }
    case ST_ATK:
        if(bk == 'a') { if(f->at < 10) move_x(&f->x, f->y, f->hw, f->hh, f->face * 4 * (1 - f->at / 12.f)); if(f->at >= 2 && f->at <= 8) foe_hit(f, f->x + f->face * 13, f->y - 1, 22, 20, 1); if(f->at >= 12) { f->st = ST_REC; f->at = 0; } }
        else if(bk == 'e') { if(f->at < 10) move_x(&f->x, f->y, f->hw, f->hh, f->face * 3.6f * (1 - f->at / 12.f)); if(f->at >= 2 && f->at <= 8) foe_hit(f, f->x + f->face * 12, f->y, 20, 22, 1); if(f->at >= 12) { f->st = ST_REC; f->at = 0; } }
        else if(bk == 'd') { move_x(&f->x, f->y, f->hw, f->hh, f->vx); foe_hit(f, f->x, f->y, f->hw * 2 + 4, f->hh * 2 + 4, 1); if(f->on && f->at > 4) { f->st = ST_REC; f->at = 0; f->vx = 0; } }
        else if(bk == 'w') { if(!move_x(&f->x, f->y, f->hw, f->hh, f->vx) || !move_y(f->x, &f->y, f->hw, f->hh, f->vy, 1) || f->at > 34) { f->st = ST_REC; f->at = 0; } foe_hit(f, f->x, f->y, f->hw * 2 + 2, f->hh * 2 + 2, 1); }
        else if(f->at >= 6) { f->st = ST_REC; f->at = 0; }
        break;
    case ST_REC: {
        int R = bk == 'a' ? 28 : bk == 'b' ? 18 : bk == 'e' ? 36 : bk == 'c' ? 46 : bk == 'd' ? 28 : 34;
        if(bk == 'w') steer(f, f->x, f->homeY, .9f);
        if(f->at >= R) { f->st = ST_CHASE; f->at = 0; f->cd = bk == 'a' ? 50 : bk == 'b' ? 80 : bk == 'e' ? 64 : bk == 'c' ? 80 : bk == 'd' ? 60 : 80; }
        break; }
    }
    #undef WALK
    /* contact damage */
    if(foe_target(&tx, &ty, &thw, &thh) && f->st != ST_REC && !f->stun && bk != 'e' && fabsf(f->x - tx) < f->hw + thw && fabsf(f->y - ty) < f->hh + thh) hurt_target(1, f->x);
    if(f->walk && !f->on && !k->fly) f->walk = 0;
}

/* ---------------- veil and possession ---------------- */
static void end_veil(void) { if(W.veil > 0) { W.veil = 0; W.cool = COOL_T; snd_sfx("unveil"); } }
static void possess(Foe* f) {
    burst(me.x, me.y, 0xFF7FF6FF, 14, 1.6f, 22, 0, 1, 1.5f); burst(f->x, f->y, 0xFFC9A0FF, 24, 2, 30, 0, 1, 1.5f);
    W.host = foe_slot(f); f->stun = 0; f->alert = 0; f->st = ST_HOST; f->at = 0; f->kb = 0; f->vx = f->vy = 0; f->atkT = 0; f->cd = 0; f->flash = 0; f->frz = 0;
    W.veil = 0; W.exposed = 0;
    for(int i = 0; i < MAXFOE; i++) { Foe* o = &W.foes[i]; if(o->used && o != f && o->alert > 0) { o->alert = 0; o->st = ST_PATROL; } }
    char b[96]; char bk = base_kind(f);
    snprintf(b, 96, "YOU WEAR THE %s  ·  □ %s  ·  ○ LEAVE", f->k->name, bk == 'a' ? "LUNGE" : bk == 'b' ? "SHOOT" : bk == 'e' ? "BASH" : bk == 'c' ? "SLAM" : bk == 'd' ? "BITE" : "SPARK");
    say(b, 200); snd_sfx("possess");
}
static void release_host(void) {
    Foe* h = &W.foes[W.host]; W.host = -1; W.exposed = 0; h->stun = 200; h->st = ST_PATROL; h->alert = 0; h->vx = h->vy = 0;
    me.x = h->x; me.y = h->y + h->hh - me.hh; me.vx = 0; me.vy = -2.5f; me.inv = 50;
    for(int d = 1; d < 24 && blocked(me.x, me.y, me.hw, me.hh); d++) me.y -= 1;
    W.cool = COOL_T; snd_sfx("release"); burst(me.x, me.y, 0xFFC9A0FF, 18, 1.6f, 24, 0, 1, 1.5f);
}
typedef struct { int l, r, u, d, jump, jumpP, atkP, dashP, boltP, heal, veilP, possP, uP; } Keys;
static void veil_input(Keys* k) {
    if(k->veilP && W.boss.on && !W.boss.dead && W.host < 0) { say("NOTHING CAN HIDE YOU FROM THIS FOE", 70); snd_sfx("deny"); return; }
    if(k->veilP && W.host < 0) {
        if(W.veil) end_veil();
        else if(!W.cool || MODS[MOD_VEIL]) { W.veil = VEIL_T; W.cool = 0; snd_sfx("veil"); for(int i = 0; i < 24; i++) { float a = i / 24.f * 6.28f; part(me.x + cosf(a) * 14, me.y + sinf(a) * 14, -cosf(a) * .8f, -sinf(a) * .8f, 0, 20, 0xFFC9A0FF, 1, 1); } }
        else { say("THE VEIL IS RECOVERING", 60); snd_sfx("deny"); }
    }
    if(k->possP && W.host < 0 && !W.veil && !W.deadT) { extern void cast_special(void); cast_special(); k->possP = 0; }
    if(k->possP) {
        if(W.host >= 0) release_host();
        else if(W.veil) {
            Foe* best = NULL; float bd = 38;
            for(int i = 0; i < MAXFOE; i++) { Foe* f = &W.foes[i]; if(!f->used || f->spawnT) continue; float d = hypotf(f->x - me.x, f->y - me.y); if(d < bd) { bd = d; best = f; } }
            if(best) possess(best); else { say("DRAW CLOSER TO A FOE", 60); snd_sfx("deny"); }
        } else { say("WEAR THE VEIL FIRST  ·  △", 70); snd_sfx("deny"); }
    }
}
static void host_hit_all(Foe* h, float x, float y, float w, float hh, int dmg) {
    for(int i = 0; i < MAXFOE; i++) { Foe* e = &W.foes[i]; if(e->used && e != h && in_rect(e->x, e->y, e->hw, e->hh, x, y, w, hh)) hurt_foe(e, dmg, h->x, 0, 0); }
    if(W.boss.on && in_rect(W.boss.x, W.boss.y, W.boss.hw, W.boss.hh, x, y, w, hh)) hurt_boss(dmg, h->x);
}
static void host_update(Keys* k) {
    Foe* h = &W.foes[W.host]; const EKind* K = h->k; char bk = base_kind(h); int dir = (k->r ? 1 : 0) - (k->l ? 1 : 0);
    if(h->atkT) h->atkT--; if(h->cd) h->cd--; if(h->flash) h->flash--;
    if(K->fly) { int dy = (k->d ? 1 : 0) - (k->u ? 1 : 0); h->vx = lerpf(h->vx, dir * K->mspd, .2f); h->vy = lerpf(h->vy, dy * K->mspd, .2f); if(dir) h->face = dir; move_x(&h->x, h->y, h->hw, h->hh, h->vx); move_y(h->x, &h->y, h->hw, h->hh, h->vy, 1); }
    else {
        if(dir && !h->atkT) h->face = dir; h->vx = lerpf(h->vx, dir * K->mspd * (h->atkT ? .3f : 1), .3f); if(!move_x(&h->x, h->y, h->hw, h->hh, h->vx)) h->vx = 0;
        h->vy = fminf(h->vy + GRAV, 6); if(k->jumpP && grounded(h->x, h->y, h->hw, h->hh, 0)) { h->vy = K->jump; snd_sfx("jump"); } if(!k->jump && h->vy < -2) h->vy = -2;
        if(!move_y(h->x, &h->y, h->hw, h->hh, h->vy, 0)) h->vy = 0; h->on = grounded(h->x, h->y, h->hw, h->hh, 0);
    }
    if(fabsf(h->vx) > .3f) h->walk++; else h->walk = 0;
    if(h->y > W.MH * T + 40 || hazard_at(h->x, h->y, h->hw, h->hh)) { kill_foe(h); return; }
    if(k->atkP && !h->cd) {
        h->atkT = 16; h->cd = bk == 'a' ? 24 : bk == 'b' ? 30 : bk == 'e' ? 28 : bk == 'c' ? 46 : bk == 'd' ? 20 : 22; int f = h->face;
        if(bk == 'a') { h->vx = f * 4; host_hit_all(h, h->x + f * 16, h->y, 28, 22, 3); fx(0, h->x + f * 16, h->y, f, 10, 1, 0xFFFFB0BC); snd_sfx("swing"); }
        if(bk == 'e') { h->vx = f * 3.5f; host_hit_all(h, h->x + f * 14, h->y, 24, 24, 2); snd_sfx("bash"); }
        if(bk == 'c') { host_hit_all(h, h->x + f * 26, h->y + 4, 46, 36, 4); slam_fx(h->x + f * 24, h->y + h->hh, 0);
            for(int dx = 14; dx <= 44; dx += 10) for(float dy = -h->hh; dy <= h->hh; dy += 8) { int tx = (int)floorf((h->x + f * dx) / T), ty = (int)floorf((h->y + dy) / T);
                if(tile_at(tx, ty) == 'x') { set_tile(tx, ty, '.'); burst(tx * T + 8, ty * T + 8, 0xFFFFD24A, 20, 2.4f, 34, .12f, 0, 1.5f); add_shake(18); snd_sfx("crumble"); } }
            for(int s = -1; s <= 1; s += 2) { Shot* w = shot(SH_WAVE, h->x + f * 24, h->y + h->hh - 5, s * 2.6f, 0, 5, 2, 1, 55, 0xFFFFD27A); w->ground = 1; } }
        if(bk == 'b') { shot(SH_ARROW, h->x + f * 8, h->y - 3, f * 5, 0, 3, 2, 1, 90, 0xFFF4E2B0); snd_sfx("arrow"); }
        if(bk == 'd') { host_hit_all(h, h->x + f * 12, h->y, 20, 16, 2); h->vx = f * 3; snd_sfx("bark"); }
        if(bk == 'w') { shot(SH_SPARK, h->x + f * 6, h->y, f * 4.5f, 0, 3, 1, 1, 60, 0xFF7FF6FF); snd_sfx("flare"); }
        if(bk != 'w') { int seen = 0;
            for(int i = 0; i < MAXFOE; i++) { Foe* o = &W.foes[i]; if(o->used && o != h && !o->stun && can_see(o, h->x, h->y)) { seen = 1; o->alert = 260; o->st = ST_CHASE; } }
            if(seen) { if(!W.exposed) { say("THEY SAW YOU!", 90); snd_sfx("alert"); } W.exposed = 1; } }
    }
}

/* ---------------- puzzles: power gates, crystals, freezing water, falling beams ---------------- */
static PGate* gate_at(int tx, int ty) { for(int i = 0; i < W.npg; i++) if(W.pg[i].x == tx && W.pg[i].y == ty && W.pg[i].type) return &W.pg[i]; return NULL; }
static int gate_hint;
static void hit_gate(PGate* G, int form) {
    if(G->t) return;
    int need = G->type == 'v' ? 1 : G->type == 'G' ? 3 : 2;
    if(form != need) { if(!gate_hint) { say(G->type == 'v' ? "THORNS  ·  ONLY FIRE CLEARS THEM  —  EMBER BRAND" : G->type == 'G' ? "A WALL OF GRIEF  ·  ONLY SOULS BREAK IT  —  GRAVE BLADE" : "A SEALED DOOR  ·  CHARGE ITS CRYSTAL WITH LIGHTNING  —  STORMCALLER", 170); snd_sfx("deny"); gate_hint = 120; } return; }
    if(G->type == 'D') return;
    G->t = 1; snd_sfx(G->type == 'v' ? "flare" : "parry");
}
static void charge_crystal(Crystal* c) {
    c->on = 1; burst(c->x, c->y, 0xFFD8C8FF, 24, 2.4f, 30, 0, 1, 1.5f); snd_sfx("bolt");
    for(int i = 0; i < W.ncrys; i++) if(!W.crys[i].on) return;
    for(int i = 0; i < W.npg; i++) if(W.pg[i].type == 'D' && !W.pg[i].t) W.pg[i].t = 1;
    snd_sfx("open"); add_shake(8); say("THE DOOR GRINDS OPEN", 100);
}
static int ICEX[64], ICEY[64], ICET[64], NICE;
static void freeze(int tx, int ty) {
    for(int d = -1; d <= 1; d++) { int x = tx + d; if(tile_at(x, ty) != '~' || tile_at(x, ty - 1) == '~' || NICE >= 64) continue; set_tile(x, ty, 'x'); ICEX[NICE] = x; ICEY[NICE] = ty; ICET[NICE++] = 600; }
}
static void gates_tick(void) {
    if(gate_hint) gate_hint--;
    for(int i = 0; i < W.npg; i++) { PGate* G = &W.pg[i]; if(!G->type || !G->t) continue; G->t++;
        if(G->t == 7) { int dd[4][2] = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }; for(int k = 0; k < 4; k++) { PGate* N = gate_at(G->x + dd[k][0], G->y + dd[k][1]); if(N && N->type == G->type && !N->t) N->t = 1; } }
        if(G->t % 4 == 0) burst(G->x * T + 8, G->y * T + 8, G->type == 'v' ? 0xFFFF8A3A : G->type == 'G' ? 0xFF8AFFC8 : 0xFFB8A8FF, 4, 1.2f, 18, G->type == 'v' ? -.03f : 0, 1, 1.5f);
        if(G->t >= 24) { set_tile(G->x, G->y, '.'); G->type = 0; }
    }
    for(int i = 0; i < NICE; i++) if(--ICET[i] <= 0) { set_tile(ICEX[i], ICEY[i], '~'); burst(ICEX[i] * T + 8, ICEY[i] * T + 4, 0xFFBFF4FF, 4, 1, 14, 0, 1, 1.5f); ICEX[i] = ICEX[NICE - 1]; ICEY[i] = ICEY[NICE - 1]; ICET[i] = ICET[NICE - 1]; NICE--; i--; }
    /* falling beams: two seconds after you stand on one it drops, and comes back later */
    for(int i = 0; i < W.nfall; i++) { Fall* F = &W.falls[i];
        int on = me.on && W.host < 0 && fabsf(me.y + me.hh - F->y * T) < 2 && me.x + me.hw > F->x0 * T && me.x - me.hw < (F->x1 + 1) * T;
        if(F->st == 0 && on) { F->st = 1; F->t = 0; }
        else if(F->st == 1) { if(++F->t > 60) { F->st = 2; F->t = 0; F->dy = 0; F->vy = 0; for(int x = F->x0; x <= F->x1; x++) set_tile(x, F->y, '.'); snd_sfx("fall"); } }
        else if(F->st == 2) { F->vy += .25f; F->dy += F->vy; if(++F->t > 240) { F->st = 0; F->dy = 0; for(int x = F->x0; x <= F->x1; x++) set_tile(x, F->y, '='); } }
    }
}
static void strike_puzzles(float hx, float hy, int face) {
    int x0 = (int)floorf((hx - 18) / T), x1 = (int)floorf((hx + 18) / T), y0 = (int)floorf((hy - 14) / T), y1 = (int)floorf((hy + 12) / T);
    for(int ty = y0; ty <= y1; ty++) for(int tx = x0; tx <= x1; tx++) { PGate* G = gate_at(tx, ty); if(G) hit_gate(G, SV.form); }
    if(SV.form == 2) for(int i = 0; i < W.ncrys; i++) if(!W.crys[i].on && fabsf(W.crys[i].x - hx) < 22 && fabsf(W.crys[i].y - hy) < 20) charge_crystal(&W.crys[i]);
    if(SV.form == 4) for(int tx = x0; tx <= x1; tx++) for(int ty = y1; ty <= y1 + 3; ty++) if(tile_at(tx, ty) == '~' && tile_at(tx, ty - 1) != '~') freeze(tx, ty);
    (void)face;
}

/* ---------------- the hero ---------------- */
#define RUN 2.3f
static void cast_form(void) {
    int F = SV.form, f = me.face; float x = me.x + f * 12, y = me.y - 3;
    if(F == 1) { for(int i = -1; i <= 1; i++) shot(SH_FIRE, x, y, f * 5.2f, i * 1.3f, 4.5f, 3, 1, 60, 0xFFFF8A3A); snd_sfx("flare"); }
    else if(F == 2) { shot(SH_LANCE, x, y, f * 11, 0, 5, 4, 1, 40, 0xFFC8C0FF)->ret = -1; snd_sfx("bolt"); add_shake(7); }
    else if(F == 4) { shot(SH_ICE, x, y, f * 7, 0, 5, 4, 1, 60, 0xFFBFF4FF); snd_sfx("parry"); }
    else if(F == 5) { Shot* s = shot(SH_SCYTHE, x, y, f * 7.5f, 0, 7, 3, 1, 90, 0xFFFF3A5A); s->ret = f; s->nhit = 0; snd_sfx("swoop"); }
    else if(F == 6) { Shot* s = shot(SH_ORB, x, y, f * 2.2f, 0, 10, 1, 1, 150, 0xFFB070FF); s->seek = 2; snd_sfx("orb"); }
    else if(F == 7) { for(int i = 0; i < 3; i++) { Shot* s = shot(SH_STAR, me.x + f * (40 + i * 34), me.y - 140, 0, 6, 6, 4, 1, 90, 0xFFFFE6A0); s->tele = 12 + i * 8; } snd_sfx("rain"); }
    else if(F == 8) { for(int d = -1; d <= 1; d += 2) { Shot* s = shot(SH_WAVE, me.x + d * 8, me.y + me.hh - 5, d * 3.4f, 0, 6, 3, 1, 60, 0xFFFFD27A); s->ground = 1; } add_shake(8); snd_sfx("slam"); }
    else if(F == 3) { for(int i = 0; i < 3; i++) { Shot* s = shot(SH_SOUL, x, y - 6 + i * 6, f * (2.5f + i * .4f), (i - 1) * 1.6f, 4, 2, 1, 110, 0xFF8AFFC8); s->seek = 1; } snd_sfx("orb"); }
}
static void do_swing(void) {
    int K = me.atkK, f = me.face; float hx, hy, w, h; int dmg = K == 3 ? 3 : 2;
    if(bonus_dmg()) dmg++;
    if(K == 4) { hx = me.x + f * 2; hy = me.y - 20; w = 26; h = 30; } else if(K == 5) { hx = me.x; hy = me.y + 17; w = 24; h = 26; } else { hx = me.x + f * 17; hy = me.y - 1; w = K == 3 ? 38 : 32; h = 24; }
    fx(0, hx, hy, f, 10, K, 0);
    int landed = 0, bounce = 0;
    for(int i = 0; i < MAXFOE; i++) { Foe* e = &W.foes[i]; if(!e->used || i == W.host) continue;
        g_hero_hit = 1; int hitok = in_rect(e->x, e->y, e->hw, e->hh, hx, hy, w, h) && hurt_foe(e, dmg, me.x, 0, K == 5); g_hero_hit = 0;
        if(hitok) { landed = bounce = 1;
            if(e->used && SV.form == 4) e->frz = 50; if(e->used && SV.form == 1) e->burn = 120;
            if(SV.form == 5) { static int bn; if(++bn % 4 == 0 && me.hp < me.maxHp) { me.hp++; burst(me.x, me.y - 4, 0xFFFF3A5A, 14, 1.4f, 26, -.02f, 1, 1.5f); snd_sfx("healTick"); } } } }
    g_hero_hit = 1; if(W.boss.on && !W.boss.dead && in_rect(W.boss.x, W.boss.y, W.boss.hw, W.boss.hh, hx, hy, w, h) && hurt_boss(dmg, me.x)) landed = bounce = 1; g_hero_hit = 0;
    for(int i = 0; i < MAXSHOT; i++) { Shot* s = &W.shots[i]; if(!s->used || s->me || !s->parry) continue;
        if(fabsf(s->x - hx) < w / 2 + s->r && fabsf(s->y - hy) < h / 2 + s->r) { s->used = 0; sparks(s->x, s->y, 0, 0xFF9FFCFF, 10); snd_sfx("parry"); me.mana = fminf(99, me.mana + 6); bounce = 1; hit_stop(3); } }
    for(int i = 0; i < W.nchest; i++) { Chest* c = &W.chests[i]; if(!c->open && fabsf(c->x - hx) < w / 2 + 8 && fabsf(c->y - 8 - hy) < h / 2 + 8) { extern void open_chest(Chest*); open_chest(c); } }
    if(K == 5) { for(int dx = -8; dx <= 8; dx += 8) { char c = tile_p(hx + dx, hy + 6); if(c == '^' || c == '~') bounce = 1; } if(bounce) { me.vy = -5.7f; me.dj = 1; me.airDash = 1; me.dash = 0; } }
    if(landed) { me.mana = fminf(99, me.mana + 11); hit_stop(4); add_shake(4); if(K <= 3) me.vx -= f * (me.on ? 1.6f : 1); }
    strike_puzzles(hx, hy, f);
    /* form extras */
    if(SV.form == 1) for(int i = 0; i < 8; i++) part(me.x + f * (10 + rnd(W.tick + i) * 20), me.y - 6 + rnd(i + W.tick) * 12, f * .5f, -.6f - rnd(i) * .8f, 0, 20, i % 2 ? 0xFFFF8A3A : 0xFFFFD27A, 1, 1.5f);
    if(SV.form == 3 && K == 3) { Shot* s = shot(SH_CRESCENT, me.x + f * 14, me.y - 2, f * 5, 0, 7, 3, 1, 36, 0xFF8AFFC8); s->ret = -1; snd_sfx("swoop"); }
    if(SV.form == 2) burst(me.x + f * 16, me.y - 2, 0xFFC8C0FF, 5, 1.6f, 12, 0, 1, 1.5f);
    if(SV.form == 7 && K == 3) { Shot* s = shot(SH_STAR, me.x + f * 50, me.y - 140, 0, 6, 6, 4, 1, 90, 0xFFFFE6A0); s->tele = 10; }
    if(SV.form == 4) burst(me.x + f * 16, me.y - 2, 0xFFE8FBFF, 6, 1.2f, 16, 0, 1, 1.5f);
}
static void attack_input(Keys* k) {
    if(k->boltP && !me.atk && !me.cast) {
        int cost = SV.form == 2 ? 25 : 33;
        if(me.mana >= cost || MODS[MOD_MANA]) { if(!MODS[MOD_MANA]) me.mana -= cost; me.cast = 16; end_veil();
            if(SV.form == 0) { Shot* s = shot(SH_BOLT, me.x + me.face * 12, me.y - 3, me.face * 6.5f, 0, 5, 5, 1, 70, 0xFF9FFCFF); s->ret = -1; add_shake(5); snd_sfx("bolt"); }
            else cast_form();
            me.vx -= me.face * 1.5f; }
        else { say("NOT ENOUGH MANA — STRIKE FOES TO GATHER IT", 90); snd_sfx("deny"); }
    }
    if(me.atk) { me.atk--; if(me.atk == me.atkHit) do_swing(); }
    if(k->atkP && !me.atk && !me.acd && !me.cast) {
        end_veil(); int kind;
        if(k->u) kind = 4; else if(k->d && !me.on) kind = 5; else { me.combo = me.comboT > 0 ? (me.combo % 3) + 1 : 1; kind = me.combo; }
        me.atkK = kind; me.atk = kind == 3 ? 18 : 15; me.atkHit = me.atk - 3; me.acd = kind == 3 ? 26 : kind <= 3 ? 15 : 16; me.comboT = kind <= 3 ? 30 : 0;
        if(kind == 3) me.vx += me.face * 2.6f;
        if(SV.form == 2) { me.acd = (int)(me.acd * .6f); me.atk = me.atk - 4 < 9 ? 9 : me.atk - 4; me.atkHit = me.atk - 2; } else if(SV.form == 3) me.acd = (int)(me.acd * 1.15f);
        snd_sfx(kind == 3 ? "slash3" : "slash");
    }
}
static void hero_update(Keys* k) {
    Hero* p = &me; float v = W.veil > 0 ? 1.5f : 1;
    if(p->inv) p->inv--; if(p->dcd) p->dcd--; if(p->acd) p->acd--; if(p->comboT) p->comboT--; if(p->hurtT) p->hurtT--; if(p->cast) p->cast--; if(p->land) p->land--; if(p->drop) p->drop--;
    if(MODS[MOD_MANA]) p->mana = 99;
    if(p->bTonic > 0) p->bTonic--; if(p->bSwift > 0) p->bSwift--;
    int dir = (k->r ? 1 : 0) - (k->l ? 1 : 0);
    if(k->heal && p->on && (p->mana >= 33 || MODS[MOD_MANA]) && p->hp < p->maxHp && !p->atk && !p->dash) {
        p->heal++; p->vx *= .6f; if(p->heal % 12 == 1) snd_sfx("healTick"); if(W.tick % 3 == 0) part(p->x + (rnd(W.tick) - .5f) * 16, p->y + 8, 0, -.6f, 0, 30, 0xFF9FFCFF, 1, 1);
        if(p->heal >= 42) { p->heal = 0; p->hp++; if(!MODS[MOD_MANA]) p->mana -= 33; snd_sfx("heal"); burst(p->x, p->y, 0xFF9FFCFF, 20, 1.8f, 30, 0, 1, 1.5f); }
    } else p->heal = 0;
    int healing = p->heal > 0;
    if(!healing) {
        if(p->lock) p->lock--; else { if(dir && !p->atk) p->face = dir; else if(dir && p->atk && p->comboT == 0) p->face = dir; float want = dir * RUN * v * (p->atk && p->on ? .4f : 1); p->vx += (want - p->vx) * (p->on ? .42f : .26f); }
        if(k->dashP && !p->dcd && (p->on || p->airDash) && !p->atk) { if(p->wall) p->face = -p->wall; p->dash = 11; p->dcd = 22; if(!p->on) p->airDash = 0; p->vy = 0; snd_sfx("dash");
            for(int i = 0; i < 6; i++) part(p->x - p->face * 4, p->y + 4 - i * 2, -p->face * (1 + i * .3f), 0, 0, 16, 0xFF9FFCFF, 1, 1); }
        if(k->jumpP) p->buf = 8; else if(p->buf) p->buf--;
        p->coy = p->on ? 7 : (p->coy > 0 ? p->coy - 1 : 0);
        if(p->buf && !p->atk) {
            if(p->on && k->d && tile_p(p->x, p->y + p->hh + 2) == '=' && !blocked(p->x, p->y + 2, p->hw, p->hh)) { p->drop = 12; p->buf = 0; p->on = 0; p->ride = -1; }
            else if(p->coy) { p->vy = -5.3f; p->coy = 0; p->buf = 0; p->dash = 0; p->ride = -1; snd_sfx("jump"); dust(p->x, p->y + p->hh, 4); }
            else if(p->wall) { p->vy = -5.15f; p->face = -p->wall; p->vx = p->face * 3.2f; p->lock = 9; p->buf = 0; p->dj = 1; p->airDash = 1; p->dash = 0; snd_sfx("walljump"); burst(p->x - p->face * 6, p->y, 0xFFC9C9E0, 7, 1, 16, 0, 0, 1.5f); }
            else if(p->dj) { p->vy = -4.9f; p->dj = 0; p->buf = 0; p->dash = 0; snd_sfx("djump"); for(int i = 0; i < 10; i++) { float a = i / 10.f * 6.28f; part(p->x, p->y + 8, cosf(a) * 1.4f, sinf(a) * .5f + .3f, 0, 18, 0xFFC9A0FF, 1, 1); } }
        }
        if(!k->jump && p->vy < -2 && !p->dash) p->vy = -2;
    }
    if(p->dash) { p->dash--; p->vx = p->face * 6.2f * v; p->vy = 0; if(W.tick % 2 == 0) fx(1, p->x, p->y, p->face, 14, 0, 0); }
    else { float hang = k->jump && fabsf(p->vy) < .9f ? .55f : 1; int ff = k->d && !p->on && p->vy > 0; p->vy = fminf(p->vy + GRAV * hang * (ff ? 1.25f : 1), ff ? 7.2f : MAXF); }
    p->glide = 0; if(k->jump && !p->dj && p->vy > 1.25f && !p->wall && !p->dash && !k->d) { p->vy = 1.25f; p->glide = 1; if(W.tick % 4 == 0) part(p->x - p->face * 7, p->y - 2, -p->face * .4f, .2f, 0, 18, 0xFFC9A0FF, 1, 1); }
    p->wall = 0;
    if(!p->on && dir && !p->dash && blocked(p->x + dir * 1.5f, p->y, p->hw, p->hh) && !healing) {
        p->wall = dir; if(p->vy > 1.1f) { p->vy = 1.1f; if(W.tick % 5 == 0) part(p->x + dir * 6, p->y + 8, 0, .3f, 0, 16, 0xFFB0B0C8, 0, 1); } p->dj = 1; p->airDash = 1;
        if(!solid_p(p->x + dir * 8, p->y - p->hh - 1) && solid_p(p->x + dir * 8, p->y - p->hh + 6) && p->vy >= -1) { p->vy = -4.2f; p->wall = 0; }
    }
    if(!move_x(&p->x, p->y, p->hw, p->hh, p->vx)) { p->vx = 0; p->dash = 0; }
    { float bonus = (p->bSwift > 0 ? .4f : 0)
#ifdef HV_PLUS
        + plus_soles() * .12f
#endif
        ; if(bonus > 0 && fabsf(p->vx) > .2f && !p->dash) move_x(&p->x, p->y, p->hw, p->hh, p->vx * bonus); }
    int wasOn = p->on; float vy0 = p->vy;
    if(p->ride >= 0) { /* standing on a moving platform: the platform carries us; only jumping leaves it */ }
    else if(!move_y(p->x, &p->y, p->hw, p->hh, p->vy, p->drop > 0)) { if(p->vy < 0) p->vy = 0; }
    p->on = p->ride >= 0 || grounded(p->x, p->y, p->hw, p->hh, p->drop > 0);
    if(p->on) { if(p->vy > 0) p->vy = 0; p->dj = 1; p->airDash = 1; if(!wasOn && vy0 > 3) { p->land = 8; dust(p->x, p->y + p->hh, 6); snd_sfx("land"); } }
    if(fabsf(p->vx) > .4f && p->on) p->walk++; else p->walk = 0;
    if(p->on && p->walk % 14 == 7) snd_sfx("step");
    if(!healing) attack_input(k);
}

/* ---------------- shots and particles ---------------- */
static int shot_hit_has(Shot* s, int id) { for(int i = 0; i < s->nhit; i++) if(s->hit[i] == id) return 1; return 0; }
static void shot_hit_add(Shot* s, int id) { if(s->nhit < 6) s->hit[s->nhit++] = id; }
static int pierces(Shot* s) { return s->k == SH_LANCE || s->k == SH_SCYTHE || s->k == SH_CRESCENT || s->k == SH_WAVE || s->k == SH_ORB || s->k == SH_STAR; }
static void bomb_burst(float x, float y) {
    burst(x, y, 0xFFFF8A3A, 30, 2.8f, 34, .05f, 1, 2); burst(x, y, 0xFFFFD27A, 16, 1.6f, 26, 0, 1, 1.5f); add_shake(14); snd_sfx("slamBig");
    for(int i = 0; i < MAXFOE; i++) { Foe* e = &W.foes[i]; if(e->used && i != W.host && hypotf(e->x - x, e->y - y) < 46) { hurt_foe(e, 6, x, 1, 1); if(e->used) e->burn = 150; } }
    if(W.boss.on && hypotf(W.boss.x - x, W.boss.y - y) < 46 + W.boss.hw) hurt_boss(6, x);
}
static void shots_update(void) {
    for(int i = 0; i < MAXSHOT; i++) { Shot* s = &W.shots[i]; if(!s->used) continue;
        if(s->tele > 0) { s->tele--; if(s->tele == 0) snd_sfx(s->k == SH_PILLAR ? "pillar" : "fall"); continue; }
        if(s->home > 0 && !s->me) { float a = atan2f(body_y() - s->y, body_x() - s->x), cur = atan2f(s->vy, s->vx), da = a - cur; while(da > 3.14159f) da -= 6.283f; while(da < -3.14159f) da += 6.283f;
            float na = cur + clampf(da, -.04f, .04f), sp = hypotf(s->vx, s->vy); s->vx = cosf(na) * sp; s->vy = sinf(na) * sp; s->home--; }
        if(s->seek && s->me) { Foe* best = NULL; float bd = 140; for(int k = 0; k < MAXFOE; k++) { Foe* e = &W.foes[k]; if(!e->used || k == W.host) continue; float d = hypotf(e->x - s->x, e->y - s->y); if(d < bd) { bd = d; best = e; } }
            if(best && s->seek == 1) { s->vx = lerpf(s->vx, (best->x - s->x) / bd * 3.2f, .08f); s->vy = lerpf(s->vy, (best->y - s->y) / bd * 3.2f, .08f); }
            if(s->seek == 2) { for(int k = 0; k < MAXFOE; k++) { Foe* e = &W.foes[k]; if(!e->used || k == W.host) continue; float d = hypotf(e->x - s->x, e->y - s->y); if(d < 70 && !e->k->armor) { e->x += (s->x - e->x) * .03f; } if(d < 16 && W.tick % 12 == 0) hurt_foe(e, 1, s->x, 1, 1); }
                if(W.boss.on && hypotf(W.boss.x - s->x, W.boss.y - s->y) < 30 && W.tick % 12 == 0) hurt_boss(1, s->x); s->vx *= .985f; } }
        if(s->k == SH_SCYTHE && s->life < 50) { s->vx -= s->ret * .35f; if(fabsf(s->x - me.x) < 10 && fabsf(s->y - me.y) < 14 && s->life < 40) { s->used = 0; continue; } }
        if(s->g) s->vy += s->g;
        s->x += s->vx; s->y += s->vy; s->life--;
        if(s->life <= 0) { if(s->k == SH_BOMB) bomb_burst(s->x, s->y); s->used = 0; continue; }
        if(s->k == SH_PILLAR) {
            float tx, ty, thw, thh; if(foe_target(&tx, &ty, &thw, &thh) && fabsf(tx - s->x) < 9 + thw && ty > s->y - 80 && ty < s->y + 4) hurt_target(1, s->x);
            if(W.tick % 2 == 0) part(s->x + (rnd(W.tick) - .5f) * 12, s->y - rnd(W.tick * 3) * 70, 0, -1.4f, 0, 16, 0xFFFFB347, 1, 1.5f); continue;
        }
        if(s->ground) {
            if(!solid_p(s->x, s->y + s->r + 3) || solid_p(s->x + sgnf(s->vx) * s->r, s->y)) { s->used = 0; continue; }
            if(W.tick % 2 == 0) part(s->x, s->y + 3, 0, -1, 0, 12, s->c, 1, 1.5f);
        } else if(solid_p(s->x, s->y) && s->k != SH_STAR) {
            if(s->me) { int tx = (int)floorf(s->x / T), ty = (int)floorf(s->y / T); PGate* Gt = gate_at(tx, ty);
                if(Gt) hit_gate(Gt, s->k == SH_FIRE ? 1 : (s->k == SH_SOUL || s->k == SH_CRESCENT) ? 3 : s->k == SH_LANCE ? 2 : -1);
                if(s->k == SH_ICE) for(int dy = 0; dy < 5; dy++) { if(tile_at(tx, ty + dy) == '~' && tile_at(tx, ty + dy - 1) != '~') { freeze(tx, ty + dy); break; } } }
            if(s->k == SH_BOMB) bomb_burst(s->x, s->y);
            s->used = 0; burst(s->x, s->y, s->c, 6, 1.2f, 14, 0, 1, 1.5f);
            if(s->k == SH_GLOB || s->k == SH_LOCK) { for(int d = -1; d <= 1; d += 2) { Shot* w = shot(SH_WAVE, s->x, floorf(s->y / T) * T - 5, d * 2.4f, 0, 5, 1, 0, 40, s->k == SH_GLOB ? 0xFFFF8A3A : 0xFFFFD27A); w->ground = 1; } if(s->k == SH_LOCK) slam_fx(s->x, s->y, 0); }
            continue;
        }
        if(s->k == SH_STAR && s->y > W.MH * T) { s->used = 0; continue; }
        if(s->me) {
            if(s->k == SH_LANCE) for(int c = 0; c < W.ncrys; c++) if(!W.crys[c].on && fabsf(W.crys[c].x - s->x) < 12 && fabsf(W.crys[c].y - s->y) < 14) charge_crystal(&W.crys[c]);
            if(s->k == SH_ICE) { int tx = (int)floorf(s->x / T), ty = (int)floorf(s->y / T); for(int dy = 0; dy < 5; dy++) { if(tile_at(tx, ty + dy) == '~' && tile_at(tx, ty + dy - 1) != '~') { freeze(tx, ty + dy); s->used = 0; break; } if(solid_t(tx, ty + dy)) break; } if(!s->used) continue; }
            for(int k = 0; k < MAXFOE; k++) { Foe* e = &W.foes[k]; if(!e->used || k == W.host) continue; int id = k * 64 + (e->gen & 63);
                if(pierces(s) && shot_hit_has(s, id)) continue;
                if(fabsf(e->x - s->x) < e->hw + s->r && fabsf(e->y - s->y) < e->hh + s->r) {
                    if(s->k == SH_BOMB) { bomb_burst(s->x, s->y); s->used = 0; break; }
                    if(s->k == SH_ORB) continue;
                    g_hero_hit = W.host < 0; hurt_foe(e, s->dmg, s->x - s->vx * 3, s->k == SH_BOLT, 0); g_hero_hit = 0;
                    if(e->used && s->k == SH_ICE) e->frz = 110; if(e->used && s->k == SH_FIRE) e->burn = 120;
                    if(pierces(s)) shot_hit_add(s, id); else { s->used = 0; break; } }
            }
            if(s->used && W.boss.on && !W.boss.dead && fabsf(W.boss.x - s->x) < W.boss.hw + s->r && fabsf(W.boss.y - s->y) < W.boss.hh + s->r && !shot_hit_has(s, 9999) && s->k != SH_ORB) {
                if(s->k == SH_BOMB) { bomb_burst(s->x, s->y); s->used = 0; continue; }
                g_hero_hit = W.host < 0; hurt_boss(s->dmg, s->x - s->vx * 3); g_hero_hit = 0; if(pierces(s)) shot_hit_add(s, 9999); else s->used = 0; }
        } else {
            float tx, ty, thw, thh;
            if(foe_target(&tx, &ty, &thw, &thh) && !(s->from >= 0 && s->from == W.host) && fabsf(tx - s->x) < thw + s->r - 1 && fabsf(ty - s->y) < thh + s->r - 1) { hurt_target(s->dmg, s->x - s->vx * 4); s->used = 0; }
        }
    }
}
static void parts_update(void) {
    int n = 0; for(int i = 0; i < W.npart; i++) { Part* q = &W.parts[i]; q->x += q->vx; q->y += q->vy; q->vy += q->g; if(--q->t > 0) W.parts[n++] = *q; } W.npart = n;
    for(int i = 0; i < MAXFX; i++) if(W.fxs[i].t > 0) W.fxs[i].t--;
}

/* ---------------- bosses ---------------- */
static void spawn_boss(const char* id, float x, float feetY) {
    Boss* b = &W.boss; memset(b, 0, sizeof *b); b->on = 1; snprintf(b->id, 12, "%s", id);
    if(!strcmp(id, "warden")) { b->hp = 64; b->hw = 15; b->hh = 27; b->p2 = .35f; }
    else if(!strcmp(id, "colossus")) { b->hp = 150; b->hw = 22; b->hh = 35; b->p2 = .5f; }
    else { b->hp = 180; b->hw = 9; b->hh = 20; b->p2 = .5f; b->fly = 1; }
    b->max = b->hp; b->x = x; b->y = feetY - b->hh - .5f; b->ground = feetY; b->face = -1; b->phase = 1; b->intro = 1;
}
static ArenaDef* AR(void) { return W.arena >= 0 ? &W.cd->ar[W.arena] : NULL; }
static void finish_arena(int a);
static void boss_outro_done(void) { finish_arena(W.arena); }
static void boss_defeat(void) {
    Boss* b = &W.boss; b->dead = 1; b->hp = 0; b->st = 99; b->at = 0; hit_stop(30); add_shake(30); snd_sfx("bossDown"); burst(b->x, b->y, 0xFFFFFFFF, 40, 3, 50, .02f, 1, 1.5f);
    for(int i = 0; i < MAXSHOT; i++) if(W.shots[i].used && !W.shots[i].me) W.shots[i].used = 0;
    for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && i != W.host) kill_foe(&W.foes[i]);
#ifdef HV_PLUS
    plus_glim(40, b->x, b->y - 20);
#endif
    if(!strcmp(b->id, "warden")) grant_power(1, 1); else if(!strcmp(b->id, "colossus")) { grant_power(5, 1); if(SV.masks < 10) { SV.masks++; me.maxHp = 5 + SV.masks; me.hp = me.maxHp; } } else grant_power(8, 1);
}
static void p2_done(void) { W.boss.st = 0; W.boss.at = 0; ArenaDef* a = AR(); say(a && a->card[0][0] ? "THE REGENT RISES AGAIN" : "THE REGENT RISES AGAIN", 100); }
static void boss_phase_check(void) {
    Boss* b = &W.boss;
    if(b->phase == 1 && b->hp <= b->max * b->p2) { b->phase = 2; b->st = 1; b->at = 0; add_shake(24); snd_sfx("roar");
        if(!strcmp(b->id, "corvin")) { ArenaDef* a = AR(); b->st = 2; if(a && a->p2.n) talk_start(&a->p2, p2_done); else p2_done(); }
        else say(!strcmp(b->id, "warden") ? "THE WARDEN RAGES" : "THE MOLTEN CORE SPLITS OPEN", 100); }
}
/* boss states: 0 idle, 1 roar, 2 trans, then per boss */
enum { B_IDLE, B_ROAR, B_TRANS, B_SWW, B_SW, B_CROUCH, B_AIR, B_SLAM, B_THW, B_REC, B_SLW, B_SL, B_SPEW, B_CHW, B_CH, B_STAG, B_FAN, B_RAIN, B_HOMING, B_SUMMON, B_TOUT, B_TIN, B_DASHW, B_DASH };
static void boss_hit(float x, float y, float w, float h, int d) { float tx, ty, thw, thh; if(foe_target(&tx, &ty, &thw, &thh) && in_rect(tx, ty, thw, thh, x, y, w, h)) hurt_target(d, W.boss.x); }
static void boss_update(void) {
    Boss* b = &W.boss; ArenaDef* A = AR(); if(b->frz > 0 && !b->dead) { b->frz--; return; } b->at++; if(b->flash) b->flash--;
    float tx, ty, thw, thh; if(!foe_target(&tx, &ty, &thw, &thh)) { tx = body_x(); ty = body_y(); }
    float dx = tx - b->x, adx = fabsf(dx), fast = b->phase == 2 ? .92f : 1.25f;
    if(!b->fly) { b->vy = fminf(b->vy + GRAV, 7); if(!move_y(b->x, &b->y, b->hw, b->hh, b->vy, 0)) b->vy = 0; b->onG = grounded(b->x, b->y, b->hw, b->hh, 0); if(b->onG && b->vy > 0) b->vy = 0; }
    if(b->dead) {
        if(!strcmp(b->id, "colossus") && b->at % 6 == 0 && b->at < 90) burst(b->x + (rnd(b->at) - .5f) * 40, b->y + (rnd(b->at * 3) - .5f) * 50, 0xFFFF8A3A, 10, 2, 30, .05f, 1, 1.5f);
        if(b->at == 90) { if(A && A->outro.n) talk_start(&A->outro, boss_outro_done); else finish_arena(W.arena); }
        return;
    }
    if(b->intro) return;
    if(b->st != B_STAG && b->ghost <= 0) { float t2x, t2y, t2w, t2h; if(foe_target(&t2x, &t2y, &t2w, &t2h) && fabsf(b->x - t2x) < b->hw + t2w && fabsf(b->y - t2y) < b->hh + t2h && b->st != B_TRANS) hurt_target(1, b->x); }
    float L = A ? A->x0 * T : 0, R = A ? A->x1 * T : W.MW * T, top = A ? A->top * T : 0;
    int sd = sgnf(dx) ? sgnf(dx) : b->face;
    if(!strcmp(b->id, "warden")) switch(b->st) {
        case B_ROAR: if(b->at > 50) { b->st = B_IDLE; b->at = 0; } break;
        case B_IDLE: b->face = sd; if(adx > 70 && b->at < 70) { if(move_x(&b->x, b->y, b->hw, b->hh, b->face * 1.1f)) b->walk++; } else b->walk = 0;
            if(b->at > (b->phase == 2 ? 44 : 72)) { float r = rnd(W.tick * 1.7f); b->walk = 0; b->at = 0; b->st = adx < 100 && r < .55f ? B_SWW : (b->phase == 2 && r > .7f ? B_THW : B_CROUCH); } break;
        case B_SWW: if(b->at >= 46 * fast) { b->st = B_SW; b->at = 0; snd_sfx("chain"); } break;
        case B_SW: if(b->at >= 2 && b->at <= 10) boss_hit(b->x + b->face * 40, b->y + b->hh - 14, 78, 26, 1); if(b->at == 4) add_shake(6); if(b->at >= 18) { b->st = B_REC; b->at = 0; } break;
        case B_CROUCH: b->face = sd; if(b->at >= 36 * fast) { b->st = B_AIR; b->at = 0; b->vy = -6.6f; b->vx = clampf(dx / 46, -4.2f, 4.2f); b->onG = 0; snd_sfx("leap"); } break;
        case B_AIR: move_x(&b->x, b->y, b->hw, b->hh, b->vx); if(b->onG && b->at > 4) { b->st = B_SLAM; b->at = 0; slam_fx(b->x, b->y + b->hh, 1); boss_hit(b->x, b->y + b->hh - 10, 52, 22, 1);
            if(b->phase == 2) for(int s = -1; s <= 1; s += 2) { Shot* w = shot(SH_WAVE, b->x + s * 18, b->y + b->hh - 5, s * 2.6f, 0, 6, 1, 0, 70, 0xFFFFD27A); w->ground = 1; } } break;
        case B_SLAM: if(b->at >= 26) { b->st = B_REC; b->at = 0; } break;
        case B_THW: b->face = sd; if(b->at >= 40 * fast) { b->st = B_REC; b->at = 0; Shot* s = shot(SH_LOCK, b->x + b->face * 20, b->y - 20, dx / 48, -5.2f, 7, 1, 0, 200, 0xFFFFD27A); s->g = .2f; snd_sfx("throw"); } break;
        case B_REC: if(b->at >= (b->phase == 2 ? 40 : 60)) { b->st = B_IDLE; b->at = 0; } break;
    }
    else if(!strcmp(b->id, "colossus")) { float gy = b->y + b->hh; switch(b->st) {
        case B_ROAR: if(b->at > 60) { b->st = B_IDLE; b->at = 0; } break;
        case B_IDLE: b->face = sd; if(adx > 90 && b->at < 60) { if(move_x(&b->x, b->y, b->hw, b->hh, b->face * .8f)) b->walk++; } else b->walk = 0;
            if(b->at > (b->phase == 2 ? 30 : 50)) { float r = rnd(W.tick * 2.3f); b->at = 0; b->walk = 0; b->st = r < .4f ? B_SLW : r < .7f ? B_SPEW : B_CHW; } break;
        case B_SLW: if(b->at >= 40 * fast) { b->st = B_SL; b->at = 0; slam_fx(b->x + b->face * 40, gy, 1); boss_hit(b->x + b->face * 40, gy - 16, 64, 32, 1); int n = b->phase == 2 ? 5 : 3;
            for(int i = 0; i < n; i++) { Shot* s = shot(SH_PILLAR, clampf(tx + (i - (n - 1) / 2.f) * 44, L + 24, R - 8), gy, 0, 0, 8, 1, 0, 34, 0xFFFFB347); s->tele = 42 + i * 4; } } break;
        case B_SL: if(b->at >= 30) { b->st = B_REC; b->at = 0; } break;
        case B_SPEW: b->face = sd; if(b->at % (b->phase == 2 ? 5 : 8) == 0 && b->at < 50) { Shot* s = shot(SH_GLOB, b->x + b->face * 12, b->y - b->hh + 18, clampf(dx / 52 + (rnd(b->at + W.tick) - .5f) * 1.6f, -4.5f, 4.5f), -4.2f - rnd(b->at * 7) * 1.5f, 4, 1, 0, 200, 0xFFFF8A3A); s->g = .17f; s->parry = 1; snd_sfx("glob"); }
            if(b->at >= 56) { b->st = B_REC; b->at = 0; } break;
        case B_CHW: b->face = sd; if(b->at >= 30 * fast) { b->st = B_CH; b->at = 0; snd_sfx("charge"); } break;
        case B_CH: boss_hit(b->x, b->y, b->hw * 2 + 6, b->hh * 2, 1); if(b->at % 10 == 0) slam_fx(b->x - b->face * 10, gy, 0);
            if(!move_x(&b->x, b->y, b->hw, b->hh, b->face * (b->phase == 2 ? 5 : 4.3f)) || b->at > 110) { b->st = B_STAG; b->at = 0; slam_fx(b->x + b->face * 20, gy, 1); add_shake(26);
                for(int i = 0; i < (b->phase == 2 ? 8 : 5); i++) { float x = L + 24 + rnd(W.tick + i * 13) * (R - L - 40); Shot* s = shot(SH_ROCK, x, top + 8, 0, 2, 6, 1, 0, 160, 0xFF8A7060); s->g = .22f; s->tele = 30 + i * 8; } } break;
        case B_STAG: if(b->at >= 70) { b->st = B_IDLE; b->at = 0; } break;
        case B_REC: if(b->at >= (b->phase == 2 ? 26 : 40)) { b->st = B_IDLE; b->at = 0; } break; } }
    else { /* corvin */
        float gy = b->ground, hy = gy - b->hh - (b->phase == 2 ? 34 : 18) + sinf(W.tick / 30.f) * 4;
        #define HOVER(px) do { b->y = lerpf(b->y, hy, .06f); b->x = lerpf(b->x, clampf(px, L + 30, R - 14), .03f); } while(0)
        #define HOVER0() do { b->y = lerpf(b->y, hy, .06f); } while(0)
        switch(b->st) {
        case B_TRANS: case B_ROAR: HOVER0(); if(b->st == B_ROAR && b->at > 40) { b->st = B_IDLE; b->at = 0; } break;
        case B_IDLE: b->face = sd; HOVER(tx - sgnf(dx) * (adx < 70 ? 120 : 95));
            if(b->at > (b->phase == 2 ? 34 : 52)) { float r = rnd(W.tick * 3.1f); b->at = 0;
                b->st = b->phase == 1 ? (r < .4f ? B_FAN : r < .7f ? B_RAIN : B_TOUT) : (r < .3f ? B_HOMING : r < .55f ? B_RAIN : r < .85f ? B_TOUT : B_SUMMON); b->dashes = b->phase == 2 ? 2 : 1; } break;
        case B_FAN: HOVER0(); b->face = sd; if(b->at == 26) { float a0 = atan2f(ty - b->y, dx); for(int i = -2; i <= 2; i++) { float a = a0 + i * .26f; Shot* s = shot(SH_ORB, b->x + b->face * 10, b->y - 4, cosf(a) * 2.6f, sinf(a) * 2.6f, 4, 1, 0, 160, 0xFFFF4A5E); s->parry = 1; } snd_sfx("orb"); }
            if(b->at >= 50) { b->st = B_REC; b->at = 0; } break;
        case B_RAIN: HOVER0(); if(b->at == 30) { int n = b->phase == 2 ? 10 : 6; float w = R - L, off = rnd(W.tick) * w / n;
                for(int i = 0; i < n; i++) { Shot* s = shot(SH_SHARDFALL, L + 16 + fmodf(off + i * w / n, w - 24), top + 10, 0, 5.5f, 4, 1, 0, 120, 0xFF8FF8FF); s->tele = 40 + (i % 3) * 10; } snd_sfx("rain"); }
            if(b->at >= 60) { b->st = B_REC; b->at = 0; } break;
        case B_HOMING: HOVER0(); b->face = sd; if(b->at == 30) { for(int i = 0; i < 3; i++) { float a = -1.57f + (i - 1) * .9f; Shot* s = shot(SH_ORB, b->x, b->y - 8, cosf(a) * 1.9f, sinf(a) * 1.9f, 5, 1, 0, 240, 0xFFFF4A5E); s->home = 150; s->parry = 1; } snd_sfx("orb"); }
            if(b->at >= 56) { b->st = B_REC; b->at = 0; } break;
        case B_SUMMON: HOVER0(); if(b->at == 30) { int alive = 0; for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && W.foes[i].kind == 'w') alive++; for(int i = alive; i < 2; i++) spawn_foe('w', b->x + (i ? -40 : 40), b->y - 10, 1); snd_sfx("summon"); }
            if(b->at >= 50) { b->st = B_REC; b->at = 0; } break;
        case B_TOUT: b->ghost = fminf(1, b->at / 18.f); if(b->at >= 18) { int side = dx > 0 ? -1 : 1; b->x = clampf(tx + side * -96, L + 30, R - 14); if(fabsf(b->x - tx) < 60) b->x = clampf(tx + side * 96, L + 30, R - 14);
                b->y = clampf(ty, gy - 70, gy - b->hh - 2); b->face = sgnf(tx - b->x) ? sgnf(tx - b->x) : 1; b->st = B_TIN; b->at = 0; snd_sfx("tele"); } break;
        case B_TIN: b->ghost = 1 - b->at / 18.f; if(b->at >= 18) { b->ghost = 0; b->st = B_DASHW; b->at = 0; b->dy = ty; } break;
        case B_DASHW: b->face = sgnf(tx - b->x) ? sgnf(tx - b->x) : b->face; if(b->at >= 26 * fast) { b->st = B_DASH; b->at = 0; snd_sfx("dashBoss"); } break;
        case B_DASH: { int ok = move_x(&b->x, b->y, b->hw, b->hh, b->face * 6.5f); boss_hit(b->x, b->y, b->hw * 2 + 8, b->hh * 2, 1); if(W.tick % 2 == 0) fx(2, b->x, b->y, b->face, 16, 0, 0);
            if(!ok || b->at > 36) { b->at = 0; if(--b->dashes > 0) b->st = B_TOUT; else b->st = B_REC; } break; }
        case B_REC: HOVER0(); if(b->at >= (b->phase == 2 ? 22 : 36)) { b->st = B_IDLE; b->at = 0; } break;
        }
        #undef HOVER
        #undef HOVER0
    }
}

/* ---------------- arenas ---------------- */
static void close_gates(ArenaDef* a, int on) { for(int g = 0; g < a->ng; g++) for(int k = 0; k < a->gates[g][2]; k++) { int x = a->gates[g][0], y = a->gates[g][1] + k; if(x >= 0 && x < W.MW && y >= 0 && y < W.MH) W.gates[y * W.MW + x] = (u8)on; } }
static void boss_go(void) { ArenaDef* a = AR(); W.boss.intro = 0; if(a) { snprintf(W.card[0], 64, "%s", a->card[0]); snprintf(W.card[1], 64, "%s", a->card[1]); W.cardT = 200; } snd_sfx("roar"); snd_music("boss"); }
static void start_arena(int ai) {
    ArenaDef* a = &W.cd->ar[ai]; W.art[ai].state = 1; W.arena = ai; close_gates(a, 1); snd_sfx("gate"); add_shake(8);
    W.camB = 1; W.camB0 = a->x0 * T; W.camB1 = (a->x1 + 1) * T;
    if(a->boss[0]) {
        spawn_boss(a->boss, a->bx * T + 8, a->by * T + 16); W.boss.face = sgnf(me.x - W.boss.x) ? sgnf(me.x - W.boss.x) : -1; end_veil();
        if(W.met & (1u << ai)) boss_go(); else { W.met |= 1u << ai; if(a->intro.n) talk_start(&a->intro, boss_go); else boss_go(); }
    } else { W.art[ai].wave = -1; W.art[ai].waitT = 40; say(a->label[0] ? a->label : "THE DOORS SEAL", 90); }
}
static void the_end(void);
static void finish_arena(int ai) {
    if(ai < 0) return;
    ArenaDef* a = &W.cd->ar[ai]; W.art[ai].state = 2; W.cleared |= 1u << ai; close_gates(a, 0); W.arena = -1; W.camB = 0; snd_sfx("open"); W.boss.on = 0;
    snd_music(W.cd->music);
    if(a->final) { the_end(); return; }
    if(a->sx >= 0 && !W.shard) { set_tile(a->sx, a->sy, '*'); burst(a->sx * T + 8, a->sy * T + 8, 0xFF9FFCFF, 30, 2.4f, 40, 0, 1, 1.5f); } else say("THE WAY OPENS", 90);
    extern void inf_save_progress(void); inf_save_progress();
}
static void arena_update(void) {
    for(int i = 0; i < W.cd->na; i++) { ArenaDef* a = &W.cd->ar[i];
        if(W.art[i].state == 0 && W.host < 0 && !W.deadT) { float tx = me.x / T, ty = me.y / T; if(tx > a->x0 + 1.6f && tx < a->x1 - .6f && ty > a->top && ty < a->bot) start_arena(i); } }
    ArenaDef* a = AR(); if(!a || a->boss[0]) return;
    ArenaRT* r = &W.art[W.arena]; int alive = 0; for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && W.foes[i].arena == W.arena) alive = 1;
    if(!alive) { if(r->waitT > 0) { r->waitT--; return; } r->wave++; if(r->wave >= a->nw) { finish_arena(W.arena); return; }
        for(int k = 0; k < a->wn[r->wave]; k++) { WSpawn* s = &a->w[r->wave][k]; Foe* f = spawn_foe(s->k, s->x * T + 8, s->y * T + 16, 1); if(f) { f->arena = W.arena; burst(f->x, f->y, 0xFFC9A0FF, 16, 1.8f, 30, 0, 1, 1.5f); } }
        r->waitT = 50; snd_sfx("summon"); }
}
static void arena_clamp(void) {
    ArenaDef* a = AR(); if(!a || W.art[W.arena].state != 1) return;
    float L = a->x0 * T, R = (a->x1 + 1) * T;
    for(int g = 0; g < a->ng; g++) { int gx = a->gates[g][0]; if(gx <= a->x0 + 1) L = fmaxf(L, (gx + 1) * T); if(gx >= a->x1 - 1) R = fminf(R, gx * T); }
    if(W.host >= 0) { Foe* h = &W.foes[W.host]; if(h->x - h->hw < L) h->x = L + h->hw; if(h->x + h->hw > R) h->x = R - h->hw; me.x = h->x; me.y = h->y; }
    else { if(me.x - me.hw < L) { me.x = L + me.hw; if(me.vx < 0) me.vx = 0; } if(me.x + me.hw > R) { me.x = R - me.hw; if(me.vx > 0) me.vx = 0; } }
}

/* ---------------- chests, shrines, stones, shard, gate ---------------- */
void open_chest(Chest* c) {
    if(c->open) return; c->open = 1; snd_sfx("open");
#ifdef HV_PLUS
    plus_glim(10, c->x, c->y - 14);
#endif burst(c->x, c->y - 8, 0xFFFFD27A, 24, 2, 34, 0, 1, 1.5f);
    if(W.cd->idx >= 0 && W.cd->idx < 64) SV.chests[W.cd->idx] |= (u8)(1 << c->id);
    int idx = W.cd->idx; int power = -1;
    if(idx == 2 && c->id == 0) power = 2; else if(idx == 6 && c->id == 0) power = 4; else if(idx == 7 && c->id == 0) power = 6; else if(idx == 8 && c->id == 0) power = 7;
    if(power >= 0 && !(SV.powers & (1u << power))) grant_power(power, 1);
    else if(SV.masks < 10) { SV.masks++; me.maxHp = 5 + SV.masks; me.hp = me.maxHp; snprintf(W.card[0], 64, "MASK VESSEL"); snprintf(W.card[1], 64, "You can bear one more wound"); W.cardT = 200; snd_sfx("shard"); }
    int it = 1 + (int)(rnd(c->x * 3.1f + idx) * 4); if(it >= IT_COUNT) it = 1;
    if(bag_add(it)) { char b[64]; snprintf(b, 64, "FOUND: %s", ITEM_NAME[it]); say(b, 120); }
    save_write();
}
static void after_shard(void) { say("THE GATE AWAITS", 120); }
static void interact(Keys* k) {
    if(W.host >= 0 || W.deadT) return;
    char c = tile_p(me.x, me.y);
    if(c == '*') { set_tile((int)floorf(me.x / T), (int)floorf(me.y / T), '.'); W.shard = 1; snd_sfx("shard"); burst(me.x, me.y, 0xFF9FFCFF, 36, 2.8f, 50, 0, 1, 1.5f); add_shake(10); hit_stop(10);
        extern void inf_save_progress(void); inf_save_progress();
        if(W.cd->after.n) talk_start(&W.cd->after, after_shard); else after_shard(); }
    if(W.has_exit && fabsf(me.x - W.exitx) < 10 && fabsf(me.y - W.exity) < 16) {
        if(W.shard || W.cd->bonus || W.mode == 2) next_chapter(); else if(!W.toastT) say("THE GATE WANTS A SHARD OF YOUR CROWN", 100);
    }
    for(int i = 0; i < W.nshrine; i++) { Shrine* s = &W.shrines[i];
        if(fabsf(me.x - s->x) < 14 && fabsf(me.y - s->y) < 16 && me.on) {
            if(W.mode == 2) continue;   /* the Arcade: candles do not mend; sparks come back once a stretch */
            if(!s->lit || W.shrine != s->i) { s->lit = 1; W.lit |= 1u << s->i; W.shrine = s->i; me.hp = me.maxHp; snd_sfx("shrine"); burst(s->x, s->y - 6, 0xFFFFD27A, 26, 1.6f, 40, -.01f, 1, 1.5f); say("THE CANDLE REMEMBERS YOU", 110);
                extern void inf_save_progress(void); inf_save_progress(); }
            else if(me.hp < me.maxHp && W.tick % 30 == 0) { me.hp++; snd_sfx("healTick"); }
        } }
    for(int i = 0; i < W.nstone; i++) { Stone* s = &W.stones[i]; s->near = fabsf(me.x - s->x) < 16 && fabsf(me.y - s->y) < 18;
        if(s->near && k->uP && me.on && s->i < W.cd->nl) { static Talk lt; static Line ll; snprintf(ll.who, 12, "echo"); ll.text = W.cd->lore[s->i]; lt.n = 1; lt.l = &ll; snd_sfx("read"); talk_start(&lt, NULL); } }
    for(int i = 0; i < W.nchest; i++) { Chest* ch = &W.chests[i]; if(!ch->open && k->uP && fabsf(me.x - ch->x) < 16 && fabsf(me.y - (ch->y - 8)) < 18) open_chest(ch); if(ch->open && ch->lid < 1) ch->lid += .08f; }
}

/* ---------------- moving platforms ---------------- */
#define MV_W 40
#define MV_H 6
#define MV_R 48
static void mover_place(Mover* m) {
    if(m->k == 0) { m->x = m->ax + sinf(m->a) * MV_R - MV_W / 2; m->y = m->ay; }
    else if(m->k == 1) { m->x = m->ax - MV_W / 2; m->y = m->ay + sinf(m->a) * MV_R; }
    else { m->x = m->ax + cosf(m->a) * MV_R - MV_W / 2; m->y = m->ay + sinf(m->a) * MV_R; }
}
static void movers_before(void) {
    for(int i = 0; i < W.nmover; i++) { Mover* m = &W.movers[i]; m->px = m->x; m->py = m->y; m->a += m->sp; mover_place(m); float dx = m->x - m->px;
        if(W.host < 0 && me.ride == i) {
            if(me.x + me.hw * .6f > m->x && me.x - me.hw * .6f < m->x + MV_W && !blocked(me.x + dx, m->y - me.hh - .5f, me.hw, me.hh)) { me.x += dx; me.y = m->y - me.hh - .5f; }
            else me.ride = -1;
        } }
}
static void movers_after(void) {
    if(W.host >= 0) return;
    int on = -1;
    if(!(me.drop > 0) && me.vy >= 0) for(int i = 0; i < W.nmover; i++) { Mover* m = &W.movers[i]; float feet = me.y + me.hh;
        if(me.x + me.hw * .6f > m->x && me.x - me.hw * .6f < m->x + MV_W && feet >= m->y - 1.5f && feet <= m->y + fmaxf(6, me.vy + 3) && feet - me.vy <= fmaxf(m->y, m->py) + 2) { on = i; break; } }
    if(on >= 0) { int land = me.ride < 0 && me.vy > 3; me.y = W.movers[on].y - me.hh - .5f; me.vy = 0; me.on = 1; me.coy = 7; me.dj = 1; me.airDash = 1; me.ride = on; if(land) { me.land = 8; snd_sfx("land"); } }
    else if(me.ride >= 0) { Mover* m = &W.movers[me.ride]; if(!(me.x + me.hw * .6f > m->x && me.x - me.hw * .6f < m->x + MV_W && fabsf(me.y + me.hh - m->y) < 3)) me.ride = -1; }
}

/* ---------------- loading ---------------- */
void world_load(ChapDef* cd, int keep) {
    Theme* oldth = W.th;
    free(W.map); free(W.gates);
    int mode = W.mode; int aseg = W.arc_seg, akills = W.arc_kills, abase = W.arc_base, at = W.arc_t;
    int shrine = keep ? W.shrine : -1, shard = keep ? W.shard : 0; u32 lit = keep ? W.lit : 0, cleared = keep ? W.cleared : 0, met = keep ? W.met : 0;
    memset(&W, 0, sizeof W);
    W.mode = mode; W.arc_seg = aseg; W.arc_kills = akills; W.arc_base = abase; W.arc_t = at;
    W.shrine = shrine; W.shard = shard; W.lit = lit; W.cleared = cleared; W.met = met;
    if(cd->act || cd->bonus) shard = 1;   /* only the main chapters hide a shard; their parts and the trials open freely */
    W.cd = cd; W.th = &THM[cd->theme]; W.MW = cd->w; W.MH = cd->h; W.host = -1; W.arena = -1;
    if(oldth && oldth != W.th) { char p[24]; snprintf(p, 24, "bg_%s", oldth->name); dat_tex_drop(p); }
    W.map = malloc(W.MW * W.MH); memcpy(W.map, cd->rows, W.MW * W.MH); W.gates = calloc(W.MW * W.MH, 1);
    for(int i = 0; i < cd->na; i++) W.art[i].state = (W.cleared & (1u << i)) ? 2 : 0;
    NICE = 0; gate_hint = 0;
    float sx = 40, sy = 40; int si = 0, ri = 0, ci = 0;
    for(int y = 0; y < W.MH; y++) { int run = -1;
        for(int x = 0; x <= W.MW; x++) {
            char c = x < W.MW ? W.map[y * W.MW + x] : 0; float px = x * T + 8, py = y * T + 8;
            if(c == 'F') { if(run < 0) run = x; W.map[y * W.MW + x] = '='; continue; }
            if(run >= 0) { if(W.nfall < 32) { Fall* F = &W.falls[W.nfall++]; F->y = y; F->x0 = run; F->x1 = x - 1; } run = -1; }
            if(!c) break;
            if(c == 'S') { sx = px; sy = y * T + 6.5f; W.map[y * W.MW + x] = '.'; }
            else if(c == 'C' && W.nshrine < 16) { Shrine* s = &W.shrines[W.nshrine++]; s->x = px; s->y = py; s->i = si; s->lit = (W.lit >> si) & 1; si++; W.map[y * W.MW + x] = '.'; }
            else if(c == 'r' && W.nstone < 16) { Stone* s = &W.stones[W.nstone++]; s->x = px; s->y = py; s->i = ri++; W.map[y * W.MW + x] = '.'; }
            else if(c == 't') { if(W.ntorch < 64) { W.torches[W.ntorch][0] = px; W.torches[W.ntorch][1] = py; W.ntorch++; } W.map[y * W.MW + x] = '.'; }
            else if(c == '>') { W.exitx = px; W.exity = py; W.has_exit = 1; }
            else if(c == '*' && W.shard) W.map[y * W.MW + x] = '.';
            else if(c == 'H') { if(W.nchest < 8) { Chest* ch = &W.chests[W.nchest]; ch->x = px; ch->y = (y + 1) * T; ch->id = ci; ch->open = cd->idx >= 0 && cd->idx < 64 && (SV.chests[cd->idx] >> ci & 1); ch->lid = ch->open; W.nchest++; } ci++; W.map[y * W.MW + x] = '.'; }
            else if((c == 'v' || c == 'G' || c == 'D') && W.npg < 96) { PGate* g = &W.pg[W.npg++]; g->x = x; g->y = y; g->type = c; g->t = 0; W.map[y * W.MW + x] = 'x'; }
            else if(c == 'Z' && W.ncrys < 8) { Crystal* k = &W.crys[W.ncrys++]; k->x = px; k->y = py; k->on = 0; W.map[y * W.MW + x] = '.'; }
            else if((c == 'M' || c == 'V' || c == 'O') && W.nmover < 22) { W.map[y * W.MW + x] = '.'; float ph = rnd(x * 3.7f + y) * 6.28f;
                if(c == 'M') { Mover* m = &W.movers[W.nmover++]; m->k = 0; m->ax = px; m->ay = y * T; m->a = ph; m->sp = 6.283f / 260; }
                else if(c == 'V') { Mover* m = &W.movers[W.nmover++]; m->k = 1; m->ax = px; m->ay = y * T; m->a = ph; m->sp = 6.283f / 240; }
                else for(int q = 0; q < 3 && W.nmover < 24; q++) { Mover* m = &W.movers[W.nmover++]; m->k = 2; m->ax = px; m->ay = y * T + 8; m->a = q * 2.094f; m->sp = 6.283f / 420; } }
            else if(ek_of(c) && c != 'v') {
                int inboss = 0; for(int i = 0; i < cd->na; i++) { ArenaDef* a = &cd->ar[i]; if(a->boss[0] && x >= a->x0 && x <= a->x1 && y >= a->top && y < a->bot) inboss = 1; }
                if(!inboss) spawn_foe(c, px, y * T + 16, 0);
                W.map[y * W.MW + x] = '.';
            }
        } }
    for(int i = 0; i < W.nmover; i++) { mover_place(&W.movers[i]); W.movers[i].px = W.movers[i].x; W.movers[i].py = W.movers[i].y; }
    float spx = sx, spy = sy; for(int i = 0; i < W.nshrine; i++) if(W.shrines[i].i == W.shrine) { spx = W.shrines[i].x; spy = W.shrines[i].y - 1.5f; }
    W.startx = sx; W.starty = sy;
    float mana = keep ? me.mana : 0;
    memset(&me, 0, sizeof me); memset(SPX, 0, sizeof SPX);
    me.x = spx; me.y = spy; me.hw = 5; me.hh = 9; me.face = 1; me.dj = me.airDash = 1; me.inv = 60; me.maxHp = 5 + SV.masks; me.hp = me.maxHp; me.mana = mana; me.safex = spx; me.safey = spy; me.ride = -1; me.spc = 3;
    for(int i = 0; i < cd->na; i++) { ArenaDef* a = &cd->ar[i]; if(a->boss[0] && W.art[i].state == 2 && a->sx >= 0 && !W.shard) set_tile(a->sx, a->sy, '*'); }
    /* snap camera */
    W.look = 0; W.camx = clampf(me.x - SW / 2, 0, fmaxf(0, W.MW * T - SW)); W.camy = clampf(me.y - SH * .56f, 0, fmaxf(0, W.MH * T - SH));
    snd_music(cd->music);
}

/* ---------------- talking ---------------- */
void talk_start(Talk* t, void (*done)(void)) { if(!t || !t->n) { if(done) done(); return; } TALKING = 1; talkT = t; talkL = 0; talkTyped = 0; talkDone = done; }
Talk* talk_cur(int* line, float* typed) { if(!TALKING) return NULL; *line = talkL; *typed = talkTyped; return talkT; }
void talk_tick(void) {
    if(!TALKING) return;
    const char* s = talkT->l[talkL].text; int n = (int)strlen(s);
    if(talkTyped < n) talkTyped += .9f;
    if(PRESSED(B_X) || PRESSED(B_O)) {
        if(talkTyped < n) talkTyped = (float)n;
        else if(++talkL >= talkT->n) { TALKING = 0; void (*d)(void) = talkDone; talkDone = NULL; if(d) d(); }
        else talkTyped = 0;
    }
}

/* ---------------- camera ---------------- */
static void cam_update(Keys* k) {
    float bx = body_x(), by = body_y(); float bvx = W.host >= 0 ? W.foes[W.host].vx : me.vx, bvy = W.host >= 0 ? W.foes[W.host].vy : me.vy; int bf = W.host >= 0 ? W.foes[W.host].face : me.face;
    W.look = lerpf(W.look, bf * 34 * (fabsf(bvx) > .5f ? 1 : .5f), .035f);
    if(W.host < 0 && me.on && fabsf(me.vx) < .3f && (k->u || k->d) && !me.atk) { me.lookT++; me.lookDir = k->u ? -1 : 1; } else me.lookT = 0;
    float x0 = 0, x1 = W.MW * T - SW, y0 = 0, y1 = W.MH * T - SH;
    if(W.camB) { x0 = fmaxf(x0, W.camB0); x1 = fminf(x1, W.camB1 - SW); if(x1 < x0) x0 = x1 = (W.camB0 + W.camB1 - SW) / 2; }
    if(x1 < 0) x1 = x0 = (W.MW * T - SW) / 2.f; if(y1 < 0) y1 = y0 = (W.MH * T - SH) / 2.f;
    float tx = clampf(bx + W.look - SW / 2, x0, x1), ty = clampf(by - SH * .56f + (me.lookT > 30 ? me.lookDir * 56 : 0), y0, y1);
    W.camx = lerpf(W.camx, tx, .12f); W.camy = lerpf(W.camy, ty, bvy > 3 ? .2f : .1f);
}

/* ---------------- the step ---------------- */
static Keys KEYS;
void inf_keys(int l, int r, int u, int d, int jump, int jumpP, int atkP, int dashP, int boltP, int heal, int veilP, int possP, int uP) {
    Keys k = { l, r, u, d, jump, jumpP, atkP, dashP, boltP, heal, veilP, possP, uP }; KEYS = k;
}
void inf_respawn(void) {
    if(W.mode == 2) { arc_end(); return; }
    float mana = me.mana; world_load(W.cd, 1); me.mana = fminf(mana, 33);
}
void world_update(void) {
    Keys* k = &KEYS;
    W.tick++; if(W.toastT) W.toastT--; if(W.hurtFlash) W.hurtFlash--; if(W.bannerT) W.bannerT--; if(W.cardT) W.cardT--;
    if(TALKING) { talk_tick(); parts_update(); return; }
    if(W.deadT) { W.deadT++; parts_update(); if(W.deadT > 150) { W.deadT = 0; inf_respawn(); } return; }
    if(W.stopT) { W.stopT--; return; }
    if(W.veil > 0) { W.veil--; if(W.veil == 0) { W.cool = COOL_T; say("THE VEIL FADES", 70); snd_sfx("unveil"); } } else if(W.cool) W.cool--;
    if(MODS[MOD_VEIL]) W.cool = 0;
    movers_before();
    veil_input(k);
    if(W.host >= 0) host_update(k); else hero_update(k);
    if(W.host >= 0) { me.x = W.foes[W.host].x; me.y = W.foes[W.host].y; me.vx = me.vy = 0; }
    movers_after();
    for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used) foe_update(&W.foes[i]);
    if(W.boss.on) boss_update();
    shots_update(); parts_update(); gates_tick();
    { extern void specials_update(void); specials_update(); }
#ifdef HV_PLUS
    plus_update();
#endif
    if(W.host < 0 && !W.deadT) {
        if(hazard_at(me.x, me.y, me.hw, me.hh) || me.y > W.MH * T + 30) {
            if(W.mode == 2 && !MODS[MOD_GOD]) { burst(me.x, me.y, 0xFFFF5A7A, 26, 2.4f, 34, 0, 1, 1.5f); snd_sfx("hurt"); me.hp = 0; arc_end(); return; }
            me.inv = 0; me.dash = 0; int god = MODS[MOD_GOD]; MODS[MOD_GOD] = 0; if(god) me.hp++; hero_hurt(1, me.x - me.face); MODS[MOD_GOD] = god;
            if(me.hp > 0) { me.x = me.safex; me.y = me.safey; me.vx = me.vy = 0; me.lock = 12; me.ride = -1; burst(me.x, me.y, 0xFF7FF6FF, 16, 1.4f, 30, 0, 1, 1.5f); }
        } else if(me.on && me.ride < 0 && !blocked(me.x, me.y, me.hw, me.hh) && solid_p(me.x - me.hw, me.y + me.hh + 3) && solid_p(me.x + me.hw, me.y + me.hh + 3)) {
            int bad = 0; for(int d = -20; d <= 20; d += 20) { char c = tile_p(me.x + d, me.y + me.hh + 3); if(c == '^' || c == '~') bad = 1; }
            for(int i = 0; i < MAXFOE && !bad; i++) if(W.foes[i].used && fabsf(W.foes[i].x - me.x) < 40 && fabsf(W.foes[i].y - me.y) < 30) bad = 1;
            if(!bad) { me.safex = me.x; me.safey = me.y; }
        }
    }
    if(W.host >= 0 && W.foes[W.host].y > W.MH * T + 30) kill_foe(&W.foes[W.host]);
    interact(k); arena_update(); arena_clamp();
    cam_update(k);
}
static void the_end(void) { extern void inf_ending(void); inf_ending(); }

/* ---------------- ○ specials (when not veiled): one per form, three charges, one back every 3 seconds ---------------- */
Spec SPX[MAXSPEC];
static const char* SPNAME[9] = { "ARCANE NOVA", "GREAT FIREBALL", "SKYFALL", "SOUL REAPER", "GLACIER LINE", "CRIMSON MOON", "SINGULARITY", "METEOR SHOWER", "KING'S DECREE" };
static int sp_has(Spec* s, int id) { for(int i = 0; i < s->nhit; i++) if(s->hit[i] == id) return 1; return 0; }
/* hits everything in the box once per special; returns how many it hit; status: 1 stun, 2 burn */
static int sp_hit(Spec* s, float x, float y, float w, float h, int dmg, int status, int stunT) {
    int n = 0;
    for(int i = 0; i < MAXFOE; i++) { Foe* f = &W.foes[i]; if(!f->used || i == W.host || f->spawnT > 0) continue; int id = i * 64 + (f->gen & 63);
        if(fabsf(f->x - x) < w / 2 + f->hw && fabsf(f->y - y) < h / 2 + f->hh && !sp_has(s, id)) { if(s->nhit < 16) s->hit[s->nhit++] = id; n++;
            int d2 = dmg;
#ifdef HV_PLUS
            d2 = (int)(dmg * 1.5f + .5f);
#endif
            g_hero_hit = 1; hurt_foe(f, d2, x, 1, 1); g_hero_hit = 0;
            if(f->used) { if(status == 1 && f->stun < stunT) f->stun = stunT; if(status == 2) f->burn = 180;
#ifdef HV_PLUS
                plus_element(f, SV.form);
#endif
            } } }
    Boss* b = &W.boss;
    if(b->on && !b->dead && !b->intro && !sp_has(s, 9999) && fabsf(b->x - x) < w / 2 + b->hw && fabsf(b->y - y) < h / 2 + b->hh) { if(s->nhit < 16) s->hit[s->nhit++] = 9999; n++; g_hero_hit = 1; hurt_boss(dmg, x); g_hero_hit = 0; }
    return n;
}
static float sp_ground(float x, float y) { for(int k = 0; k < 24; k++) { int ty = (int)floorf(y / T) + k; if(solid_t((int)floorf(x / T), ty) || tile_at((int)floorf(x / T), ty) == '=') return ty * T; } return y + 40; }
static Spec* sp_new(int k) { for(int i = 0; i < MAXSPEC; i++) if(!SPX[i].used) { Spec* s = &SPX[i]; memset(s, 0, sizeof *s); s->used = 1; s->k = k; s->face = me.face; s->col = FORMS[SV.form].col; return s; } return NULL; }
void cast_special(void) {
    if(me.spcd > 0) return;
    if(me.spc < 1 && !MODS[MOD_SPECIAL]) { say("NO CHARGES LEFT  —  ONE RETURNS EVERY 3 SECONDS", 90); snd_sfx("deny"); return; }
    if(!MODS[MOD_SPECIAL]) me.spc--; me.spcd = 40; me.cast = 14; end_veil(); say(SPNAME[SV.form], 60);
    int id = SV.form, f = me.face; float x = me.x, y = me.y; Spec* s;
    switch(id) {
    case 0: if((s = sp_new(SP_NOVA))) { s->x = x; s->y = y; } snd_sfx("flare"); add_shake(6); break;
    case 1: if((s = sp_new(SP_FIREBALL))) { s->x = x + f * 14; s->y = y - 4; s->vx = f * 3.6f; s->r = 11; s->life = 90; } snd_sfx("bolt"); me.vx -= f * 2; break;
    case 2: { Foe* best = NULL; float bd = 220; for(int i = 0; i < MAXFOE; i++) { Foe* e = &W.foes[i]; if(!e->used || i == W.host) continue; float dx = (e->x - x) * f; if(dx > -10 && dx < bd && fabsf(e->y - y) < 90) { bd = dx; best = e; } }
        float tx = best ? best->x : x + f * 110, ty = best ? best->y : y; if(W.boss.on && !W.boss.dead) { float dx = (W.boss.x - x) * f; if(dx > -10 && dx < 220 && (!best || dx < bd)) { tx = W.boss.x; ty = W.boss.y; } }
        if((s = sp_new(SP_SKY))) { s->x = tx; s->y = sp_ground(tx, ty - 10); s->warn = 16; } snd_sfx("charge"); break; }
    case 3: if((s = sp_new(SP_REAPER))) { s->x = x + f * 16; s->y = y; s->vx = f * 5.2f; s->life = 70; } snd_sfx("slash3"); add_shake(5); break;
    case 4: if((s = sp_new(SP_GLACIER))) { s->x = x; s->y = y; } snd_sfx("parry"); break;
    case 5: if((s = sp_new(SP_MOON))) { s->x = x; s->y = y; } snd_sfx("summon"); add_shake(6); break;
    case 6: if((s = sp_new(SP_HOLE))) { s->x = x + f * 56; s->y = y - 6; s->life = 110; } snd_sfx("orb"); break;
    case 7: if((s = sp_new(SP_METEORS))) { s->x = x; s->y = y; } snd_sfx("flare"); break;
    case 8: for(int d = -1; d <= 1; d += 2) if((s = sp_new(SP_DECREE))) { s->x = x; s->y = sp_ground(x, y) - 1; s->vx = d * 4.6f; s->life = 70; s->face = d; } snd_sfx("slamBig"); add_shake(16); hit_stop(6); break;
    }
}
void specials_update(void) {
    if(me.spcd > 0) me.spcd--;
    if(me.spc < 3) { if(++me.spT >= 180) { me.spT = 0; me.spc++; } } else me.spT = 0;
    for(int i = 0; i < MAXSPEC; i++) { Spec* s = &SPX[i]; if(!s->used) continue; s->t++;
        switch(s->k) {
        case SP_NOVA: s->r = fminf(78, s->r + 5); sp_hit(s, s->x, s->y, s->r * 2, s->r * 2, 6, 0, 0); if(s->r >= 78) s->used = 0; break;
        case SP_FIREBALL: { s->x += s->vx; s->life--; if(W.tick % 2 == 0) part(s->x - s->vx * 2, s->y + (rnd(W.tick) - .5f) * 8, -s->vx * .2f, -.3f, -.02f, 18, 0xFFFFB347, 1, 1.6f);
            int hitF = 0; for(int k = 0; k < MAXFOE; k++) { Foe* e = &W.foes[k]; if(e->used && k != W.host && fabsf(e->x - s->x) < s->r + e->hw && fabsf(e->y - s->y) < s->r + e->hh) hitF = 1; }
            if(W.boss.on && !W.boss.dead && fabsf(W.boss.x - s->x) < s->r + W.boss.hw && fabsf(W.boss.y - s->y) < s->r + W.boss.hh) hitF = 1;
            if(hitF || solid_p(s->x + sgnf(s->vx) * s->r, s->y) || s->life <= 0) { sp_hit(s, s->x, s->y, 96, 96, 10, 2, 0); burst(s->x, s->y, 0xFFFF8A3A, 40, 3.2f, 40, .03f, 1, 1.5f); burst(s->x, s->y, 0xFFFFE08A, 20, 2, 30, 0, 1, 1.5f); add_shake(14); hit_stop(5); snd_sfx("slamBig"); s->used = 0; }
            break; }
        case SP_SKY: if(s->t == s->warn) { sp_hit(s, s->x, s->y - 60, 34, 140, 12, 1, 40); add_shake(14); hit_stop(6); snd_sfx("pillar"); burst(s->x, s->y, 0xFFE8E0FF, 30, 3, 30, 0, 1, 1.5f); } if(s->t > s->warn + 14) s->used = 0; break;
        case SP_REAPER: s->x += s->vx; s->life--; sp_hit(s, s->x, s->y, 40, 44, 7, 0, 0); if(s->life <= 0 || solid_p(s->x + sgnf(s->vx) * 16, s->y)) { burst(s->x, s->y, s->col, 20, 2, 24, 0, 1, 1.5f); s->used = 0; } break;
        case SP_GLACIER: if(s->t % 4 == 1 && s->n < 8) { s->n++; float x = s->x + s->face * s->n * 22, gy = sp_ground(x, s->y);
                if(solid_p(x, s->y)) s->n = 8; else { if(s->nb < 8) { SpBit* q = &s->b[s->nb++]; q->x = x; q->y = gy; q->ty = (float)s->t; } sp_hit(s, x, gy - 16, 24, 34, 6, 1, 90); snd_sfx("crumble"); burst(x, gy - 6, 0xFFBFF4FF, 10, 1.6f, 20, .05f, 1, 1.5f); } }
            if(s->t > 70) s->used = 0; break;
        case SP_MOON: { s->r = fminf(70, s->r + 4.5f); int got = sp_hit(s, s->x, s->y, s->r * 2, s->r * 2, 6, 0, 0); if(got && s->healed < 2 && me.hp < me.maxHp) { me.hp++; s->healed++; burst(me.x, me.y, 0xFFFF3A5A, 12, 1.6f, 20, 0, 1, 1.5f); } if(s->r >= 70) s->used = 0; break; }
        case SP_HOLE: s->life--;
            for(int k = 0; k < MAXFOE; k++) { Foe* e = &W.foes[k]; if(!e->used || k == W.host) continue; float dx = s->x - e->x, dy = s->y - e->y, d = hypotf(dx, dy);
                if(d < 110 && d > 4) { move_x(&e->x, e->y, e->hw, e->hh, dx / d * 1.3f); if(e->k->fly) move_y(e->x, &e->y, e->hw, e->hh, dy / d * 1.3f, 1); } }
            if(s->t % 10 == 0) { s->nhit = 0; sp_hit(s, s->x, s->y, 40, 40, 1, 0, 0); }
            if(W.tick % 2 == 0) part(s->x + (rnd(W.tick) - .5f) * 90, s->y + (rnd(W.tick + 3) - .5f) * 90, 0, 0, 0, 14, 0xFFB070FF, 1, 1);
            if(s->life <= 0) { burst(s->x, s->y, 0xFFB070FF, 30, 2.6f, 30, 0, 1, 1.5f); snd_sfx("release"); s->used = 0; } break;
        case SP_METEORS: if(s->t % 9 == 1 && s->n < 6 && s->nb < 8) { s->n++; float x = s->x + s->face * (40 + s->n * 20) + (rnd(s->t) - .5f) * 20; SpBit* m = &s->b[s->nb++]; m->x = x; m->y = W.camy - 10; m->ty = sp_ground(x, s->y - 30); m->vy = 7; m->done = 0; }
            { int all = 1; for(int k = 0; k < s->nb; k++) { SpBit* m = &s->b[k]; if(m->done) continue; all = 0; m->y += m->vy; m->vy += .4f;
                    if(m->y >= m->ty) { m->done = 1; int keep = s->nhit; s->nhit = 0; sp_hit(s, m->x, m->ty - 10, 44, 40, 5, 0, 0); s->nhit = keep; burst(m->x, m->ty, 0xFFFFE6A0, 18, 2.2f, 24, .04f, 1, 1.5f); add_shake(5); snd_sfx("slam"); } }
              if(s->n >= 6 && all) s->used = 0; }
            break;
        case SP_DECREE: s->x += s->vx; s->life--; sp_hit(s, s->x, s->y - 12, 30, 30, 9, 0, 0); if(W.tick % 2 == 0) burst(s->x, s->y, 0xFFFFD27A, 4, 1.4f, 16, .06f, 1, 1.5f);
            if(s->life <= 0 || solid_p(s->x + sgnf(s->vx) * 8, s->y - 8)) s->used = 0; break;
        }
    }
}
