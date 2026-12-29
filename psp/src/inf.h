/* HollowVeil Infinite, native edition: shared state between the simulation, drawing and the menus. */
#ifndef INF_H
#define INF_H
#include "hv.h"

#define T 16
#define GRAV .27f
#define MAXF 5.6f
#define VEIL_T (30 * 60)
#define COOL_T (3 * 60)

/* ---------------- static data ---------------- */
typedef struct { char who[12]; char* text; } Line;
typedef struct { int n; Line* l; } Talk;
typedef struct { char name[16]; u32 stone, top, moss, sky[3], accent, dust, amc; float amb; char liquid[8]; int storm; } Theme;
typedef struct { char k; char spr[12]; int hp, hw, hh; float spd, chase; int range; float mspd, jump; int fly, armor; char base; float scale; u32 tint; int tinted; char name[24]; } EKind;
typedef struct { char k; int x, y; } WSpawn;
typedef struct {
    int x0, x1, top, bot; char boss[12]; int bx, by, sx, sy, final;
    int ng; int gates[4][3];
    char label[80]; char card[2][64];
    int nw; int wn[8]; WSpawn w[8][10];
    Talk intro, outro, p2;
} ArenaDef;
typedef struct {
    int idx, theme, w, h, bonus, act; char music[16]; char num[16], title[48], sub[96];
    char* rows;
    int na; ArenaDef ar[3];
    int nh; struct { int x, y; char t[96]; } hint[6];
    int nl; char* lore[8];
    Talk intro, after;
} ChapDef;
typedef struct { char id[8]; char name[24], sub[32], desc[120]; u32 col; } FormDef;

extern Theme THM[24]; extern int NTHM;
extern EKind EKS[16]; extern int NEK;
extern ChapDef CHS[48]; extern int NCH;
extern int ORDER[40], NORDER;            /* story order: indices into CHS by .idx */
extern ChapDef ARCS[32]; extern int NARC;
extern FormDef FORMS[9];
void inf_data_load(void);
ChapDef* chap_by_idx(int idx);
const EKind* ek_of(char k);
int theme_of(const char* name);

/* ---------------- runtime ---------------- */
enum { ST_PATROL, ST_NOTICE, ST_CHASE, ST_WIND, ST_ATK, ST_REC, ST_HOST };
typedef struct {
    int used, gen; char kind; const EKind* k;
    float x, y, vx, vy, hw, hh; int face, on;
    int hp, max, st, at; float home, homeY; int alert, flash, kb; float kbv; int stun, cd, walk; float lx, ly; int idle; float phase;
    int spawnT, moved, arena, frz, atkT, burn, seeT; float aim; int origin_x, origin_y; int ride;
} Foe;
typedef struct {
    float x, y, vx, vy, hw, hh; int face, on, wall, coy, buf, dj, airDash, dash, dcd, lock, atk, atkHit, combo, comboT, acd;
    int atkK;   /* 1..3 horizontal combo, 4 up, 5 down */
    int inv, hp, maxHp, heal, cast, hurtT, land, walk, drop, lookT, lookDir, glide, ride;
    float mana, safex, safey;
    int spc, spcd, spT;   /* special charges (3), cooldown, refill timer */
    int bTonic, bSwift, bWard, bPlume;   /* item buffs */
} Hero;
enum { SH_BOLT, SH_ARROW, SH_WAVE, SH_FIRE, SH_LANCE, SH_ICE, SH_SOUL, SH_CRESCENT, SH_SCYTHE, SH_SPARK, SH_ORB, SH_SHARDFALL, SH_PILLAR, SH_ROCK, SH_GLOB, SH_LOCK, SH_STAR, SH_BOMB };
typedef struct { int used, k; float x, y, vx, vy, r, g; int dmg, me, life, parry, ground, tele, home, seek, ret; u32 c; int hit[6], nhit; int from; } Shot;
typedef struct { float x, y, vx, vy, g; int t, m; u32 c; u8 glow; float s; } Part;
typedef struct { int k; float x, y; int face, t, K; u32 c; } Fx;   /* k: 0 slash, 1 hero ghost, 2 boss ghost */
typedef struct {
    int on; char id[12]; float x, y, vx, vy, hw, hh, ground; int face, hp, max, st, at, flash, phase, dead, intro, onG, walk, dashes; float ghost, dy;
    float p2; int fly, frz;
} Boss;
typedef struct { int state, wave, waitT; } ArenaRT;
typedef struct { float x, y; int i, lit; } Shrine;
typedef struct { float x, y; int i, near; } Stone;
typedef struct { float x, y; int id, open; float lid; } Chest;
typedef struct { int y, x0, x1, st, t; float dy, vy; } Fall;
typedef struct { int x, y, type, t; } PGate;
typedef struct { float x, y; int on; } Crystal;
typedef struct { int k; float ax, ay, a, sp, x, y, px, py; } Mover;

