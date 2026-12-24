// Canvas 2D for Hollowveil on QuickJS + plutovg.
// Implements the subset of CanvasRenderingContext2D the game uses.
#include "pixels.h"
#include "workers.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "quickjs.h"
#include "plutovg.h"
#include "hvr.h"

extern int plutovg_hvr_smooth;
void plutovg_hvr_composite_solid(int op, uint32_t* dest, int length, uint32_t color, uint32_t const_alpha);
void plutovg_hvr_composite(int op, uint32_t* dest, int length, const uint32_t* src, uint32_t const_alpha);

JSClassID hvr_ctx_class, hvr_grad_class;

/* ---------------- colours ---------------- */
typedef struct { float r, g, b, a; } RGBA;

static int hexv(int c) {
    if(c >= '0' && c <= '9') return c - '0';
    if(c >= 'a' && c <= 'f') return c - 'a' + 10;
    if(c >= 'A' && c <= 'F') return c - 'A' + 10;
    return 0;
}

static float hue2rgb(float p, float q, float t) {
    if(t < 0) t += 1; if(t > 1) t -= 1;
    if(t < 1.f / 6) return p + (q - p) * 6 * t;
    if(t < 1.f / 2) return q;
    if(t < 2.f / 3) return p + (q - p) * (2.f / 3 - t) * 6;
    return p;
}

static int parse_nums(const char* s, float* v, int max, int* pct) {
    int n = 0;
    while(*s && *s != '(') s++;
    if(*s) s++;
    while(*s && n < max) {
        while(*s == ' ' || *s == ',' || *s == '/') s++;
        if(!*s || *s == ')') break;
        char* e;
        v[n] = strtof(s, &e);
        if(e == s) break;
        s = e;
        if(*s == '%') { if(pct) pct[n] = 1; s++; } else if(pct) pct[n] = 0;
        while(*s && *s != ',' && *s != ' ' && *s != ')' && *s != '/') s++; /* skip units like deg */
        n++;
    }
    return n;
}

static int parse_color_raw(const char* s, RGBA* c) {
    while(*s == ' ') s++;
    if(s[0] == '#') {
        size_t n = strlen(s + 1);
        const char* h = s + 1;
        if(n == 3 || n == 4) {
            c->r = hexv(h[0]) * 17 / 255.f; c->g = hexv(h[1]) * 17 / 255.f; c->b = hexv(h[2]) * 17 / 255.f;
            c->a = n == 4 ? hexv(h[3]) * 17 / 255.f : 1.f;
            return 1;
        }
        if(n == 6 || n == 8) {
            c->r = (hexv(h[0]) * 16 + hexv(h[1])) / 255.f; c->g = (hexv(h[2]) * 16 + hexv(h[3])) / 255.f;
            c->b = (hexv(h[4]) * 16 + hexv(h[5])) / 255.f;
            c->a = n == 8 ? (hexv(h[6]) * 16 + hexv(h[7])) / 255.f : 1.f;
            return 1;
        }
        return 0;
    }
    if(!strncmp(s, "rgb", 3)) {
        float v[4] = {0, 0, 0, 1}; int p[4] = {0};
        int n = parse_nums(s, v, 4, p);
        if(n < 3) return 0;
        for(int i = 0; i < 3; i++) v[i] = p[i] ? v[i] / 100.f : v[i] / 255.f;
        if(n == 4 && p[3]) v[3] /= 100.f;
        c->r = v[0]; c->g = v[1]; c->b = v[2]; c->a = n == 4 ? v[3] : 1.f;
        return 1;
    }
    if(!strncmp(s, "hsl", 3)) {
        float v[4] = {0, 0, 0, 1}; int p[4] = {0};
        int n = parse_nums(s, v, 4, p);
        if(n < 3) return 0;
        float h = fmodf(v[0], 360.f) / 360.f; if(h < 0) h += 1;
        float sat = v[1] / 100.f, l = v[2] / 100.f;
        if(n == 4 && p[3]) v[3] /= 100.f;
        if(sat <= 0) { c->r = c->g = c->b = l; }
        else {
            float q = l < .5f ? l * (1 + sat) : l + sat - l * sat, pp = 2 * l - q;
            c->r = hue2rgb(pp, q, h + 1.f / 3); c->g = hue2rgb(pp, q, h); c->b = hue2rgb(pp, q, h - 1.f / 3);
        }
        c->a = n == 4 ? v[3] : 1.f;
        return 1;
    }
    static const struct { const char* n; uint32_t v; } named[] = {
        {"black", 0x000000}, {"white", 0xffffff}, {"red", 0xff0000}, {"green", 0x008000}, {"blue", 0x0000ff},
        {"yellow", 0xffff00}, {"gray", 0x808080}, {"grey", 0x808080}, {"orange", 0xffa500}, {"purple", 0x800080},
        {"cyan", 0x00ffff}, {"magenta", 0xff00ff}, {"gold", 0xffd700}, {"silver", 0xc0c0c0}, {"crimson", 0xdc143c},
    };
    if(!strcmp(s, "transparent")) { c->r = c->g = c->b = c->a = 0; return 1; }
    for(size_t i = 0; i < sizeof(named) / sizeof(named[0]); i++)
        if(!strcmp(s, named[i].n)) {
            c->r = ((named[i].v >> 16) & 255) / 255.f; c->g = ((named[i].v >> 8) & 255) / 255.f; c->b = (named[i].v & 255) / 255.f; c->a = 1;
            return 1;
        }
    return 0;
}

/* small direct-mapped cache: the game sets the same colour strings every frame */
#define CCACHE 1024
static struct { char s[40]; RGBA c; int ok; } ccache[CCACHE];
static int parse_color(const char* s, RGBA* c) {
    size_t n = strlen(s);
    if(n >= 40) return parse_color_raw(s, c);
    uint32_t h = 2166136261u;
    for(size_t i = 0; i < n; i++) h = (h ^ (uint8_t)s[i]) * 16777619u;
    h &= CCACHE - 1;
    if(!strcmp(ccache[h].s, s)) { *c = ccache[h].c; return ccache[h].ok; }
    int ok = parse_color_raw(s, c);
    memcpy(ccache[h].s, s, n + 1);
    ccache[h].c = *c; ccache[h].ok = ok;
    return ok;
}

/* ---------------- gradients ---------------- */
typedef struct {
    int radial;
    float v[6];
    int n, cap;
    plutovg_gradient_stop_t* stops;
} Grad;

static void grad_finalizer(JSRuntime* rt, JSValue val) {
    Grad* g = JS_GetOpaque(val, hvr_grad_class);
    if(g) { free(g->stops); free(g); }
}

static JSValue grad_add_stop(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    Grad* g = JS_GetOpaque2(ctx, this_val, hvr_grad_class);
    if(!g) return JS_EXCEPTION;
    double off = 0; JS_ToFloat64(ctx, &off, argv[0]);
    const char* s = JS_ToCString(ctx, argv[1]);
    RGBA c = {0, 0, 0, 0};
    if(s) { parse_color(s, &c); JS_FreeCString(ctx, s); }
    if(g->n == g->cap) { g->cap = g->cap ? g->cap * 2 : 4; g->stops = realloc(g->stops, sizeof(*g->stops) * g->cap); }
    /* keep stops sorted by offset (stable) */
    int i = g->n;
    while(i > 0 && g->stops[i - 1].offset > off) { g->stops[i] = g->stops[i - 1]; i--; }
    g->stops[i].offset = (float)(off < 0 ? 0 : off > 1 ? 1 : off);
    g->stops[i].color.r = c.r; g->stops[i].color.g = c.g; g->stops[i].color.b = c.b; g->stops[i].color.a = c.a;
    g->n++;
    return JS_UNDEFINED;
}

/* ---------------- fonts ---------------- */
enum { F_PIX, F_SERIF, F_SERIF_I, F_FALLBACK, F_COUNT };
static plutovg_font_face_t* faces[F_COUNT];

int hvr_canvas_load_fonts(const char* dir) {
    static const char* names[F_COUNT] = {"pixel.ttf", "serif600.ttf", "serif600i.ttf", "fallback.ttf"};
    char p[512];
    for(int i = 0; i < F_COUNT; i++) {
        snprintf(p, sizeof p, "%s/%s", dir, names[i]);
        faces[i] = plutovg_font_face_load_from_file(p, 0);
        if(!faces[i]) { fprintf(stderr, "hvr: font missing: %s\n", p); return 0; }
    }
    return 1;
}

/* ---------------- context ---------------- */
enum { P_COLOR, P_GRAD };
typedef struct {
    int type;
    RGBA c;
    JSValue val;   /* the JS value the game assigned (string or CanvasGradient) */
} Paint;

typedef struct {
    plutovg_matrix_t m;
    Paint fill, stroke;
    float line_width, alpha, shadow_blur;
    RGBA shadow_color;
    int cap, join, op, align, smooth, clipped;
    int cl, ct, cr, cb; /* rectangular clip, device pixels: cheap, unlike a shaped clip ('clipped') */
    int font; float font_size;
    JSValue font_val, op_val;
} State;

#define MAXSTACK 64
typedef struct HvrCtx {
    plutovg_surface_t* surf;
    plutovg_canvas_t* pc;
    plutovg_path_t* path;
    int w, h;
    float cx, cy, sx, sy; int has_cur; /* current point & subpath start, device space */
    State st[MAXSTACK]; int sp;
    float rx0, ry0, rx1, ry1; int rect_elems; /* set while the path is a single rectangle */
    JSValue canvas_el; /* weak back-reference, not owned */
} HvrCtx;

static JSValue str_source_over, str_font_default, str_black;

static void state_defaults(JSContext* ctx, State* s) {
    memset(s, 0, sizeof *s);
    plutovg_matrix_init_identity(&s->m);
    s->fill.type = s->stroke.type = P_COLOR;
    s->fill.c = s->stroke.c = (RGBA){0, 0, 0, 1};
    s->fill.val = JS_DupValue(ctx, str_black); s->stroke.val = JS_DupValue(ctx, str_black);
    s->line_width = 1; s->alpha = 1; s->smooth = 1; s->cr = s->cb = 1 << 20;
    s->op = PLUTOVG_OPERATOR_SRC_OVER; s->font = F_PIX; s->font_size = 10;
    s->font_val = JS_DupValue(ctx, str_font_default); s->op_val = JS_DupValue(ctx, str_source_over);
}

static void state_free(JSRuntime* rt, State* s) {
    JS_FreeValueRT(rt, s->fill.val); JS_FreeValueRT(rt, s->stroke.val);
    JS_FreeValueRT(rt, s->font_val); JS_FreeValueRT(rt, s->op_val);
}

static void state_copy(JSContext* ctx, State* d, const State* s) {
    *d = *s;
    JS_DupValue(ctx, d->fill.val); JS_DupValue(ctx, d->stroke.val);
    JS_DupValue(ctx, d->font_val); JS_DupValue(ctx, d->op_val);
}

