/* PSP platform: GU hardware drawing (paletted textures, sprites, additive glow), controls, audio thread,
 * CPU clock and the HOME-menu exit callback. Built with the pspdev toolchain (see Makefile.psp). */
#include "hv.h"
#include <pspkernel.h>
#include <pspdisplay.h>
#include <pspgu.h>
#include <pspctrl.h>
#include <psppower.h>
#include <pspaudio.h>
#include <psputils.h>
#include <malloc.h>
#include <stdarg.h>
#include <stdlib.h>
#include <unistd.h>

PSP_MODULE_INFO("HollowVeil", 0, 1, 0);
PSP_MAIN_THREAD_ATTR(THREAD_ATTR_USER | THREAD_ATTR_VFPU);
PSP_HEAP_SIZE_KB(-1024);

#define BUFW 512
static unsigned int __attribute__((aligned(64))) LIST[2][196608];
static int cur_list, running = 1;
struct Tex { int w, h, t8; u8* buf; u8* px; };
static Tex* bound; static int tex_on = -1, blend_add = -1, tfx_flash = -1, filt = -1;

static int exit_cb(int a, int b, void* c) { (void)a; (void)b; (void)c; running = 0; return 0; }
static int cb_thread(SceSize a, void* p) { (void)a; (void)p; int cb = sceKernelCreateCallback("exit", exit_cb, NULL); sceKernelRegisterExitCallback(cb); sceKernelSleepThreadCB(); return 0; }

static FILE* logf_;
void plat_log(const char* fmt, ...) {
    if(!logf_) logf_ = fopen("HOLLOWVEIL.LOG", "w");
    if(!logf_) return; va_list a; va_start(a, fmt); vfprintf(logf_, fmt, a); va_end(a); fputc('\n', logf_); fflush(logf_);
}

int plat_init(int argc, char** argv) {
    /* run from the folder the EBOOT is in, so the data and save files sit beside it */
    if(argc > 0 && argv[0]) { char d[256]; snprintf(d, sizeof d, "%s", argv[0]); char* s = strrchr(d, '/'); if(s) { *s = 0; chdir(d); } }
    int th = sceKernelCreateThread("cb", cb_thread, 0x11, 0xFA0, 0, 0); if(th >= 0) sceKernelStartThread(th, 0, 0);
    sceCtrlSetSamplingCycle(0); sceCtrlSetSamplingMode(PSP_CTRL_MODE_ANALOG);
    sceGuInit();
    sceGuStart(GU_DIRECT, LIST[0]);
    sceGuDrawBuffer(GU_PSM_8888, (void*)0, BUFW);
    sceGuDispBuffer(SW, SH, (void*)(BUFW * SH * 4), BUFW);
    sceGuDepthBuffer((void*)(BUFW * SH * 8), BUFW);
    sceGuOffset(2048 - SW / 2, 2048 - SH / 2);
    sceGuViewport(2048, 2048, SW, SH);
    sceGuScissor(0, 0, SW, SH); sceGuEnable(GU_SCISSOR_TEST);
    sceGuDisable(GU_DEPTH_TEST); sceGuDepthMask(GU_TRUE);
    sceGuEnable(GU_BLEND); sceGuBlendFunc(GU_ADD, GU_SRC_ALPHA, GU_ONE_MINUS_SRC_ALPHA, 0, 0);
    sceGuShadeModel(GU_SMOOTH);
    sceGuTexWrap(GU_CLAMP, GU_CLAMP);
    sceGuClutMode(GU_PSM_8888, 0, 0xFF, 0);
    sceGuFinish(); sceGuSync(0, 0);
    sceDisplayWaitVblankStart(); sceGuDisplay(GU_TRUE);
    return 1;
}
void plat_set_cpu(int mhz) {
    if(mhz >= 333) scePowerSetClockFrequency(333, 333, 166);
    else if(mhz >= 266) scePowerSetClockFrequency(266, 266, 133);
    else scePowerSetClockFrequency(222, 222, 111);
}
void* hv_alloc(int n) { return memalign(64, n); }

/* ---------------- textures ---------------- */
Tex* tex_t8(int w, int h, const u8* pal, const u8* idx) {
    Tex* t = calloc(1, sizeof *t); t->w = w; t->h = h; t->t8 = 1; t->buf = (u8*)pal; t->px = (u8*)idx;
    sceKernelDcacheWritebackRange(t->buf, 1024 + w * h);
    return t;
}
Tex* tex_rgba(int w, int h, const u8* px) { Tex* t = calloc(1, sizeof *t); t->w = w; t->h = h; t->px = (u8*)px; sceKernelDcacheWritebackRange(t->px, w * h * 4); return t; }
void tex_update(Tex* t) { sceKernelDcacheWritebackRange(t->px, t->w * t->h * 4); if(bound == t) { sceGuTexFlush(); bound = NULL; } }
void tex_free(Tex* t) { if(!t) return; if(bound == t) bound = NULL; free(t->buf); free(t); }
int tex_w(Tex* t) { return t->w; } int tex_h(Tex* t) { return t->h; }

