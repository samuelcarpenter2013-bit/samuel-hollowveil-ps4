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
#include "hvr.h"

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

/* ---------------- logging ---------------- */
void plat_log(const char* s) {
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
        if(sceKernelWaitEqueue(flip_queue, &ev, 1, &n, 0) != 0) return;
    }
}

/* scale the game canvas to 1080p (integer scale when it divides evenly, letterboxed otherwise) */
void plat_present(const uint32_t* argb, int w, int h, int stride) {
    uint32_t* dst = (uint32_t*)fb[fb_index];
    int sx = FB_W / w, sy = FB_H / h, s = sx < sy ? sx : sy;
    int outw, outh;
    if(s >= 1 && w * s == FB_W && h * s == FB_H) { outw = FB_W; outh = FB_H; }
    else { outw = FB_W; outh = FB_H; s = 0; }
    if(s > 0) {
        for(int y = 0; y < h; y++) {
            const uint32_t* src = (const uint32_t*)((const uint8_t*)argb + y * stride);
            uint32_t* d = dst + (size_t)y * s * FB_W;
            for(int x = 0; x < w; x++) {
                uint32_t p = src[x] | 0xff000000u;
                for(int k = 0; k < s; k++) d[x * s + k] = p;
            }
            for(int k = 1; k < s; k++) memcpy(d + (size_t)k * FB_W, d, FB_W * 4);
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
            break;
        }
    }
}

static float stick_axis(uint8_t v) { float f = ((int)v - 128) / 127.f; return f < -1 ? -1 : f > 1 ? 1 : f; }

void plat_poll_pads(HvrPad pads[HVR_PADS]) {
    if(pad_poll_count++ % 60 == 0) pads_refresh();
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

int plat_init(int game_w, int game_h) {
    if(!video_init()) return 0;
    for(int i = 0; i < HVR_PADS; i++) { slots[i].user = -1; slots[i].handle = 0; }
    if(scePadInit() != 0) plat_log("scePadInit failed");
    pads_refresh();
    return 1;
}

/* ---------------- entry ---------------- */
static void* game_thread(void* arg) {
    HvrConfig cfg = { .scale = 2 };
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
    plat_log("Hollowveil Remastered for PS4 starting");

    /* QuickJS recurses deeply: give the game its own thread with a big stack */
    pthread_t t;
    pthread_attr_t at;
    pthread_attr_init(&at);
    pthread_attr_setstacksize(&at, 16 * 1024 * 1024);
    if(pthread_create(&t, &at, game_thread, NULL) != 0) { plat_log("could not start game thread"); return 1; }
    pthread_join(t, NULL);
    /* homebrew must not return to the system on some firmwares: idle forever */
    for(;;) sceKernelUsleep(1000000);
    return 0;
}
