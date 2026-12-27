// Linux test platform: headless. Simulated 60 Hz clock, audio rendered to a WAV,
// pad state driven by the test script through N.pads.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "hvr.h"

static const char* assets = "assets";
static char save_path[512] = "hvr-save.json";
static double sim_ms;
static int realtime;
static FILE* wav; static long wav_frames;
static double audio_due;
static int audio_rate = 48000;
static double present_ms_total; static int presents;

int plat_init(int w, int h) { return 1; }

void plat_present(const uint32_t* argb, int w, int h, int stride) {
    /* the console build upscales to 1080p here; the cost is measured to keep the estimate honest */
    static uint32_t* fb;
    if(!fb) fb = malloc(1920 * 1080 * 4);
    struct timespec a, b; clock_gettime(CLOCK_MONOTONIC, &a);
    int sx = (w << 16) / 1920, sy = (h << 16) / 1080;
    for(int y = 0; y < 1080; y++) {
        const uint32_t* row = (const uint32_t*)((const uint8_t*)argb + ((y * sy) >> 16) * stride);
        uint32_t* d = fb + y * 1920;
        for(int x = 0, fx = 0; x < 1920; x++, fx += sx) d[x] = row[fx >> 16] | 0xff000000u;
    }
    clock_gettime(CLOCK_MONOTONIC, &b);
    present_ms_total += (b.tv_sec - a.tv_sec) * 1e3 + (b.tv_nsec - a.tv_nsec) / 1e6;
    presents++;
    sim_ms += 1000.0 / 60.0;
}

void plat_poll_pads(HvrPad pads[HVR_PADS]) {
    /* tests write N.pads directly from JS; report pad 0 as connected so the game sees a controller */
    memset(pads, 0, sizeof(HvrPad) * HVR_PADS);
    pads[0].connected = 1;
}

double plat_time_ms(void) {
    if(!realtime) return sim_ms;
    struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

double plat_real_ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }

static void wav_header(FILE* f, long frames) {
    long data = frames * 4;
    unsigned char h[44] = {'R','I','F','F',0,0,0,0,'W','A','V','E','f','m','t',' ',16,0,0,0,1,0,2,0,0,0,0,0,0,0,0,0,4,0,16,0,'d','a','t','a',0,0,0,0};
    long riff = 36 + data, rate = audio_rate, br = audio_rate * 4;
    for(int i = 0; i < 4; i++) { h[4 + i] = riff >> (8 * i); h[24 + i] = rate >> (8 * i); h[28 + i] = br >> (8 * i); h[40 + i] = data >> (8 * i); }
    fseek(f, 0, SEEK_SET); fwrite(h, 1, 44, f);
}

/* --audio-thread: render audio on its own thread, as the console does, to shake out races */
#include <pthread.h>
static int audio_threaded; static volatile int audio_stop;
static void* audio_loop(void* a) {
    static float f[256 * 2];
    while(!audio_stop) { hvr_audio_render(f, 256); struct timespec t = { 0, 300000 }; nanosleep(&t, NULL); }
    return a;
}
static pthread_t audio_tid;
void plat_audio_start(int rate) { audio_rate = rate; if(audio_threaded) { pthread_attr_t at; pthread_attr_init(&at); pthread_attr_setstacksize(&at, (getenv("HVR_ASTACK") ? atoi(getenv("HVR_ASTACK")) : 256) * 1024); pthread_create(&audio_tid, &at, audio_loop, NULL); } }

double audio_ms_total;
void plat_audio_frame(void) {
    if(audio_threaded) return;
    audio_due += audio_rate / 60.0;
    int n = (int)audio_due; audio_due -= n;
    static float buf[48000 * 2];
    struct timespec a, b; clock_gettime(CLOCK_MONOTONIC, &a);
    hvr_audio_render(buf, n);
    clock_gettime(CLOCK_MONOTONIC, &b);
    audio_ms_total += (b.tv_sec - a.tv_sec) * 1e3 + (b.tv_nsec - a.tv_nsec) / 1e6;
    if(wav) {
        static short s16[48000 * 2];
        for(int i = 0; i < n * 2; i++) { float v = buf[i] * 32767.f; s16[i] = (short)(v > 32767 ? 32767 : v < -32768 ? -32768 : v); }
        fwrite(s16, 4, n, wav); wav_frames += n;
    }
}