static u32 abgr(u32 c) { return (c & 0xFF00FF00u) | ((c >> 16) & 0xFF) | ((c & 0xFF) << 16); }
static void set_tex(int on) { if(on != tex_on) { if(on) sceGuEnable(GU_TEXTURE_2D); else sceGuDisable(GU_TEXTURE_2D); tex_on = on; } }
static void set_blend(int add) { if(add != blend_add) { if(add) sceGuBlendFunc(GU_ADD, GU_SRC_ALPHA, GU_FIX, 0, 0xFFFFFFFF); else sceGuBlendFunc(GU_ADD, GU_SRC_ALPHA, GU_ONE_MINUS_SRC_ALPHA, 0, 0); blend_add = add; } }
static void bind(Tex* t) {
    if(bound == t) return; bound = t;
    if(t->t8) { sceGuClutMode(GU_PSM_8888, 0, 0xFF, 0); sceGuClutLoad(256 / 8, t->buf); sceGuTexMode(GU_PSM_T8, 0, 0, 0); }
    else sceGuTexMode(GU_PSM_8888, 0, 0, 0);
    sceGuTexImage(0, t->w, t->h, t->w, t->px);
}

/* ---------------- drawing ---------------- */
typedef struct { float u, v; u32 c; float x, y, z; } VT;
typedef struct { u32 c; float x, y, z; } VC;
void gfx_begin(u32 clear) {
    sceGuStart(GU_DIRECT, LIST[cur_list]);
    sceGuClearColor(abgr(clear)); sceGuClear(GU_COLOR_BUFFER_BIT);
    sceGuScissor(0, 0, SW, SH);
    bound = NULL; tex_on = -1; blend_add = -1; tfx_flash = -1; filt = -1;
}
void gfx_end(void) {
    sceGuFinish(); sceGuSync(0, 0);
    sceDisplayWaitVblankStart(); sceGuSwapBuffers();
    cur_list ^= 1;
}
void gfx_img(Tex* t, float sx, float sy, float sw, float sh, float dx, float dy, float dw, float dh, u32 col, int fl) {
    if(!t || dw == 0 || dh == 0) return;
    if(dw < 0) { dx += dw; dw = -dw; fl ^= D_FLIPX; }
    if(dx > SW || dy > SH || dx + dw < 0 || dy + dh < 0) return;
    set_tex(1); bind(t); set_blend(fl & D_ADD ? 1 : 0);
    int fl2 = (fl & D_FLASH) ? 1 : 0; if(fl2 != tfx_flash) { sceGuTexFunc(fl2 ? GU_TFX_ADD : GU_TFX_MODULATE, GU_TCC_RGBA); tfx_flash = fl2; }
    int one = fabsf(dw - sw) < .01f && fabsf(dh - sh) < .01f, f = (fl & D_NEAR) || one ? 0 : 1;
    if(f != filt) { sceGuTexFilter(f ? GU_LINEAR : GU_NEAREST, f ? GU_LINEAR : GU_NEAREST); filt = f; }
    if(one) { dx = floorf(dx + .5f); dy = floorf(dy + .5f); }
    u32 c = abgr(col);
    /* 64-texel strips keep the texture cache happy */
    int n = (int)ceilf(sw / 64.f); if(n < 1) n = 1;
    VT* v = (VT*)sceGuGetMemory(sizeof(VT) * 2 * n);
    for(int i = 0; i < n; i++) {
        float s0 = sx + i * 64, s1 = fminf(sx + sw, s0 + 64), x0 = dx + (s0 - sx) * dw / sw, x1 = dx + (s1 - sx) * dw / sw;
        VT* a = &v[i * 2];
        if(fl & D_FLIPX) { float m0 = dx + dw - (x1 - dx), m1 = dx + dw - (x0 - dx); a[0].u = s1; a[1].u = s0; a[0].x = m0; a[1].x = m1; }
        else { a[0].u = s0; a[1].u = s1; a[0].x = x0; a[1].x = x1; }
        a[0].v = sy; a[1].v = sy + sh; a[0].y = dy; a[1].y = dy + dh; a[0].z = a[1].z = 0; a[0].c = a[1].c = c;
    }
    sceGuDrawArray(GU_SPRITES, GU_TEXTURE_32BITF | GU_COLOR_8888 | GU_VERTEX_32BITF | GU_TRANSFORM_2D, 2 * n, 0, v);
}
void gfx_rect(float x, float y, float w, float h, u32 col, int fl) {
    if(w <= 0 || h <= 0 || !(col >> 24)) return;
    if(x > SW || y > SH || x + w < 0 || y + h < 0) return;
    set_tex(0); set_blend(fl & D_ADD ? 1 : 0);
    VC* v = (VC*)sceGuGetMemory(sizeof(VC) * 2); u32 c = abgr(col);
    v[0].c = v[1].c = c; v[0].x = x; v[0].y = y; v[1].x = x + w; v[1].y = y + h; v[0].z = v[1].z = 0;
    sceGuDrawArray(GU_SPRITES, GU_COLOR_8888 | GU_VERTEX_32BITF | GU_TRANSFORM_2D, 2, 0, v);
}
void gfx_grad(float x, float y, float w, float h, u32 top, u32 bot, int fl) {
    set_tex(0); set_blend(fl & D_ADD ? 1 : 0);
    VC* v = (VC*)sceGuGetMemory(sizeof(VC) * 4); u32 a = abgr(top), b = abgr(bot);
    v[0] = (VC){ a, x, y, 0 }; v[1] = (VC){ a, x + w, y, 0 }; v[2] = (VC){ b, x, y + h, 0 }; v[3] = (VC){ b, x + w, y + h, 0 };
    sceGuDrawArray(GU_TRIANGLE_STRIP, GU_COLOR_8888 | GU_VERTEX_32BITF | GU_TRANSFORM_2D, 4, 0, v);
}
void gfx_clip(int x, int y, int w, int h) { if(w <= 0) sceGuScissor(0, 0, SW, SH); else sceGuScissor(x, y, x + w, y + h); }

