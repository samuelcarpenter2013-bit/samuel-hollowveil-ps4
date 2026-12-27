// Runtime core: boots QuickJS, installs the native API and the shim, runs the game loop.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include "quickjs.h"
#include "hvr.h"
#include "workers.h"

volatile int hvr_quit_requested;
double hvr_game_ms;
static HvrCtx* main_ctx;
static JSValue main_ctx_val;
static float pad_buf[HVR_PADS * HVR_PAD_STRIDE];
static int frame_no;
static double frame_ms_acc[4];

static char* read_file(const char* path, size_t* len) {
    FILE* f = fopen(path, "rb");
    if(!f) return NULL;
    fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
    char* b = malloc(n + 1);
    if(fread(b, 1, n, f) != (size_t)n) { fclose(f); free(b); return NULL; }
    b[n] = 0; fclose(f);
    if(len) *len = n;
    return b;
}

volatile const char* hvr_stage = "START";
volatile unsigned hvr_beat;
char hvr_jsmark[96];
static JSValue n_rumble(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    int pad = 0, ms = 100; double s = 0, w = 0;
    if(argc > 0) JS_ToInt32(ctx, &pad, argv[0]);
    if(argc > 1) JS_ToFloat64(ctx, &s, argv[1]);
    if(argc > 2) JS_ToFloat64(ctx, &w, argv[2]);
    if(argc > 3) JS_ToInt32(ctx, &ms, argv[3]);
    plat_rumble(pad, (float)s, (float)w, ms);
    return JS_UNDEFINED;
}
static JSValue n_mark(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    const char* m = argc ? JS_ToCString(ctx, argv[0]) : NULL;
    if(m) { size_t i = 0; for(; m[i] && i < sizeof hvr_jsmark - 1; i++) hvr_jsmark[i] = m[i]; hvr_jsmark[i] = 0; JS_FreeCString(ctx, m); }
    return JS_UNDEFINED;
}
static void dump_exception(JSContext* ctx) {
    JSValue e = JS_GetException(ctx);
    const char* s = JS_ToCString(ctx, e);
    char buf[2048];
    snprintf(buf, sizeof buf, "JS exception: %s", s ? s : "?");
    plat_log(buf);
    JS_FreeCString(ctx, s);
    if(JS_IsObject(e)) {
        JSValue st = JS_GetPropertyStr(ctx, e, "stack");
        if(!JS_IsUndefined(st)) { const char* ss = JS_ToCString(ctx, st); if(ss) plat_log(ss); JS_FreeCString(ctx, ss); }
        JS_FreeValue(ctx, st);
    }
    JS_FreeValue(ctx, e);
}

static int eval_file(JSContext* ctx, const char* path, const char* src, size_t len) {
    JSValue r = JS_Eval(ctx, src, len, path, JS_EVAL_TYPE_GLOBAL);
    if(JS_IsException(r)) { dump_exception(ctx); return 0; }
    JS_FreeValue(ctx, r);
    return 1;
}

