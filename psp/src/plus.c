/* HollowVeil Portable "plus" (New 3DS): the PS4 version's Home Island, glimmer and shops, mana orbs, crits,
 * element effects on specials, Veil Seers with the presence circle, and the touch-screen map and bag.
 * Compiled only with HV_PLUS; the PSP build leaves all of this out. */
#include "inf.h"
#include <stdlib.h>
#include <stdio.h>
#include <time.h>

#define STACK 5
typedef struct { u32 magic; int glim, bagn[12], up_mask, up_edge, up_soles, range_best; struct { int p, n, got, f; } rot[3]; } PlusSave;
static PlusSave PX;
static void px_save(void) { PX.magic = 0x50565848; plat_write("HOLLOWVEIL.PLUS", &PX, sizeof PX); }
void plus_load(void) {
    int n; PlusSave* s = plat_read("HOLLOWVEIL.PLUS", &n);
    if(s && n == (int)sizeof PX && s->magic == 0x50565848) PX = *s; else { memset(&PX, 0, sizeof PX); PX.glim = 60; }
    if(s) free(s);
}
int plus_glimmer(void) { return PX.glim; }

/* ---------------- the bag, with stacks of five ---------------- */
int plus_bag_count(int i) { return SV.bag[i] ? (PX.bagn[i] > 0 ? PX.bagn[i] : 1) : 0; }
int plus_bag_add(int item) {
    for(int i = 0; i < 12; i++) if(SV.bag[i] == item && plus_bag_count(i) < STACK) { PX.bagn[i] = plus_bag_count(i) + 1; px_save(); return 1; }
    for(int i = 0; i < 12; i++) if(!SV.bag[i]) { SV.bag[i] = (u8)item; PX.bagn[i] = 1; px_save(); return 1; }
    return 0;
}
void plus_bag_take(int i) { int n = plus_bag_count(i) - 1; if(n <= 0) { SV.bag[i] = 0; PX.bagn[i] = 0; } else PX.bagn[i] = n; px_save(); }
static int bag_free(void) { int n = 0; for(int i = 0; i < 12; i++) n += SV.bag[i] ? STACK - plus_bag_count(i) : STACK; return n; }

/* ---------------- popups, mana orbs, coins ---------------- */
typedef struct { float x, y; int t; char s[12]; u32 c; } Pop;
static Pop POPS[16];
static void pop(float x, float y, const char* s, u32 c) { for(int i = 0; i < 16; i++) if(POPS[i].t <= 0) { POPS[i].x = x; POPS[i].y = y; POPS[i].t = 40; snprintf(POPS[i].s, 12, "%s", s); POPS[i].c = c; return; } }
int plus_crit(int n, float x, float y) {
    n += PX.up_edge;
    if(rnd(W.tick * 3.7f + x * .13f) < .15f) { n *= 2; pop(x, y - 6, "CRIT!", 0xFFFFD27A); snd_sfx("hitBoss"); add_shake(5); }
    return n;
}
typedef struct { float x, y, vx, vy; int t, on; } Orb;
static Orb ORBS[48]; static int chain, chainT;
void plus_on_kill(Foe* f) {
    chain = chainT > 0 ? chain + 1 : 1; chainT = 120;
    int k = 3 + (chain > 5 ? 5 : chain);
    for(int i = 0, j = 0; i < 48 && j < k; i++) if(!ORBS[i].on) { Orb* o = &ORBS[i]; o->on = 1; o->t = 0; o->x = f->x; o->y = f->y; float a = rnd(W.tick + j * 2.3f) * 6.283f; o->vx = cosf(a) * 2.2f; o->vy = sinf(a) * 2.2f - 1; j++; }
    if(chain >= 3) { char b[12]; snprintf(b, 12, "x%d", chain); pop(f->x, f->y - f->hh - 10, b, 0xFF9FFCFF); }
    if(W.mode != 3) plus_glim(2, f->x, f->y - 10);
}
typedef struct { float x, y, vx, vy, sx, sy, spin; int t, ph, on; } Coin;
static Coin COINS[48]; static int sackT, sackP;
void plus_glim(int n, float x, float y) {
    PX.glim += n; px_save();
    int k = n < 14 ? n : 14;
    for(int i = 0, j = 0; i < 48 && j < k; i++) if(!COINS[i].on) { Coin* c = &COINS[i]; memset(c, 0, sizeof *c); c->on = 1; c->x = x; c->y = y;
        float a = -1.5708f + (rnd(W.tick + j * 3.1f) - .5f) * 2.4f, s = 1.6f + rnd(W.tick * 1.7f + j) * 2.2f; c->vx = cosf(a) * s; c->vy = sinf(a) * s - 1; c->spin = rnd(j) * 6; j++; }
    snd_sfx("orb");
}
static void sack_pos(float* x, float* y) { if(W.mode == 3) { *x = SW / 2 - 40; *y = SH - 14; } else { *x = 24; *y = 72; } }
float plus_soles(void) { return (float)PX.up_soles; }

/* ---------------- element effects on specials ---------------- */
void plus_element(Foe* f, int form) {
    switch(form) {
    case 1: f->burn = 240; break;                                       /* ember: burns */
    case 2: if(f->stun < 40) f->stun = 40;                              /* storm: shocks, and the shock jumps */
        for(int i = 0; i < MAXFOE; i++) { Foe* o = &W.foes[i]; if(o->used && o != f && i != W.host && hypotf(o->x - f->x, o->y - f->y) < 80) { burst(o->x, o->y, 0xFFE8E0FF, 8, 2, 14, 0, 1, 1.5f); hurt_foe(o, 3, f->x, 1, 1); break; } } break;
    case 4: f->frz = 120; break;                                        /* frost: freezes */
    case 3: case 5: f->burn = 150; break;                               /* grave, blood: bleed */
    case 7: case 8: if(f->stun < 50) f->stun = 50; break;               /* star, crown: stagger */
    default: f->kb = 7; f->kbv = sgnf(f->x - me.x) * 3; break;          /* vael, void: knock back */
    }
}

/* ---------------- Veil Seers and the presence circle ---------------- */
static float PRES = 36;
#define VS_SEE 60
static int is_seer(Foe* f) { return f->kind == 'v'; }
int plus_seer_hunts(Foe* f) { return is_seer(f) && W.veil > 0 && f->seeT >= VS_SEE && hypotf(f->x - me.x, f->y - me.y) < 260; }
void plus_arcade_seers(int seg) {
    if(seg < 2) return; int have = 0; for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && is_seer(&W.foes[i])) have++;
    for(int t = 0; t < 200 && have < 2; t++) { int x = 30 + (int)(rnd(seg * 9.1f + t * 2.3f) * (W.MW - 40)), y = 2 + (int)(rnd(seg * 3.3f + t * 5.7f) * (W.MH - 6));
        if(tile_at(x, y) == '.' && tile_at(x, y - 1) == '.' && fabsf(x * T - me.x) > 160 && spawn_foe('v', x * T + 8, (y + 1) * T, 0)) have++; }
}

