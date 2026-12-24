// PS4 platform layer (OpenOrbis toolchain): video out, DualShock 4 pads, audio out.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdarg.h>
#include <pthread.h>
#include <orbis/libkernel.h>
#include <orbis/VideoOut.h>
#include <orbis/Pad.h>
#include <orbis/AudioOut.h>
#include <orbis/UserService.h>
#include <orbis/SystemService.h>
#include "hvr.h"
#include "pixels.h"
#include "workers.h"

#define FB_W 1920
#define FB_H 1080
#define NUM_FB 2
#define SAVE_DIR "/data/hollowveil"

static int video = -1;
static OrbisKernelEqueue flip_queue;
static void* fb[NUM_FB];
static int fb_index;
static int64_t flip_arg;
static FILE* logf;
static int pad_live;          /* controllers currently reporting, for the on-screen readout */
static void fb_rect(uint32_t* dst, int x, int y, int w, int h, uint32_t c);
static void fb_text(uint32_t* dst, int x, int y, int s, const char* t, uint32_t c);

/* ---------------- logging ---------------- */
#define LOGN 14
static char logring[LOGN][112];
static volatile unsigned logcount;
void plat_log(const char* s) {
    { unsigned k = logcount % LOGN; size_t i = 0; for(; s[i] && s[i] != '\n' && i < sizeof logring[0] - 1; i++) logring[k][i] = s[i]; logring[k][i] = 0; logcount++; }
    printf("[hollowveil] %s\n", s);
    if(logf) { fprintf(logf, "%s\n", s); fflush(logf); }
}
static void logf_(const char* fmt, ...) {
    char b[512]; va_list ap; va_start(ap, fmt); vsnprintf(b, sizeof b, fmt, ap); va_end(ap); plat_log(b);
}

/* ---------------- video ---------------- */
static int video_init(void) {
    video = sceVideoOutOpen(ORBIS_VIDEO_USER_MAIN, ORBIS_VIDEO_OUT_BUS_MAIN, 0, 0);
    if(video < 0) { logf_("sceVideoOutOpen failed: %x", video); return 0; }
    if(sceKernelCreateEqueue(&flip_queue, "hvr flip") < 0) return 0;
    sceVideoOutAddFlipEvent(flip_queue, video, 0);

    size_t fbsize = (size_t)FB_W * FB_H * 4;
    const size_t align = 0x200000;
    size_t total = (fbsize * NUM_FB + align - 1) / align * align;
    off_t phys = 0;
    void* mem = NULL;
    int rc = sceKernelAllocateDirectMemory(0, sceKernelGetDirectMemorySize(), total, align, 3, &phys);
    if(rc < 0) { logf_("sceKernelAllocateDirectMemory failed: %x", rc); return 0; }
    rc = sceKernelMapDirectMemory(&mem, total, 0x33, 0, phys, align);
    if(rc < 0) { logf_("sceKernelMapDirectMemory failed: %x", rc); return 0; }
    for(int i = 0; i < NUM_FB; i++) { fb[i] = (char*)mem + i * fbsize; memset(fb[i], 0, fbsize); }

    OrbisVideoOutBufferAttribute attr;
    /* 0x80000000: A8R8G8B8 sRGB, tiling mode 1: linear */
    sceVideoOutSetBufferAttribute(&attr, 0x80000000, 1, 0, FB_W, FB_H, FB_W);
    rc = sceVideoOutRegisterBuffers(video, 0, fb, NUM_FB, &attr);
    if(rc != 0) { logf_("sceVideoOutRegisterBuffers failed: %x", rc); return 0; }
    sceVideoOutSetFlipRate(video, 0); /* 60 Hz */
    return 1;
}

static void wait_flip(int64_t arg) {
    for(;;) {
        OrbisVideoOutFlipStatus st;
        sceVideoOutGetFlipStatus(video, &st);
        if(st.flipArg >= arg) return;
        OrbisKernelEvent ev; int n;
        /* never wait forever: a lost flip event (system overlays, notifications) must not hang the game */
        OrbisKernelUseconds to = 50000;
        if(sceKernelWaitEqueue(flip_queue, &ev, 1, &n, &to) != 0) return;
        if(n == 0) { static int lost; if(++lost % 60 == 1) plat_log("video: flip wait timed out"); return; }
    }
}

