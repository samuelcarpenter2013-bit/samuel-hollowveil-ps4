/* Data file, sprites, fonts, colours and the save file. */
#include "hv.h"
#include <stdlib.h>
#include <stdio.h>

/* ---------------- colours ---------------- */
u32 hexcol(const char* s) {
    if(!s || s[0] != '#') return 0xFFFFFFFF;
    u32 v = (u32)strtoul(s + 1, NULL, 16);
    if(strlen(s) >= 9) return ((v & 0xFF) << 24) | (v >> 8);       /* #rrggbbaa */
    return 0xFF000000u | v;
}
u32 mixc(u32 a, u32 b, float t) {
    int r = (int)lerpf((a >> 16) & 255, (b >> 16) & 255, t), g = (int)lerpf((a >> 8) & 255, (b >> 8) & 255, t), bl = (int)lerpf(a & 255, b & 255, t);
    return (a & 0xFF000000u) | ((u32)r << 16) | ((u32)g << 8) | (u32)bl;
}
u32 alpha(u32 c, float a) { int v = (int)(clampf(a, 0, 1) * 255.f + .5f); return (c & 0xFFFFFF) | ((u32)v << 24); }

/* ---------------- data file: the table stays in memory, entries are read when needed ---------------- */
typedef struct { char name[40]; u32 type, w, h, off, size, extra; } Ent;
static FILE* DF; static Ent* E; static int NE;
int dat_open(const char* path) {
    DF = fopen(path, "rb"); char m[12];
    if(!DF || fread(m, 1, 12, DF) != 12 || memcmp(m, "HVPD", 4)) { plat_log("missing or bad %s", path); return 0; }
    memcpy(&NE, m + 8, 4); E = malloc(sizeof(Ent) * NE);
    return fread(E, sizeof(Ent), NE, DF) == (size_t)NE;
}
static const Ent* dat_ent(const char* name) { for(int i = 0; i < NE; i++) if(!strcmp(E[i].name, name)) return &E[i]; return NULL; }
u8* dat_load(const char* name, int* type, int* w, int* h, int* size, int* extra) {
    const Ent* e = dat_ent(name); if(!e) return NULL;
    u8* p = hv_alloc(e->size + 1); fseek(DF, e->off, SEEK_SET);
    if(fread(p, 1, e->size, DF) != e->size) { free(p); return NULL; }
    p[e->size] = 0;
    if(type) *type = e->type; if(w) *w = e->w; if(h) *h = e->h; if(size) *size = e->size; if(extra) *extra = e->extra;
    return p;
}
typedef struct { char name[40]; Tex* t; } TC;
static TC tcache[96]; static int ntc;
Tex* dat_tex(const char* name) {
    for(int i = 0; i < ntc; i++) if(tcache[i].t && !strcmp(tcache[i].name, name)) return tcache[i].t;
    int ty, w, h; u8* p = dat_load(name, &ty, &w, &h, NULL, NULL);
    if(!p) return NULL; if(ty != 1) { free(p); return NULL; }
    Tex* t = tex_t8(w, h, p, p + 1024);   /* the texture keeps its own copy (or the buffer itself, see tex_t8) */
    int slot = -1; for(int i = 0; i < ntc; i++) if(!tcache[i].t) { slot = i; break; }
    if(slot < 0) { if(ntc >= 96) return t; slot = ntc++; }
    snprintf(tcache[slot].name, 40, "%s", name); tcache[slot].t = t; return t;
}
void tex_free(Tex* t);
void dat_tex_drop(const char* prefix) {
    size_t n = strlen(prefix);
    for(int i = 0; i < ntc; i++) if(tcache[i].t && !strncmp(tcache[i].name, prefix, n)) { tex_free(tcache[i].t); tcache[i].t = NULL; tcache[i].name[0] = 0; }
}
char* dat_text(const char* name) { return (char*)dat_load(name, NULL, NULL, NULL, NULL, NULL); }