/* ---------------- Home Island ---------------- */
static ChapDef HOME; static int home_built;
ChapDef* plus_home_cd(void) {
    if(home_built) return &HOME; home_built = 1;
    ChapDef* C = &HOME; memset(C, 0, sizeof *C); C->idx = -2; C->theme = theme_of("home"); C->w = 92; C->h = 24; strcpy(C->music, "title");
    strcpy(C->num, "~"); strcpy(C->title, "HOME ISLAND"); strcpy(C->sub, "Where the lanterns are always lit");
    C->rows = malloc(92 * 24); memset(C->rows, '.', 92 * 24);
    #define FILL(x, y, w, h, c) for(int j = 0; j < (h); j++) for(int i = 0; i < (w); i++) C->rows[((y) + j) * 92 + (x) + i] = c
    FILL(0, 23, 92, 1, '#'); FILL(0, 19, 10, 4, '~'); FILL(1, 18, 9, 1, '='); C->rows[17 * 92 + 3] = '>';
    FILL(10, 18, 60, 5, '#'); FILL(66, 16, 4, 2, '#'); FILL(70, 14, 8, 9, '#'); FILL(78, 15, 2, 8, '#'); FILL(80, 16, 2, 7, '#'); FILL(82, 17, 2, 6, '#'); FILL(84, 18, 2, 5, '#'); FILL(86, 19, 6, 4, '~');
    C->rows[17 * 92 + 13] = 'S'; C->rows[17 * 92 + 16] = 'C'; C->rows[17 * 92 + 11] = 'r'; C->rows[13 * 92 + 72] = 'r';
    int tx[4] = { 20, 28, 38, 48 }; for(int i = 0; i < 4; i++) C->rows[14 * 92 + tx[i]] = 't';
    #undef FILL
    C->lore[0] = "YOUR BAG: HOLD L FOR THE FORM WHEEL, THEN PRESS X TO SWAP TO YOUR BAG. R PICKS THE NEXT SLOT, A USES IT. OR TAP THE BAG ON THE BOTTOM SCREEN.";
    C->lore[1] = "THE MERCHANTS TAKE GLIMMER. FOES, CHESTS, GUARDIANS AND EVERY CHAPTER YOU CLEAR WILL GIVE YOU SOME. COME HOME TO SPEND IT.";
    C->nl = 2;
    return C;
}
/* villagers */
#define LN(w, t) { w, (char*)t }
static Line HOB1[] = { LN("hob", "Evening. You look like you came a long way, and you are not done yet."), LN("hob", "Before the Regent, these waters were full. My boy used to row out with me."), LN("hob", "Then the Veil tore. The fish went quiet, and the dead started walking the shallows at low tide."), LN("hob", "He sailed for the mainland to see what the Regent was doing. He never came back."), LN("hero", "I am sorry."), LN("hob", "Don't be sorry. Be quick. Whatever you are doing out there, finish it.") };
static Line HOB2[] = { LN("hob", "The old songs say the Archmage Vael could part the Veil with a single word."), LN("hob", "The same songs say he refused to, when it mattered most. Funny, what people remember."), LN("hob", "Sit with me sometime. The sea does not ask questions.") };
static Line NEL1[] = { LN("nell", "Oh! You are the one Mirel patched up. The quiet one with the staff."), LN("nell", "The lighthouse keeper used to say the light is for the living, and the candles are for the dead."), LN("nell", "Since the Regent opened his door, the candles light themselves at night."), LN("nell", "I don't think the dead want to hurt us. I think they are trying to get home."), LN("hero", "Some of them are. Some are only echoes wearing their faces.") };
static Line NEL2[] = { LN("nell", "Mirel says the Regent was a kind boy once. He brought his sister seashells from this very beach."), LN("nell", "Then she fell ill, and the Archmage would not save her. That is the story, anyway."), LN("nell", "Everyone has a story about the Archmage. Nobody ever asks what he thought.") };
static Line PIP1[] = { LN("pip", "Are you a real hero? You look really tired for a hero."), LN("pip", "Marek says a raven follows you around and TALKS. Can I meet it?"), LN("raven", "...Hello, Pip."), LN("pip", "IT TALKED!"), LN("raven", "Go and practise at the range. Heroes have to aim, you know.") };
static Line PIP2[] = { LN("pip", "I hit three targets today! The flying one keeps getting away."), LN("pip", "When I grow up I am going to sail to the spire and tell the Regent to stop being sad."), LN("hero", "...That might work better than anything I have tried.") };
static Line MAR1[] = { LN("marek", "I wore the Regent's colours once. Stood guard on the Raven Stair for eleven winters."), LN("marek", "The Warden up there, Maren, was my captain. Fair. Hard. She believed in the law."), LN("marek", "When the Regent bound her to that tower, I threw down my spear and rowed here."), LN("marek", "If you climb the stair, be gentle with her. There is still a person in that armour.") };
static Line MAR2[] = { LN("marek", "Seven shards of the old crown. The Regent took one from every land."), LN("marek", "Every shard is a bargain with the dead. Take them back, and his door grows weaker."), LN("marek", "That is what the soldiers whispered, anyway. We were not paid to understand.") };
static Line EDD1[] = { LN("edda", "Come here, dear. Let me look at you. Yes... you have his eyes. The Archmage's."), LN("edda", "I was a maid in the Regent's household, a very long time ago. I knew the children."), LN("edda", "Corvin, serious as a candle. Wren, all laughter. They were never apart."), LN("edda", "When Wren took ill, the boy begged his father to open the Veil and bring her back."), LN("edda", "The Archmage said the dead must stay where they fall. The boy never forgave the word."), LN("edda", "I think the father never forgave himself, either. That is why he let them bury him.") };
static Line EDD2[] = { LN("edda", "A raven sits on the lighthouse rail every evening. Black as soot, with eyes like a girl's."), LN("edda", "I leave it crusts. It never eats them. It just watches the sea, towards the spire."), LN("edda", "Some birds are waiting for someone. You can always tell.") };
#define NL(a) (int)(sizeof a / sizeof *a)
typedef struct { const char* name; float x, x0, x1; u32 col, robe; int fish, kid, sit; float speed; Talk talks[2]; int ti, dir, pause, walk, face, near; } Villager;
static Villager VIL[5] = {
    { "OLD HOB", 8 * 16, 0, 0, 0xFF6A8AA8, 0xFF2A3A4A, 1, 0, 0, 0, { { NL(HOB1), HOB1 }, { NL(HOB2), HOB2 } } },
    { "NELL", 25 * 16, 20, 30, 0xFFE8A0B0, 0xFF5A2A3A, 0, 0, 0, .4f, { { NL(NEL1), NEL1 }, { NL(NEL2), NEL2 } } },
    { "PIP", 41 * 16, 34, 48, 0xFFFFD27A, 0xFF5A4A1A, 0, 1, 0, 1.2f, { { NL(PIP1), PIP1 }, { NL(PIP2), PIP2 } } },
    { "MAREK", 47 * 16, 44, 50, 0xFF8AD8A0, 0xFF2A4A32, 0, 0, 0, .4f, { { NL(MAR1), MAR1 }, { NL(MAR2), MAR2 } } },
    { "GRAN EDDA", 12.5f * 16, 0, 0, 0xFFC8B8E8, 0xFF3A3050, 0, 0, 1, 0, { { NL(EDD1), EDD1 }, { NL(EDD2), EDD2 } } } };