/* ---------------- input ---------------- */
void plat_pad(Pad* p) {
    SceCtrlData d; sceCtrlPeekBufferPositive(&d, 1); u32 b = 0, B = d.Buttons;
    if(B & PSP_CTRL_UP) b |= B_UP; if(B & PSP_CTRL_DOWN) b |= B_DOWN; if(B & PSP_CTRL_LEFT) b |= B_LEFT; if(B & PSP_CTRL_RIGHT) b |= B_RIGHT;
    if(B & PSP_CTRL_CROSS) b |= B_X; if(B & PSP_CTRL_CIRCLE) b |= B_O; if(B & PSP_CTRL_SQUARE) b |= B_SQ; if(B & PSP_CTRL_TRIANGLE) b |= B_TRI;
    if(B & PSP_CTRL_LTRIGGER) b |= B_L; if(B & PSP_CTRL_RTRIGGER) b |= B_R; if(B & PSP_CTRL_START) b |= B_START; if(B & PSP_CTRL_SELECT) b |= B_SELECT;
    p->btn = b;
    float ax = (d.Lx - 128) / 127.f, ay = (d.Ly - 128) / 127.f;
    p->ax = fabsf(ax) < .25f ? 0 : clampf(ax, -1, 1); p->ay = fabsf(ay) < .25f ? 0 : clampf(ay, -1, 1);
}

/* ---------------- audio ---------------- */
static void (*afill)(s16*, int); static SceUID asem = -1;
#define ABUF 1024
static int audio_thread(SceSize a, void* p) {
    (void)a; (void)p; static s16 __attribute__((aligned(64))) buf[2][ABUF * 2]; int k = 0;
    int ch = sceAudioChReserve(PSP_AUDIO_NEXT_CHANNEL, ABUF, PSP_AUDIO_FORMAT_STEREO);
    if(ch < 0) return 0;
    while(running) { plat_audio_lock(); afill(buf[k], ABUF); plat_audio_unlock(); sceAudioOutputBlocking(ch, PSP_AUDIO_VOLUME_MAX, buf[k]); k ^= 1; }
    sceAudioChRelease(ch); return 0;
}
void plat_audio_start(void (*fill)(s16*, int)) {
    afill = fill; asem = sceKernelCreateSema("aud", 0, 1, 1, NULL);
    int th = sceKernelCreateThread("audio", audio_thread, 0x12, 0x10000, PSP_THREAD_ATTR_USER, NULL); if(th >= 0) sceKernelStartThread(th, 0, NULL);
}
void plat_audio_lock(void) { if(asem >= 0) sceKernelWaitSema(asem, 1, NULL); }
void plat_audio_unlock(void) { if(asem >= 0) sceKernelSignalSema(asem, 1); }

/* ---------------- files, time ---------------- */
void* plat_read(const char* name, int* size) {
    FILE* f = fopen(name, "rb"); if(!f) return NULL; fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
    void* p = malloc(n + 1); if(!p || fread(p, 1, n, f) != (size_t)n) { fclose(f); free(p); return NULL; } fclose(f); ((char*)p)[n] = 0; if(size) *size = (int)n; return p;
}
int plat_write(const char* name, const void* p, int n) { FILE* f = fopen(name, "wb"); if(!f) return 0; fwrite(p, 1, n, f); fclose(f); return 1; }
float plat_ms(void) { return sceKernelGetSystemTimeLow() / 1000.f; }
int plat_running(void) { return running; }
void plat_quit(void) { sceGuTerm(); sceKernelExitGame(); }

const char* plat_data_file(void) { return "HOLLOWVEIL.DAT"; }
void gfx_screen(int bottom) { (void)bottom; }
void gfx_capture(u32* b, int w, int h) { (void)b; (void)w; (void)h; }
void gfx_capture_end(void) {}
const u32* tex_cpu(Tex* t) { (void)t; return NULL; }
