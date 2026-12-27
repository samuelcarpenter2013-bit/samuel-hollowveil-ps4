#ifndef HVR_H
#define HVR_H
#include <stdint.h>
#include "quickjs.h"

/* ---- platform layer (plat_linux.c / plat_ps4.c) ---- */
#define HVR_PADS 4
#define HVR_PAD_STRIDE 23 /* connected, 18 buttons (standard mapping), 4 axes */

typedef struct {
    int connected;
    float buttons[18];
    float axes[4];
} HvrPad;

int  plat_init(int game_w, int game_h);
void plat_present(const uint32_t* argb, int w, int h, int stride); /* blocks until vsync on console */
void plat_poll_pads(HvrPad pads[HVR_PADS]);
double plat_time_ms(void);
double plat_real_ms(void);        /* wall clock, for measurements */
void plat_audio_start(int rate);   /* starts pulling hvr_audio_render() */
void plat_audio_frame(void);       /* headless builds render audio here, once per frame */
const char* plat_asset_dir(void);
const char* plat_save_path(void);
int  plat_should_quit(void);
int  plat_worker_threads(void);   /* extra cores to use for pixel work */
void plat_log(const char* s);
/* controller vibration: strong/weak 0..1, stops by itself after ms */
void plat_rumble(int pad, float strong, float weak, int ms);
/* updater (PS4): background HTTPS download to memory (path empty) or a file, then install the package */
int  plat_net_start(const char* url, const char* path);
void plat_net_poll(int* state, long long* got, long long* total, int* err, const char** text);
int  plat_net_stage(void);
const char* plat_net_final(void);
int  plat_pkg_install(const char* path, const char* content_id, const char* name, long long size);
/* freeze diagnostics: where the game thread is, and a counter that moves every finished frame */
extern volatile const char* hvr_stage;
extern volatile unsigned hvr_beat;
extern char hvr_jsmark[96];
void plat_splash(float progress, const char* msg, int error); /* loading screen; no-op on the PC test build */

/* ---- runtime ---- */
typedef struct HvrCtx HvrCtx;
void hvr_canvas_init(JSContext* ctx, JSValue native);
int  hvr_canvas_load_fonts(const char* dir);
HvrCtx* hvr_ctx_get(JSContext* ctx, JSValueConst v);
uint32_t* hvr_ctx_pixels(HvrCtx* c, int* w, int* h, int* stride);
int  hvr_ctx_write_png(HvrCtx* c, const char* path);

void hvr_audio_init(JSContext* ctx, JSValue native, int sample_rate);
void hvr_audio_render(float* out, int frames);
int  hvr_audio_node_count(void);

typedef struct {
    int scale;            /* game pixels -> canvas pixels (browser build uses 4) */
    const char* test_js;  /* optional script run after the game (headless tests) */
    int max_frames;       /* 0 = run until quit */
    int quiet;
} HvrConfig;

int hvr_run(const HvrConfig* cfg);
extern volatile int hvr_quit_requested;
extern double hvr_game_ms; /* time the game's script took last frame */

#endif
