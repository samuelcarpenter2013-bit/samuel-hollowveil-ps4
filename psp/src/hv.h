/* HollowVeil Portable: the native PSP edition.
 * One C program for the PSP (plat_psp.c) and for PC testing (plat_pc.c). Game code only talks to the
 * small platform interface below. Everything is single-precision float: the PSP has no double FPU. */
#ifndef HV_H
#define HV_H
#include <stdint.h>
#include <string.h>
#include <math.h>
#include <stdio.h>

typedef uint32_t u32; typedef uint16_t u16; typedef uint8_t u8; typedef int16_t s16;

#ifdef HV_SMALL          /* the 3DS draws natively at its 400x240 top screen */
#define SW 400
#define SH 240
#else
#define SW 480
#define SH 272
#endif
#define HV_VERSION "0.1"

/* ---------------- platform ---------------- */
typedef struct Tex Tex;
/* 8-bit paletted texture (palette: 256 entries, bytes R,G,B,A). w,h powers of two, at most 512. */
Tex* tex_t8(int w, int h, const u8* pal, const u8* idx);  /* takes ownership of the buffer pal points into (pal = buffer start) */
void tex_free(Tex* t);
/* RGBA 8888 texture (bytes R,G,B,A), small and updatable (light map, glow). */
Tex* tex_rgba(int w, int h, const u8* px);
void tex_update(Tex* t);              /* call after changing the pixels you passed to tex_rgba */
int  tex_w(Tex* t); int tex_h(Tex* t);

#define D_FLIPX 1
#define D_ADD   2   /* additive blending */
#define D_NEAR  4   /* nearest filtering (default is linear) */
#define D_FLASH 8   /* solid silhouette: texture alpha, vertex colour */
/* colours are 0xAARRGGBB everywhere in game code */
void gfx_begin(u32 clear);
void gfx_end(void);                   /* waits for vsync and shows the frame */
void gfx_img(Tex* t, float sx, float sy, float sw, float sh, float dx, float dy, float dw, float dh, u32 col, int fl);
void gfx_rect(float x, float y, float w, float h, u32 col, int fl);
void gfx_grad(float x, float y, float w, float h, u32 top, u32 bot, int fl);
void gfx_clip(int x, int y, int w, int h);   /* w<=0 turns clipping off */
/* capture: until gfx_capture_end, gfx_img/gfx_rect paint into this ARGB buffer (software, with alpha) */
void gfx_capture(u32* argb, int w, int h);
void gfx_capture_end(void);
const u32* tex_cpu(Tex* t);   /* ARGB copy of a texture's pixels, for capture painting */
void soft_img(u32* dst, int W, int H, const u32* src, int tw, int th, float sx, float sy, float sw, float sh, float dx, float dy, float dw, float dh, u32 col, int fl);
void soft_rect(u32* dst, int W, int H, float x, float y, float w, float h, u32 col);

/* buttons (PSP layout) */
enum { B_UP = 1, B_DOWN = 2, B_LEFT = 4, B_RIGHT = 8, B_X = 16, B_O = 32, B_SQ = 64, B_TRI = 128,
       B_L = 256, B_R = 512, B_START = 1024, B_SELECT = 2048 };
typedef struct { u32 btn; float ax, ay; int touch, tx, ty; } Pad;   /* analog nub -1..1; touch screen (3DS) */
void plat_pad(Pad* p);

/* audio: the callback fills interleaved stereo s16 at 44100 Hz; it runs on another thread */
void plat_audio_start(void (*fill)(s16* out, int frames));
void plat_audio_lock(void); void plat_audio_unlock(void);

void* hv_alloc(int n);                 /* 64-byte aligned on the PSP (textures are read by the GPU) */
void* plat_read(const char* name, int* size);       /* whole file, malloc'd; NULL if missing */
int  plat_write(const char* name, const void* p, int n);
float plat_ms(void);
int  plat_running(void);
const char* plat_data_file(void);  /* where HOLLOWVEIL.DAT lives */
void gfx_screen(int bottom);        /* 3DS: draw on the bottom screen (320x240, 1:1); elsewhere a no-op */
void plat_quit(void);
void plat_log(const char* fmt, ...);
int  plat_init(int argc, char** argv);
void plat_set_cpu(int mhz);   /* PSP clock (222 / 266 / 333); no-op on PC */