/* The system's launch splash (sce_sys/pic1.png) covers the app's video until the app
   hides it. Without this the game runs underneath, unseen. Called after each of our flips;
   only does anything the first time. */
static void hide_system_splash(void) {
    static int done;
    if(done) return;
    done = 1;
    int rc = sceSystemServiceHideSplashScreen();
    logf_("sceSystemServiceHideSplashScreen: %x", rc);
}

typedef struct { const uint32_t* argb; uint32_t* dst; int w, stride; } PresentJob;
static void present_rows(void* arg, int ya, int yb) {
    PresentJob* j = arg;
    for(int y = ya; y < yb; y++) {
        const uint32_t* src = (const uint32_t*)((const uint8_t*)j->argb + (size_t)y * j->stride);
        span_double_stream(j->dst + (size_t)y * 2 * FB_W, src, j->w);
        span_double_stream(j->dst + ((size_t)y * 2 + 1) * FB_W, src, j->w);
    }
    _mm_sfence();
}
/* scale the game canvas to 1080p (integer scale when it divides evenly, letterboxed otherwise) */
void plat_present(const uint32_t* argb, int w, int h, int stride) {
    uint32_t* dst = (uint32_t*)fb[fb_index];
    int sx = FB_W / w, sy = FB_H / h, s = sx < sy ? sx : sy;
    int outw, outh;
    if(s >= 1 && w * s == FB_W && h * s == FB_H) { outw = FB_W; outh = FB_H; }
    else { outw = FB_W; outh = FB_H; s = 0; }
    if(s == 2) {
        /* 960x540 doubled to 1080p. The framebuffer is write-combining memory (fast to write, very slow
           to read back), so rows are streamed straight in, shared between cores. */
        PresentJob j = { argb, dst, w, stride };
        hvr_parallel_rows(0, h, 32, present_rows, &j);
    } else if(s > 0) {
        /* The framebuffer is write-combining memory: writing is fast, reading it back is
           extremely slow. Build each scaled row in ordinary memory, then only write. */
        static uint32_t row[FB_W];
        for(int y = 0; y < h; y++) {
            const uint32_t* src = (const uint32_t*)((const uint8_t*)argb + y * stride);
            for(int x = 0; x < w; x++) {
                uint32_t p = src[x] | 0xff000000u;
                for(int k = 0; k < s; k++) row[x * s + k] = p;
            }
            uint32_t* d = dst + (size_t)y * s * FB_W;
            for(int k = 0; k < s; k++) memcpy(d + (size_t)k * FB_W, row, FB_W * 4);
        }
    } else {
        /* generic nearest-neighbour stretch */
        int fx = (w << 16) / outw, fy = (h << 16) / outh;
        for(int y = 0; y < outh; y++) {
            const uint32_t* src = (const uint32_t*)((const uint8_t*)argb + ((y * fy) >> 16) * stride);
            uint32_t* d = dst + (size_t)y * FB_W;
            for(int x = 0, u = 0; x < outw; x++, u += fx) d[x] = src[u >> 16] | 0xff000000u;
        }
    }
    flip_arg++;
    sceVideoOutSubmitFlip(video, fb_index, ORBIS_VIDEO_OUT_FLIP_VSYNC, flip_arg);
    wait_flip(flip_arg);
    fb_index = (fb_index + 1) % NUM_FB;
    hide_system_splash();
}

/* ---------------- loading screen ----------------
   Drawn straight into the framebuffer with a built-in 5x7 font, so it works before
   the JavaScript engine and fonts exist, and it shows errors when boot fails. */