/* ---- natives ---- */
static JSValue n_log(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    const char* s = JS_ToCString(ctx, argv[0]);
    if(s) { plat_log(s); JS_FreeCString(ctx, s); }
    return JS_UNDEFINED;
}
static JSValue n_set_main(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    main_ctx = hvr_ctx_get(ctx, argv[0]);
    JS_FreeValue(ctx, main_ctx_val);
    main_ctx_val = JS_DupValue(ctx, argv[0]);
    return JS_UNDEFINED;
}
static JSValue n_store_load(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    size_t n; char* s = read_file(plat_save_path(), &n);
    if(!s) return JS_NULL;
    JSValue v = JS_NewStringLen(ctx, s, n);
    free(s);
    return v;
}
static JSValue n_store_save(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    size_t n; const char* s = JS_ToCStringLen(ctx, &n, argv[0]);
    if(!s) return JS_EXCEPTION;
    char tmp[600];
    snprintf(tmp, sizeof tmp, "%s.tmp", plat_save_path());
    FILE* f = fopen(tmp, "wb");
    int ok = 0;
    if(f) { ok = fwrite(s, 1, n, f) == n; ok &= fclose(f) == 0; }
    if(ok) { remove(plat_save_path()); ok = rename(tmp, plat_save_path()) == 0; }
    if(!ok) plat_log("hvr: could not write save file");
    JS_FreeCString(ctx, s);
    return JS_NewBool(ctx, ok);
}
static JSValue n_shot(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    const char* p = JS_ToCString(ctx, argv[0]);
    int ok = p && main_ctx && hvr_ctx_write_png(main_ctx, p);
    JS_FreeCString(ctx, p);
    return JS_NewBool(ctx, ok);
}
static JSValue n_shot_ctx(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    HvrCtx* c = hvr_ctx_get(ctx, argv[0]);
    const char* p = JS_ToCString(ctx, argv[1]);
    int ok = p && c && hvr_ctx_write_png(c, p);
    JS_FreeCString(ctx, p);
    return JS_NewBool(ctx, ok);
}
static JSValue n_quit(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) { hvr_quit_requested = 1; return JS_UNDEFINED; }
static JSValue n_stats(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    JSValue o = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, o, "frame", JS_NewInt32(ctx, frame_no));
    JS_SetPropertyStr(ctx, o, "jsMs", JS_NewFloat64(ctx, frame_ms_acc[0]));
    JS_SetPropertyStr(ctx, o, "audioNodes", JS_NewInt32(ctx, hvr_audio_node_count()));
    JSMemoryUsage mu; JS_ComputeMemoryUsage(JS_GetRuntime(ctx), &mu);
    JS_SetPropertyStr(ctx, o, "jsMem", JS_NewInt64(ctx, mu.memory_used_size));
    { extern int hvr_rumbles; JS_SetPropertyStr(ctx, o, "rumbles", JS_NewInt32(ctx, hvr_rumbles)); }
    return o;
}
static JSValue n_net_start(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    const char* u = JS_ToCString(ctx, argv[0]); const char* p = argc > 1 ? JS_ToCString(ctx, argv[1]) : NULL;
    int r = u ? plat_net_start(u, p ? p : "") : -1; JS_FreeCString(ctx, u); if (p) JS_FreeCString(ctx, p); return JS_NewInt32(ctx, r);
}
static JSValue n_net_poll(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    int st, err; long long got, total; const char* text; plat_net_poll(&st, &got, &total, &err, &text);
    JSValue o = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, o, "state", JS_NewInt32(ctx, st)); JS_SetPropertyStr(ctx, o, "got", JS_NewFloat64(ctx, (double)got));
    JS_SetPropertyStr(ctx, o, "total", JS_NewFloat64(ctx, (double)total)); JS_SetPropertyStr(ctx, o, "err", JS_NewInt32(ctx, err));
    JS_SetPropertyStr(ctx, o, "text", JS_NewString(ctx, text));
    JS_SetPropertyStr(ctx, o, "stage", JS_NewInt32(ctx, plat_net_stage())); JS_SetPropertyStr(ctx, o, "final", JS_NewString(ctx, plat_net_final())); return o;
}
static JSValue n_pkg_install(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) {
    const char* p = JS_ToCString(ctx, argv[0]); const char* c = JS_ToCString(ctx, argv[1]); const char* n = JS_ToCString(ctx, argv[2]);
    double sz = 0; JS_ToFloat64(ctx, &sz, argv[3]);
    int r = (p && c && n) ? plat_pkg_install(p, c, n, (long long)sz) : -1;
    JS_FreeCString(ctx, p); JS_FreeCString(ctx, c); JS_FreeCString(ctx, n); return JS_NewInt32(ctx, r);
}
static JSValue n_clock(JSContext* ctx, JSValueConst t, int argc, JSValueConst* argv) { return JS_NewFloat64(ctx, plat_real_ms()); }