/* ---------------- sprites ---------------- */
static Frame* FR; static int NFR; static Tex* SPAGE[8];
Tex* T_GLOW; Tex* T_STONES;
const Frame* spr_find(const char* name, const char* pose, int i) {
    const Frame* first = NULL;
    for(int k = 0; k < NFR; k++) if(!strcmp(FR[k].name, name) && !strcmp(FR[k].pose, pose)) { if(FR[k].i == i) return &FR[k]; if(!first) first = &FR[k]; }
    return first;
}
int spr_count(const char* name, const char* pose) { int n = 0; for(int k = 0; k < NFR; k++) if(!strcmp(FR[k].name, name) && !strcmp(FR[k].pose, pose)) n++; return n; }
void spr_draw(const Frame* f, float x, float y, int face, float s, u32 col, int fl) {
    if(!f) return;
    float dx = face >= 0 ? x + f->ox * s : x - (f->ox + f->w) * s;
    gfx_img(SPAGE[f->page], f->x, f->y, f->w, f->h, dx, y + f->oy * s, f->w * s, f->h * s, col, fl | (face < 0 ? D_FLIPX : 0));
}
void spr_raw(const Frame* f, float dx, float dy, float dw, float dh, u32 col, int fl) { if(f) gfx_img(SPAGE[f->page], f->x, f->y, f->w, f->h, dx, dy, dw, dh, col, fl); }
void spr_draw_flash(const Frame* f, float x, float y, int face, float s, u32 col) { spr_draw(f, x, y, face, s, col, D_FLASH); }
void glow(float x, float y, float r, u32 col, float a) { gfx_img(T_GLOW, 0, 0, 64, 64, x - r, y - r, r * 2, r * 2, alpha(col, a), D_ADD); }
void sigil(const char* form, float x, float y, float s, u32 col) {
    const Frame* f = spr_find("sigil", form, 0); if(!f) return;
    gfx_img(SPAGE[f->page], f->x, f->y, f->w, f->h, x - f->w * s / 2, y - f->h * s / 2, f->w * s, f->h * s, col, 0);
}

/* ---------------- fonts ---------------- */
typedef struct { int cell, cols, base, size, n; int code[160]; float adv[160]; Tex* t; } Font;
static Font FN[F_COUNT];
static const char* FNAME[F_COUNT] = { "pix9", "pix13", "ser14", "ser22", "seri14" };
static int utf8(const char** s) {
    const u8* p = (const u8*)*s; int c = *p++;
    if(c >= 0xF0) { c = ((c & 7) << 18) | ((p[0] & 63) << 12) | ((p[1] & 63) << 6) | (p[2] & 63); p += 3; }
    else if(c >= 0xE0) { c = ((c & 15) << 12) | ((p[0] & 63) << 6) | (p[1] & 63); p += 2; }
    else if(c >= 0xC0) { c = ((c & 31) << 6) | (p[0] & 63); p += 1; }
    *s = (const char*)p; return c;
}
#if defined(__3DS__) || defined(HV_NINTENDO)
/* the 3DS shows its own button letters where the game says ✕ ○ □ △ (A confirms and jumps, B goes back) */
static int remap(int c) { return c == 0x2715 ? 'A' : c == 0x25CB ? 'B' : c == 0x25A1 ? 'Y' : c == 0x25B3 ? 'X' : c; }
#else
static int remap(int c) { return c; }
#endif
static int glyph(Font* F, int c) {
    c = remap(c); for(int i = 0; i < F->n; i++) if(F->code[i] == c) return i; return -1; }
float text_w(int font, const char* s, float size) {
    Font* F = &FN[font]; float k = size / F->size, w = 0;
    while(*s) { int c = utf8(&s), g = glyph(F, c); w += g >= 0 ? F->adv[g] * k : F->size * .5f * k; }
    return w;
}
void text(int font, const char* s, float x, float y, float size, u32 col, int align) {
    Font* F = &FN[font]; if(!F->t) return; float k = size / F->size;
    if(align == 0) x -= text_w(font, s, size) / 2; else if(align > 0) x -= text_w(font, s, size);
    while(*s) {
        int c = utf8(&s), g = glyph(F, c);
        if(g < 0) { x += F->size * .5f * k; continue; }
        if(c != ' ') { int cx = (g % F->cols) * F->cell, cy = (g / F->cols) * F->cell;
            gfx_img(F->t, cx, cy, F->cell, F->cell, x - 2 * k, y - F->base * k, F->cell * k, F->cell * k, col, font <= F_PIX13 && k >= .99f ? D_NEAR : 0); }
        x += F->adv[g] * k;
    }
}
void text_sh(int font, const char* s, float x, float y, float size, u32 col, int align) {
    text(font, s, x + 1, y + 1, size, alpha(0xFF000000, (col >> 24) / 255.f * .8f), align);
    text(font, s, x, y, size, col, align);
}
int text_wrap(int font, const char* s, float size, float maxw, char lines[][160], int maxl) {
    int n = 0; char cur[160] = ""; char word[160];
    while(*s && n < maxl) {
        int k = 0; while(*s == ' ') s++; while(*s && *s != ' ' && k < 150) word[k++] = *s++; word[k] = 0; if(!k) break;
        char t[330]; snprintf(t, sizeof t, "%s%s%s", cur, cur[0] ? " " : "", word);
        if(text_w(font, t, size) > maxw && cur[0]) { snprintf(lines[n++], 160, "%s", cur); snprintf(cur, 160, "%s", word); }
        else snprintf(cur, 160, "%s", t);
    }
    if(cur[0] && n < maxl) snprintf(lines[n++], 160, "%s", cur);
    return n;
}