typedef struct { char ch; uint8_t r[7]; } Glyph;
static const Glyph GLYPHS[] = {
    {'A',{0x0E,0x11,0x11,0x1F,0x11,0x11,0x11}}, {'B',{0x1E,0x11,0x11,0x1E,0x11,0x11,0x1E}},
    {'C',{0x0E,0x11,0x10,0x10,0x10,0x11,0x0E}}, {'D',{0x1C,0x12,0x11,0x11,0x11,0x12,0x1C}},
    {'E',{0x1F,0x10,0x10,0x1E,0x10,0x10,0x1F}}, {'F',{0x1F,0x10,0x10,0x1E,0x10,0x10,0x10}},
    {'G',{0x0E,0x11,0x10,0x17,0x11,0x11,0x0F}}, {'H',{0x11,0x11,0x11,0x1F,0x11,0x11,0x11}},
    {'I',{0x0E,0x04,0x04,0x04,0x04,0x04,0x0E}}, {'J',{0x07,0x02,0x02,0x02,0x02,0x12,0x0C}},
    {'K',{0x11,0x12,0x14,0x18,0x14,0x12,0x11}}, {'L',{0x10,0x10,0x10,0x10,0x10,0x10,0x1F}},
    {'M',{0x11,0x1B,0x15,0x15,0x11,0x11,0x11}}, {'N',{0x11,0x11,0x19,0x15,0x13,0x11,0x11}},
    {'O',{0x0E,0x11,0x11,0x11,0x11,0x11,0x0E}}, {'P',{0x1E,0x11,0x11,0x1E,0x10,0x10,0x10}},
    {'Q',{0x0E,0x11,0x11,0x11,0x15,0x12,0x0D}}, {'R',{0x1E,0x11,0x11,0x1E,0x14,0x12,0x11}},
    {'S',{0x0F,0x10,0x10,0x0E,0x01,0x01,0x1E}}, {'T',{0x1F,0x04,0x04,0x04,0x04,0x04,0x04}},
    {'U',{0x11,0x11,0x11,0x11,0x11,0x11,0x0E}}, {'V',{0x11,0x11,0x11,0x11,0x11,0x0A,0x04}},
    {'W',{0x11,0x11,0x11,0x15,0x15,0x15,0x0A}}, {'X',{0x11,0x11,0x0A,0x04,0x0A,0x11,0x11}},
    {'Y',{0x11,0x11,0x11,0x0A,0x04,0x04,0x04}}, {'Z',{0x1F,0x01,0x02,0x04,0x08,0x10,0x1F}},
    {'0',{0x0E,0x11,0x13,0x15,0x19,0x11,0x0E}}, {'1',{0x04,0x0C,0x04,0x04,0x04,0x04,0x0E}},
    {'2',{0x0E,0x11,0x01,0x02,0x04,0x08,0x1F}}, {'3',{0x1F,0x02,0x04,0x02,0x01,0x11,0x0E}},
    {'4',{0x02,0x06,0x0A,0x12,0x1F,0x02,0x02}}, {'5',{0x1F,0x10,0x1E,0x01,0x01,0x11,0x0E}},
    {'6',{0x06,0x08,0x10,0x1E,0x11,0x11,0x0E}}, {'7',{0x1F,0x01,0x02,0x04,0x08,0x08,0x08}},
    {'8',{0x0E,0x11,0x11,0x0E,0x11,0x11,0x0E}}, {'9',{0x0E,0x11,0x11,0x0F,0x01,0x02,0x0C}},
    {'.',{0x00,0x00,0x00,0x00,0x00,0x0C,0x0C}}, {'!',{0x04,0x04,0x04,0x04,0x04,0x00,0x04}},
    {':',{0x00,0x0C,0x0C,0x00,0x0C,0x0C,0x00}}, {'-',{0x00,0x00,0x00,0x1F,0x00,0x00,0x00}},
    {'/',{0x01,0x01,0x02,0x04,0x08,0x10,0x10}}, {'%',{0x18,0x19,0x02,0x04,0x08,0x13,0x03}},
    {'?',{0x0E,0x11,0x01,0x02,0x04,0x00,0x04}}, {'(',{0x02,0x04,0x08,0x08,0x08,0x04,0x02}},
    {')',{0x08,0x04,0x02,0x02,0x02,0x04,0x08}}, {',',{0x00,0x00,0x00,0x00,0x0C,0x04,0x08}},
    {' ',{0,0,0,0,0,0,0}},
};