static void ctx_alloc_surface(HvrCtx* c, int w, int h) {
    if(w < 1) w = 1; if(h < 1) h = 1;
    if(c->pc) plutovg_canvas_destroy(c->pc);
    if(c->surf) plutovg_surface_destroy(c->surf);
    c->surf = plutovg_surface_create(w, h);
    c->pc = plutovg_canvas_create(c->surf);
    c->w = w; c->h = h;
}

static void ctx_finalizer(JSRuntime* rt, JSValue val) {
    HvrCtx* c = JS_GetOpaque(val, hvr_ctx_class);
    if(!c) return;
    for(int i = 0; i <= c->sp; i++) state_free(rt, &c->st[i]);
    plutovg_path_destroy(c->path);
    plutovg_canvas_destroy(c->pc);
    plutovg_surface_destroy(c->surf);
    free(c);
}

HvrCtx* hvr_ctx_get(JSContext* ctx, JSValueConst v) {
    HvrCtx* c = JS_GetOpaque(v, hvr_ctx_class);
    if(c) return c;
    if(JS_IsObject(v)) {
        JSValue x = JS_GetPropertyStr(ctx, v, "_ctx");
        c = JS_GetOpaque(x, hvr_ctx_class);
        JS_FreeValue(ctx, x);
    }
    return c;
}

uint32_t* hvr_ctx_pixels(HvrCtx* c, int* w, int* h, int* stride) {
    *w = c->w; *h = c->h; *stride = plutovg_surface_get_stride(c->surf);
    return (uint32_t*)plutovg_surface_get_data(c->surf);
}

int hvr_ctx_write_png(HvrCtx* c, const char* path) { return plutovg_surface_write_to_png(c->surf, path); }

#define S(c) (&(c)->st[(c)->sp])
#define CTX(ctx, v) HvrCtx* c = JS_GetOpaque2(ctx, v, hvr_ctx_class); if(!c) return JS_EXCEPTION
static inline float F(JSContext* ctx, JSValueConst v) { double d = 0; JS_ToFloat64(ctx, &d, v); return (float)d; }
static inline int finite4(float a, float b, float c, float d) { return isfinite(a) && isfinite(b) && isfinite(c) && isfinite(d); }

/* native constructor used by the shim: N.newContext(w,h) */
static JSValue js_new_context(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    int w = 300, h = 150;
    if(argc > 0) JS_ToInt32(ctx, &w, argv[0]);
    if(argc > 1) JS_ToInt32(ctx, &h, argv[1]);
    HvrCtx* c = calloc(1, sizeof *c);
    ctx_alloc_surface(c, w, h);
    c->path = plutovg_path_create();
    state_defaults(ctx, &c->st[0]);
    JSValue obj = JS_NewObjectClass(ctx, hvr_ctx_class);
    JS_SetOpaque(obj, c);
    return obj;
}

/* resetting canvas.width/height: new surface + default state (as in browsers) */
static JSValue js_resize(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, argv[0]);
    int w, h; JS_ToInt32(ctx, &w, argv[1]); JS_ToInt32(ctx, &h, argv[2]);
    ctx_alloc_surface(c, w, h);
    for(int i = 0; i <= c->sp; i++) state_free(JS_GetRuntime(ctx), &c->st[i]);
    c->sp = 0; state_defaults(ctx, &c->st[0]);
    plutovg_path_reset(c->path); c->has_cur = 0;
    return JS_UNDEFINED;
}

/* ---------------- transforms ---------------- */
static void premul(plutovg_matrix_t* m, const plutovg_matrix_t* t) { plutovg_matrix_multiply(m, t, m); }

static JSValue m_set_transform(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    if(argc < 6) { plutovg_matrix_init_identity(&S(c)->m); return JS_UNDEFINED; }
    float a = F(ctx, argv[0]), b = F(ctx, argv[1]), cc = F(ctx, argv[2]), d = F(ctx, argv[3]), e = F(ctx, argv[4]), f = F(ctx, argv[5]);
    if(!finite4(a, b, cc, d) || !isfinite(e) || !isfinite(f)) return JS_UNDEFINED;
    plutovg_matrix_init(&S(c)->m, a, b, cc, d, e, f);
    return JS_UNDEFINED;
}
static JSValue m_reset_transform(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val); plutovg_matrix_init_identity(&S(c)->m); return JS_UNDEFINED;
}
static JSValue m_transform(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    plutovg_matrix_t t;
    plutovg_matrix_init(&t, F(ctx, argv[0]), F(ctx, argv[1]), F(ctx, argv[2]), F(ctx, argv[3]), F(ctx, argv[4]), F(ctx, argv[5]));
    premul(&S(c)->m, &t);
    return JS_UNDEFINED;
}
static JSValue m_translate(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]);
    if(!isfinite(x) || !isfinite(y)) return JS_UNDEFINED;
    plutovg_matrix_t* m = &S(c)->m;
    m->e += m->a * x + m->c * y; m->f += m->b * x + m->d * y;
    return JS_UNDEFINED;
}
static JSValue m_scale(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = argc > 1 ? F(ctx, argv[1]) : x;
    if(!isfinite(x) || !isfinite(y)) return JS_UNDEFINED;
    plutovg_matrix_t* m = &S(c)->m;
    m->a *= x; m->b *= x; m->c *= y; m->d *= y;
    return JS_UNDEFINED;
}
static JSValue m_rotate(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float r = F(ctx, argv[0]);
    if(!isfinite(r)) return JS_UNDEFINED;
    plutovg_matrix_t t; plutovg_matrix_init_rotate(&t, r);
    premul(&S(c)->m, &t);
    return JS_UNDEFINED;
}
static JSValue m_get_transform(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    plutovg_matrix_t* m = &S(c)->m;
    JSValue o = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, o, "a", JS_NewFloat64(ctx, m->a)); JS_SetPropertyStr(ctx, o, "b", JS_NewFloat64(ctx, m->b));
    JS_SetPropertyStr(ctx, o, "c", JS_NewFloat64(ctx, m->c)); JS_SetPropertyStr(ctx, o, "d", JS_NewFloat64(ctx, m->d));
    JS_SetPropertyStr(ctx, o, "e", JS_NewFloat64(ctx, m->e)); JS_SetPropertyStr(ctx, o, "f", JS_NewFloat64(ctx, m->f));
    return o;
}

/* ---------------- save / restore ---------------- */
static JSValue m_save(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    if(c->sp + 1 >= MAXSTACK) return JS_UNDEFINED;
    state_copy(ctx, &c->st[c->sp + 1], &c->st[c->sp]);
    c->sp++;
    plutovg_canvas_save(c->pc);
    return JS_UNDEFINED;
}
static JSValue m_restore(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    if(c->sp == 0) return JS_UNDEFINED;
    state_free(JS_GetRuntime(ctx), &c->st[c->sp]);
    c->sp--;
    plutovg_canvas_restore(c->pc);
    return JS_UNDEFINED;
}

/* ---------------- paths (stored in device space) ---------------- */
static inline void dev(HvrCtx* c, float x, float y, float* ox, float* oy) {
    plutovg_matrix_t* m = &S(c)->m;
    *ox = m->a * x + m->c * y + m->e;
    *oy = m->b * x + m->d * y + m->f;
}
static void p_move(HvrCtx* c, float x, float y) { plutovg_path_move_to(c->path, x, y); c->cx = c->sx = x; c->cy = c->sy = y; c->has_cur = 1; }
static void p_line(HvrCtx* c, float x, float y) {
    if(!c->has_cur) { p_move(c, x, y); return; }
    plutovg_path_line_to(c->path, x, y); c->cx = x; c->cy = y;
}

static JSValue m_begin_path(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val); plutovg_path_reset(c->path); c->has_cur = 0; return JS_UNDEFINED;
}
static JSValue m_close_path(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    if(c->has_cur) { plutovg_path_close(c->path); c->cx = c->sx; c->cy = c->sy; }
    return JS_UNDEFINED;
}
static JSValue m_move_to(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), dx, dy;
    if(!isfinite(x) || !isfinite(y)) return JS_UNDEFINED;
    dev(c, x, y, &dx, &dy); p_move(c, dx, dy);
    return JS_UNDEFINED;
}
static JSValue m_line_to(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), dx, dy;
    if(!isfinite(x) || !isfinite(y)) return JS_UNDEFINED;
    dev(c, x, y, &dx, &dy); p_line(c, dx, dy);
    return JS_UNDEFINED;
}
static JSValue m_quad_to(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x1, y1, x2, y2;
    float a = F(ctx, argv[0]), b = F(ctx, argv[1]), d = F(ctx, argv[2]), e = F(ctx, argv[3]);
    if(!finite4(a, b, d, e)) return JS_UNDEFINED;
    dev(c, a, b, &x1, &y1); dev(c, d, e, &x2, &y2);
    if(!c->has_cur) p_move(c, x1, y1);
    plutovg_path_quad_to(c->path, x1, y1, x2, y2); c->cx = x2; c->cy = y2;
    return JS_UNDEFINED;
}
static JSValue m_bezier_to(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float v[6], d[6];
    for(int i = 0; i < 6; i++) { v[i] = F(ctx, argv[i]); if(!isfinite(v[i])) return JS_UNDEFINED; }
    for(int i = 0; i < 3; i++) dev(c, v[i * 2], v[i * 2 + 1], &d[i * 2], &d[i * 2 + 1]);
    if(!c->has_cur) p_move(c, d[0], d[1]);
    plutovg_path_cubic_to(c->path, d[0], d[1], d[2], d[3], d[4], d[5]); c->cx = d[4]; c->cy = d[5];
    return JS_UNDEFINED;
}

/* elliptical arc in user space -> cubic beziers in device space */
static void add_ellipse_arc(HvrCtx* c, float cx, float cy, float rx, float ry, float rot, float a0, float a1, int ccw) {
    const float TAU = 6.28318530718f;
    float sweep;
    if(!ccw && a1 - a0 >= TAU) sweep = TAU;
    else if(ccw && a0 - a1 >= TAU) sweep = -TAU;
    else {
        sweep = fmodf(a1 - a0, TAU);
        if(!ccw) { if(sweep < 0) sweep += TAU; }
        else { if(sweep > 0) sweep -= TAU; }
    }
    float cr = cosf(rot), sr = sinf(rot);
    #define EPT(t, ox, oy) do { float ex = rx * cosf(t), ey = ry * sinf(t); \
        dev(c, cx + ex * cr - ey * sr, cy + ex * sr + ey * cr, ox, oy); } while(0)
    #define EDT(t, ox, oy) do { float ex = -rx * sinf(t), ey = ry * cosf(t); \
        *(ox) = ex * cr - ey * sr; *(oy) = ex * sr + ey * cr; } while(0)
    float px, py;
    EPT(a0, &px, &py);
    p_line(c, px, py);
    if(sweep == 0) return;
    int segs = (int)ceilf(fabsf(sweep) / (TAU / 4) - 1e-4f);
    if(segs < 1) segs = 1;
    float step = sweep / segs, k = 4.f / 3.f * tanf(step / 4);
    plutovg_matrix_t* m = &S(c)->m;
    float t = a0;
    for(int i = 0; i < segs; i++) {
        float t2 = t + step, x1, y1, x2, y2, x3, y3, dx, dy, ux, uy;
        EDT(t, &dx, &dy);
        { float sx_, sy_; float ex = rx * cosf(t), ey = ry * sinf(t);
          sx_ = cx + ex * cr - ey * sr + k * dx; sy_ = cy + ex * sr + ey * cr + k * dy; dev(c, sx_, sy_, &x1, &y1); }
        EDT(t2, &ux, &uy);
        { float ex = rx * cosf(t2), ey = ry * sinf(t2);
          float ex2 = cx + ex * cr - ey * sr, ey2 = cy + ex * sr + ey * cr;
          dev(c, ex2 - k * ux, ey2 - k * uy, &x2, &y2); dev(c, ex2, ey2, &x3, &y3); }
        plutovg_path_cubic_to(c->path, x1, y1, x2, y2, x3, y3);
        c->cx = x3; c->cy = y3;
        t = t2;
    }
    (void)m;
    #undef EPT
    #undef EDT
}