/* merchants and their goods: >0 an item, <0 an upgrade (-1 rest, -2 mask, -3 edge, -4 soles) */
typedef struct { const char* name; int nitems; int items[3]; int price; int up; float off; } RotDeal;
typedef struct { const char* name, *role, *hello; int tx; u32 col, robe, hood; int stock[6], nstock; RotDeal rot[6]; int nrot; } Merch;
static Merch MER[3] = {
    { "MIREL", "THE APOTHECARY", "Sit. Rest. Nothing out there is worth bleeding over.", 23, 0xFF5FD8A0, 0xFF2A5A4A, 0xFF1E4438, { -1, IT_DRAUGHT, IT_ELIXIR, IT_PHIAL, IT_ASH }, 5,
      { { "THREE DRAUGHTS", 3, { IT_DRAUGHT, IT_DRAUGHT, IT_DRAUGHT }, 32 }, { "ELIXIR, HALF PRICE", 1, { IT_ELIXIR }, 20 }, { "TWO MANA VIALS", 2, { IT_PHIAL, IT_PHIAL }, 28 }, { "TWO VEIL INCENSE", 2, { IT_ASH, IT_ASH }, 36 }, { "DRAUGHT AND ELIXIR", 2, { IT_DRAUGHT, IT_ELIXIR }, 42 }, { "MIDNIGHT REMEDY", 3, { IT_ELIXIR, IT_PHIAL, IT_ASH }, 65 } }, 6 },
    { "BRASK", "THE SMITH", "Steel remembers every swing. Let me teach yours.", 33, 0xFFFF8A3A, 0xFF5A2A1A, 0xFF3A1A10, { -2, -3, -4 }, 3,
      { { "MASK VESSEL, CHEAP", 0, { 0 }, 0, 2, .6f }, { "KEEN EDGE, CHEAP", 0, { 0 }, 0, 3, .6f }, { "SWIFT SOLES, CHEAP", 0, { 0 }, 0, 4, .6f }, { "WARD AND TONIC", 2, { IT_WARD, IT_TONIC }, 50 }, { "TWO WARD CHARMS", 2, { IT_WARD, IT_WARD }, 55 } }, 5 },
    { "TAMSIN", "THE TRADER", "Odd things from odd shores. All of it for sale, dear.", 43, 0xFFC9A0FF, 0xFF3A2A5A, 0xFF261A40, { IT_TONIC, IT_FEATHER, IT_WARD, IT_THUNDER, IT_SAND, IT_PLUME }, 6,
      { { "PHOENIX PLUME, 40% OFF", 1, { IT_PLUME }, 48 }, { "TWO THUNDER FLASKS", 2, { IT_THUNDER, IT_THUNDER }, 45 }, { "TWO STILLWATER SANDS", 2, { IT_SAND, IT_SAND }, 70 }, { "TONIC AND FEATHER", 2, { IT_TONIC, IT_FEATHER }, 42 }, { "STORM KIT", 3, { IT_THUNDER, IT_WARD, IT_FEATHER }, 75 }, { "THREE FEATHERS", 3, { IT_FEATHER, IT_FEATHER, IT_FEATHER }, 55 } }, 6 } };
static const int ITEM_PRICE[IT_COUNT] = { 0, 15, 20, 25, 30, 40, 30, 25, 35, 30, 45, 80 };
static const char* ITEM_LORE[IT_COUNT] = { "",
    "Red thornberry boiled down with honey and salt. It tastes the way a scraped knee feels. Drink it mid-fight and two hearts knit back together.",
    "Blue water drawn from the well at midnight, still humming. One sip and your bolts and specials are ready again.",
    "A stick of ash and violet resin. Light it and the veil forgets it was ever tired: you can wear it again at once.",
    "A clay flask packed with forge-coal. It bursts on the first thing it meets.",
    "Mirel brews only three a week, from moon-kelp that blooms once a month. It closes every wound and fills your mana to the brim.",
    "Bottled forge-fire, tamed with clove. For twenty seconds every strike lands twice as hard.",
    "A feather from a storm-gull, still twitching. Hold it and the wind carries you: run much faster for twenty seconds.",
    "Three runes cut into driftwood. The charm takes the next three hits meant for you, then crumbles to sand.",
    "A flask with a little storm trapped inside. Uncork it and lightning finds every foe near you. Guardians feel it too.",
    "Sand from the bottom of the stillwater, where time pools. Throw it and nearby foes freeze for five seconds, a guardian for two.",
    "A feather that never stops burning. Light it, and the next blow that would end you, you rise again with every heart." };
static const char* UP_NAME[5] = { "", "REST AND MEND", "MASK VESSEL", "KEEN EDGE", "SWIFT SOLES" };
static const char* UP_DESC[5] = { "", "Mirel tends your wounds: every heart, all your mana and your veil.", "One more heart to carry, for good.", "Every strike and bolt deals one more damage, for good.", "Run a little faster, for good." };
static const char* UP_LORE[5] = { "", "Mirel's cot by the window, a bowl of broth and a poultice of sea-lavender. You wake with every wound closed and the veil quiet in your chest.",
    "Brask hammers a mask vessel from the old crown's copper. Wear it under your own and you can take one more blow. It lasts forever.",
    "Brask folds starlight into your blade on the anvil behind the forge. Every strike and bolt deals one more damage, for good. Two levels.",
    "Boots stitched with gull feathers and stuffed with sea moss. You run a little faster everywhere you go, for good. Two levels." };
static int up_price(int u) { if(u == 1) return 0; if(u == 2) return 50 + 30 * PX.up_mask; if(u == 3) return PX.up_edge ? 150 : 80; return PX.up_soles ? 110 : 60; }
static int up_ok(int u) { if(u == 2) return SV.masks < 10; if(u == 3) return PX.up_edge < 2; if(u == 4) return PX.up_soles < 2; return 1; }
static const char* up_full(int u) { return u == 2 ? "YOU CARRY ALL THE HEARTS YOU CAN" : u == 3 ? "BRASK HAS NOTHING SHARPER" : "THEY COULD NOT BE LIGHTER"; }
static const char* up_buy(int u) { static char b[48];
    if(u == 1) { me.hp = me.maxHp; me.mana = 99; W.veil = 0; W.cool = 0; snd_sfx("heal"); burst(me.x, me.y, 0xFF5FD8A0, 26, 2.2f, 30, 0, 1, 1.5f); return "RESTED AND WHOLE"; }
    if(u == 2) { SV.masks++; PX.up_mask++; me.maxHp = 5 + SV.masks; me.hp = me.maxHp; save_write(); snprintf(b, 48, "ONE MORE HEART  ·  %d IN ALL", me.maxHp); return b; }
    if(u == 3) { PX.up_edge++; snprintf(b, 48, "KEEN EDGE  ·  LEVEL %d", PX.up_edge); return b; }
    PX.up_soles++; snprintf(b, 48, "SWIFT SOLES  ·  LEVEL %d", PX.up_soles); return b; }