/* ○ specials, one per form */
enum { SP_NOVA, SP_FIREBALL, SP_SKY, SP_REAPER, SP_GLACIER, SP_MOON, SP_HOLE, SP_METEORS, SP_DECREE };
typedef struct { float x, y, vx, vy, ty; int done; } SpBit;
typedef struct { int used, k, t, face, life, warn, n, healed; float x, y, vx, r; u32 col; int hit[16], nhit; SpBit b[8]; int nb; } Spec;
#define MAXSPEC 8
extern Spec SPX[MAXSPEC];
#define MAXFOE 48
#define MAXSHOT 96
#define MAXPART 600
#define MAXFX 48

typedef struct {
    ChapDef* cd; Theme* th; int mode;           /* 0 story, 1 bonus, 2 arcade */
    char* map; int MW, MH;
    u8* gates;                                  /* arena gate tiles closed */
    Foe foes[MAXFOE]; Shot shots[MAXSHOT]; Part parts[MAXPART]; int npart; Fx fxs[MAXFX];
    Boss boss; ArenaRT art[3]; int arena;       /* active arena index or -1 */
    Shrine shrines[16]; int nshrine; Stone stones[16]; int nstone; float torches[64][2]; int ntorch;
    Chest chests[8]; int nchest; Fall falls[32]; int nfall; PGate pg[96]; int npg; Crystal crys[8]; int ncrys; Mover movers[24]; int nmover;
    float exitx, exity; int has_exit; float startx, starty;
    int host;                                   /* possessed foe slot or -1 */
    int veil, cool, exposed, stopT, shake, hurtFlash, tick, deadT;
    float camx, camy, look; float camB0, camB1; int camB;
    char toast[96]; int toastT; char banner[3][64]; int bannerT; char card[2][64]; int cardT;
    int respawn_n; struct { char k; float x, y; int t; } respawnQ[8];
    /* progress within the chapter */
    int shrine, shard; u32 lit, cleared, met;
    /* arcade */
    int arc_seg, arc_kills, arc_over, arc_t, arc_base;
} World;   /* mode: 0 story, 1 bonus, 2 arcade, 3 home island */
extern World W;
extern Hero me;

/* simulation (inf_sim.c) */
void world_load(ChapDef* cd, int keep);
void world_update(void);
char tile_at(int tx, int ty);
int solid_t(int tx, int ty);
int solid_p(float x, float y);
char tile_p(float x, float y);
void say(const char* s, int t);
void add_shake(int n);
void burst(float x, float y, u32 c, int n, float sp, int life, float g, int glow, float size);
void hero_hurt(int n, float fromX);
int  hurt_foe(Foe* f, int n, float fromX, int bolt, int above);
void kill_foe(Foe* f);
Foe* spawn_foe(char c, float x, float feetY, int alert);
void grant_power(int f, int announce);
const char* form_id(int f);
int  form_index(const char* id);
extern int TALKING;
void talk_start(Talk* t, void (*done)(void));
void next_chapter(void);
void inf_respawn(void);
float body_x(void); float body_y(void);
/* items */
enum { IT_NONE, IT_DRAUGHT, IT_PHIAL, IT_ASH, IT_BOMB, IT_ELIXIR, IT_TONIC, IT_FEATHER, IT_WARD, IT_THUNDER, IT_SAND, IT_PLUME, IT_COUNT };
extern const char* ITEM_NAME[IT_COUNT]; extern const char* ITEM_DESC[IT_COUNT]; extern const u32 ITEM_COL[IT_COUNT];
int  bag_add(int item);
void use_item(int slot);
/* arcade */
void arc_start(void);
void arc_next(void);
void arc_end(void);
/* drawing and UI (inf_draw.c / inf_ui.c) */
void world_draw(void);
void hud_draw(void);
void stone_draw(int theme, int v, float x, float y);
extern int MODS[8];
enum { MOD_GOD, MOD_MANA, MOD_ITEMS, MOD_VEIL, MOD_ONEHIT, MOD_SPECIAL, MOD_COUNT };
extern int g_hero_hit;   /* set while the hero's own attack is landing (for crits) */
#ifdef HV_PLUS
#include "plus.h"
#endif
#endif