static JSValue m_arc(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), r = F(ctx, argv[2]), a0 = F(ctx, argv[3]), a1 = F(ctx, argv[4]);
    int ccw = argc > 5 ? JS_ToBool(ctx, argv[5]) : 0;
    if(!finite4(x, y, r, a0) || !isfinite(a1) || r < 0) return JS_UNDEFINED;
    add_ellipse_arc(c, x, y, r, r, 0, a0, a1, ccw);
    return JS_UNDEFINED;
}
static JSValue m_ellipse(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), rx = F(ctx, argv[2]), ry = F(ctx, argv[3]);
    float rot = F(ctx, argv[4]), a0 = F(ctx, argv[5]), a1 = F(ctx, argv[6]);
    int ccw = argc > 7 ? JS_ToBool(ctx, argv[7]) : 0;
    if(!finite4(x, y, rx, ry) || !finite4(rot, a0, a1, 0) || rx < 0 || ry < 0) return JS_UNDEFINED;
    add_ellipse_arc(c, x, y, rx, ry, rot, a0, a1, ccw);
    return JS_UNDEFINED;
}
static void add_rect(HvrCtx* c, float x, float y, float w, float h) {
    float px, py;
    dev(c, x, y, &px, &py); p_move(c, px, py);
    dev(c, x + w, y, &px, &py); plutovg_path_line_to(c->path, px, py);
    dev(c, x + w, y + h, &px, &py); plutovg_path_line_to(c->path, px, py);
    dev(c, x, y + h, &px, &py); plutovg_path_line_to(c->path, px, py);
    plutovg_path_close(c->path);
    c->cx = c->sx; c->cy = c->sy;
}
static JSValue m_rect(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), w = F(ctx, argv[2]), h = F(ctx, argv[3]);
    if(!finite4(x, y, w, h)) return JS_UNDEFINED;
    const plutovg_path_element_t* el; int empty = plutovg_path_get_elements(c->path, &el) == 0;
    add_rect(c, x, y, w, h);
    c->rect_elems = 0;
    const plutovg_matrix_t* m = &S(c)->m;
    if(empty && m->b == 0 && m->c == 0) {
        float x1, y1; dev(c, x, y, &c->rx0, &c->ry0); dev(c, x + w, y + h, &x1, &y1);
        c->rx1 = fmaxf(c->rx0, x1); c->rx0 = fminf(c->rx0, x1); c->ry1 = fmaxf(c->ry0, y1); c->ry0 = fminf(c->ry0, y1);
        c->rect_elems = plutovg_path_get_elements(c->path, &el);
    }
    return JS_UNDEFINED;
}

/* ---------------- painting ---------------- */
static void set_paint(HvrCtx* c, Paint* p, int text_mode) {
    State* s = S(c);
    plutovg_canvas_set_opacity(c->pc, s->alpha);
    plutovg_canvas_set_operator(c->pc, s->op);
    if(p->type == P_COLOR) {
        plutovg_canvas_set_rgba(c->pc, p->c.r, p->c.g, p->c.b, p->c.a);
        return;
    }
    Grad* g = JS_GetOpaque(p->val, hvr_grad_class);
    if(!g || g->n == 0) { plutovg_canvas_set_rgba(c->pc, 0, 0, 0, 0); return; }
    plutovg_matrix_t id; plutovg_matrix_init_identity(&id);
    const plutovg_matrix_t* gm = text_mode ? &id : &s->m;
    if(g->radial)
        plutovg_canvas_set_radial_gradient(c->pc, g->v[3], g->v[4], g->v[5], g->v[0], g->v[1], g->v[2],
                                           PLUTOVG_SPREAD_METHOD_PAD, g->stops, g->n, gm);
    else
        plutovg_canvas_set_linear_gradient(c->pc, g->v[0], g->v[1], g->v[2], g->v[3],
                                           PLUTOVG_SPREAD_METHOD_PAD, g->stops, g->n, gm);
}

static inline int paint_visible(HvrCtx* c, Paint* p) {
    State* s = S(c);
    if(s->alpha <= 0) return 0;
    if(p->type == P_COLOR && p->c.a <= 0 && s->op == PLUTOVG_OPERATOR_SRC_OVER) return 0;
    return 1;
}

/* Fast path: solid colour, axis-aligned, pixel-aligned rectangle, no clip. */
/* limit a pixel box to the canvas and the rectangular clip */
static inline void clip_box(HvrCtx* c, int* x0, int* y0, int* x1, int* y1) {
    State* s = S(c); int l = s->cl > 0 ? s->cl : 0, t = s->ct > 0 ? s->ct : 0, r = s->cr < c->w ? s->cr : c->w, b = s->cb < c->h ? s->cb : c->h;
    if(*x0 < l) *x0 = l; if(*y0 < t) *y0 = t; if(*x1 > r) *x1 = r; if(*y1 > b) *y1 = b;
}
typedef struct { uint32_t* px; int stride, x0, n, op; uint32_t col; } FillJob;
static void fill_rows(void* arg, int ya, int yb) {
    FillJob* j = arg;
    for(int y = ya; y < yb; y++) {
        uint32_t* d = j->px + (size_t)y * j->stride + j->x0;
        if(j->op == PLUTOVG_OPERATOR_SRC_OVER) span_solid_over(d, j->col, j->n);
        else if(j->op == PLUTOVG_OPERATOR_PLUS) span_solid_plus(d, j->col, j->n);
        else if(j->op == PLUTOVG_OPERATOR_CLEAR) memset(d, 0, (size_t)j->n * 4);
        else plutovg_hvr_composite_solid(j->op, d, j->n, j->col, 255);
    }
}
/* rows worth sharing between cores: about 40k pixels */
static inline int par_min(int n) { return 40000 / (n > 0 ? n : 1) + 1; }

static uint32_t fill_color(State* s) {
    RGBA k = s->fill.c; float a = k.a * s->alpha; if(a > 1) a = 1;
    uint32_t A = (uint32_t)(a * 255.f + .5f);
    return (A << 24) | ((uint32_t)(k.r * A + .5f) << 16) | ((uint32_t)(k.g * A + .5f) << 8) | (uint32_t)(k.b * A + .5f);
}
/* rectangle with fractional edges (particles, bars): exact edge coverage, no path rasterizer */
static int rect_aa(HvrCtx* c, float x0, float y0, float x1, float y1, int op) {
    State* s = S(c);
    if(op != PLUTOVG_OPERATOR_SRC_OVER && op != PLUTOVG_OPERATOR_PLUS) return 0;
    { int l = 0, t = 0, r = 1 << 20, b = 1 << 20; clip_box(c, &l, &t, &r, &b); if(x0 < l) x0 = l; if(y0 < t) y0 = t; if(x1 > r) x1 = r; if(y1 > b) y1 = b; }
    if(x1 <= x0 || y1 <= y0) return 1;
    uint32_t col = fill_color(s), *px = (uint32_t*)plutovg_surface_get_data(c->surf);
    int stride = plutovg_surface_get_stride(c->surf) / 4;
    int ix0 = (int)floorf(x0), ix1 = (int)ceilf(x1), iy0 = (int)floorf(y0), iy1 = (int)ceilf(y1);
    for(int y = iy0; y < iy1; y++) {
        float cy = fminf(y1, y + 1.f) - fmaxf(y0, (float)y); uint32_t* d = px + (size_t)y * stride;
        int a = ix0, b = ix1;
        for(int side = 0; side < 2; side++) { /* the partly covered end columns */
            int x = side ? b - 1 : a; if(a >= b) break;
            float cx = fminf(x1, x + 1.f) - fmaxf(x0, (float)x);
            if(cx > .998f) continue;
            uint32_t p = px1_mul(col, (uint32_t)(cx * cy * 255.f + .5f));
            d[x] = op == PLUTOVG_OPERATOR_PLUS ? px1_add(p, d[x]) : px1_add(p, px1_mul(d[x], 255 - (p >> 24)));
            if(side) b--; else a++;
        }
        if(a < b) { uint32_t p = cy > .998f ? col : px1_mul(col, (uint32_t)(cy * 255.f + .5f));
            if(op == PLUTOVG_OPERATOR_PLUS) span_solid_plus(d + a, p, b - a); else span_solid_over(d + a, p, b - a); }
    }
    return 1;
}
static int fast_rect(HvrCtx* c, float x, float y, float w, float h, int op_override) {
    State* s = S(c);
    plutovg_matrix_t* m = &s->m;
    if(s->clipped || m->b != 0 || m->c != 0) return 0;
    int op = op_override >= 0 ? op_override : s->op;
    if(op_override < 0 && s->fill.type != P_COLOR) return 0;
    float x0 = m->a * x + m->e, y0 = m->d * y + m->f, x1 = m->a * (x + w) + m->e, y1 = m->d * (y + h) + m->f;
    if(x1 < x0) { float t = x0; x0 = x1; x1 = t; }
    if(y1 < y0) { float t = y0; y0 = y1; y1 = t; }
    if(fabsf(x0 - roundf(x0)) > 1e-3f || fabsf(x1 - roundf(x1)) > 1e-3f || fabsf(y0 - roundf(y0)) > 1e-3f || fabsf(y1 - roundf(y1)) > 1e-3f)
        return rect_aa(c, x0, y0, x1, y1, op);
    int ix0 = (int)roundf(x0), ix1 = (int)roundf(x1), iy0 = (int)roundf(y0), iy1 = (int)roundf(y1);
    clip_box(c, &ix0, &iy0, &ix1, &iy1);
    if(ix1 <= ix0 || iy1 <= iy0) return 1;
    uint32_t* px = (uint32_t*)plutovg_surface_get_data(c->surf);
    int stride = plutovg_surface_get_stride(c->surf) / 4;
    FillJob j = { px, stride, ix0, ix1 - ix0, op, op == PLUTOVG_OPERATOR_CLEAR ? 0 : fill_color(s) };
    hvr_parallel_rows(iy0, iy1, par_min(j.n), fill_rows, &j);
    return 1;
}

