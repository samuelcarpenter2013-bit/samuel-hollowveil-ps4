/* PC test platform: a software renderer with the same behaviour as the PSP's GU path, scripted input for
 * bots, PNG screenshots and WAV capture. Headless: it runs as fast as it can for a set number of frames. */
#include "hv.h"
#include <stdio.h>
#include <stdlib.h>
#include <stdarg.h>
#include <time.h>
#include <zlib.h>

struct Tex { int w, h, t8; u32* px; const u8* src; };
void pc_wav(const char* path);
static u32 fb[SW * SH], fb2[320 * 240]; static u32* tgt = fb; static int TW = SW, TH = SH, bot_used;
static int clipx0 = 0, clipy0 = 0, clipx1 = SW, clipy1 = SH;
int pc_frames = 600, pc_frame = 0;
const char* pc_shots[64]; int pc_shot_at[64], pc_nshots;
u32 (*pc_input_hook)(int frame, float* ax, float* ay);
static FILE* wavf; static long wav_n;
static void (*afill)(s16*, int);

static u32* capb; static int capw, caph;
void gfx_capture(u32* b, int w, int h) { capb = b; capw = w; caph = h; }
void gfx_capture_end(void) { capb = NULL; }
const u32* tex_cpu(Tex* t) { return t ? t->px : NULL; }
static u32 abgr2argb(u32 c) { return (c & 0xFF00FF00u) | ((c >> 16) & 0xFF) | ((c & 0xFF) << 16); }

Tex* tex_t8(int w, int h, const u8* pal, const u8* idx) {
    Tex* t = calloc(1, sizeof *t); t->w = w; t->h = h; t->t8 = 1; t->px = malloc(w * h * 4);
    u32 P[256]; for(int i = 0; i < 256; i++) P[i] = ARGB(pal[i * 4 + 3], pal[i * 4], pal[i * 4 + 1], pal[i * 4 + 2]);
    for(int i = 0; i < w * h; i++) t->px[i] = P[idx[i]];
    free((void*)pal);
    return t;
}
void tex_free(Tex* t) { if(!t) return; free(t->px); free(t);
}
Tex* tex_rgba(int w, int h, const u8* px) { Tex* t = calloc(1, sizeof *t); t->w = w; t->h = h; t->px = malloc(w * h * 4); t->src = px; tex_update(t); return t; }
void tex_update(Tex* t) { for(int i = 0; i < t->w * t->h; i++) { const u8* p = t->src + i * 4; t->px[i] = ARGB(p[3], p[0], p[1], p[2]); } }
int tex_w(Tex* t) { return t->w; } int tex_h(Tex* t) { return t->h; }