/* rotating specials: three deals every two real hours, at most three buys, force a restock for 10, +10 each time */
#define ROT_S (2 * 60 * 60)
static int rot_period(void) { return (int)(time(NULL) / ROT_S); }
static void rot_state(int m) { int p = rot_period(); if(PX.rot[m].p != p) { PX.rot[m].p = p; PX.rot[m].n = 0; PX.rot[m].got = 0; PX.rot[m].f = 0; } }
static int rot_cost(int m) { rot_state(m); return 10 * (PX.rot[m].f + 1); }
static void rot_offers(int m, int out[3]) {
    rot_state(m); int pool[6], np = MER[m].nrot; for(int i = 0; i < np; i++) pool[i] = i;
    float seed = PX.rot[m].p * 7.31f + MER[m].tx + PX.rot[m].f * 13.7f;
    for(int k = 0; k < 3; k++) { seed += 1.7f; int j = (int)(rnd(seed) * np); if(j >= np) j = np - 1; out[k] = pool[j]; pool[j] = pool[--np]; }
}
typedef struct { const char* name; const char* desc; const char* lore; int price, was, icon, qty, items[3], up, ok, got; const char* why; } Good;
static int shop_m = -1, shop_tab, shop_sel, shop_t, shop_buyT; static char shop_msg[64];
static int shop_list(int m, Good* G) {
    Merch* M = &MER[m]; int n = 0;
    if(shop_tab == 0) for(int i = 0; i < M->nstock; i++) { Good* g = &G[n++]; memset(g, 0, sizeof *g); int id = M->stock[i];
        if(id > 0) { g->name = ITEM_NAME[id]; g->desc = ITEM_DESC[id]; g->lore = ITEM_LORE[id]; g->price = ITEM_PRICE[id]; g->icon = id; g->qty = 1; g->items[0] = id; g->ok = 1; }
        else { int u = -id; g->name = UP_NAME[u]; g->desc = UP_DESC[u]; g->lore = UP_LORE[u]; g->price = up_price(u); g->up = u; g->ok = up_ok(u); g->why = up_full(u); } }
    else { int off[3]; rot_offers(m, off); rot_state(m); int left = 3 - PX.rot[m].n;
        for(int k = 0; k < 3; k++) { RotDeal* d = &M->rot[off[k]]; Good* g = &G[n++]; memset(g, 0, sizeof *g); g->name = d->name; g->got = (PX.rot[m].got >> k) & 1;
            if(d->up) { g->desc = UP_DESC[d->up]; g->lore = UP_LORE[d->up]; g->was = up_price(d->up); g->price = (int)(g->was * d->off + .5f); g->up = d->up; g->ok = up_ok(d->up) && !g->got && left > 0;
                g->why = g->got ? "YOU ALREADY BOUGHT THIS ONE" : left <= 0 ? "COME BACK WHEN THE SPECIALS RESTOCK" : up_full(d->up); }
            else { g->qty = d->nitems; for(int i = 0; i < d->nitems; i++) { g->items[i] = d->items[i]; g->was += ITEM_PRICE[d->items[i]]; } g->price = d->price; g->icon = d->items[0];
                g->desc = d->nitems > 1 ? "A bundle: everything goes in your bag." : ITEM_DESC[d->items[0]]; g->lore = ITEM_LORE[d->items[0]]; g->ok = !g->got && left > 0;
                g->why = g->got ? "YOU ALREADY BOUGHT THIS ONE" : "COME BACK WHEN THE SPECIALS RESTOCK"; } } }
    return n;
}
static void shop_buy(void) {
    Good G[8]; int n = shop_list(shop_m, G); if(shop_sel >= n) return; Good* g = &G[shop_sel];
    if(!g->ok) { snprintf(shop_msg, 64, "%s", g->why ? g->why : "NOT NOW"); snd_sfx("deny"); return; }
    if(PX.glim < g->price) { snprintf(shop_msg, 64, "YOU NEED %d MORE GLIMMER", g->price - PX.glim); snd_sfx("deny"); return; }
    if(g->up) snprintf(shop_msg, 64, "%s", up_buy(g->up));
    else { if(bag_free() < g->qty) { snprintf(shop_msg, 64, "YOUR BAG IS FULL"); snd_sfx("deny"); return; } for(int i = 0; i < g->qty; i++) plus_bag_add(g->items[i]); snprintf(shop_msg, 64, "%s GOES IN YOUR BAG", g->name); }
    PX.glim -= g->price; if(shop_tab == 1) { PX.rot[shop_m].n++; PX.rot[shop_m].got |= 1 << shop_sel; }
    shop_buyT = 20; snd_sfx(g->up ? "shard" : "open"); px_save(); save_write();
}
/* range */
typedef struct { float tx, row; int move, down; float x, y; } Target;
static Target TG[4] = { { 58, 16.2f, 0 }, { 62, 13, 1 }, { 66, 15.6f, 0 }, { 60, 10.5f, 2 } };
static int range_hits;

static void home_update(void) {
    /* villagers walk, stop to face you, and wait to talk */
    int nearest = -1; float bd = 16;
    for(int i = 0; i < 5; i++) { float d = fabsf(me.x - VIL[i].x); if(d < bd && fabsf(me.y + me.hh - 18 * T) < 12) { bd = d; nearest = i; } }
    for(int i = 0; i < 5; i++) { Villager* v = &VIL[i]; if(!v->dir) v->dir = i % 2 ? 1 : -1; v->near = i == nearest;
        if(v->near || TALKING) { v->face = sgnf(me.x - v->x) ? sgnf(me.x - v->x) : v->face; v->walk = 0; continue; }
        if(v->fish || v->sit) continue; if(v->pause > 0) { v->pause--; v->walk = 0; continue; }
        v->x += v->dir * v->speed; v->walk++; v->face = v->dir;
        if(v->x < v->x0 * T || v->x > v->x1 * T) { v->dir = -v->dir; v->x = clampf(v->x, v->x0 * T, v->x1 * T); v->pause = 60 + (int)(rnd(W.tick + v->x0) * 120); } }
    for(int i = 0; i < 4; i++) { Target* q = &TG[i]; q->x = q->tx * T + 8 + (q->move == 2 ? sinf(W.tick / 50.f) * 30 : 0); q->y = q->row * T + (q->move == 1 ? sinf(W.tick / 40.f) * 14 : 0);
        if(q->down > 0) { q->down--; continue; }
        int hit = 0; for(int k = 0; k < MAXSHOT; k++) { Shot* s = &W.shots[k]; if(s->used && s->me && hypotf(s->x - q->x, s->y - q->y) < 9) { hit = 1; s->used = 0; } }
        if(me.atk > 0 && fabsf(me.y - q->y) < 18 && (q->x - me.x) * me.face > 0 && fabsf(q->x - me.x) < 26) hit = 1;
        if(hit) { q->down = 150; range_hits++; burst(q->x, q->y, 0xFFFFD27A, 18, 2.2f, 24, 0, 1, 1.5f); snd_sfx("hitBoss"); add_shake(3); pop(q->x, q->y - 10, "+1", 0xFFFFD27A);
            int all = 1; for(int k = 0; k < 4; k++) if(TG[k].down <= 0) all = 0;
            if(all) { plus_glim(5, q->x, q->y - 12); say("ALL FOUR TARGETS DOWN  ·  +5 GLIMMER", 120); }
            if(range_hits > PX.range_best) { PX.range_best = range_hits; px_save(); } } }
}
void plus_update(void) {
    if(chainT > 0 && --chainT == 0) chain = 0;
    for(int i = 0; i < 16; i++) if(POPS[i].t > 0) { POPS[i].t--; POPS[i].y -= .5f; }
    for(int i = 0; i < 48; i++) { Orb* o = &ORBS[i]; if(!o->on) continue; o->t++;
        if(o->t < 12) { o->x += o->vx; o->y += o->vy; o->vx *= .9f; o->vy *= .9f; continue; }
        float dx = me.x - o->x, dy = me.y - 4 - o->y, d = hypotf(dx, dy), sp = 2 + o->t * .15f;
        if(d < 8 || o->t > 160) { o->on = 0; me.mana = fminf(99, me.mana + 3); continue; }
        o->x += dx / d * sp; o->y += dy / d * sp; }
    for(int i = 0; i < 48; i++) { Coin* c = &COINS[i]; if(!c->on) continue; c->t++; c->spin += .25f;
        if(c->ph == 0) { c->vy += .18f; c->x += c->vx; c->y += c->vy; c->vx *= .97f; if(solid_p(c->x, c->y + 2) && c->vy > 0) { c->vy *= -.45f; c->y -= 1; }
            if(c->t > 28 + ((int)(c->spin * 7)) % 10) { c->ph = 1; c->sx = c->x - W.camx; c->sy = c->y - W.camy; c->t = 0; } }
        else if(c->t >= 24) { c->on = 0; sackT = 140; sackP = 10; } }
    int flying = 0; for(int i = 0; i < 48; i++) flying |= COINS[i].on; if(sackT > 0 && !flying) sackT--; if(sackP) sackP--;
    /* the presence circle: moving and dashing make it bigger, then it settles */
    if(W.veil > 0) { float target = 36; if(fabsf(me.vx) > .5f) PRES = fminf(70, PRES + .5f); if(me.dash > 9) PRES = fminf(96, PRES + 16); PRES += (target - PRES) * .02f; } else PRES = 36;
    for(int i = 0; i < MAXFOE; i++) { Foe* f = &W.foes[i]; if(!f->used || !is_seer(f)) continue;
        int in = W.veil > 0 && W.host < 0 && hypotf(f->x - me.x, f->y - me.y) < PRES + f->hw;
        if(in) { if(++f->seeT == VS_SEE) { say("A VEIL SEER SEES YOU", 90); snd_sfx("alert"); f->alert = 260; f->st = ST_CHASE; } } else if(f->seeT < VS_SEE || !W.veil) f->seeT = f->seeT > 2 ? f->seeT - 2 : 0; }
    if(W.mode == 3) home_update();
}