static void fb_rect(uint32_t* dst, int x, int y, int w, int h, uint32_t c) {
    for(int yy = y; yy < y + h; yy++) {
        if(yy < 0 || yy >= FB_H) continue;
        for(int xx = x; xx < x + w; xx++) if(xx >= 0 && xx < FB_W) dst[(size_t)yy * FB_W + xx] = c;
    }
}
static void fb_text(uint32_t* dst, int x, int y, int s, const char* t, uint32_t c) {
    for(; *t; t++, x += 6 * s) {
        char ch = (*t >= 'a' && *t <= 'z') ? *t - 32 : *t;
        const Glyph* g = &GLYPHS[sizeof GLYPHS / sizeof GLYPHS[0] - 1];
        for(size_t i = 0; i < sizeof GLYPHS / sizeof GLYPHS[0]; i++) if(GLYPHS[i].ch == ch) { g = &GLYPHS[i]; break; }
        for(int row = 0; row < 7; row++)
            for(int col = 0; col < 5; col++)
                if(g->r[row] & (0x10 >> col)) fb_rect(dst, x + col * s, y + row * s, s, s, c);
    }
}

/* progress: 0..1. error: red screen. Replaces the last picture and flips it on screen. */
void plat_splash(float progress, const char* msg, int error) {
    if(msg) hvr_stage = msg;
    if(!error) return; /* no loading screen: the game opens straight onto its menu */
    if(video < 0 || !fb[0]) return;
    uint32_t* dst = fb[fb_index];
    const uint32_t bg = error ? 0xff2a0a0a : 0xff0c0a12;
    const uint32_t ink = error ? 0xffff7070 : 0xffe8e0d0;
    const uint32_t accent = error ? 0xffff5555 : 0xffb9a4ff;
    for(size_t i = 0; i < (size_t)FB_W * FB_H; i++) dst[i] = bg;

    const char* title = "HOLLOWVEIL";
    const int ts = 8;
    fb_text(dst, (FB_W - (int)strlen(title) * 6 * ts + ts) / 2, 380, ts, title, ink);

    const int bw = 900, bh = 18, bx = (FB_W - bw) / 2, by = 620;
    fb_rect(dst, bx - 3, by - 3, bw + 6, bh + 6, 0xff3a3248);
    if(progress < 0) progress = 0;
    if(progress > 1) progress = 1;
    fb_rect(dst, bx, by, (int)(bw * progress), bh, accent);

    if(msg) {
        const int ms = 4;
        int tw = (int)strlen(msg) * 6 * ms - ms;
        fb_text(dst, (FB_W - tw) / 2, 680, ms, msg, ink);
    }
    flip_arg++;
    sceVideoOutSubmitFlip(video, fb_index, ORBIS_VIDEO_OUT_FLIP_VSYNC, flip_arg);
    wait_flip(flip_arg);
    fb_index = (fb_index + 1) % NUM_FB;
    hide_system_splash();
}

/* ---------------- pads ---------------- */
typedef struct { int user, handle; } PadSlot;
static PadSlot slots[HVR_PADS];
static int pad_poll_count;

static void pads_refresh(void) {
    OrbisUserServiceLoginUserIdList list;
    if(sceUserServiceGetLoginUserIdList(&list) != 0) return;
    /* close pads of users who logged out */
    for(int i = 0; i < HVR_PADS; i++) {
        if(slots[i].handle <= 0) continue;
        int still = 0;
        for(int j = 0; j < ORBIS_USER_SERVICE_MAX_LOGIN_USERS; j++) if(list.userId[j] == slots[i].user) still = 1;
        if(!still) { scePadClose(slots[i].handle); slots[i].handle = 0; slots[i].user = -1; }
    }
    /* open pads for new users, keeping existing players in their slots */
    for(int j = 0; j < ORBIS_USER_SERVICE_MAX_LOGIN_USERS; j++) {
        int u = list.userId[j];
        if(u == -1 || u == 0) continue;
        int have = 0;
        for(int i = 0; i < HVR_PADS; i++) if(slots[i].handle > 0 && slots[i].user == u) have = 1;
        if(have) continue;
        for(int i = 0; i < HVR_PADS; i++) if(slots[i].handle <= 0) {
            int h = scePadOpen(u, 0, 0, NULL);
            if(h > 0) { slots[i].user = u; slots[i].handle = h; logf_("pad opened for user %d in slot %d", u, i); }
            else logf_("scePadOpen failed for user %d: %x", u, h);
            break;
        }
    }
}