void gfx_begin(u32 clear) { for(int i = 0; i < SW * SH; i++) fb[i] = clear; for(int i = 0; i < 320 * 240; i++) fb2[i] = 0xFF05030A; tgt = fb; TW = SW; TH = SH; gfx_clip(0, 0, 0, 0); }
static void put(int x, int y, u32 c, int add) {
    u32 a = c >> 24; if(!a) return;
    u32* d = &tgt[y * TW + x];
    u32 dr = (*d >> 16) & 255, dg = (*d >> 8) & 255, db = *d & 255, sr = (c >> 16) & 255, sg = (c >> 8) & 255, sb = c & 255;
    if(add) { dr += sr * a / 255; dg += sg * a / 255; db += sb * a / 255; if(dr > 255) dr = 255; if(dg > 255) dg = 255; if(db > 255) db = 255; }
    else { dr = (sr * a + dr * (255 - a)) / 255; dg = (sg * a + dg * (255 - a)) / 255; db = (sb * a + db * (255 - a)) / 255; }
    *d = 0xFF000000u | (dr << 16) | (dg << 8) | db;
}
static u32 modc(u32 t, u32 c) {
    u32 a = ((t >> 24) * (c >> 24)) / 255, r = (((t >> 16) & 255) * ((c >> 16) & 255)) / 255, g = (((t >> 8) & 255) * ((c >> 8) & 255)) / 255, b = ((t & 255) * (c & 255)) / 255;
    return (a << 24) | (r << 16) | (g << 8) | b;
}
void gfx_img(Tex* t, float sx, float sy, float sw, float sh, float dx, float dy, float dw, float dh, u32 col, int fl) {
    if(!t || dw == 0 || dh == 0) return;
    if(dw < 0) { dx += dw; dw = -dw; fl ^= D_FLIPX; }
    if(capb) { soft_img(capb, capw, caph, t->px, t->w, t->h, sx, sy, sw, sh, dx, dy, dw, dh, col, fl); return; }
    int x0 = (int)floorf(dx + .5f), y0 = (int)floorf(dy + .5f), x1 = (int)floorf(dx + dw + .5f), y1 = (int)floorf(dy + dh + .5f);
    if(x0 < clipx0) x0 = clipx0; if(y0 < clipy0) y0 = clipy0; if(x1 > clipx1) x1 = clipx1; if(y1 > clipy1) y1 = clipy1;
    for(int y = y0; y < y1; y++) {
        int v = (int)floorf(sy + (y + .5f - dy) * sh / dh); if(v < 0 || v >= t->h) continue;
        for(int x = x0; x < x1; x++) {
            float fu = (x + .5f - dx) * sw / dw; int u = (int)floorf((fl & D_FLIPX) ? sx + sw - fu : sx + fu);
            if(u < 0 || u >= t->w) continue;
            u32 tc = t->px[v * t->w + u];
            if(fl & D_FLASH) tc = (tc & 0xFF000000u) | 0xFFFFFF;
            put(x, y, modc(tc, col), fl & D_ADD);
        }
    }
}
void gfx_rect(float x, float y, float w, float h, u32 col, int fl) {
    if(capb) { soft_rect(capb, capw, caph, x, y, w, h, col); return; }
    int x0 = (int)floorf(x + .5f), y0 = (int)floorf(y + .5f), x1 = (int)floorf(x + w + .5f), y1 = (int)floorf(y + h + .5f);
    if(x1 == x0 && w > .2f) x1 = x0 + 1; if(y1 == y0 && h > .2f) y1 = y0 + 1;
    if(x0 < clipx0) x0 = clipx0; if(y0 < clipy0) y0 = clipy0; if(x1 > clipx1) x1 = clipx1; if(y1 > clipy1) y1 = clipy1;
    for(int yy = y0; yy < y1; yy++) for(int xx = x0; xx < x1; xx++) put(xx, yy, col, fl & D_ADD);
}
void gfx_grad(float x, float y, float w, float h, u32 top, u32 bot, int fl) {
    int y0 = (int)floorf(y + .5f), y1 = (int)floorf(y + h + .5f);
    for(int yy = y0; yy < y1; yy++) { float k = h > 1 ? (yy - y) / h : 0; u32 c = mixc(top, bot, k); c = (c & 0xFFFFFF) | ((u32)lerpf(top >> 24, bot >> 24, k) << 24); gfx_rect(x, yy, w, 1, c, fl); }
}
void gfx_clip(int x, int y, int w, int h) { if(w <= 0) { clipx0 = 0; clipy0 = 0; clipx1 = TW; clipy1 = TH; return; } clipx0 = x < 0 ? 0 : x; clipy0 = y < 0 ? 0 : y; clipx1 = x + w > TW ? TW : x + w; clipy1 = y + h > TH ? TH : y + h; }

static void png_buf(const char* path, const u32* buf, int SW_, int SH_);
static void png(const char* path) { png_buf(path, fb, SW, SH); if(bot_used) { char b[512]; snprintf(b, 512, "%s_bot.png", path); png_buf(b, fb2, 320, 240); } }
static void png_buf(const char* path, const u32* fbuf, int W_, int H_) {
    uLong raw = (W_ * 3 + 1) * H_; u8* r = malloc(raw); u8* z = malloc(compressBound(raw)); uLongf zl = compressBound(raw);
    for(int y = 0; y < H_; y++) { r[y * (W_ * 3 + 1)] = 0; for(int x = 0; x < W_; x++) { u32 c = fbuf[y * W_ + x]; u8* p = r + y * (W_ * 3 + 1) + 1 + x * 3; p[0] = c >> 16; p[1] = c >> 8; p[2] = c; } }
    compress(z, &zl, r, raw);
    FILE* f = fopen(path, "wb"); if(!f) return;
    static const u8 sig[8] = { 137, 80, 78, 71, 13, 10, 26, 10 }; fwrite(sig, 1, 8, f);
    #define CHUNK(type, data, len) do { u8 l[4] = { (len) >> 24, (len) >> 16, (len) >> 8, (len) }; fwrite(l, 1, 4, f); uLong crc = crc32(0, (const u8*)type, 4); crc = crc32(crc, data, len); fwrite(type, 1, 4, f); fwrite(data, 1, len, f); u8 c[4] = { crc >> 24, crc >> 16, crc >> 8, crc }; fwrite(c, 1, 4, f); } while(0)
    u8 ih[13] = { 0, 0, W_ >> 8, W_ & 255, 0, 0, H_ >> 8, H_ & 255, 8, 2, 0, 0, 0 };
    CHUNK("IHDR", ih, 13); CHUNK("IDAT", z, (u32)zl); CHUNK("IEND", ih, 0);
    fclose(f); free(r); free(z);
}
void gfx_end(void) {
    for(int i = 0; i < pc_nshots; i++) if(pc_shot_at[i] == pc_frame) png(pc_shots[i]);
    if(afill) { static s16 buf[735 * 2]; afill(buf, 735); if(wavf) { fwrite(buf, 4, 735, wavf); wav_n += 735; } }
    pc_frame++;
}
void pc_shot_now(const char* path) { png(path); }

