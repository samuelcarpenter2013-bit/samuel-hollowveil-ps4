/* Nintendo 3DS platform (devkitARM + libctru + citro2d). The game draws in its 480x272 space; everything is
 * scaled onto the 400x240 top screen. The bottom screen shows a status and controls panel.
 * Buttons use the usual Nintendo meaning: A = jump / confirm (the game's ✕), B = back / special (○), Y = strike (□), X = veil (△). */
#include "hv.h"
#include <3ds.h>
#include <citro2d.h>
#include <stdlib.h>
#include <stdarg.h>
#include <sys/stat.h>

/* native: the game's own space is 400x240 here (HV_SMALL), so the top screen is drawn 1:1 */
#define TK 1.f
#define TOY 0.f
static float SK = TK, OY = TOY;   /* current screen scale and vertical offset */
static C3D_RenderTarget *top, *bot;
static int add_mode = -1, tint_mode = -1;

struct Tex { int w, h; C3D_Tex t, tn; const u8* src; u32* cpu; };   /* tn: the same pixels with nearest filtering */

static FILE* logf_;
void plat_log(const char* fmt, ...) {
    if(!logf_) logf_ = fopen("sdmc:/3ds/HollowVeil/HOLLOWVEIL.LOG", "w");
    if(!logf_) return; va_list a; va_start(a, fmt); vfprintf(logf_, fmt, a); va_end(a); fputc('\n', logf_); fflush(logf_);
}
const char* plat_data_file(void) { return "romfs:/HOLLOWVEIL.DAT"; }

int plat_init(int argc, char** argv) {
    (void)argc; (void)argv;
    osSetSpeedupEnable(true);
    romfsInit();
    mkdir("sdmc:/3ds", 0777); mkdir("sdmc:/3ds/HollowVeil", 0777);
    gfxInitDefault();
    C3D_Init(C3D_DEFAULT_CMDBUF_SIZE * 2);
    C2D_Init(16384);
    C2D_Prepare();
    top = C2D_CreateScreenTarget(GFX_TOP, GFX_LEFT);
    bot = C2D_CreateScreenTarget(GFX_BOTTOM, GFX_LEFT);
    return 1;
}
void plat_set_cpu(int mhz) { (void)mhz; }
void* hv_alloc(int n) { return malloc(n); }

/* ---------------- textures: RGBA8, tiled for the GPU, image top at v = 1 ---------------- */
static inline u32 morton(u32 x, u32 y) { return (x & 1) | ((y & 1) << 1) | ((x & 2) << 1) | ((y & 2) << 2) | ((x & 4) << 2) | ((y & 4) << 3); }
static void upload(Tex* t, const u8* rgba_or_null, const u8* pal, const u8* idx) {
    u32* dst = (u32*)t->t.data; int w = t->w, h = t->h;
    for(int y = 0; y < h; y++) {
        int ty = h - 1 - y;   /* the GPU's rows run bottom-up */
        for(int x = 0; x < w; x++) {
            const u8* p = rgba_or_null ? rgba_or_null + (y * w + x) * 4 : pal + idx[y * w + x] * 4;
            u32 o = (((ty >> 3) * (w >> 3) + (x >> 3)) << 6) + morton(x & 7, ty & 7);
            dst[o] = ((u32)p[0] << 24) | ((u32)p[1] << 16) | ((u32)p[2] << 8) | p[3];
            if(t->cpu) t->cpu[y * w + x] = ((u32)p[3] << 24) | ((u32)p[0] << 16) | ((u32)p[1] << 8) | p[2];
        }
    }
    GSPGPU_FlushDataCache(t->t.data, w * h * 4);
}
Tex* tex_t8(int w, int h, const u8* pal, const u8* idx) {
    Tex* t = calloc(1, sizeof *t); t->w = w; t->h = h;
    if(!C3D_TexInit(&t->t, w, h, GPU_RGBA8)) { free((void*)pal); free(t); return NULL; }
    C3D_TexSetFilter(&t->t, GPU_LINEAR, GPU_LINEAR); C3D_TexSetWrap(&t->t, GPU_CLAMP_TO_EDGE, GPU_CLAMP_TO_EDGE);
    if(w * h <= 256 * 256) t->cpu = malloc(w * h * 4);   /* small ones (stones, glow) can be painted from in software */
    upload(t, NULL, pal, idx); free((void*)pal);
    t->tn = t->t; C3D_TexSetFilter(&t->tn, GPU_NEAREST, GPU_NEAREST); return t;
}
Tex* tex_rgba(int w, int h, const u8* px) {
    Tex* t = calloc(1, sizeof *t); t->w = w; t->h = h; t->src = px;
    C3D_TexInit(&t->t, w, h, GPU_RGBA8); C3D_TexSetFilter(&t->t, GPU_LINEAR, GPU_LINEAR); C3D_TexSetWrap(&t->t, GPU_CLAMP_TO_EDGE, GPU_CLAMP_TO_EDGE);
    upload(t, px, NULL, NULL); t->tn = t->t; C3D_TexSetFilter(&t->tn, GPU_NEAREST, GPU_NEAREST); return t;
}
static u32* capb; static int capw, caph;
void gfx_capture(u32* b, int w, int h) { capb = b; capw = w; caph = h; }
void gfx_capture_end(void) { capb = NULL; }
const u32* tex_cpu(Tex* t) { return t ? t->cpu : NULL; }
void tex_update(Tex* t) { C2D_Flush(); upload(t, t->src, NULL, NULL); }
void tex_free(Tex* t) { if(!t) return; C2D_Flush(); C3D_TexDelete(&t->t); free(t->cpu); free(t); }
int tex_w(Tex* t) { return t->w; } int tex_h(Tex* t) { return t->h; }