/* rumble: set the motors, and switch them off again when the time is up (checked as pads are read) */
static double rumble_end[HVR_PADS];
int hvr_rumbles;
static uint8_t m255(float v) { return (uint8_t)(v <= 0 ? 0 : v >= 1 ? 255 : v * 255.f); }
void plat_rumble(int i, float strong, float weak, int ms) {
    if(i < 0 || i >= HVR_PADS || slots[i].handle <= 0) return;
    OrbisPadVibeParam v = { m255(strong), m255(weak) };
    scePadSetVibration(slots[i].handle, &v); hvr_rumbles++;
    rumble_end[i] = (strong > 0 || weak > 0) ? plat_real_ms() + (ms < 16 ? 16 : ms > 3000 ? 3000 : ms) : 0;
}
static void rumble_tick(void) {
    double now = plat_real_ms();
    for(int i = 0; i < HVR_PADS; i++) if(rumble_end[i] > 0 && now >= rumble_end[i] && slots[i].handle > 0) {
        OrbisPadVibeParam v = { 0, 0 }; scePadSetVibration(slots[i].handle, &v); rumble_end[i] = 0; }
}
static float stick_axis(uint8_t v) { float f = ((int)v - 128) / 127.f; return f < -1 ? -1 : f > 1 ? 1 : f; }

void plat_poll_pads(HvrPad pads[HVR_PADS]) {
    if(pad_poll_count++ % 60 == 0) pads_refresh();
    rumble_tick();
    memset(pads, 0, sizeof(HvrPad) * HVR_PADS);
    for(int i = 0; i < HVR_PADS; i++) {
        if(slots[i].handle <= 0) continue;
        OrbisPadData d;
        memset(&d, 0, sizeof d);
        if(scePadReadState(slots[i].handle, &d) != 0 || !d.connected) continue;
        HvrPad* p = &pads[i];
        unsigned b = d.buttons;
        p->connected = 1;
        /* W3C "standard" gamepad layout, as the browser reports a DualShock 4 */
        p->buttons[0] = (b & ORBIS_PAD_BUTTON_CROSS) ? 1 : 0;
        p->buttons[1] = (b & ORBIS_PAD_BUTTON_CIRCLE) ? 1 : 0;
        p->buttons[2] = (b & ORBIS_PAD_BUTTON_SQUARE) ? 1 : 0;
        p->buttons[3] = (b & ORBIS_PAD_BUTTON_TRIANGLE) ? 1 : 0;
        p->buttons[4] = (b & ORBIS_PAD_BUTTON_L1) ? 1 : 0;
        p->buttons[5] = (b & ORBIS_PAD_BUTTON_R1) ? 1 : 0;
        p->buttons[6] = (b & ORBIS_PAD_BUTTON_L2) ? 1 : d.analogButtons.l2 / 255.f;
        p->buttons[7] = (b & ORBIS_PAD_BUTTON_R2) ? 1 : d.analogButtons.r2 / 255.f;
        p->buttons[8] = 0; /* SHARE is reserved by the system */
        p->buttons[9] = (b & ORBIS_PAD_BUTTON_OPTIONS) ? 1 : 0;
        p->buttons[10] = (b & ORBIS_PAD_BUTTON_L3) ? 1 : 0;
        p->buttons[11] = (b & ORBIS_PAD_BUTTON_R3) ? 1 : 0;
        p->buttons[12] = (b & ORBIS_PAD_BUTTON_UP) ? 1 : 0;
        p->buttons[13] = (b & ORBIS_PAD_BUTTON_DOWN) ? 1 : 0;
        p->buttons[14] = (b & ORBIS_PAD_BUTTON_LEFT) ? 1 : 0;
        p->buttons[15] = (b & ORBIS_PAD_BUTTON_RIGHT) ? 1 : 0;
        p->buttons[16] = 0; /* PS button is reserved by the system */
        p->buttons[17] = (b & ORBIS_PAD_BUTTON_TOUCH_PAD) ? 1 : 0;
        p->axes[0] = stick_axis(d.leftStick.x); p->axes[1] = stick_axis(d.leftStick.y);
        p->axes[2] = stick_axis(d.rightStick.x); p->axes[3] = stick_axis(d.rightStick.y);
    }
    pad_live = 0;
    for(int i = 0; i < HVR_PADS; i++) if(pads[i].connected) pad_live++;
    { extern volatile int diag_combo; int c = 0; for(int i = 0; i < HVR_PADS; i++) if(pads[i].buttons[4] > .5f && pads[i].buttons[5] > .5f && pads[i].buttons[9] > .5f) c = 1; diag_combo = c; }
}