void plat_pad(Pad* p) { p->ax = p->ay = 0; p->btn = pc_input_hook ? pc_input_hook(pc_frame, &p->ax, &p->ay) : 0; }
void plat_audio_start(void (*fill)(s16*, int)) { afill = fill; }
void plat_audio_lock(void) {} void plat_audio_unlock(void) {}
void* plat_read(const char* name, int* size) {
    FILE* f = fopen(name, "rb"); if(!f) return NULL; fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
    void* p = malloc(n + 1); if(fread(p, 1, n, f) != (size_t)n) { fclose(f); free(p); return NULL; } fclose(f); ((char*)p)[n] = 0; if(size) *size = (int)n; return p;
}
int plat_write(const char* name, const void* p, int n) { FILE* f = fopen(name, "wb"); if(!f) return 0; fwrite(p, 1, n, f); fclose(f); return 1; }
float plat_ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1000.f + t.tv_nsec / 1e6f; }
int plat_running(void) { return pc_frame < pc_frames; }
void plat_quit(void) {}
void plat_log(const char* fmt, ...) { va_list a; va_start(a, fmt); vprintf(fmt, a); va_end(a); printf("\n"); fflush(stdout); }
void plat_set_cpu(int mhz) { (void)mhz; }
const char* pc_bot_name;
void pc_bot_install(const char* name);
int plat_init(int argc, char** argv) {
    for(int i = 1; i < argc; i++) {
        if(!strcmp(argv[i], "--frames") && i + 1 < argc) pc_frames = atoi(argv[++i]);
        else if(!strcmp(argv[i], "--shot") && i + 1 < argc && pc_nshots < 64) { char* a = argv[++i]; char* c = strchr(a, ':'); if(c) { *c = 0; pc_shot_at[pc_nshots] = atoi(a); pc_shots[pc_nshots++] = c + 1; } }
        else if(!strcmp(argv[i], "--bot") && i + 1 < argc) pc_bot_name = argv[++i];
        else if(!strcmp(argv[i], "--wav") && i + 1 < argc) pc_wav(argv[++i]);
    }
    if(pc_bot_name) pc_bot_install(pc_bot_name);
    return 1;
}
void* hv_alloc(int n) { return malloc(n); }

static void wav_close(void) {
    if(!wavf) return; long n = wav_n * 4; u8 h[44] = "RIFF....WAVEfmt ";
    u32 v; fseek(wavf, 0, SEEK_SET);
    #define W32(o, x) v = (x); memcpy(h + (o), &v, 4)
    W32(4, 36 + n); W32(16, 16); h[20] = 1; h[21] = 0; h[22] = 2; h[23] = 0; W32(24, 44100); W32(28, 44100 * 4); h[32] = 4; h[33] = 0; h[34] = 16; h[35] = 0; memcpy(h + 36, "data", 4); W32(40, n);
    fwrite(h, 1, 44, wavf); fclose(wavf); wavf = NULL;
}
void pc_wav(const char* path) { wavf = fopen(path, "wb"); if(wavf) { u8 z[44] = { 0 }; fwrite(z, 1, 44, wavf); atexit(wav_close); } }

const char* plat_data_file(void) { return "HOLLOWVEIL.DAT"; }
void gfx_screen(int bottom) { if(bottom) { tgt = fb2; TW = 320; TH = 240; bot_used = 1; } else { tgt = fb; TW = SW; TH = SH; } gfx_clip(0, 0, 0, 0); }