/* ---------------- drawing ---------------- */
static void figure(float x, float fy, u32 robe, u32 col, float s, int face, int kid, int walk, int sit, int fish, u32 hood) {
    float leg = walk ? sinf(walk / 4.f) * 1.5f * s : 0; (void)face;
    gfx_rect(x - 5 * s, fy - 1, 10 * s, 2, 0x4D000000, 0);
    if(sit) { gfx_rect(x - 7 * s, fy - 5 * s, 14 * s, 2 * s, 0xFF6A4A30, 0); fy -= 4 * s; }
    else { gfx_rect(x - 2.5f * s + leg, fy - 3 * s, 1.6f * s, 3 * s, 0xFF2A1A1A, 0); gfx_rect(x + 1 * s - leg, fy - 3 * s, 1.6f * s, 3 * s, 0xFF2A1A1A, 0); }
    for(int k = 0; k < 9; k++) { float w = (4.5f - k * .12f) * 2 * s; gfx_rect(x - w / 2, fy - (2 + k) * s, w, s + .5f, robe, 0); }
    gfx_rect(x - 3.4f * s, fy - 11 * s, 6.8f * s, 1.2f * s, col, 0);
    gfx_rect(x - 2.6f * s, fy - 16 * s, 5.2f * s, 5 * s, 0xFFE8C8A8, 0);
    gfx_rect(x - 3 * s, fy - 17 * s, 6 * s, 2 * s, hood ? hood : kid ? 0xFF8A5A2A : sit ? 0xFFE8E8F0 : 0xFF4A3424, 0);
    if(hood) { gfx_rect(x - 3.4f * s, fy - 17 * s, 1.2f * s, 6 * s, hood, 0); gfx_rect(x + 2.2f * s, fy - 17 * s, 1.2f * s, 6 * s, hood, 0); }
    gfx_rect(x + (face >= 0 ? .4f : -1.4f) * s, fy - 14.4f * s, 1 * s, 1 * s, 0xFF1A1010, 0);
    if(fish) { for(int k = 0; k < 12; k++) gfx_rect(x + 3 + k * 1.1f, fy - 8 - k, 1, 1, 0xFF8A6A40, 0); gfx_rect(x + 17, fy - 20, .6f, 28 + sinf(W.tick / 30.f) * 1.5f, 0x99E6E6E6, 0); gfx_rect(x + 16.4f, fy + 7 + sinf(W.tick / 30.f) * 1.5f, 1.4f, 1.4f, 0xFFFF5A5A, 0); }
}
static void plate(const char* s, float x, float y, u32 c) { float w = text_w(F_PIX9, s, 9) / 2 + 5; gfx_rect(x - w, y - 10, w * 2, 13, 0xB80A060E, 0); text(F_PIX9, s, x, y, 9, c, 0); }
static void coin_draw(float x, float y, float spin, float s) { float w = fabsf(cosf(spin)) * 2.4f * s + .4f; gfx_rect(x - w - .5f, y - 2.9f * s, (w + .5f) * 2, 5.8f * s, 0xFFB8862A, 0); gfx_rect(x - w, y - 2.4f * s, w * 2, 4.8f * s, 0xFFFFD27A, 0); gfx_rect(x - w * .4f, y - 1.6f * s, w * .5f, 1.4f * s, 0xFFFFF4C0, 0); }
void plus_draw_world(float cx, float cy) {
    if(W.mode == 3) {
        float fy = 18 * T - cy;
        /* sand over the island's stone */
        for(int tx = (int)(cx / T) - 1; tx < (int)(cx / T) + 32; tx++) for(int ty = 0; ty < W.MH; ty++) { if(!solid_t(tx, ty) || solid_t(tx, ty - 1)) continue; float X = tx * T - cx, Y = ty * T - cy;
            gfx_rect(X, Y - 1, 16, 5, 0xFFD8C08A, 0); gfx_rect(X, Y - 1, 16, 1, 0xFFF0DCA8, 0); for(int k = 0; k < 5; k++) gfx_rect(X + rnd(tx * 7 + k) * 15, Y + 1 + rnd(tx + k * 3) * 2, 1, 1, 0xFFB09868, 0); }
        /* the stalls and their sellers */
        for(int m = 0; m < 3; m++) { Merch* M = &MER[m]; float x = M->tx * T + 8 - cx; if(x < -60 || x > SW + 60) continue;
            for(int i = 0; i < 6; i++) gfx_rect(x - 17 + i * 6, fy - 40, 6, 5, i % 2 ? M->col : 0xFFEFE4CC, 0);
            gfx_rect(x - 17, fy - 35, 2, 35, 0xFF4A3424, 0); gfx_rect(x + 15, fy - 35, 2, 35, 0xFF4A3424, 0); gfx_rect(x - 18, fy - 12, 36, 3, 0xFF6A4A30, 0); gfx_rect(x - 18, fy - 12, 36, 1, 0xFF8A6440, 0);
            figure(x, fy - 1, M->robe, M->col, 1, -1, 0, 0, 0, 0, M->hood);
            if(fabsf(me.x - (M->tx * T + 8)) < 20 && W.host < 0 && shop_m < 0) { char b[48]; snprintf(b, 48, "%s  ▲ SHOP", M->name); plate(b, x, fy - 46, M->col); } }
        for(int i = 0; i < 5; i++) { Villager* v = &VIL[i]; float x = v->x - cx; if(x < -40 || x > SW + 40) continue;
            figure(x, fy, v->robe, v->col, v->kid ? .75f : 1, v->face ? v->face : 1, v->kid, v->walk, v->sit, v->fish, 0);
            if(v->near && !TALKING && shop_m < 0) { char b[48]; snprintf(b, 48, "%s  ▲ TALK", v->name); plate(b, x, fy - (v->kid ? 22 : v->sit ? 28 : 26), v->col); } }
        /* the range */
        float lx = 51 * T - cx; gfx_rect(lx - 12, fy - 14, 1.2f, 14, 0xFF4A3424, 0); gfx_rect(lx - 40, fy - 30, 56, 16, 0xFF6A4A30, 0);
        text(F_PIX9, "PRACTICE RANGE", lx - 12, fy - 20, 8, 0xFFFFF7EA, 0);
        for(int i = 0; i < 4; i++) { Target* q = &TG[i]; float x = q->x - cx, y = q->y - cy, k = q->down <= 0 ? 1 : fmaxf(.08f, 1 - fminf(1, (150 - q->down) / 12.f));
            if(q->move != 2) gfx_rect(x - .8f, y + 6, 1.6f, fy - y - 6, 0xFF5A3A24, 0);
            static const u32 RC[5] = { 0xFFF0E6D0, 0xFFC84A4A, 0xFFF0E6D0, 0xFFC84A4A, 0xFFFFD27A }; static const float RR[5] = { 7, 5.5f, 4, 2.5f, 1 };
            for(int r = 0; r < 5; r++) gfx_rect(x - RR[r], y - RR[r] * k, RR[r] * 2, RR[r] * 2 * k, RC[r], 0); }
        if(me.x > 48 * T && me.x < 69 * T) { char b[48]; snprintf(b, 48, "TARGETS  %d    BEST  %d", range_hits, PX.range_best); plate(b, 59 * T - cx, fy - 64, 0xFFFFF7EA); }
    }
    /* the presence circle while veiled, if a Veil Seer is about */
    if(W.veil > 0 && W.host < 0) { int any = 0; for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && is_seer(&W.foes[i])) any = 1;
        if(any) { float x = me.x - cx, y = me.y - cy; for(int k = 0; k < 48; k++) { float a = k / 48.f * 6.283f + W.tick * .01f; gfx_rect(x + cosf(a) * PRES - 1, y + sinf(a) * PRES - 1, 2, 2, 0x88C9A0FF, D_ADD); } } }
    for(int i = 0; i < MAXFOE; i++) { Foe* f = &W.foes[i]; if(!f->used || !is_seer(f)) continue;
        if(f->seeT > 0 && W.veil) glow(f->x - cx, f->y - cy, 24 + f->seeT * .2f, 0xFFB070FF, fminf(1, f->seeT / 30.f));
        if(f->seeT >= VS_SEE && W.veil) text_sh(F_PIX13, "◈", f->x - cx, f->y - f->hh - 8 - cy, 11, 0xFFC070FF, 0); }
}
void plus_draw_top(float cx, float cy) {
    for(int i = 0; i < 48; i++) { Orb* o = &ORBS[i]; if(!o->on) continue; glow(o->x - cx, o->y - cy, 7, 0xFF5AA8FF, .8f); gfx_rect(o->x - cx - 1.5f, o->y - cy - 1.5f, 3, 3, 0xFFD8F0FF, 0); }
    for(int i = 0; i < 48; i++) { Coin* c = &COINS[i]; if(!c->on) continue;
        if(c->ph == 0) coin_draw(c->x - cx, c->y - cy, c->spin, 1);
        else { float sx, sy; sack_pos(&sx, &sy); float k = fminf(1, c->t / 24.f), e = k * k; coin_draw(lerpf(c->sx, sx, e), lerpf(c->sy, sy, e) - sinf(k * 3.14f) * 18, c->spin, 1); } }
    for(int i = 0; i < 16; i++) if(POPS[i].t > 0) text_sh(F_PIX13, POPS[i].s, POPS[i].x - cx, POPS[i].y - cy, 12, alpha(POPS[i].c, fminf(1, POPS[i].t / 15.f)), 0);
}
static void sack_draw(float x, float y, int total, float a) {
    float b = sackP ? 1 + sackP / 30.f : 1;
    gfx_rect(x - 7 * b, y - 8 * b, 14 * b, 10 * b, alpha(0xFF8A6A40, a), 0); gfx_rect(x - 5 * b, y - 11 * b, 10 * b, 4 * b, alpha(0xFF6A4A30, a), 0); gfx_rect(x - 6 * b, y - 8 * b, 12 * b, 1.5f * b, alpha(0xFFC9A23A, a), 0);
    char s[24]; snprintf(s, 24, "%d", total); text_sh(F_PIX9, s, x + 12, y + 1, 9, alpha(0xFFFFD27A, a), -1);
}
void plus_hud(void) {
    float sx, sy; sack_pos(&sx, &sy);
    if(W.mode == 3) sack_draw(sx, sy, PX.glim, 1); else if(sackT > 0) sack_draw(sx, sy, PX.glim, fminf(1, sackT / 30.f));
}