/* apply assets/text_patches.txt: lines of "from<TAB>to", replace-all */
static char* apply_text_patches(char* src, size_t* len) {
    char path[600];
    snprintf(path, sizeof path, "%s/text_patches.txt", plat_asset_dir());
    size_t pl; char* pt = read_file(path, &pl);
    if(!pt) return src;
    int applied = 0;
    for(char* line = strtok(pt, "\n"); line; line = strtok(NULL, "\n")) {
        if(line[0] == '#' || !strchr(line, '\t')) continue;
        char* tab = strchr(line, '\t'); *tab = 0;
        const char* from = line; const char* to = tab + 1;
        size_t fl = strlen(from), tl = strlen(to);
        if(!fl) continue;
        size_t cnt = 0;
        for(char* q = strstr(src, from); q; q = strstr(q + fl, from)) cnt++;
        if(!cnt) continue;
        char* out = malloc(*len + cnt * (tl > fl ? tl - fl : 0) + 1);
        char* o = out; char* r = src;
        for(char* q = strstr(r, from); q; q = strstr(r, from)) {
            memcpy(o, r, q - r); o += q - r; memcpy(o, to, tl); o += tl; r = q + fl;
        }
        size_t rest = strlen(r); memcpy(o, r, rest); o += rest; *o = 0;
        free(src); src = out; *len = o - out; applied += (int)cnt;
    }
    free(pt);
    char b[64]; snprintf(b, sizeof b, "hvr: %d text patches applied", applied); plat_log(b);
    return src;
}

/* simple game-source patches, so the same game.js as the browser build can run here */
static char* patch_game(const char* src, size_t len, int scale, size_t* outlen) {
    const char* needle = "SC=6,";
    const char* p = strstr(src, needle);
    char* out = malloc(len + 16);
    if(!p) { memcpy(out, src, len); out[len] = 0; *outlen = len; plat_log("hvr: scale constant not found; using game default"); return out; }
    size_t a = p - src;
    memcpy(out, src, a);
    int k = sprintf(out + a, "SC=%d,", scale);
    memcpy(out + a + k, p + strlen(needle), len - a - strlen(needle));
    *outlen = len - strlen(needle) + k;
    out[*outlen] = 0;
    return out;
}

/* a boot step failed: log it and leave the reason on the screen */
static int boot_fail(const char* what, int code) {
    char b[200];
    snprintf(b, sizeof b, "boot failed (%d): %s", code, what);
    plat_log(b);
    plat_splash(1.0f, what, 1);
    return code;
}