const char* plat_asset_dir(void) { return assets; }
const char* plat_save_path(void) { return save_path; }
int plat_should_quit(void) { return 0; }
void plat_sleep_us(int us) { struct timespec t = { 0, us * 1000L }; nanosleep(&t, NULL); }
int hvr_rumbles; float hvr_rumble_last[3];
void plat_rumble(int pad, float strong, float weak, int ms) { hvr_rumbles++; hvr_rumble_last[0] = strong; hvr_rumble_last[1] = weak; hvr_rumble_last[2] = (float)ms; (void)pad; }
int plat_worker_threads(void) { const char* e = getenv("HVR_WORKERS"); return e ? atoi(e) : 1; }
void plat_log(const char* s) { fprintf(stderr, "%s\n", s); }
void plat_splash(float progress, const char* msg, int error) { (void)progress; (void)error; if(msg) fprintf(stderr, "[boot] %s\n", msg); }

int main(int argc, char** argv) {
    HvrConfig cfg = { .scale = 3 };
    const char* wavpath = NULL;
    for(int i = 1; i < argc; i++) {
        if(!strcmp(argv[i], "--assets") && i + 1 < argc) assets = argv[++i];
        else if(!strcmp(argv[i], "--test") && i + 1 < argc) cfg.test_js = argv[++i];
        else if(!strcmp(argv[i], "--frames") && i + 1 < argc) cfg.max_frames = atoi(argv[++i]);
        else if(!strcmp(argv[i], "--scale") && i + 1 < argc) cfg.scale = atoi(argv[++i]);
        else if(!strcmp(argv[i], "--save") && i + 1 < argc) snprintf(save_path, sizeof save_path, "%s", argv[++i]);
        else if(!strcmp(argv[i], "--wav") && i + 1 < argc) wavpath = argv[++i];
        else if(!strcmp(argv[i], "--realtime")) realtime = 1;
        else if(!strcmp(argv[i], "--audio-thread")) audio_threaded = 1;
        else { fprintf(stderr, "usage: %s [--assets dir] [--test file.js] [--frames n] [--scale n] [--save file] [--wav out.wav]\n", argv[0]); return 1; }
    }
    if(wavpath) { wav = fopen(wavpath, "wb"); if(wav) { unsigned char z[44] = {0}; fwrite(z, 1, 44, wav); } }
    struct timespec a, b; clock_gettime(CLOCK_MONOTONIC, &a);
    int r = hvr_run(&cfg);
    if(audio_threaded) { audio_stop = 1; pthread_join(audio_tid, NULL); }
    clock_gettime(CLOCK_MONOTONIC, &b);
    if(wav) { wav_header(wav, wav_frames); fclose(wav); }
    double total = (b.tv_sec - a.tv_sec) * 1e3 + (b.tv_nsec - a.tv_nsec) / 1e6;
    { extern long hvr_sat_calls; fprintf(stderr, "sat calls %ld\n", hvr_sat_calls); }
    fprintf(stderr, "hvr: %d frames, wall %.0f ms, present %.2f ms/frame, audio %.2f ms/frame\n", presents, total,
            presents ? present_ms_total / presents : 0, presents ? audio_ms_total / presents : 0);
    return r;
}

/* the updater only works on the console; the PC test build reports that */
int plat_net_start(const char* url, const char* path) { (void)url; (void)path; return -100; }
void plat_net_poll(int* state, long long* got, long long* total, int* err, const char** text) { *state = 3; *got = 0; *total = 0; *err = -100; *text = ""; }
int plat_pkg_install(const char* path, const char* content_id, const char* name, long long size) { (void)path; (void)content_id; (void)name; (void)size; return -100; }
int plat_net_stage(void) { return 0; }
const char* plat_net_final(void) { return ""; }