void gfx_init(void) {
    char* s = dat_text("sprites"); int cap = 512; FR = malloc(sizeof(Frame) * cap); NFR = 0;
    for(char* l = strtok(s, "\n"); l; l = strtok(NULL, "\n")) {
        char nm[32], ps[32]; Frame f;
        if(sscanf(l, "S %31s %31s %d %d %d %d %d %d %f %f", nm, ps, &f.i, &f.page, &f.x, &f.y, &f.w, &f.h, &f.ox, &f.oy) == 10) {
            if(NFR >= cap) { cap *= 2; FR = realloc(FR, sizeof(Frame) * cap); }
            f.name = strdup(nm); f.pose = strdup(ps); FR[NFR++] = f;
        }
    }
    free(s);
    for(int i = 0; i < 8; i++) { char n[16]; snprintf(n, 16, "spr%d", i); SPAGE[i] = dat_tex(n); }
    T_STONES = dat_tex("stones");
    static u8 gp[64 * 64 * 4];
    for(int y = 0; y < 64; y++) for(int x = 0; x < 64; x++) {
        float d = sqrtf((x - 31.5f) * (x - 31.5f) + (y - 31.5f) * (y - 31.5f)) / 32.f, a;
        a = d < .35f ? lerpf(.8f, .33f, d / .35f) : d < 1 ? lerpf(.33f, 0, (d - .35f) / .65f) : 0;
        u8* p = gp + (y * 64 + x) * 4; p[0] = p[1] = p[2] = 255; p[3] = (u8)(a * 255);
    }
    T_GLOW = tex_rgba(64, 64, gp);
    /* fonts */
    char* fs = dat_text("fonts"); int cur = -1;
    for(char* l = strtok(fs, "\n"); l; l = strtok(NULL, "\n")) {
        char id[16]; int a, b, c, d; float adv; int code;
        if(sscanf(l, "F %15s %d %d %d %d", id, &a, &b, &c, &d) == 5) {
            cur = -1; for(int i = 0; i < F_COUNT; i++) if(!strcmp(FNAME[i], id)) cur = i;
            if(cur >= 0) { Font* F = &FN[cur]; F->cell = a; F->cols = b; F->base = c; F->size = d; F->n = 0; char tn[24]; snprintf(tn, 24, "font_%s", id); F->t = dat_tex(tn); }
        } else if(cur >= 0 && sscanf(l, "G %d %f", &code, &adv) == 2 && FN[cur].n < 160) { FN[cur].code[FN[cur].n] = code; FN[cur].adv[FN[cur].n++] = adv; }
    }
    free(fs);
}

/* ---------------- save ---------------- */
Save SV;
#define SAVE_FILE "HOLLOWVEIL.SAV"
void save_write(void) { SV.magic = 0x48565356; SV.version = 1; plat_write(SAVE_FILE, &SV, sizeof SV); }
void save_load(void) {
    int n; Save* s = plat_read(SAVE_FILE, &n);
    if(s && n == (int)sizeof(Save) && s->magic == 0x48565356) { SV = *s; free(s); return; }
    if(s) free(s);
    memset(&SV, 0, sizeof SV);
    SV.powers = 1; SV.form = 0; SV.loadout[0] = 1; SV.loadout[1] = 2; SV.loadout[2] = 3;
    SV.music_vol = 8; SV.sfx_vol = 9; SV.shake = 1; SV.cpu = 333; SV.chapter = -1;
}