int hvr_run(const HvrConfig* cfg) {
    const int VW = 320, VH = 180;
    int W = VW * cfg->scale, H = VH * cfg->scale;
    if(!plat_init(W, H)) { plat_log("boot failed (1): video init"); return 1; }
    plat_splash(0.05f, "STARTING", 0);

    hvr_workers_start(plat_worker_threads());
    JSRuntime* rt = JS_NewRuntime(); /* the standard (16-byte aligned) allocator */
    JS_SetMaxStackSize(rt, 4 * 1024 * 1024);
    JS_SetGCThreshold(rt, 32 * 1024 * 1024);
    JSContext* ctx = JS_NewContext(rt);
    JSValue global = JS_GetGlobalObject(ctx);
    JSValue N = JS_NewObject(ctx);
    main_ctx_val = JS_UNDEFINED;

    char fontdir[512];
    snprintf(fontdir, sizeof fontdir, "%s/fonts", plat_asset_dir());
    plat_splash(0.10f, "LOADING FONTS", 0);
    if(!hvr_canvas_load_fonts(fontdir)) return boot_fail("FONTS NOT FOUND - SEE LOG.TXT", 2);
    hvr_canvas_init(ctx, N);
    hvr_audio_init(ctx, N, 48000);
    plat_splash(0.25f, "STARTING ENGINE", 0);

    JS_SetPropertyStr(ctx, N, "width", JS_NewInt32(ctx, W));
    JS_SetPropertyStr(ctx, N, "height", JS_NewInt32(ctx, H));
    JS_SetPropertyStr(ctx, N, "log", JS_NewCFunction(ctx, n_log, "log", 1));
    JS_SetPropertyStr(ctx, N, "setMain", JS_NewCFunction(ctx, n_set_main, "setMain", 1));
    JS_SetPropertyStr(ctx, N, "storeLoad", JS_NewCFunction(ctx, n_store_load, "storeLoad", 0));
    JS_SetPropertyStr(ctx, N, "storeSave", JS_NewCFunction(ctx, n_store_save, "storeSave", 1));
    JS_SetPropertyStr(ctx, N, "shot", JS_NewCFunction(ctx, n_shot, "shot", 1));
    JS_SetPropertyStr(ctx, N, "shotCtx", JS_NewCFunction(ctx, n_shot_ctx, "shotCtx", 2));
    JS_SetPropertyStr(ctx, N, "quit", JS_NewCFunction(ctx, n_quit, "quit", 0));
    JS_SetPropertyStr(ctx, N, "stats", JS_NewCFunction(ctx, n_stats, "stats", 0));
    JS_SetPropertyStr(ctx, N, "clock", JS_NewCFunction(ctx, n_clock, "clock", 0));
    JS_SetPropertyStr(ctx, N, "mark", JS_NewCFunction(ctx, n_mark, "mark", 1));
    JS_SetPropertyStr(ctx, N, "rumble", JS_NewCFunction(ctx, n_rumble, "rumble", 4));
    JS_SetPropertyStr(ctx, N, "netStart", JS_NewCFunction(ctx, n_net_start, "netStart", 2));
    JS_SetPropertyStr(ctx, N, "netPoll", JS_NewCFunction(ctx, n_net_poll, "netPoll", 0));
    JS_SetPropertyStr(ctx, N, "pkgInstall", JS_NewCFunction(ctx, n_pkg_install, "pkgInstall", 4));
    /* pad state shared with JS without copying */
    JSValue pab = JS_NewArrayBuffer(ctx, (uint8_t*)pad_buf, sizeof pad_buf, NULL, NULL, 0);
    JSValue targs[3] = { pab, JS_NewInt32(ctx, 0), JS_NewInt32(ctx, HVR_PADS * HVR_PAD_STRIDE) };
    JSValue pf = JS_NewTypedArray(ctx, 3, targs, JS_TYPED_ARRAY_FLOAT32);
    JS_FreeValue(ctx, pab);
    JS_SetPropertyStr(ctx, N, "pads", pf);
    JS_SetPropertyStr(ctx, global, "N", N);

    char path[600];
    size_t len;
    snprintf(path, sizeof path, "%s/shim.js", plat_asset_dir());
    plat_splash(0.35f, "STARTING SCRIPT ENGINE", 0);
    char* shim = read_file(path, &len);
    if(!shim) return boot_fail("SHIM FILE MISSING - SEE LOG.TXT", 3);
    if(!eval_file(ctx, "shim.js", shim, len)) return boot_fail("SCRIPT ERROR IN SHIM - SEE LOG.TXT", 4);
    free(shim);

    plat_splash(0.45f, "READING GAME", 0);
    snprintf(path, sizeof path, "%s/game.js", plat_asset_dir());
    char* game = read_file(path, &len);
    if(!game) return boot_fail("GAME FILE MISSING - SEE LOG.TXT", 5);
    size_t plen;
    char* pg = patch_game(game, len, cfg->scale, &plen);
    free(game);
    pg = apply_text_patches(pg, &plen);
    plat_splash(0.55f, "LOADING GAME", 0);
    double t0 = plat_real_ms();
    if(!eval_file(ctx, "game.js", pg, plen)) return boot_fail("GAME FAILED TO LOAD - SEE LOG.TXT", 6);
    free(pg);
    plat_splash(0.90f, "STARTING", 0);
    {
        char b[128]; snprintf(b, sizeof b, "hvr: game loaded in %.0f ms", plat_real_ms() - t0);
        if(!cfg->quiet) plat_log(b);
    }
    /* the browser build starts music on the first key press; start it right away here */
    const char* kick = "try{__dispatch('keydown',{code:'',key:'',repeat:false,preventDefault(){}});__dispatch('keyup',{code:'',key:'',preventDefault(){}})}catch(e){console.error(e)}";
    plat_splash(0.92f, "STARTING INPUT", 0);
    hvr_stage = "STARTING INPUT";
    eval_file(ctx, "boot", kick, strlen(kick));

    if(cfg->test_js) {
        char* t = read_file(cfg->test_js, &len);
        if(!t || !eval_file(ctx, cfg->test_js, t, len)) return 7;
        free(t);
    }

    plat_splash(0.94f, "STARTING SOUND", 0);
    hvr_stage = "STARTING SOUND";
    plat_audio_start(48000);
    JSValue frame_fn = JS_GetPropertyStr(ctx, global, "__frame");
    double start = plat_time_ms();
    HvrPad pads[HVR_PADS];
    while(!hvr_quit_requested && !plat_should_quit()) {
        hvr_stage = "READING CONTROLLERS";
        plat_poll_pads(pads);
        for(int i = 0; i < HVR_PADS; i++) {
            float* o = pad_buf + i * HVR_PAD_STRIDE;
            o[0] = (float)pads[i].connected;
            memcpy(o + 1, pads[i].buttons, sizeof pads[i].buttons);
            memcpy(o + 19, pads[i].axes, sizeof pads[i].axes);
        }
        /* the first frame names each step on the loading screen, so a hang shows where it is */
        if(frame_no == 0) plat_splash(0.96f, "FIRST FRAME", 0);
        double fs = plat_time_ms(), fr = plat_real_ms();
        JSValue arg = JS_NewFloat64(ctx, fs - start);
        hvr_stage = "RUNNING GAME SCRIPT";
        JSValue r = JS_Call(ctx, frame_fn, JS_UNDEFINED, 1, &arg);
        if(JS_IsException(r)) dump_exception(ctx);
        JS_FreeValue(ctx, r);
        /* promise jobs */
        JSContext* jc;
        hvr_stage = "RUNNING SCRIPT JOBS";
        while(JS_ExecutePendingJob(rt, &jc) > 0) { }
        frame_ms_acc[0] = plat_real_ms() - fr;
        hvr_game_ms = frame_ms_acc[0];
        hvr_stage = "SOUND FRAME";
        plat_audio_frame();
        if(frame_no == 0) plat_splash(0.98f, main_ctx ? "FIRST PICTURE" : "NO SCREEN", 0);
        if(main_ctx) {
            int w, h, stride;
            uint32_t* px = hvr_ctx_pixels(main_ctx, &w, &h, &stride);
            hvr_stage = "SHOWING PICTURE";
            plat_present(px, w, h, stride);
        }
        hvr_beat++;
        frame_no++;
        {   /* every 10 s: average game time per frame and real frame rate, to the log */
            static double sum_js, t_last; static int n;
            sum_js += frame_ms_acc[0]; n++;
            double now = plat_real_ms();
            if(t_last == 0) t_last = now;
            if(n >= 600) {
                char b[160];
                {
                  snprintf(b, sizeof b, "perf: frame %d, %.0f s, game %.1f ms/frame, %.1f fps, audio nodes %d", frame_no, plat_real_ms() / 1000.0, sum_js / n, n * 1000.0 / (now - t_last), hvr_audio_node_count()); }
                if(!cfg->quiet) plat_log(b);
                sum_js = 0; n = 0; t_last = now;
            }
        }
        if(cfg->max_frames && frame_no >= cfg->max_frames) break;
    }
    {
        const char* fl = "try{__flushStorage()}catch(e){}";
        eval_file(ctx, "flush", fl, strlen(fl));
    }
    JS_FreeValue(ctx, frame_fn);
    JS_FreeValue(ctx, global);
    JS_FreeValue(ctx, main_ctx_val);
    /* the process is about to exit; skip freeing the runtime (faster, and avoids teardown order issues) */
    return 0;
}