static JSValue m_fill_rect(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), w = F(ctx, argv[2]), h = F(ctx, argv[3]);
    if(!finite4(x, y, w, h) || w == 0 || h == 0) return JS_UNDEFINED;
    if(!paint_visible(c, &S(c)->fill)) return JS_UNDEFINED;
    if(fast_rect(c, x, y, w, h, -1)) return JS_UNDEFINED;
    plutovg_path_t* saved = c->path; float scx = c->cx, scy = c->cy, ssx = c->sx, ssy = c->sy; int sh = c->has_cur;
    static plutovg_path_t* tmp; if(!tmp) tmp = plutovg_path_create();
    plutovg_path_reset(tmp); c->path = tmp; c->has_cur = 0;
    add_rect(c, x, y, w, h);
    set_paint(c, &S(c)->fill, 0);
    plutovg_canvas_fill_path(c->pc, tmp);
    c->path = saved; c->cx = scx; c->cy = scy; c->sx = ssx; c->sy = ssy; c->has_cur = sh;
    return JS_UNDEFINED;
}

static JSValue m_clear_rect(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), w = F(ctx, argv[2]), h = F(ctx, argv[3]);
    if(!finite4(x, y, w, h) || w == 0 || h == 0) return JS_UNDEFINED;
    if(fast_rect(c, x, y, w, h, PLUTOVG_OPERATOR_CLEAR)) return JS_UNDEFINED;
    plutovg_path_t* saved = c->path; float scx = c->cx, scy = c->cy, ssx = c->sx, ssy = c->sy; int sh = c->has_cur;
    static plutovg_path_t* tmp; if(!tmp) tmp = plutovg_path_create();
    plutovg_path_reset(tmp); c->path = tmp; c->has_cur = 0;
    add_rect(c, x, y, w, h);
    plutovg_canvas_set_opacity(c->pc, 1);
    plutovg_canvas_set_operator(c->pc, PLUTOVG_OPERATOR_CLEAR);
    plutovg_canvas_set_rgba(c->pc, 0, 0, 0, 1);
    plutovg_canvas_fill_path(c->pc, tmp);
    c->path = saved; c->cx = scx; c->cy = scy; c->sx = ssx; c->sy = ssy; c->has_cur = sh;
    return JS_UNDEFINED;
}

static float stroke_scale(HvrCtx* c) {
    plutovg_matrix_t* m = &S(c)->m;
    return sqrtf(fabsf(m->a * m->d - m->b * m->c));
}
static void set_stroke_params(HvrCtx* c) {
    State* s = S(c);
    plutovg_canvas_set_line_width(c->pc, s->line_width * stroke_scale(c));
    plutovg_canvas_set_line_cap(c->pc, s->cap);
    plutovg_canvas_set_line_join(c->pc, s->join);
}

static JSValue m_stroke_rect(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    float x = F(ctx, argv[0]), y = F(ctx, argv[1]), w = F(ctx, argv[2]), h = F(ctx, argv[3]);
    if(!finite4(x, y, w, h)) return JS_UNDEFINED;
    if(!paint_visible(c, &S(c)->stroke)) return JS_UNDEFINED;
    plutovg_path_t* saved = c->path; float scx = c->cx, scy = c->cy, ssx = c->sx, ssy = c->sy; int sh = c->has_cur;
    static plutovg_path_t* tmp; if(!tmp) tmp = plutovg_path_create();
    plutovg_path_reset(tmp); c->path = tmp; c->has_cur = 0;
    add_rect(c, x, y, w, h);
    set_paint(c, &S(c)->stroke, 0);
    set_stroke_params(c);
    plutovg_canvas_stroke_path(c->pc, tmp);
    c->path = saved; c->cx = scx; c->cy = scy; c->sx = ssx; c->sy = ssy; c->has_cur = sh;
    return JS_UNDEFINED;
}

static JSValue m_fill(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    if(!paint_visible(c, &S(c)->fill)) return JS_UNDEFINED;
    int evenodd = 0;
    if(argc > 0 && JS_IsString(argv[0])) { const char* r = JS_ToCString(ctx, argv[0]); evenodd = r && !strcmp(r, "evenodd"); JS_FreeCString(ctx, r); }
    set_paint(c, &S(c)->fill, 0);
    plutovg_canvas_set_fill_rule(c->pc, evenodd ? PLUTOVG_FILL_RULE_EVEN_ODD : PLUTOVG_FILL_RULE_NON_ZERO);
    plutovg_canvas_fill_path(c->pc, c->path);
    return JS_UNDEFINED;
}
static JSValue m_stroke(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    if(!paint_visible(c, &S(c)->stroke)) return JS_UNDEFINED;
    set_paint(c, &S(c)->stroke, 0);
    set_stroke_params(c);
    plutovg_canvas_stroke_path(c->pc, c->path);
    return JS_UNDEFINED;
}
static JSValue m_clip(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    plutovg_canvas_set_fill_rule(c->pc, PLUTOVG_FILL_RULE_NON_ZERO);
    plutovg_canvas_clip_path(c->pc, c->path);
    State* s = S(c); const plutovg_path_element_t* el;
    if(c->rect_elems && plutovg_path_get_elements(c->path, &el) == c->rect_elems) {
        int l = (int)roundf(c->rx0), t = (int)roundf(c->ry0), r = (int)roundf(c->rx1), b = (int)roundf(c->ry1);
        if(l > s->cl) s->cl = l; if(t > s->ct) s->ct = t; if(r < s->cr) s->cr = r; if(b < s->cb) s->cb = b;
    } else s->clipped = 1;
    return JS_UNDEFINED;
}