/* ---------------- audio ---------------- */
#define AUDIO_GRAIN 256
static int audio_port = -1;
static void* audio_thread(void* arg) {
    static float fbuf[AUDIO_GRAIN * 2];
    static int16_t sbuf[2][AUDIO_GRAIN * 2];
    int k = 0;
    for(;;) {
        hvr_audio_render(fbuf, AUDIO_GRAIN);
        for(int i = 0; i < AUDIO_GRAIN * 2; i++) {
            float v = fbuf[i] * 32767.f;
            sbuf[k][i] = (int16_t)(v > 32767 ? 32767 : v < -32768 ? -32768 : v);
        }
        sceAudioOutOutput(audio_port, sbuf[k]); /* blocks until the previous grain has played */
        k ^= 1;
    }
    return NULL;
}
void plat_audio_start(int rate) {
    if(sceAudioOutInit() != 0) { plat_log("sceAudioOutInit failed (continuing without sound)"); }
    audio_port = sceAudioOutOpen(ORBIS_USER_SERVICE_USER_ID_SYSTEM, ORBIS_AUDIO_OUT_PORT_TYPE_MAIN, 0, AUDIO_GRAIN, rate, ORBIS_AUDIO_OUT_PARAM_FORMAT_S16_STEREO);
    if(audio_port < 0) { logf_("sceAudioOutOpen failed: %x (no sound)", audio_port); return; }
    pthread_t t;
    pthread_attr_t at;
    pthread_attr_init(&at);
    pthread_attr_setstacksize(&at, 256 * 1024);
    if(pthread_create(&t, &at, audio_thread, NULL) != 0) plat_log("audio thread failed to start");
}
void plat_audio_frame(void) { /* audio runs on its own thread on console */ }

/* ---------------- misc ---------------- */
double plat_time_ms(void) { return sceKernelGetProcessTime() / 1000.0; }
double plat_real_ms(void) { return sceKernelGetProcessTime() / 1000.0; }
const char* plat_asset_dir(void) { return "/app0/assets"; }
const char* plat_save_path(void) { return SAVE_DIR "/save.json"; }
int plat_should_quit(void) { return 0; }
void plat_sleep_us(int us) { sceKernelUsleep(us); }
int plat_worker_threads(void) { return 0; } /* the console gives games six cores: four draw, one plays audio, one spare */

int plat_init(int game_w, int game_h) {
    if(!video_init()) return 0;
    for(int i = 0; i < HVR_PADS; i++) { slots[i].user = -1; slots[i].handle = 0; }
    if(scePadInit() != 0) plat_log("scePadInit failed");
    pads_refresh();
    return 1;
}

/* ---------------- freeze report ----------------
   The game runs on its own thread. This one watches it: if no frame finishes for five seconds (or
   L1+R1+OPTIONS is held for three), it draws a report straight to the screen saying where the game is.
   It never allocates memory, so it still works if the heap itself is stuck. */