/* ---------------- shared helpers ---------------- */
#define ARGB(a, r, g, b) (((u32)(a) << 24) | ((u32)(r) << 16) | ((u32)(g) << 8) | (u32)(b))
static inline float clampf(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static inline float lerpf(float a, float b, float t) { return a + (b - a) * t; }
static inline int sgnf(float v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
static inline float rnd(float n) { float v = sinf(n * 127.1f + 311.7f) * 43758.5453f; return v - floorf(v); }
u32 hexcol(const char* s);                  /* "#rrggbb" -> 0xffrrggbb */
u32 mixc(u32 a, u32 b, float t);            /* blend two colours (alpha kept from a) */
u32 alpha(u32 c, float a);                  /* replace alpha */

/* ---------------- data file ---------------- */
int   dat_open(const char* path);
u8*   dat_load(const char* name, int* type, int* w, int* h, int* size, int* extra);  /* malloc'd copy */
Tex*  dat_tex(const char* name);            /* loads (and caches) a texture */
void  dat_tex_drop(const char* prefix);     /* frees cached textures whose name starts with prefix */
char* dat_text(const char* name);           /* NUL-terminated copy of a text blob */

/* ---------------- graphics helpers (gfx.c) ---------------- */
typedef struct { const char* name; const char* pose; int i, page, x, y, w, h; float ox, oy; } Frame;
void gfx_init(void);
const Frame* spr_find(const char* name, const char* pose, int i);
int  spr_count(const char* name, const char* pose);
/* draws a frame with its foot point at (x,y); s = scale */
void spr_draw(const Frame* f, float x, float y, int face, float s, u32 col, int fl);
void spr_raw(const Frame* f, float dx, float dy, float dw, float dh, u32 col, int fl);
void spr_draw_flash(const Frame* f, float x, float y, int face, float s, u32 col);  /* solid-colour silhouette */
void glow(float x, float y, float r, u32 col, float a);
enum { F_PIX9, F_PIX13, F_SER14, F_SER22, F_SERI14, F_COUNT };
float text_w(int font, const char* s, float size);
void text(int font, const char* s, float x, float y, float size, u32 col, int align); /* align -1 left 0 centre 1 right; y = baseline */
void text_sh(int font, const char* s, float x, float y, float size, u32 col, int align);
int  text_wrap(int font, const char* s, float size, float maxw, char lines[][160], int maxl);
void sigil(const char* form, float x, float y, float s, u32 col);
extern Tex* T_GLOW; extern Tex* T_STONES;

/* ---------------- audio (audio.c) ---------------- */
void snd_init(void);
void snd_music(const char* name);           /* "" stops; same name keeps playing */
void snd_sfx(const char* name);
void snd_muffle(int on);
void snd_vol(float music, float sfx);
/* the Classic chiptune synth */
void snd_beep(float hz, float dur, int wave, float vol);

/* ---------------- game state shared by the modes ---------------- */
typedef struct {
    u32 now, prev;          /* buttons this frame / last frame */
    float ax, ay;
    int nub_dash, nub_bolt, nub_heal;   /* the circle-pad gestures */
    int touch, ptouch, tx, ty;
} Input;
extern Input IN;
#define HELD(b) (IN.now & (b))
#define PRESSED(b) ((IN.now & (b)) && !(IN.prev & (b)))
#define RELEASED(b) (!(IN.now & (b)) && (IN.prev & (b)))

typedef struct {
    u32 magic; int version;
    /* Infinite */
    int started, chapter, shrine, shard; u32 lit, cleared, met;
    int reached;            /* furthest story step reached */
    u32 powers;             /* bit per form */
    int form, loadout[3];
    int masks, mana;
    u8 chests[64];          /* opened chests, by chapter idx -> bitmask of chest index */
    u8 bag[12];             /* item ids, 0 = empty */
    u32 bonus_done;         /* bit per bonus trial cleared */
    int arcade_best;
    int kills, deaths, time_s;
    /* Classic */
    int classic_saved;
    /* settings */
    int music_vol, sfx_vol, shake, cpu, fps_show;
    u8 mods[16];
} Save;
extern Save SV;
void save_write(void);
void save_load(void);

enum { MODE_BOOT, MODE_SELECT, MODE_INF, MODE_CLASSIC };
extern int g_mode;
extern int g_frame;
void go_select(void);

/* Infinite (inf_*.c) */
void inf_enter(void); void inf_tick(void); void inf_draw(void);
/* Classic (classic.c) */
void cl_enter(void); void cl_tick(void); void cl_draw(void);

#endif