/* ---------------- images ---------------- */
/* Row compositing for drawImage: vector code for the operators the game uses all the time. */
static void row_composite(int op, uint32_t* d, int n, const uint32_t* s, uint32_t ca) {
    if(op == PLUTOVG_OPERATOR_SRC_OVER) span_over(d, s, n, ca);
    else if(op == PLUTOVG_OPERATOR_PLUS) span_plus(d, s, n, ca);
    else if(op == PLUTOVG_OPERATOR_DST_OUT) span_dstout(d, s, n, ca);
    else plutovg_hvr_composite(op, d, n, s, ca);
}
/* nearest-neighbour image rows, any axis-aligned scale including flips; run on several cores when large */
typedef struct {
    uint32_t* dpx; const uint32_t* spx; int dstride, sstride, x0, y0, n, op, maxsx, maxsy;
    uint32_t ca; int64_t fx0, fy0, stepx, stepy;
} ImgJob;
static void img_rows(void* arg, int ya, int yb) {
    ImgJob* j = arg; uint32_t row[2048]; int built = -1, n = j->n;
    for(int yy = ya; yy < yb; yy++) {
        int sy = (int)((j->fy0 + (yy - j->y0) * j->stepy) >> 16); if(sy < 0) sy = 0; if(sy > j->maxsy) sy = j->maxsy;
        const uint32_t* sr = j->spx + (size_t)sy * j->sstride; uint32_t* d = j->dpx + (size_t)yy * j->dstride + j->x0;
        if(j->stepx == 65536) {
            int sx = (int)(j->fx0 >> 16);
            if(sx >= 0 && sx + n - 1 <= j->maxsx) { row_composite(j->op, d, n, sr + sx, j->ca); continue; }
        }
        if(sy != built) {
            int64_t fx = j->fx0;
            for(int i = 0; i < n; i++, fx += j->stepx) { int sx = (int)(fx >> 16); row[i] = sr[sx < 0 ? 0 : sx > j->maxsx ? j->maxsx : sx]; }
            built = sy;
        }
        row_composite(j->op, d, n, row, j->ca);
    }
}
static JSValue m_draw_image(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    HvrCtx* src = hvr_ctx_get(ctx, argv[0]);
    if(!src) return JS_UNDEFINED;
    State* s = S(c);
    if(s->alpha <= 0) return JS_UNDEFINED;
    float sx = 0, sy = 0, sw = src->w, sh = src->h, dx, dy, dw, dh;
    if(argc >= 9) {
        sx = F(ctx, argv[1]); sy = F(ctx, argv[2]); sw = F(ctx, argv[3]); sh = F(ctx, argv[4]);
        dx = F(ctx, argv[5]); dy = F(ctx, argv[6]); dw = F(ctx, argv[7]); dh = F(ctx, argv[8]);
    } else if(argc >= 5) {
        dx = F(ctx, argv[1]); dy = F(ctx, argv[2]); dw = F(ctx, argv[3]); dh = F(ctx, argv[4]);
    } else {
        dx = F(ctx, argv[1]); dy = F(ctx, argv[2]); dw = src->w; dh = src->h;
    }
    if(!finite4(sx, sy, sw, sh) || !finite4(dx, dy, dw, dh)) return JS_UNDEFINED;
    if(sw < 0) { sx += sw; sw = -sw; } if(sh < 0) { sy += sh; sh = -sh; }
    if(dw < 0) { dx += dw; dw = -dw; } if(dh < 0) { dy += dh; dh = -dh; }
    if(sw == 0 || sh == 0 || dw == 0 || dh == 0) return JS_UNDEFINED;
    /* clip source rect to the image, adjusting dest proportionally */
    float kx = dw / sw, ky = dh / sh;
    if(sx < 0) { dx -= sx * kx; dw += sx * kx; sw += sx; sx = 0; }
    if(sy < 0) { dy -= sy * ky; dh += sy * ky; sh += sy; sy = 0; }
    if(sx + sw > src->w) { float o = sx + sw - src->w; sw -= o; dw -= o * kx; }
    if(sy + sh > src->h) { float o = sy + sh - src->h; sh -= o; dh -= o * ky; }
    if(sw <= 0 || sh <= 0 || dw <= 0 || dh <= 0) return JS_UNDEFINED;

    plutovg_matrix_t* m = &s->m;
    /* fast path: axis-aligned, no clip, and either unsmoothed or an exact 1:1 copy */
    if(!s->clipped && m->b == 0 && m->c == 0 && m->a != 0 && m->d != 0) {
        double x0 = m->a * dx + m->e, y0 = m->d * dy + m->f, x1 = m->a * (dx + dw) + m->e, y1 = m->d * (dy + dh) + m->f;
        int exact = fabs(fabs(x1 - x0) - sw) < 1e-3 && fabs(fabs(y1 - y0) - sh) < 1e-3 && fabs(x0 - round(x0)) < 1e-3 && fabs(y0 - round(y0)) < 1e-3
            && fabsf(sx - roundf(sx)) < 1e-3f && fabsf(sy - roundf(sy)) < 1e-3f;
        if(!s->smooth || exact) {
            if(exact) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); }
            int ix0 = (int)ceil(fmin(x0, x1) - .5 + 1e-6), ix1 = (int)ceil(fmax(x0, x1) - .5 + 1e-6);
            int iy0 = (int)ceil(fmin(y0, y1) - .5 + 1e-6), iy1 = (int)ceil(fmax(y0, y1) - .5 + 1e-6);
            clip_box(c, &ix0, &iy0, &ix1, &iy1);
            int n = ix1 - ix0;
            if(n <= 0 || iy1 <= iy0) return JS_UNDEFINED;
            if(n <= 2048) {
                double kx = sw / (x1 - x0), ky = sh / (y1 - y0);
                ImgJob j = { (uint32_t*)plutovg_surface_get_data(c->surf), (const uint32_t*)plutovg_surface_get_data(src->surf),
                    plutovg_surface_get_stride(c->surf) / 4, plutovg_surface_get_stride(src->surf) / 4, ix0, iy0, n, s->op, src->w - 1, src->h - 1,
                    (uint32_t)(s->alpha * 255.f + .5f) };
                j.stepx = llround(kx * 65536.0); j.stepy = llround(ky * 65536.0);
                j.fx0 = (int64_t)floor((sx + (ix0 + .5 - x0) * kx) * 65536.0); j.fy0 = (int64_t)floor((sy + (iy0 + .5 - y0) * ky) * 65536.0);
                /* a canvas drawn onto itself must not be split */
                if(src == c) img_rows(&j, iy0, iy1); else hvr_parallel_rows(iy0, iy1, par_min(n), img_rows, &j);
                return JS_UNDEFINED;
            }
        }
    }
    /* fast path: axis-aligned smooth scaling, no clip (the light map is drawn like this every frame) */
    if(!s->clipped && s->smooth && m->b == 0 && m->c == 0 && m->a > 0 && m->d > 0) {
        float X0 = m->a * dx + m->e, Y0 = m->d * dy + m->f, X1 = m->a * (dx + dw) + m->e, Y1 = m->d * (dy + dh) + m->f;
        int ix0 = (int)ceilf(X0 - .5f), iy0 = (int)ceilf(Y0 - .5f), ix1 = (int)ceilf(X1 - .5f), iy1 = (int)ceilf(Y1 - .5f);
        clip_box(c, &ix0, &iy0, &ix1, &iy1);
        int n = ix1 - ix0;
        if(n <= 0 || iy1 <= iy0) return JS_UNDEFINED;
        if(n > 2048) return JS_UNDEFINED;
        double ux = sw / (X1 - X0), uy = sh / (Y1 - Y0);
        int lox = (int)floorf(sx), hix = (int)ceilf(sx + sw) - 1, loy = (int)floorf(sy), hiy = (int)ceilf(sy + sh) - 1;
        if(hix >= src->w) hix = src->w - 1; if(hiy >= src->h) hiy = src->h - 1;
        static int xa[2048], xb[2048], xw[2048];
        for(int i = 0; i < n; i++) {
            double u = sx + (ix0 + i + .5 - X0) * ux - .5;
            int a = (int)floor(u); int w = (int)((u - a) * 256);
            int b = a + 1;
            if(a < lox) a = lox; if(a > hix) a = hix; if(b < lox) b = lox; if(b > hix) b = hix;
            xa[i] = a; xb[i] = b; xw[i] = w;
        }
        uint32_t* dpx = (uint32_t*)plutovg_surface_get_data(c->surf);
        int dstride = plutovg_surface_get_stride(c->surf) / 4;
        const uint32_t* spx = (const uint32_t*)plutovg_surface_get_data(src->surf);
        int sstride = plutovg_surface_get_stride(src->surf) / 4;
        uint32_t ca = (uint32_t)(s->alpha * 255.f + .5f);
        uint32_t row[2048];
        for(int yy = iy0; yy < iy1; yy++) {
            double v = sy + (yy + .5 - Y0) * uy - .5;
            int ya = (int)floor(v); uint32_t wy = (uint32_t)((v - ya) * 256), iwy = 256 - wy;
            int yb = ya + 1;
            if(ya < loy) ya = loy; if(ya > hiy) ya = hiy; if(yb < loy) yb = loy; if(yb > hiy) yb = hiy;
            const uint32_t* r0 = spx + ya * sstride; const uint32_t* r1 = spx + yb * sstride;
            for(int i = 0; i < n; i++) {
                uint32_t wx = xw[i], iwx = 256 - wx;
                uint32_t p00 = r0[xa[i]], p01 = r0[xb[i]], p10 = r1[xa[i]], p11 = r1[xb[i]];
                /* lerp two channels at a time */
                uint32_t t_rb = (((p00 & 0xff00ff) * iwx + (p01 & 0xff00ff) * wx) >> 8) & 0xff00ff;
                uint32_t t_ag = ((((p00 >> 8) & 0xff00ff) * iwx + ((p01 >> 8) & 0xff00ff) * wx) >> 8) & 0xff00ff;
                uint32_t b_rb = (((p10 & 0xff00ff) * iwx + (p11 & 0xff00ff) * wx) >> 8) & 0xff00ff;
                uint32_t b_ag = ((((p10 >> 8) & 0xff00ff) * iwx + ((p11 >> 8) & 0xff00ff) * wx) >> 8) & 0xff00ff;
                uint32_t rb = ((t_rb * iwy + b_rb * wy) >> 8) & 0xff00ff;
                uint32_t ag = ((t_ag * iwy + b_ag * wy) >> 8) & 0xff00ff;
                row[i] = rb | (ag << 8);
            }
            row_composite(s->op, dpx + yy * dstride + ix0, n, row, ca);
        }
        return JS_UNDEFINED;
    }
    plutovg_matrix_t tm, t;
    /* texture -> user: translate(dx,dy) * scale(kx,ky) * translate(-sx,-sy); then user -> device: m */
    kx = dw / sw; ky = dh / sh;
    plutovg_matrix_init(&t, kx, 0, 0, ky, dx - sx * kx, dy - sy * ky);
    plutovg_matrix_multiply(&tm, &t, m);
    plutovg_path_t* saved = c->path; float scx = c->cx, scy = c->cy, ssx = c->sx, ssy = c->sy; int shc = c->has_cur;
    static plutovg_path_t* tmp; if(!tmp) tmp = plutovg_path_create();
    plutovg_path_reset(tmp); c->path = tmp; c->has_cur = 0;
    add_rect(c, dx, dy, dw, dh);
    plutovg_canvas_set_opacity(c->pc, s->alpha);
    plutovg_canvas_set_operator(c->pc, s->op);
    plutovg_canvas_set_texture(c->pc, src->surf, PLUTOVG_TEXTURE_TYPE_PLAIN, 1.f, &tm);
    plutovg_hvr_smooth = s->smooth;
    plutovg_canvas_fill_path(c->pc, tmp);
    plutovg_hvr_smooth = 0;
    c->path = saved; c->cx = scx; c->cy = scy; c->sx = ssx; c->sy = ssy; c->has_cur = shc;
    return JS_UNDEFINED;
}

static JSValue m_put_image_data(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    int dx = 0, dy = 0, w = 0, h = 0;
    JSValue jd = JS_GetPropertyStr(ctx, argv[0], "data");
    JSValue jw = JS_GetPropertyStr(ctx, argv[0], "width"), jh = JS_GetPropertyStr(ctx, argv[0], "height");
    JS_ToInt32(ctx, &w, jw); JS_ToInt32(ctx, &h, jh);
    JS_ToInt32(ctx, &dx, argv[1]); JS_ToInt32(ctx, &dy, argv[2]);
    size_t off = 0, len = 0, bpe = 0;
    JSValue ab = JS_GetTypedArrayBuffer(ctx, jd, &off, &len, &bpe);
    if(!JS_IsException(ab)) {
        size_t sz; uint8_t* p = JS_GetArrayBuffer(ctx, &sz, ab);
        if(p && len >= (size_t)w * h * 4) {
            p += off;
            uint32_t* dpx = (uint32_t*)plutovg_surface_get_data(c->surf);
            int dstride = plutovg_surface_get_stride(c->surf) / 4;
            for(int y = 0; y < h; y++) {
                int ty = y + dy; if(ty < 0 || ty >= c->h) continue;
                for(int x = 0; x < w; x++) {
                    int tx = x + dx; if(tx < 0 || tx >= c->w) continue;
                    const uint8_t* q = p + (y * w + x) * 4;
                    uint32_t a = q[3];
                    uint32_t r = (q[0] * a + 127) / 255, g = (q[1] * a + 127) / 255, b = (q[2] * a + 127) / 255;
                    dpx[ty * dstride + tx] = (a << 24) | (r << 16) | (g << 8) | b;
                }
            }
        }
        JS_FreeValue(ctx, ab);
    } else {
        JS_FreeValue(ctx, JS_GetException(ctx));
    }
    JS_FreeValue(ctx, jd); JS_FreeValue(ctx, jw); JS_FreeValue(ctx, jh);
    return JS_UNDEFINED;
}

static JSValue m_get_image_data(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    int sx, sy, w, h;
    JS_ToInt32(ctx, &sx, argv[0]); JS_ToInt32(ctx, &sy, argv[1]); JS_ToInt32(ctx, &w, argv[2]); JS_ToInt32(ctx, &h, argv[3]);
    if(w <= 0 || h <= 0) return JS_ThrowRangeError(ctx, "bad size");
    uint8_t* buf = calloc((size_t)w * h, 4);
    const uint32_t* spx = (const uint32_t*)plutovg_surface_get_data(c->surf);
    int sstride = plutovg_surface_get_stride(c->surf) / 4;
    for(int y = 0; y < h; y++) for(int x = 0; x < w; x++) {
        int tx = x + sx, ty = y + sy;
        if(tx < 0 || ty < 0 || tx >= c->w || ty >= c->h) continue;
        uint32_t v = spx[ty * sstride + tx], a = v >> 24;
        uint8_t* q = buf + (y * w + x) * 4;
        if(a) { q[0] = ((v >> 16) & 255) * 255 / a; q[1] = ((v >> 8) & 255) * 255 / a; q[2] = (v & 255) * 255 / a; }
        q[3] = a;
    }
    JSValue ab = JS_NewArrayBufferCopy(ctx, buf, (size_t)w * h * 4);
    free(buf);
    JSValue args[3] = { ab, JS_NewInt32(ctx, 0), JS_NewInt32(ctx, w * h * 4) };
    JSValue arr = JS_NewTypedArray(ctx, 3, args, JS_TYPED_ARRAY_UINT8C);
    JS_FreeValue(ctx, ab);
    JSValue o = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, o, "data", arr);
    JS_SetPropertyStr(ctx, o, "width", JS_NewInt32(ctx, w));
    JS_SetPropertyStr(ctx, o, "height", JS_NewInt32(ctx, h));
    return o;
}