/* ---------------- the shop screen ---------------- */
static int open_shop_if_near(void) {
    for(int m = 0; m < 3; m++) if(fabsf(me.x - (MER[m].tx * T + 8)) < 20 && fabsf(me.y + me.hh - 18 * T) < 10) { shop_m = m; shop_tab = 0; shop_sel = 0; shop_t = 0; shop_msg[0] = 0; snd_sfx("card"); snd_muffle(1); return 1; }
    return 0;
}
int plus_play_tick(void) {
    if(shop_m >= 0) {
        shop_t++; if(shop_buyT) shop_buyT--;
        Good G[8]; int n = shop_list(shop_m, G), C = 3;
        if(PRESSED(B_L) || PRESSED(B_R)) { shop_tab = !shop_tab; shop_sel = 0; shop_msg[0] = 0; snd_sfx("card"); return 1; }
        if(PRESSED(B_LEFT) && shop_sel % C > 0) { shop_sel--; snd_sfx("menu"); }
        if(PRESSED(B_RIGHT) && shop_sel % C < C - 1 && shop_sel < n - 1) { shop_sel++; snd_sfx("menu"); }
        if(PRESSED(B_UP) && shop_sel >= C) { shop_sel -= C; snd_sfx("menu"); }
        if(PRESSED(B_DOWN) && shop_sel + C < n) { shop_sel += C; snd_sfx("menu"); }
        if(PRESSED(B_O) || PRESSED(B_START)) { shop_m = -1; snd_muffle(0); snd_sfx("menu"); return 1; }
        if(PRESSED(B_TRI) && shop_tab == 1 && shop_t > 8) { int c = rot_cost(shop_m);
            if(PX.glim < c) { snprintf(shop_msg, 64, "A RESTOCK COSTS %d GLIMMER", c); snd_sfx("deny"); }
            else { PX.glim -= c; PX.rot[shop_m].f++; PX.rot[shop_m].n = 0; PX.rot[shop_m].got = 0; shop_sel = 0; snprintf(shop_msg, 64, "FRESH STOCK!  NEXT RESTOCK COSTS %d", rot_cost(shop_m)); shop_buyT = 20; snd_sfx("open"); px_save(); } }
        if((PRESSED(B_X) || PRESSED(B_SQ)) && shop_t > 8) shop_buy();
        return 1;
    }
    if(W.mode == 3 && PRESSED(B_UP) && W.host < 0 && !TALKING) {
        if(open_shop_if_near()) return 1;
        for(int i = 0; i < 5; i++) if(VIL[i].near) { Villager* v = &VIL[i]; snd_sfx("card"); talk_start(&v->talks[v->ti % 2], NULL); v->ti++; return 1; }
    }
    return 0;
}
static void item_icon(int id, float x, float y, float s) {
    if(id <= 0) return; u32 c = ITEM_COL[id];
    gfx_rect(x - 2 * s, y - 5 * s, 4 * s, 2 * s, 0xFF8A6A50, 0); gfx_rect(x - 3.5f * s, y - 3 * s, 7 * s, 7 * s, c, 0); gfx_rect(x - 2.5f * s, y - 2 * s, 2 * s, 4 * s, 0xAAFFFFFF, 0);
}
static void up_icon(int u, float x, float y, float s) {
    u32 c = u == 1 ? 0xFF5FD8A0 : u == 2 ? 0xFFE0455A : u == 3 ? 0xFFDFE6FF : 0xFFE8F4FF;
    if(u == 3) { gfx_rect(x - .8f * s, y - 7 * s, 1.6f * s, 10 * s, c, 0); gfx_rect(x - 3 * s, y + 2 * s, 6 * s, 1.4f * s, 0xFFC9A23A, 0); }
    else if(u == 2) { gfx_rect(x - 4 * s, y - 4 * s, 8 * s, 7 * s, c, 0); gfx_rect(x - 3 * s, y + 3 * s, 6 * s, 2 * s, c, 0); }
    else { gfx_rect(x - 4 * s, y - 3 * s, 8 * s, 6 * s, c, 0); gfx_rect(x - 2 * s, y - 5 * s, 4 * s, 2 * s, c, 0); }
}
static void fit_text(const char* t, float x, float y, float size, float maxw, u32 c, int al) { float sz = size; while(sz > 5.5f && text_w(F_PIX9, t, sz) > maxw) sz -= .5f; text(F_PIX9, t, x, y, sz, c, al); }
void plus_ui_draw(void) {
    if(shop_m < 0) return;
    Merch* M = &MER[shop_m]; float a = fminf(1, shop_t / 10.f);
    gfx_rect(0, 0, SW, SH, alpha(0xFF05030A, .78f * a), 0);
    float X = 6, Y = 6, Wd = SW - 12, H = SH - 22; gfx_rect(X, Y, Wd, H, 0xFF120C16, 0); gfx_rect(X, Y, Wd, 2, M->col, 0); gfx_rect(X, Y + H - 1, Wd, 1, M->col, 0);
    float LC = SW < 450 ? 104 : 124, fs = SW < 450 ? 4 : 5;            /* left column: the seller */
    float sx = X + LC / 2 + 2; for(int i = 0; i < 6; i++) gfx_rect(X + 3 + i * (LC / 6), Y + 3, LC / 6, 11, i % 2 ? M->col : 0xFFEFE4CC, 0);
    float fyy = Y + 22 + 17 * fs; glow(sx, fyy - 40, 50, M->col, .28f); gfx_rect(X + 6, fyy, LC - 8, 3, 0xFF4A3424, 0); figure(sx, fyy, M->robe, M->col, fs, 1, 0, 0, 0, 0, M->hood);
    text_sh(F_SER14, M->name, sx, fyy + 16, 15, 0xFFFFF7EA, 0); text_sh(F_PIX9, M->role, sx, fyy + 27, 7.5f, M->col, 0);
    char ls[5][160]; int nl = text_wrap(F_PIX9, shop_tab ? "Fresh in today. Only three to a customer, mind." : M->hello, 7.5f, LC - 14, ls, 5);
    gfx_rect(X + 5, fyy + 32, LC - 6, 6 + nl * 9, 0xE6FAF4E6, 0); for(int i = 0; i < nl; i++) text(F_PIX9, ls[i], sx, fyy + 41 + i * 9, 7.5f, 0xFF2A1A20, 0);
    /* tabs */
    float gx = X + LC + 6, gw = Wd - LC - 10, tw = (gw - 6) / 2;
    for(int i = 0; i < 2; i++) { int on = i == shop_tab; float tx = gx + i * (tw + 6); gfx_rect(tx, Y + 4, tw, 15, on ? mixc(M->col, 0xFF000000, .55f) : 0xFF1C1422, 0); if(on) gfx_rect(tx, Y + 18, tw, 1, M->col, 0);
        text(F_PIX9, i ? "SPECIALS" : "STOCK", tx + 5, Y + 14, 8.5f, on ? 0xFFFFF7EA : 0xFF8A7A98, -1);
        char r[40]; if(i) { rot_state(shop_m); int left = ROT_S - (int)(time(NULL) % ROT_S); snprintf(r, 40, "%dH %02dM · %d/3", left / 3600, (left / 60) % 60, PX.rot[shop_m].n); } else snprintf(r, 40, "ALWAYS HERE");
        text(F_PIX9, r, tx + tw - 4, Y + 14, 6.5f, on ? 0xFFFFD27A : 0xFF6A5A78, 1); }
    /* cards */
    Good G[8]; int n = shop_list(shop_m, G); float cw = (gw - 8) / 3, ch = SH < 250 ? 50 : 62, gy = Y + 23;
    for(int i = 0; i < n; i++) { Good* g = &G[i]; float cx = gx + (i % 3) * (cw + 4), cy = gy + (i / 3) * (ch + 4) - (i == shop_sel ? 1.5f : 0); int on = i == shop_sel;
        if(on) glow(cx + cw / 2, cy + ch / 2, 44, M->col, .3f);
        gfx_rect(cx, cy, cw, ch, on ? 0xFF2A1E30 : 0xFF1C1422, 0); gfx_rect(cx, cy, cw, 1.5f, on ? M->col : mixc(M->col, 0xFF000000, .5f), 0);
        float ix = cx + cw / 2, iy = cy + ch * .3f, is = SH < 250 ? 1.6f : 2; glow(ix, iy, 14, g->icon ? ITEM_COL[g->icon] : M->col, on ? .55f : .3f);
        if(g->up) up_icon(g->up, ix, iy, on ? is * 1.15f : is); else if(g->qty > 1) { item_icon(g->items[0], ix - 6, iy, is * .8f); item_icon(g->items[1], ix + 6, iy, is * .8f); char q[8]; snprintf(q, 8, "x%d", g->qty); text(F_PIX9, q, ix + 13, iy + 6, 7, 0xFFFFF7EA, -1); }
        else item_icon(g->icon, ix, iy, on ? is * 1.15f : is);
        fit_text(g->name, ix, cy + ch * .7f, 7.5f, cw - 4, on ? 0xFFFFF7EA : g->ok ? 0xFFC8BCD8 : 0xFF5A5068, 0);
        char pr[24]; if(g->got) snprintf(pr, 24, "BOUGHT"); else if(!g->ok) snprintf(pr, 24, "SOLD OUT"); else if(g->price) snprintf(pr, 24, "✦ %d", g->price); else snprintf(pr, 24, "FREE");
        text(F_PIX9, pr, ix + (g->was && g->ok ? 8 : 0), cy + ch - 4, 8, !g->ok ? 0xFF5A5068 : PX.glim >= g->price ? 0xFFFFD27A : 0xFFC06060, 0);
        if(g->was && g->ok) { char w[12]; snprintf(w, 12, "%d", g->was); text(F_PIX9, w, ix - 16, cy + ch - 4, 7, 0xFF7A6A88, 0); gfx_rect(ix - 23, cy + ch - 7, 14, 1, 0xFFC06060, 0); } }
    float dy = gy + 2 * (ch + 4) + 2;
    if(shop_tab == 1) { int c = rot_cost(shop_m); char b[96]; snprintf(b, 96, "△  RESTOCK NOW  ·  ✦ %d   (+10 EACH TIME UNTIL THE REAL RESTOCK)", c); fit_text(b, gx + 2, dy + 6, 7, gw - 4, PX.glim >= c ? 0xFFFFD27A : 0xFFA06060, -1); dy += 10; }
    /* the chosen one, in depth */
    if(shop_sel < n) { Good* g = &G[shop_sel]; gfx_rect(gx, dy, gw, Y + H - dy - 3, 0xFF1A1220, 0);
        text_sh(F_SER14, g->name, gx + 6, dy + 14, 13, 0xFFFFF7EA, -1); fit_text(g->desc, gx + 6, dy + 24, 7.5f, gw - 10, M->col, -1);
        char ll[4][160]; int k = text_wrap(F_PIX9, g->lore ? g->lore : "", 7, gw - 12, ll, 4); int maxl = (int)((Y + H - dy - 32) / 8.5f); if(k > maxl) k = maxl;
        for(int i = 0; i < k; i++) text(F_PIX9, ll[i], gx + 6, dy + 34 + i * 8.5f, 7, 0xFFD8CCBC, -1); }
    if(shop_msg[0]) fit_text(shop_msg, X + Wd - 4, SH - 6, 7.5f, Wd - 140, 0xFFFFD27A, 1);
    sack_draw(X + 12, SH - 5, PX.glim, 1);
    if(!shop_msg[0]) text_sh(F_PIX9, "D-PAD CHOOSE   ✕ BUY   L / R TAB   ○ LEAVE", SW / 2 + 30, SH - 5, 7.5f, 0xFF9A90A8, 0);
}