volatile int diag_combo;
extern volatile unsigned hvr_heap_long_waits;
uintptr_t hvr_heap_owner(void); int hvr_heap_depth(void);
static uintptr_t game_tid;
static void diag_draw(double secs, double frozen, int forced) {
    if(video < 0 || !fb[0]) return;
    hide_system_splash();
    uint32_t* dst = fb[fb_index];
    for(size_t i = 0; i < (size_t)FB_W * FB_H; i++) dst[i] = 0xff100610;
    char b[160]; int y = 60;
    fb_text(dst, 80, y, 6, forced ? "HOLLOWVEIL REPORT" : "HOLLOWVEIL IS STUCK", 0xffff7080); y += 70;
    fb_text(dst, 80, y, 3, "PLEASE TAKE A PHOTO OF THIS SCREEN AND SEND IT.", 0xffe8e0d0); y += 50;
    snprintf(b, sizeof b, "STEP: %s", hvr_stage ? (const char*)hvr_stage : "?"); fb_text(dst, 80, y, 4, b, 0xffffd27a); y += 44;
    snprintf(b, sizeof b, "SCRIPT: %s", hvr_jsmark[0] ? hvr_jsmark : "-"); fb_text(dst, 80, y, 4, b, 0xffffd27a); y += 44;
    uintptr_t own = hvr_heap_owner();
    snprintf(b, sizeof b, "FRAMES %u   TIME %.0fS   NO FRAME FOR %.0fS", hvr_beat, secs, frozen); fb_text(dst, 80, y, 3, b, 0xffe8e0d0); y += 34;
    snprintf(b, sizeof b, "MEMORY LOCK: %s  DEPTH %d  LONG WAITS %u", !own ? "FREE" : own == game_tid ? "HELD BY GAME" : "HELD BY OTHER", hvr_heap_depth(), hvr_heap_long_waits);
    fb_text(dst, 80, y, 3, b, 0xffe8e0d0); y += 34;
    snprintf(b, sizeof b, "CONTROLLERS %d", pad_live); fb_text(dst, 80, y, 3, b, 0xffe8e0d0); y += 50;
    fb_text(dst, 80, y, 3, "LAST LOG LINES:", 0xffb9a4ff); y += 34;
    unsigned n = logcount, first = n > LOGN ? n - LOGN : 0;
    for(unsigned k = first; k < n; k++) {
        char line[120]; size_t j = 0; const char* src = logring[k % LOGN];
        for(; src[j] && j < 100; j++) { char c = src[j]; line[j] = (c >= 'a' && c <= 'z') ? c - 32 : c; }
        line[j] = 0; fb_text(dst, 80, y, 2, line, 0xffc8c0d0); y += 22;
    }
    flip_arg++;
    sceVideoOutSubmitFlip(video, fb_index, ORBIS_VIDEO_OUT_FLIP_VSYNC, flip_arg);
    fb_index = (fb_index + 1) % NUM_FB;
}
static void watch_game(void) {
    unsigned last = hvr_beat; double t0 = sceKernelGetProcessTime() / 1e6, since = t0, shown = 0; int combo_t = 0;
    for(;;) {
        sceKernelUsleep(250000);
        double now = sceKernelGetProcessTime() / 1e6;
        if(hvr_beat != last) { last = hvr_beat; since = now; }
        combo_t = diag_combo ? combo_t + 1 : 0;
        int frozen = now - since > 5.0, forced = combo_t >= 12;
        if((frozen || forced) && now - shown > 2.0) {
            if(!shown) logf_("freeze report: stage %s, script %s", hvr_stage ? (const char*)hvr_stage : "?", hvr_jsmark);
            diag_draw(now - t0, now - since, forced && !frozen); shown = now;
        }
    }
}

/* ---------------- entry ---------------- */
static void* game_thread(void* arg) {
    game_tid = (uintptr_t)pthread_self();
    HvrConfig cfg = { .scale = 3 };
    int r = hvr_run(&cfg);
    logf_("hvr_run returned %d", r);
    return NULL;
}

int main(void) {
    OrbisUserServiceInitializeParams up;
    memset(&up, 0, sizeof up);
    up.priority = ORBIS_KERNEL_PRIO_FIFO_LOWEST;
    sceUserServiceInitialize(&up);
    sceKernelMkdir(SAVE_DIR, 0777);
    logf = fopen(SAVE_DIR "/log.txt", "w");
    plat_log("HollowVeil for PS4 starting");

    /* QuickJS recurses deeply: give the game its own thread with a big stack */
    pthread_t t;
    pthread_attr_t at;
    pthread_attr_init(&at);
    pthread_attr_setstacksize(&at, 16 * 1024 * 1024);
    if(pthread_create(&t, &at, game_thread, NULL) != 0) { plat_log("could not start game thread"); return 1; }
    /* homebrew must not return to the system on some firmwares: this thread stays, watching for freezes */
    watch_game();
    return 0;
}