/* ---------------- gradients (constructors) ---------------- */
static JSValue new_grad(JSContext* ctx, int radial, int argc, JSValueConst* argv) {
    Grad* g = calloc(1, sizeof *g);
    g->radial = radial;
    for(int i = 0; i < (radial ? 6 : 4) && i < argc; i++) g->v[i] = F(ctx, argv[i]);
    JSValue o = JS_NewObjectClass(ctx, hvr_grad_class);
    JS_SetOpaque(o, g);
    return o;
}
static JSValue m_linear_gradient(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) { return new_grad(ctx, 0, argc, argv); }
static JSValue m_radial_gradient(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) { return new_grad(ctx, 1, argc, argv); }

/* ---------------- text ---------------- */
static int utf8_text(JSContext* ctx, JSValueConst v, const char** s, size_t* n) {
    *s = JS_ToCStringLen(ctx, n, v);
    return *s != NULL;
}

/* Symbols (arrows, PlayStation button shapes) missing from the game fonts come from fallback.ttf. */
static int needs_fallback(int font, uint32_t cp) {
    if(cp < 0x2190) return 0;
    if(font == F_PIX) return 1;
    return cp == 0x25BE || cp == 0x25C8 || cp == 0x2715 || cp == 0x2726 || cp > 0x25CB;
}
static uint32_t utf8_next(const char** p, const char* end) {
    const unsigned char* s = (const unsigned char*)*p;
    uint32_t c = *s++;
    int extra = c >= 0xF0 ? 3 : c >= 0xE0 ? 2 : c >= 0xC0 ? 1 : 0;
    if(extra) c &= 0x3F >> extra;
    while(extra-- && (const char*)s < end) c = (c << 6) | (*s++ & 0x3F);
    *p = (const char*)s;
    return c;
}
/* split into runs that share a face; returns the number of runs */
typedef struct { int face; const char* s; int n; } Run;
static int text_runs(int font, const char* s, size_t n, Run* runs, int max) {
    const char* p = s; const char* end = s + n;
    int k = 0;
    while(p < end && k < max) {
        const char* st = p;
        int f = needs_fallback(font, utf8_next(&p, end)) ? F_FALLBACK : font;
        const char* q = p;
        while(q < end) {
            const char* r = q;
            int f2 = needs_fallback(font, utf8_next(&r, end)) ? F_FALLBACK : font;
            if(f2 != f) break;
            q = r;
        }
        runs[k].face = f; runs[k].s = st; runs[k].n = (int)(q - st); k++;
        p = q;
    }
    return k;
}
static float run_size(int face, float size) { return face == F_FALLBACK ? size * 0.9f : size; }
/* text widths are asked for every frame (centring, wrapping): remember them */
typedef struct { char* str; int n, font, size8; float w; } AdvEnt;
#define ACACHE 512
static AdvEnt acache[ACACHE];
static float text_advance_raw(int font, float size, const char* s, size_t n);
static float text_advance(int font, float size, const char* s, size_t n) {
    int size8 = (int)(size * 8 + .5f);
    uint32_t h = 2166136261u ^ (uint32_t)font * 16777619u ^ (uint32_t)size8 * 2654435761u;
    for(size_t i = 0; i < n; i++) { h ^= (uint8_t)s[i]; h *= 16777619u; }
    AdvEnt* e = &acache[h % ACACHE];
    if(e->str && e->font == font && e->size8 == size8 && e->n == (int)n && !memcmp(e->str, s, n)) return e->w * (size / (size8 / 8.f));
    free(e->str); e->str = malloc(n ? n : 1); memcpy(e->str, s, n); e->n = (int)n; e->font = font; e->size8 = size8;
    e->w = text_advance_raw(font, size8 / 8.f, s, n);
    return e->w * (size / (size8 / 8.f));
}
static float text_advance_raw(int font, float size, const char* s, size_t n) {
    Run runs[64]; int k = text_runs(font, s, n, runs, 64);
    float w = 0; plutovg_rect_t ext;
    for(int i = 0; i < k; i++)
        w += plutovg_font_face_text_extents(faces[runs[i].face], run_size(runs[i].face, size), runs[i].s, runs[i].n, PLUTOVG_TEXT_ENCODING_UTF8, &ext);
    return w;
}
/* draw text with fallback runs on a plutovg canvas whose matrix is already set */
static void draw_runs(plutovg_canvas_t* pc, int font, float size, const char* s, size_t n, float x, float y, int stroke) {
    Run runs[64]; int k = text_runs(font, s, n, runs, 64);
    for(int i = 0; i < k; i++) {
        float sz = run_size(runs[i].face, size);
        plutovg_canvas_set_font(pc, faces[runs[i].face], sz);
        if(stroke) x += plutovg_canvas_stroke_text(pc, runs[i].s, runs[i].n, PLUTOVG_TEXT_ENCODING_UTF8, x, y);
        else x += plutovg_canvas_fill_text(pc, runs[i].s, runs[i].n, PLUTOVG_TEXT_ENCODING_UTF8, x, y);
    }
}

static void box_blur_alpha(uint8_t* a, int w, int h, int r) {
    if(r < 1) return;
    uint8_t* tmp = malloc((size_t)w * h);
    for(int pass = 0; pass < 3; pass++) {
        for(int y = 0; y < h; y++) {
            int acc = 0; uint8_t* row = a + y * w; uint8_t* out = tmp + y * w;
            for(int x = -r; x <= r; x++) acc += row[x < 0 ? 0 : x >= w ? w - 1 : x];
            for(int x = 0; x < w; x++) {
                out[x] = acc / (2 * r + 1);
                int xa = x + r + 1, xr = x - r;
                acc += row[xa >= w ? w - 1 : xa] - row[xr < 0 ? 0 : xr];
            }
        }
        for(int x = 0; x < w; x++) {
            int acc = 0;
            for(int y = -r; y <= r; y++) acc += tmp[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + x];
            for(int y = 0; y < h; y++) {
                a[y * w + x] = acc / (2 * r + 1);
                int ya = y + r + 1, yr = y - r;
                acc += tmp[(ya >= h ? h - 1 : ya) * w + x] - tmp[(yr < 0 ? 0 : yr) * w + x];
            }
        }
    }
    free(tmp);
}

static void draw_text_shadow(HvrCtx* c, const char* s, size_t n, float x, float y) {
    State* st = S(c);
    /* render the glyphs into a scratch surface covering the text bounds */
    plutovg_matrix_t* m = &st->m;
    float adv = text_advance(st->font, st->font_size, s, n);
    float sc = stroke_scale(c);
    int pad = (int)ceilf(st->shadow_blur * 1.5f) + 2;
    float bx0, by0; dev(c, x, y - st->font_size, &bx0, &by0);
    float bx1, by1; dev(c, x + adv, y + st->font_size * .4f, &bx1, &by1);
    int ix0 = (int)floorf(fminf(bx0, bx1)) - pad, iy0 = (int)floorf(fminf(by0, by1)) - pad;
    int ix1 = (int)ceilf(fmaxf(bx0, bx1)) + pad, iy1 = (int)ceilf(fmaxf(by0, by1)) + pad;
    int w = ix1 - ix0, h = iy1 - iy0;
    if(w <= 0 || h <= 0 || w > 4096 || h > 4096) return;
    (void)sc;
    plutovg_surface_t* sf = plutovg_surface_create(w, h);
    plutovg_canvas_t* pc = plutovg_canvas_create(sf);
    plutovg_matrix_t mm = *m; mm.e -= ix0; mm.f -= iy0;
    plutovg_canvas_set_matrix(pc, &mm);
    plutovg_canvas_set_rgba(pc, 0, 0, 0, 1);
    draw_runs(pc, st->font, st->font_size, s, n, x, y, 0);
    uint8_t* a = malloc((size_t)w * h);
    uint32_t* px = (uint32_t*)plutovg_surface_get_data(sf);
    int stride = plutovg_surface_get_stride(sf) / 4;
    for(int yy = 0; yy < h; yy++) for(int xx = 0; xx < w; xx++) a[yy * w + xx] = px[yy * stride + xx] >> 24;
    /* canvas shadowBlur ~ 2*sigma; three box passes of radius r give sigma ~ r */
    int r = (int)(st->shadow_blur * 0.5f + .5f);
    box_blur_alpha(a, w, h, r);
    RGBA k = st->shadow_color;
    for(int yy = 0; yy < h; yy++) for(int xx = 0; xx < w; xx++) {
        uint32_t A = (uint32_t)(a[yy * w + xx] * k.a + .5f);
        px[yy * stride + xx] = (A << 24) | ((uint32_t)(k.r * A + .5f) << 16) | ((uint32_t)(k.g * A + .5f) << 8) | (uint32_t)(k.b * A + .5f);
    }
    free(a);
    plutovg_matrix_t tm; plutovg_matrix_init_translate(&tm, ix0, iy0);
    plutovg_canvas_set_opacity(c->pc, st->alpha);
    plutovg_canvas_set_operator(c->pc, st->op);
    plutovg_canvas_set_texture(c->pc, sf, PLUTOVG_TEXTURE_TYPE_PLAIN, 1.f, &tm);
    plutovg_canvas_fill_rect(c->pc, ix0, iy0, w, h);
    plutovg_canvas_destroy(pc);
    plutovg_surface_destroy(sf);
}

/* ---- text cache: each (font, on-screen size, string) is rasterized once into an alpha mask,
   then stamped in any colour. Text is redrawn every frame, so this saves most of its cost. ---- */