/* ---------------- 3DS bottom screen: map, bag, keys (touch the tabs) ---------------- */
static int btab = -1; static Tex* T_MM; static u8 MM[256 * 64 * 4]; static const char* mm_for; static int mm_t;
static void minimap_build(void) {
    memset(MM, 0, sizeof MM); Theme* th = W.th; u32 st = mixc(th->stone, th->top, .35f);
    for(int y = 0; y < W.MH && y < 64; y++) for(int x = 0; x < W.MW && x < 256; x++) { char c = tile_at(x, y); u32 col = 0;
        if(c == '#' || c == 'x') col = st; else if(c == '^') col = 0xFFE0455A; else if(c == '~') col = 0xFF2A8ABA; else if(c == '=') col = 0xFF9A6A3A; else if(c == '*') col = 0xFF9FFCFF; else if(c == '|' && W.gates[y * W.MW + x]) col = th->accent;
        if(col) { u8* p = MM + (y * 256 + x) * 4; p[0] = (col >> 16) & 255; p[1] = (col >> 8) & 255; p[2] = col & 255; p[3] = 255; } }
    if(!T_MM) T_MM = tex_rgba(256, 64, MM); else tex_update(T_MM);
}
extern int inf_in_play(void);
void plus_touch_tick(void) {
    if(!(IN.touch && !IN.ptouch)) return;
    int x = IN.tx, y = IN.ty;
    if(y < 24) { int t = x / 107; if(t != btab) { btab = t; snd_sfx("menu"); } return; }
    if(btab == 1 && inf_in_play()) { int col = (x - 12) / 75, row = (y - 46) / 56; if(col >= 0 && col < 4 && row >= 0 && row < 3) use_item(row * 4 + col); }
}
void plus_bottom(void) {
    if(btab < 0) { const char* e = getenv("HV_BTAB"); btab = e ? atoi(e) : 0; }
    gfx_screen(1);
    gfx_grad(0, 0, 320, 240, 0xFF120C1E, 0xFF05030A, 0);
    static const char* TABS[3] = { "MAP", "BAG", "KEYS" };
    for(int i = 0; i < 3; i++) { int on = i == btab; gfx_rect(i * 107 + 1, 0, 105, 22, on ? 0xFF2A2040 : 0xFF140E1E, 0); if(on) gfx_rect(i * 107 + 1, 21, 105, 1, 0xFFFFD27A, 0); text(F_PIX9, TABS[i], i * 107 + 53, 15, 9, on ? 0xFFFFFFFF : 0xFF8A7A98, 0); }
    int play = inf_in_play();
    if(btab == 0) {
        if(!play) { text_sh(F_SER14, "The map shows the level you are in.", 160, 120, 14, 0xFFC9B9B0, 0); }
        else {
            if(mm_for != W.map || ++mm_t > 30) { mm_for = W.map; mm_t = 0; minimap_build(); }
            float s = fminf(304.f / W.MW, 160.f / W.MH), mw = W.MW * s, mh = W.MH * s, ox = 160 - mw / 2, oy = 34 + (160 - mh) / 2;
            gfx_rect(ox - 2, oy - 2, mw + 4, mh + 4, 0xFF0A0812, 0);
            gfx_img(T_MM, 0, 0, (float)W.MW, (float)W.MH, ox, oy, mw, mh, 0xFFFFFFFF, D_NEAR);
            float k = s / T;
            gfx_rect(ox + W.camx * k, oy + W.camy * k, SW * k, SH * k, 0x22FFFFFF, 0);
            if(W.has_exit) gfx_rect(ox + W.exitx * k - 2, oy + W.exity * k - 3, 4, 6, (W.shard || W.cd->bonus) ? 0xFFFFD24A : 0xFF6A6070, 0);
            for(int i = 0; i < W.nshrine; i++) gfx_rect(ox + W.shrines[i].x * k - 1.5f, oy + W.shrines[i].y * k - 1.5f, 3, 3, W.shrines[i].lit ? 0xFFFFD27A : 0xFF7A6A50, 0);
            for(int i = 0; i < W.nchest; i++) if(!W.chests[i].open) gfx_rect(ox + W.chests[i].x * k - 1.5f, oy + W.chests[i].y * k - 3, 3, 3, 0xFFC9A23A, 0);
            for(int i = 0; i < MAXFOE; i++) if(W.foes[i].used && i != W.host) gfx_rect(ox + W.foes[i].x * k - 1, oy + W.foes[i].y * k - 1, 2, 2, W.foes[i].kind == 'v' ? 0xFFC070FF : 0xFFFF5050, 0);
            if(W.boss.on) gfx_rect(ox + W.boss.x * k - 3, oy + W.boss.y * k - 3, 6, 6, 0xFFFF2040, 0);
            if((g_frame / 15) % 2) gfx_rect(ox + body_x() * k - 2, oy + body_y() * k - 2, 4, 4, 0xFF7FF6FF, 0);
            char t[80]; snprintf(t, 80, "%s  %s", W.mode == 3 ? "" : W.cd->num, W.cd->title); text_sh(F_PIX9, t, 160, 214, 9, 0xFFFFD27A, 0);
            text(F_PIX9, W.mode == 2 ? "" : (W.shard || W.cd->bonus || W.cd->act || W.mode == 3) ? "THE GATE IS OPEN" : "FIND THE SHARD OF YOUR CROWN", 160, 228, 8, 0xFFA99AA8, 0);
        }
    } else if(btab == 1) {
        for(int i = 0; i < 12; i++) { int c = i % 4, r = i / 4; float x = 12 + c * 75, y = 46 + r * 56; int it = SV.bag[i];
            gfx_rect(x, y, 70, 50, it ? 0xFF221A30 : 0xFF140E1E, 0); gfx_rect(x, y, 70, 1, it ? ITEM_COL[it] : 0x33FFFFFF, 0);
            if(it) { glow(x + 35, y + 18, 14, ITEM_COL[it], .4f); item_icon(it, x + 35, y + 18, 2); char nm[24]; snprintf(nm, 24, "%s", ITEM_NAME[it]); text(F_PIX9, nm, x + 35, y + 40, strlen(nm) > 12 ? 5.5f : 6.5f, 0xFFE8DCC8, 0);
                char q[8]; snprintf(q, 8, "x%d", plus_bag_count(i)); text(F_PIX9, q, x + 66, y + 10, 7, 0xFFFFD27A, 1); } }
        char b[80]; snprintf(b, 80, "✦ %d GLIMMER    FORMS %d / 9    MASKS %d", PX.glim, __builtin_popcount(SV.powers), SV.masks); text_sh(F_PIX9, b, 160, 38, 8, 0xFFFFD27A, 0);
        text(F_PIX9, play ? "TAP AN ITEM TO USE IT" : "ITEMS CAN BE USED WHILE YOU PLAY", 160, 232, 8, 0xFFA99AA8, 0);
    } else {
        static const char* L[] = { "A  JUMP  ·  HOLD TO GLIDE", "Y  STRIKE", "X  WEAR THE VEIL", "B  SPECIAL  ·  VEILED: POSSESS / LEAVE", "R / ZR  DASH", "CIRCLE PAD UP / C-STICK UP  BOLT", "ZL / HOLD CIRCLE PAD DOWN  MEND",
            "HOLD L  FORM WHEEL  ·  R CYCLES", "HOLD L + X  BAG  ·  R CYCLES  ·  A USES", "UP  TALK / SHOP / READ", "START  PAUSE      SELECT  MODS" };
        for(int i = 0; i < 11; i++) text_sh(F_PIX9, L[i], 14, 44 + i * 17, 8.5f, i % 2 ? 0xFFE8DCC8 : 0xFFF3EAD8, -1);
    }
    gfx_screen(0);
}