/* ---------------- drawing ---------------- */
static u32 c2(u32 c) { return ((c >> 16) & 0xFF) | (c & 0xFF00) | ((c & 0xFF) << 16) | (c & 0xFF000000u); }
static void set_add(int add) {
    if(add == add_mode) return; C2D_Flush();
    if(add) C3D_AlphaBlend(GPU_BLEND_ADD, GPU_BLEND_ADD, GPU_SRC_ALPHA, GPU_ONE, GPU_SRC_ALPHA, GPU_ONE);
    else C3D_AlphaBlend(GPU_BLEND_ADD, GPU_BLEND_ADD, GPU_SRC_ALPHA, GPU_ONE_MINUS_SRC_ALPHA, GPU_SRC_ALPHA, GPU_ONE_MINUS_SRC_ALPHA);
    add_mode = add;
}
static void set_tint(int solid) { if(solid != tint_mode) { C2D_SetTintMode(solid ? C2D_TintSolid : C2D_TintMult); tint_mode = solid; } }
static int in_frame;
void gfx_begin(u32 clear) {
    C3D_FrameBegin(C3D_FRAME_SYNCDRAW);
    C2D_TargetClear(top, c2(clear)); C2D_TargetClear(bot, c2(0xFF05030A));
    C2D_SceneBegin(top); SK = TK; OY = TOY; add_mode = -1; tint_mode = -1; set_add(0); set_tint(0); in_frame = 1;
}
/* the bottom screen draws at 1:1 in its own 320x240 space */
void gfx_screen(int bottom) { C2D_Flush(); if(bottom) { C2D_SceneBegin(bot); SK = 1; OY = 0; } else { C2D_SceneBegin(top); SK = TK; OY = TOY; } add_mode = -1; set_add(0); }
void gfx_end(void) { C3D_FrameEnd(0); in_frame = 0; }
void gfx_img(Tex* t, float sx, float sy, float sw, float sh, float dx, float dy, float dw, float dh, u32 col, int fl) {
    if(!t || dw == 0 || dh == 0) return;
    if(dw < 0) { dx += dw; dw = -dw; fl ^= D_FLIPX; }
    if(capb) { if(t->cpu) soft_img(capb, capw, caph, t->cpu, t->w, t->h, sx, sy, sw, sh, dx, dy, dw, dh, col, fl); return; }
    if(dx > 400 || dy > 240 || dx + dw < 0 || dy + dh < 0) return;
    int one = fabsf(dw - sw) < .01f && fabsf(dh - sh) < .01f;
    if(one) { dx = floorf(dx + .5f); dy = floorf(dy + .5f); }   /* 1:1 art lands on whole pixels: crisp */
    Tex3DS_SubTexture sub; sub.width = (u16)sw; sub.height = (u16)sh;
    float l = sx / t->w, r = (sx + sw) / t->w;
    if(fl & D_FLIPX) { float k = l; l = r; r = k; }
    sub.left = l; sub.right = r; sub.top = 1 - sy / t->h; sub.bottom = 1 - (sy + sh) / t->h;
    C2D_Image img = { ((fl & D_NEAR) || one) ? &t->tn : &t->t, &sub };
    C2D_DrawParams p = { { dx * SK, dy * SK + OY, dw * SK, dh * SK }, { 0, 0 }, 0, 0 };
    set_add(fl & D_ADD ? 1 : 0); set_tint(fl & D_FLASH ? 1 : 0);
    C2D_ImageTint tint; C2D_PlainImageTint(&tint, c2(col), 1);
    C2D_DrawImage(img, &p, &tint);
}
void gfx_rect(float x, float y, float w, float h, u32 col, int fl) {
    if(w <= 0 || h <= 0 || !(col >> 24)) return;
    if(capb) { soft_rect(capb, capw, caph, x, y, w, h, col); return; }
    set_add(fl & D_ADD ? 1 : 0);
    C2D_DrawRectSolid(x * SK, y * SK + OY, 0, w * SK, h * SK, c2(col));
}
void gfx_grad(float x, float y, float w, float h, u32 a, u32 b, int fl) {
    set_add(fl & D_ADD ? 1 : 0);
    C2D_DrawRectangle(x * SK, y * SK + OY, 0, w * SK, h * SK, c2(a), c2(a), c2(b), c2(b));
}
void gfx_clip(int x, int y, int w, int h) { (void)x; (void)y; (void)w; (void)h; }