typedef struct { char* str; int n, font, size8; uint8_t* mask; int w, h, ox, oy; float adv; } TextEnt;
#define TCACHE 1024
static TextEnt tcache[TCACHE];
static uint32_t text_hash(int font, int size8, const char* s, size_t n) {
    uint32_t h = 2166136261u ^ (uint32_t)font * 16777619u ^ (uint32_t)size8 * 2654435761u;
    for(size_t i = 0; i < n; i++) { h ^= (uint8_t)s[i]; h *= 16777619u; }
    return h;
}
static TextEnt* text_get(int font, float dsize, const char* s, size_t n) {
    int size8 = (int)(dsize * 8 + .5f);
    uint32_t h = text_hash(font, size8, s, n);
    TextEnt* e = &tcache[h % TCACHE];
    if(e->str && e->font == font && e->size8 == size8 && e->n == (int)n && !memcmp(e->str, s, n)) return e;
    free(e->str); free(e->mask); memset(e, 0, sizeof *e);
    float sz = size8 / 8.f, adv = text_advance(font, sz, s, n);
    int pad = (int)(sz * .4f) + 2, asc = (int)ceilf(sz * 1.2f), desc = (int)ceilf(sz * .5f);
    int W = (int)ceilf(adv) + pad * 2, H = asc + desc + pad * 2;
    if(W <= 0 || H <= 0 || W > 4096 || H > 1024) return NULL;
    plutovg_surface_t* surf = plutovg_surface_create(W, H);
    plutovg_canvas_t* pc = plutovg_canvas_create(surf);
    plutovg_canvas_set_rgba(pc, 1, 1, 1, 1);
    plutovg_canvas_set_fill_rule(pc, PLUTOVG_FILL_RULE_NON_ZERO);
    draw_runs(pc, font, sz, s, n, (float)pad, (float)(pad + asc), 0);
    e->mask = malloc((size_t)W * H);
    const uint32_t* px = (const uint32_t*)plutovg_surface_get_data(surf);
    int stride = plutovg_surface_get_stride(surf) / 4;
    for(int y = 0; y < H; y++) for(int x = 0; x < W; x++) e->mask[y * W + x] = px[y * stride + x] >> 24;
    plutovg_canvas_destroy(pc); plutovg_surface_destroy(surf);
    e->str = malloc(n ? n : 1); memcpy(e->str, s, n); e->n = (int)n; e->font = font; e->size8 = size8;
    e->w = W; e->h = H; e->ox = pad; e->oy = pad + asc; e->adv = adv;
    return e;
}
static inline uint32_t px_mul8(uint32_t x, uint32_t a) {
    uint32_t rb = (x & 0xff00ff) * a; rb = (rb + ((rb >> 8) & 0xff00ff) + 0x800080) >> 8;
    uint32_t ag = ((x >> 8) & 0xff00ff) * a; ag = (ag + ((ag >> 8) & 0xff00ff) + 0x800080) >> 8;
    return (rb & 0xff00ff) | ((ag & 0xff00ff) << 8);
}
/* returns 1 if the text was drawn from the cache */
static int fill_text_cached(HvrCtx* c, const char* s, size_t n, float x, float y) {
    State* st = S(c);
    plutovg_matrix_t* m = &st->m;
    if(st->clipped || st->fill.type != P_COLOR || st->op != PLUTOVG_OPERATOR_SRC_OVER) return 0;
    if(m->b != 0 || m->c != 0 || m->a <= 0 || fabsf(m->a - m->d) > 1e-4f) return 0;
    TextEnt* e = text_get(st->font, st->font_size * m->a, s, n);
    if(!e) return 0;
    float ax = 0;
    if(st->align == 1) ax = e->adv / 2; else if(st->align == 2) ax = e->adv;
    int X = (int)floorf(m->a * x + m->e - ax + .5f) - e->ox, Y = (int)floorf(m->d * y + m->f + .5f) - e->oy;
    RGBA k = st->fill.c; float a = k.a * st->alpha; if(a > 1) a = 1;
    uint32_t A = (uint32_t)(a * 255.f + .5f); if(!A) return 1;
    uint32_t col = (A << 24) | ((uint32_t)(k.r * A + .5f) << 16) | ((uint32_t)(k.g * A + .5f) << 8) | (uint32_t)(k.b * A + .5f);
    uint32_t* px = (uint32_t*)plutovg_surface_get_data(c->surf);
    int stride = plutovg_surface_get_stride(c->surf) / 4;
    int x0 = X, y0 = Y, x1 = X + e->w, y1 = Y + e->h; clip_box(c, &x0, &y0, &x1, &y1); x0 -= X; x1 -= X; y0 -= Y; y1 -= Y;
    for(int yy = y0; yy < y1; yy++) {
        const uint8_t* mr = e->mask + yy * e->w; uint32_t* d = px + (Y + yy) * stride + X;
        for(int xx = x0; xx < x1; xx++) { uint32_t mv = mr[xx]; if(!mv) continue; uint32_t p = mv == 255 ? col : px_mul8(col, mv); d[xx] = p + px_mul8(d[xx], 255 - (p >> 24)); }
    }
    return 1;
}
/* blurred text glows, cached the same way (the chapter title cards were re-blurring every frame) */
typedef struct { TextEnt* t; int font, size8, n, r; char* str; uint8_t* mask; int w, h, ox, oy; } GlowEnt;
#define GCACHE 64
static GlowEnt gcache[GCACHE];
static int shadow_cached(HvrCtx* c, const char* s, size_t n, float x, float y) {
    State* st = S(c);
    plutovg_matrix_t* m = &st->m;
    if(st->clipped || st->op != PLUTOVG_OPERATOR_SRC_OVER || m->b != 0 || m->c != 0 || m->a <= 0 || fabsf(m->a - m->d) > 1e-4f) return 0;
    float dsize = st->font_size * m->a; int size8 = (int)(dsize * 8 + .5f), r = (int)(st->shadow_blur * 0.5f + .5f);
    uint32_t h = text_hash(st->font, size8 ^ (r << 20), s, n);
    GlowEnt* e = &gcache[h % GCACHE];
    if(!(e->str && e->font == st->font && e->size8 == size8 && e->r == r && e->n == (int)n && !memcmp(e->str, s, n))) {
        TextEnt* t = text_get(st->font, dsize, s, n);
        if(!t) return 0;
        free(e->str); free(e->mask); memset(e, 0, sizeof *e);
        int bp = r * 3 + 1, W = t->w + bp * 2, H = t->h + bp * 2;
        e->mask = calloc((size_t)W * H, 1);
        for(int yy = 0; yy < t->h; yy++) memcpy(e->mask + (yy + bp) * W + bp, t->mask + yy * t->w, t->w);
        box_blur_alpha(e->mask, W, H, r);
        e->str = malloc(n ? n : 1); memcpy(e->str, s, n); e->n = (int)n; e->font = st->font; e->size8 = size8; e->r = r;
        e->w = W; e->h = H; e->ox = t->ox + bp; e->oy = t->oy + bp; e->t = t;
    }
    float adv = text_get(st->font, dsize, s, n)->adv, ax = 0;
    if(st->align == 1) ax = adv / 2; else if(st->align == 2) ax = adv;
    int X = (int)floorf(m->a * x + m->e - ax + .5f) - e->ox, Y = (int)floorf(m->d * y + m->f + .5f) - e->oy;
    RGBA k = st->shadow_color; float a = k.a * st->alpha; if(a > 1) a = 1;
    uint32_t A = (uint32_t)(a * 255.f + .5f); if(!A) return 1;
    uint32_t col = (A << 24) | ((uint32_t)(k.r * A + .5f) << 16) | ((uint32_t)(k.g * A + .5f) << 8) | (uint32_t)(k.b * A + .5f);
    uint32_t* px = (uint32_t*)plutovg_surface_get_data(c->surf);
    int stride = plutovg_surface_get_stride(c->surf) / 4;
    int x0 = X, y0 = Y, x1 = X + e->w, y1 = Y + e->h; clip_box(c, &x0, &y0, &x1, &y1); x0 -= X; x1 -= X; y0 -= Y; y1 -= Y;
    for(int yy = y0; yy < y1; yy++) {
        const uint8_t* mr = e->mask + yy * e->w; uint32_t* d = px + (Y + yy) * stride + X;
        for(int xx = x0; xx < x1; xx++) { uint32_t mv = mr[xx]; if(!mv) continue; uint32_t p = px_mul8(col, mv); d[xx] = p + px_mul8(d[xx], 255 - (p >> 24)); }
    }
    return 1;
}
static JSValue m_fill_text(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    State* st = S(c);
    if(!paint_visible(c, &st->fill)) return JS_UNDEFINED;
    const char* s; size_t n;
    if(!utf8_text(ctx, argv[0], &s, &n)) return JS_EXCEPTION;
    float x = F(ctx, argv[1]), y = F(ctx, argv[2]);
    if(n && isfinite(x) && isfinite(y)) {
        int shadow = st->shadow_blur > 0 && st->shadow_color.a > 0;
        /* cached paths do their own alignment */
        if(shadow && shadow_cached(c, s, n, x, y)) shadow = 0;
        if(!shadow && fill_text_cached(c, s, n, x, y)) { JS_FreeCString(ctx, s); return JS_UNDEFINED; }
        float adv = (st->align == 1 || st->align == 2) ? text_advance(st->font, st->font_size, s, n) : 0;
        if(st->align == 1) x -= adv / 2; else if(st->align == 2) x -= adv;
        if(shadow) draw_text_shadow(c, s, n, x, y);
        set_paint(c, &st->fill, 1);
        plutovg_canvas_set_matrix(c->pc, &st->m);
        plutovg_canvas_set_fill_rule(c->pc, PLUTOVG_FILL_RULE_NON_ZERO);
        draw_runs(c->pc, st->font, st->font_size, s, n, x, y, 0);
        plutovg_canvas_reset_matrix(c->pc);
    }
    JS_FreeCString(ctx, s);
    return JS_UNDEFINED;
}
static JSValue m_stroke_text(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    State* st = S(c);
    const char* s; size_t n;
    if(!utf8_text(ctx, argv[0], &s, &n)) return JS_EXCEPTION;
    float x = F(ctx, argv[1]), y = F(ctx, argv[2]);
    if(n && isfinite(x) && isfinite(y)) {
        float adv = (st->align == 1 || st->align == 2) ? text_advance(st->font, st->font_size, s, n) : 0;
        if(st->align == 1) x -= adv / 2; else if(st->align == 2) x -= adv;
        set_paint(c, &st->stroke, 1);
        plutovg_canvas_set_matrix(c->pc, &st->m);
        plutovg_canvas_set_line_width(c->pc, st->line_width);
        draw_runs(c->pc, st->font, st->font_size, s, n, x, y, 1);
        plutovg_canvas_reset_matrix(c->pc);
    }
    JS_FreeCString(ctx, s);
    return JS_UNDEFINED;
}
static JSValue m_measure_text(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, this_val);
    const char* s; size_t n;
    if(!utf8_text(ctx, argv[0], &s, &n)) return JS_EXCEPTION;
    float adv = n ? text_advance(S(c)->font, S(c)->font_size, s, n) : 0;
    JS_FreeCString(ctx, s);
    JSValue o = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, o, "width", JS_NewFloat64(ctx, adv));
    return o;
}

/* ---------------- properties ---------------- */
static int set_paint_value(JSContext* ctx, Paint* p, JSValueConst v) {
    if(JS_IsString(v)) {
        const char* s = JS_ToCString(ctx, v);
        RGBA c;
        int ok = s && parse_color(s, &c);
        JS_FreeCString(ctx, s);
        if(!ok) return 0;
        JS_FreeValue(ctx, p->val);
        p->type = P_COLOR; p->c = c; p->val = JS_DupValue(ctx, v);
        return 1;
    }
    if(JS_GetOpaque(v, hvr_grad_class)) {
        JS_FreeValue(ctx, p->val);
        p->type = P_GRAD; p->val = JS_DupValue(ctx, v);
        return 1;
    }
    return 0;
}

#define GETSET(name, getbody, setbody) \
    static JSValue g_##name(JSContext* ctx, JSValueConst this_val) { CTX(ctx, this_val); State* s = S(c); (void)s; getbody } \
    static JSValue s_##name(JSContext* ctx, JSValueConst this_val, JSValueConst v) { CTX(ctx, this_val); State* s = S(c); (void)s; setbody return JS_UNDEFINED; }