/* ---------------- input ---------------- */
void plat_pad(Pad* p) {
    hidScanInput(); u32 k = hidKeysHeld(), b = 0;
    if(k & KEY_DUP) b |= B_UP; if(k & KEY_DDOWN) b |= B_DOWN; if(k & KEY_DLEFT) b |= B_LEFT; if(k & KEY_DRIGHT) b |= B_RIGHT;
    if(k & KEY_A) b |= B_X; if(k & KEY_B) b |= B_O; if(k & KEY_Y) b |= B_SQ; if(k & KEY_X) b |= B_TRI;
    if(k & KEY_L) b |= B_L; if(k & (KEY_R | KEY_ZR)) b |= B_R; if(k & KEY_START) b |= B_START; if(k & KEY_SELECT) b |= B_SELECT;
    p->btn = b;
    circlePosition c; hidCircleRead(&c);
    float ax = c.dx / 150.f, ay = -c.dy / 150.f;
    p->ax = fabsf(ax) < .25f ? 0 : clampf(ax, -1, 1); p->ay = fabsf(ay) < .25f ? 0 : clampf(ay, -1, 1);
    /* New 3DS extras: ZL mends (like holding the circle pad down), C-stick up fires the bolt */
    if(k & KEY_ZL) p->ay = 1;
    if(k & KEY_CSTICK_UP) p->ay = -1;
    if(k & KEY_TOUCH) { touchPosition t; hidTouchRead(&t); p->touch = 1; p->tx = t.px; p->ty = t.py; } else p->touch = 0;
}

/* ---------------- audio (needs the DSP firmware dump; without it the game runs silent) ---------------- */
#define AFR 1024
#define NWB 4
static ndspWaveBuf wb[NWB]; static s16* abuf; static void (*afill)(s16*, int); static LightLock alock; static int audio_ok;
static void dsp_cb(void* d) {
    (void)d; if(!audio_ok) return;
    for(int i = 0; i < NWB; i++) if(wb[i].status == NDSP_WBUF_DONE) {
        LightLock_Lock(&alock); afill(wb[i].data_pcm16, AFR); LightLock_Unlock(&alock);
        DSP_FlushDataCache(wb[i].data_pcm16, AFR * 4); ndspChnWaveBufAdd(0, &wb[i]);
    }
}
void plat_audio_start(void (*fill)(s16*, int)) {
    afill = fill; LightLock_Init(&alock);
    if(R_FAILED(ndspInit())) { plat_log("ndspInit failed: no DSP firmware dump (sdmc:/3ds/dspfirm.cdc). Playing without sound."); return; }
    ndspSetOutputMode(NDSP_OUTPUT_STEREO);
    ndspChnSetInterp(0, NDSP_INTERP_LINEAR); ndspChnSetRate(0, 44100); ndspChnSetFormat(0, NDSP_FORMAT_STEREO_PCM16);
    float mix[12] = { 1, 1 }; ndspChnSetMix(0, mix);
    abuf = linearAlloc(AFR * 4 * NWB); memset(abuf, 0, AFR * 4 * NWB);
    for(int i = 0; i < NWB; i++) { memset(&wb[i], 0, sizeof wb[i]); wb[i].data_pcm16 = abuf + i * AFR * 2; wb[i].nsamples = AFR; afill(wb[i].data_pcm16, AFR); DSP_FlushDataCache(wb[i].data_pcm16, AFR * 4); ndspChnWaveBufAdd(0, &wb[i]); }
    audio_ok = 1; ndspSetCallback(dsp_cb, NULL);
}
void plat_audio_lock(void) { LightLock_Lock(&alock); }
void plat_audio_unlock(void) { LightLock_Unlock(&alock); }

/* ---------------- files, time ---------------- */
static void path(char* out, const char* name) { snprintf(out, 256, "sdmc:/3ds/HollowVeil/%s", name); }
void* plat_read(const char* name, int* size) {
    char p[256]; path(p, name); FILE* f = fopen(p, "rb"); if(!f) return NULL; fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
    void* d = malloc(n + 1); if(!d || fread(d, 1, n, f) != (size_t)n) { fclose(f); free(d); return NULL; } fclose(f); ((char*)d)[n] = 0; if(size) *size = (int)n; return d;
}
int plat_write(const char* name, const void* d, int n) { char p[256]; path(p, name); FILE* f = fopen(p, "wb"); if(!f) return 0; fwrite(d, 1, n, f); fclose(f); return 1; }
float plat_ms(void) { return (float)(osGetTime() % 100000000ULL); }
int plat_running(void) { return aptMainLoop(); }
void plat_quit(void) { if(audio_ok) { audio_ok = 0; ndspExit(); } C2D_Fini(); C3D_Fini(); gfxExit(); romfsExit(); }