GETSET(fillStyle, return JS_DupValue(ctx, s->fill.val);, set_paint_value(ctx, &s->fill, v);)
GETSET(strokeStyle, return JS_DupValue(ctx, s->stroke.val);, set_paint_value(ctx, &s->stroke, v);)
GETSET(globalAlpha, return JS_NewFloat64(ctx, s->alpha);, { float a = F(ctx, v); if(isfinite(a) && a >= 0 && a <= 1) s->alpha = a; })
GETSET(lineWidth, return JS_NewFloat64(ctx, s->line_width);, { float a = F(ctx, v); if(isfinite(a) && a > 0) s->line_width = a; })
GETSET(shadowBlur, return JS_NewFloat64(ctx, s->shadow_blur);, { float a = F(ctx, v); if(isfinite(a) && a >= 0) s->shadow_blur = a; })
GETSET(imageSmoothingEnabled, return JS_NewBool(ctx, s->smooth);, s->smooth = JS_ToBool(ctx, v);)
GETSET(shadowColor, return JS_NewString(ctx, "rgba(0,0,0,0)");,
    { const char* t = JS_ToCString(ctx, v); RGBA k; if(t && parse_color(t, &k)) s->shadow_color = k; JS_FreeCString(ctx, t); })
GETSET(lineCap, return JS_NewString(ctx, s->cap == PLUTOVG_LINE_CAP_ROUND ? "round" : s->cap == PLUTOVG_LINE_CAP_SQUARE ? "square" : "butt");,
    { const char* t = JS_ToCString(ctx, v); if(t) { if(!strcmp(t, "round")) s->cap = PLUTOVG_LINE_CAP_ROUND; else if(!strcmp(t, "square")) s->cap = PLUTOVG_LINE_CAP_SQUARE; else if(!strcmp(t, "butt")) s->cap = PLUTOVG_LINE_CAP_BUTT; } JS_FreeCString(ctx, t); })
GETSET(lineJoin, return JS_NewString(ctx, s->join == PLUTOVG_LINE_JOIN_ROUND ? "round" : s->join == PLUTOVG_LINE_JOIN_BEVEL ? "bevel" : "miter");,
    { const char* t = JS_ToCString(ctx, v); if(t) { if(!strcmp(t, "round")) s->join = PLUTOVG_LINE_JOIN_ROUND; else if(!strcmp(t, "bevel")) s->join = PLUTOVG_LINE_JOIN_BEVEL; else if(!strcmp(t, "miter")) s->join = PLUTOVG_LINE_JOIN_MITER; } JS_FreeCString(ctx, t); })
GETSET(textAlign, return JS_NewString(ctx, s->align == 1 ? "center" : s->align == 2 ? "right" : "left");,
    { const char* t = JS_ToCString(ctx, v); if(t) { s->align = !strcmp(t, "center") ? 1 : (!strcmp(t, "right") || !strcmp(t, "end")) ? 2 : 0; } JS_FreeCString(ctx, t); })
GETSET(textBaseline, return JS_NewString(ctx, "alphabetic");, (void)v;)
GETSET(filter, return JS_NewString(ctx, "none");, (void)v;)
GETSET(globalCompositeOperation, return JS_DupValue(ctx, s->op_val);,
    { const char* t = JS_ToCString(ctx, v); int op = -1;
      if(t) {
        if(!strcmp(t, "source-over")) op = PLUTOVG_OPERATOR_SRC_OVER;
        else if(!strcmp(t, "lighter")) op = PLUTOVG_OPERATOR_PLUS;
        else if(!strcmp(t, "destination-out")) op = PLUTOVG_OPERATOR_DST_OUT;
        else if(!strcmp(t, "source-in")) op = PLUTOVG_OPERATOR_SRC_IN;
        else if(!strcmp(t, "source-atop")) op = PLUTOVG_OPERATOR_SRC_ATOP;
        else if(!strcmp(t, "destination-in")) op = PLUTOVG_OPERATOR_DST_IN;
        else if(!strcmp(t, "destination-over")) op = PLUTOVG_OPERATOR_DST_OVER;
        else if(!strcmp(t, "source-out")) op = PLUTOVG_OPERATOR_SRC_OUT;
        else if(!strcmp(t, "copy")) op = PLUTOVG_OPERATOR_SRC;
        else if(!strcmp(t, "xor")) op = PLUTOVG_OPERATOR_XOR;
        else if(!strcmp(t, "saturation")) op = PLUTOVG_OPERATOR_SATURATION;
        else if(!strcmp(t, "screen") || !strcmp(t, "add")) op = PLUTOVG_OPERATOR_PLUS;
        else op = PLUTOVG_OPERATOR_SRC_OVER; /* unsupported blend modes degrade to normal */
      }
      JS_FreeCString(ctx, t);
      if(op >= 0) { s->op = op; JS_FreeValue(ctx, s->op_val); s->op_val = JS_DupValue(ctx, v); } })
GETSET(font, return JS_DupValue(ctx, s->font_val);,
    { const char* t = JS_ToCString(ctx, v);
      if(t) {
        int italic = strstr(t, "italic") != NULL;
        float size = 10; const char* p = t;
        /* find "<num>px" */
        while(*p) {
            if((*p >= '0' && *p <= '9') || *p == '.') {
                char* e; float f = strtof(p, &e);
                if(e[0] == 'p' && e[1] == 'x') { size = f; break; }
                p = e; continue;
            }
            p++;
        }
        int face = (strstr(t, "Silkscreen") || strstr(t, "monospace")) ? F_PIX : italic ? F_SERIF_I : F_SERIF;
        s->font = face; s->font_size = size;
        JS_FreeValue(ctx, s->font_val); s->font_val = JS_DupValue(ctx, v);
      }
      JS_FreeCString(ctx, t); })

static JSValue g_canvas(JSContext* ctx, JSValueConst this_val) {
    CTX(ctx, this_val);
    return JS_IsObject(c->canvas_el) ? JS_DupValue(ctx, c->canvas_el) : JS_NULL;
}

static JSValue js_set_canvas_el(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    CTX(ctx, argv[0]);
    c->canvas_el = argv[1]; /* weak: element holds the ctx, not the other way round */
    return JS_UNDEFINED;
}

static JSValue m_noop(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) { return JS_UNDEFINED; }

#define PROP(n) JS_CGETSET_DEF(#n, g_##n, s_##n)
static const JSCFunctionListEntry ctx_proto[] = {
    JS_CFUNC_DEF("setTransform", 6, m_set_transform),
    JS_CFUNC_DEF("resetTransform", 0, m_reset_transform),
    JS_CFUNC_DEF("transform", 6, m_transform),
    JS_CFUNC_DEF("translate", 2, m_translate),
    JS_CFUNC_DEF("scale", 2, m_scale),
    JS_CFUNC_DEF("rotate", 1, m_rotate),
    JS_CFUNC_DEF("getTransform", 0, m_get_transform),
    JS_CFUNC_DEF("save", 0, m_save),
    JS_CFUNC_DEF("restore", 0, m_restore),
    JS_CFUNC_DEF("beginPath", 0, m_begin_path),
    JS_CFUNC_DEF("closePath", 0, m_close_path),
    JS_CFUNC_DEF("moveTo", 2, m_move_to),
    JS_CFUNC_DEF("lineTo", 2, m_line_to),
    JS_CFUNC_DEF("quadraticCurveTo", 4, m_quad_to),
    JS_CFUNC_DEF("bezierCurveTo", 6, m_bezier_to),
    JS_CFUNC_DEF("arc", 6, m_arc),
    JS_CFUNC_DEF("ellipse", 8, m_ellipse),
    JS_CFUNC_DEF("rect", 4, m_rect),
    JS_CFUNC_DEF("fill", 1, m_fill),
    JS_CFUNC_DEF("stroke", 0, m_stroke),
    JS_CFUNC_DEF("clip", 0, m_clip),
    JS_CFUNC_DEF("fillRect", 4, m_fill_rect),
    JS_CFUNC_DEF("strokeRect", 4, m_stroke_rect),
    JS_CFUNC_DEF("clearRect", 4, m_clear_rect),
    JS_CFUNC_DEF("drawImage", 9, m_draw_image),
    JS_CFUNC_DEF("putImageData", 3, m_put_image_data),
    JS_CFUNC_DEF("getImageData", 4, m_get_image_data),
    JS_CFUNC_DEF("createLinearGradient", 4, m_linear_gradient),
    JS_CFUNC_DEF("createRadialGradient", 6, m_radial_gradient),
    JS_CFUNC_DEF("fillText", 4, m_fill_text),
    JS_CFUNC_DEF("strokeText", 4, m_stroke_text),
    JS_CFUNC_DEF("measureText", 1, m_measure_text),
    JS_CFUNC_DEF("setLineDash", 1, m_noop),
    PROP(fillStyle), PROP(strokeStyle), PROP(globalAlpha), PROP(lineWidth), PROP(shadowBlur), PROP(shadowColor),
    PROP(imageSmoothingEnabled), PROP(lineCap), PROP(lineJoin), PROP(textAlign), PROP(textBaseline), PROP(filter),
    PROP(globalCompositeOperation), PROP(font),
    JS_CGETSET_DEF("canvas", g_canvas, NULL),
};

static const JSCFunctionListEntry grad_proto[] = {
    JS_CFUNC_DEF("addColorStop", 2, grad_add_stop),
};

static JSClassDef ctx_classdef = { "CanvasRenderingContext2D", .finalizer = ctx_finalizer };
static JSClassDef grad_classdef = { "CanvasGradient", .finalizer = grad_finalizer };

void hvr_canvas_init(JSContext* ctx, JSValue native) {
    JSRuntime* rt = JS_GetRuntime(ctx);
    JS_NewClassID(&hvr_ctx_class);
    JS_NewClassID(&hvr_grad_class);
    JS_NewClass(rt, hvr_ctx_class, &ctx_classdef);
    JS_NewClass(rt, hvr_grad_class, &grad_classdef);
    JSValue p = JS_NewObject(ctx);
    JS_SetPropertyFunctionList(ctx, p, ctx_proto, sizeof(ctx_proto) / sizeof(ctx_proto[0]));
    JS_SetClassProto(ctx, hvr_ctx_class, p);
    JSValue gp = JS_NewObject(ctx);
    JS_SetPropertyFunctionList(ctx, gp, grad_proto, 1);
    JS_SetClassProto(ctx, hvr_grad_class, gp);
    str_source_over = JS_NewString(ctx, "source-over");
    str_font_default = JS_NewString(ctx, "10px sans-serif");
    str_black = JS_NewString(ctx, "#000000");
    JS_SetPropertyStr(ctx, native, "newContext", JS_NewCFunction(ctx, js_new_context, "newContext", 2));
    JS_SetPropertyStr(ctx, native, "resize", JS_NewCFunction(ctx, js_resize, "resize", 3));
    JS_SetPropertyStr(ctx, native, "setCanvasEl", JS_NewCFunction(ctx, js_set_canvas_el, "setCanvasEl", 2));
}
