// A small Web Audio engine: the node types and automation the game uses.
// Rendering happens in 128-frame quanta, pulled from the destination.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <pthread.h>
#include "quickjs.h"
#include "hvr.h"

#define Q 128
#define MAXIN 64

enum { N_DEST, N_GAIN, N_OSC, N_BUF, N_BIQUAD, N_CONV, N_COMP };
enum { EV_SET, EV_LIN, EV_EXP, EV_TARGET };
enum { W_SINE, W_SQUARE, W_SAW, W_TRI };
enum { BQ_LOW, BQ_HIGH, BQ_BAND, BQ_NOTCH, BQ_PEAK, BQ_LOWSHELF, BQ_HIGHSHELF, BQ_ALL };

typedef struct { int kind; double t, v, tau; } Ev;

struct Node;
typedef struct {
    double base_t, base_v;  /* last settled point */
    int target_mode; double tgt, tau;
    Ev* ev; int nev, cap;
    struct Node* ins[MAXIN]; int nin;
    float buf[Q]; int has_buf; /* per-sample values for this quantum */
    float k;                    /* value when constant over the quantum */
} Param;

typedef struct ABuf { int refs, nch, len; float* ch[2]; float sr; } ABuf;

typedef struct Node {
    int type, refs, js_alive, finished;
    struct Node* prev; struct Node* next;     /* all-nodes list */
    struct Node* ins[MAXIN]; int nin;          /* audio inputs */
    struct { struct Node* to; int param; } outs[MAXIN]; int nout;
    Param p[5]; int np;
    float out[2][Q]; int nch; uint64_t stamp;
    /* sources */
    double start_t, stop_t; int started;
    /* osc */
    int wave; double phase;
    /* buffer source */
    ABuf* abuf; int loop; double pos;
    /* biquad */
    int bq; float z[2][2]; double b0, b1, b2, a1, a2; float lastf, lastq, lastg;
    /* reverb (freeverb-style, replaces ConvolverNode) */
    struct Rev* rev;
    /* compressor */
    float env_db;
} Node;

static pthread_mutex_t mtx;
static Node* nodes;
static Node* dest;
static double sr = 48000;
static uint64_t frame_pos, stamp;
static int running;

static void lock(void) { pthread_mutex_lock(&mtx); }
static void unlock(void) { pthread_mutex_unlock(&mtx); }

/* ---------------- reverb ---------------- */
#define NCOMB 8
#define NAP 4
typedef struct Rev {
    float* comb[2][NCOMB]; int clen[2][NCOMB], cpos[2][NCOMB]; float cst[2][NCOMB];
    float* ap[2][NAP]; int alen[2][NAP], apos[2][NAP];
    float* pre; int prelen, prepos;
    float fb, damp, gain;
} Rev;

static Rev* rev_new(double seconds) {
    static const int ctun[NCOMB] = {1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617};
    static const int atun[NAP] = {556, 441, 341, 225};
    Rev* r = calloc(1, sizeof *r);
    double k = sr / 44100.0;
    for(int c = 0; c < 2; c++) {
        for(int i = 0; i < NCOMB; i++) { r->clen[c][i] = (int)((ctun[i] + c * 23) * k); r->comb[c][i] = calloc(r->clen[c][i], sizeof(float)); }
        for(int i = 0; i < NAP; i++) { r->alen[c][i] = (int)((atun[i] + c * 23) * k); r->ap[c][i] = calloc(r->alen[c][i], sizeof(float)); }
    }
    r->prelen = (int)(0.012 * sr); r->pre = calloc(r->prelen, sizeof(float));
    /* The game's impulse response is noise shaped by (1-t)^3.2 over ~2.8 s: a quick, smooth decay.
       Match its decay time roughly; average comb delay ~ 0.03 s. */
    double rt60 = seconds * 0.55;
    double avg = 0.03;
    r->fb = (float)pow(10.0, -3.0 * avg / rt60);
    r->damp = 0.25f;
    r->gain = 0.055f; /* calibrated so white noise in gives about the same level as the browser's normalised convolver */
    return r;
}
static void rev_free(Rev* r) {
    if(!r) return;
    for(int c = 0; c < 2; c++) { for(int i = 0; i < NCOMB; i++) free(r->comb[c][i]); for(int i = 0; i < NAP; i++) free(r->ap[c][i]); }
    free(r->pre); free(r);
}
static void rev_process(Rev* r, const float* in, float* outl, float* outr, int n) {
    for(int s = 0; s < n; s++) {
        float x = r->pre[r->prepos]; r->pre[r->prepos] = in[s]; if(++r->prepos >= r->prelen) r->prepos = 0;
        x *= r->gain;
        for(int c = 0; c < 2; c++) {
            float acc = 0;
            for(int i = 0; i < NCOMB; i++) {
                float* b = r->comb[c][i]; int p = r->cpos[c][i];
                float y = b[p];
                r->cst[c][i] = y * (1 - r->damp) + r->cst[c][i] * r->damp;
                b[p] = x + r->cst[c][i] * r->fb;
                if(++p >= r->clen[c][i]) p = 0; r->cpos[c][i] = p;
                acc += y;
            }
            for(int i = 0; i < NAP; i++) {
                float* b = r->ap[c][i]; int p = r->apos[c][i];
                float bo = b[p];
                b[p] = acc + bo * 0.5f;
                acc = bo - acc;
                if(++p >= r->alen[c][i]) p = 0; r->apos[c][i] = p;
            }
            (c ? outr : outl)[s] = acc;
        }
    }
}

/* ---------------- params ---------------- */
static void param_init(Param* p, double v) { memset(p, 0, sizeof *p); p->base_v = v; p->k = (float)v; }

static void ev_insert(Param* p, Ev e) {
    if(p->nev == p->cap) { p->cap = p->cap ? p->cap * 2 : 4; p->ev = realloc(p->ev, sizeof(Ev) * p->cap); }
    int i = p->nev;
    while(i > 0 && p->ev[i - 1].t > e.t) { p->ev[i] = p->ev[i - 1]; i--; }
    /* same time & kind replaces (as the spec does) */
    if(i > 0 && p->ev[i - 1].t == e.t && p->ev[i - 1].kind == e.kind) { p->ev[i - 1] = e; return; }
    p->ev[i] = e; p->nev++;
}

static inline double cur_mode_value(Param* p, double t) {
    if(p->target_mode) return p->tgt + (p->base_v - p->tgt) * exp(-(t - p->base_t) / p->tau);
    return p->base_v;
}

/* settle every event at or before t */
static void param_advance(Param* p, double t) {
    while(p->nev && p->ev[0].t <= t) {
        Ev e = p->ev[0];
        double vstart = cur_mode_value(p, e.t);
        switch(e.kind) {
        case EV_SET: case EV_LIN: case EV_EXP:
            p->base_t = e.t; p->base_v = e.v; p->target_mode = 0; break;
        case EV_TARGET:
            p->base_t = e.t; p->base_v = vstart; p->target_mode = 1; p->tgt = e.v; p->tau = e.tau > 1e-6 ? e.tau : 1e-6; break;
        }
        memmove(p->ev, p->ev + 1, sizeof(Ev) * (p->nev - 1)); p->nev--;
    }
    if(p->target_mode && fabs(cur_mode_value(p, t) - p->tgt) < 1e-7) { p->base_v = p->tgt; p->base_t = t; p->target_mode = 0; }
}

static inline double param_value_at(Param* p, double t) {
    if(p->nev) {
        Ev* n = &p->ev[0];
        if(n->kind == EV_LIN) {
            double v0 = p->target_mode ? cur_mode_value(p, p->base_t) : p->base_v;
            double d = n->t - p->base_t;
            return d <= 0 ? n->v : v0 + (n->v - v0) * (t - p->base_t) / d;
        }
        if(n->kind == EV_EXP) {
            double v0 = p->base_v, d = n->t - p->base_t;
            if(v0 * n->v <= 0 || d <= 0) return v0;
            return v0 * pow(n->v / v0, (t - p->base_t) / d);
        }
    }
    return cur_mode_value(p, t);
}

static void render_node(Node* n);

/* fill p->buf (or p->k when constant) for this quantum starting at time t0 */
static void param_compute(Param* p, double t0) {
    double dt = 1.0 / sr;
    param_advance(p, t0);
    int simple = !p->target_mode && (p->nev == 0 || p->ev[0].t >= t0 + Q * dt) &&
                 !(p->nev && (p->ev[0].kind == EV_LIN || p->ev[0].kind == EV_EXP));
    if(simple && p->nin == 0) { p->k = (float)p->base_v; p->has_buf = 0; return; }
    p->has_buf = 1;
    if(simple) { for(int i = 0; i < Q; i++) p->buf[i] = (float)p->base_v; }
    else if(p->target_mode && (p->nev == 0 || p->ev[0].t >= t0 + Q * dt)) {
        double v = cur_mode_value(p, t0), k = exp(-dt / p->tau);
        for(int i = 0; i < Q; i++) { p->buf[i] = (float)v; v = p->tgt + (v - p->tgt) * k; }
    } else {
        for(int i = 0; i < Q; i++) {
            double t = t0 + i * dt;
            if(p->nev && p->ev[0].t <= t) param_advance(p, t);
            p->buf[i] = (float)param_value_at(p, t);
        }
    }
    for(int j = 0; j < p->nin; j++) {
        Node* s = p->ins[j];
        render_node(s);
        for(int i = 0; i < Q; i++) p->buf[i] += s->out[0][i];
    }
}

/* ---------------- nodes ---------------- */
static Node* node_new(int type) {
    Node* n = calloc(1, sizeof *n);
    n->type = type; n->refs = 1; n->js_alive = 1; n->nch = 1;
    n->stop_t = -1;
    switch(type) {
    case N_GAIN: n->np = 1; param_init(&n->p[0], 1); break;
    case N_OSC: n->np = 2; param_init(&n->p[0], 440); param_init(&n->p[1], 0); break;
    case N_BUF: n->np = 2; param_init(&n->p[0], 1); param_init(&n->p[1], 0); break;
    case N_BIQUAD: n->np = 4; param_init(&n->p[0], 350); param_init(&n->p[1], 1); param_init(&n->p[2], 0); param_init(&n->p[3], 0); n->lastf = -1; break;
    case N_COMP: n->np = 5; param_init(&n->p[0], -24); param_init(&n->p[1], 30); param_init(&n->p[2], 12); param_init(&n->p[3], .003); param_init(&n->p[4], .25); break;
    }
    n->next = nodes; if(nodes) nodes->prev = n; nodes = n;
    return n;
}

static void abuf_release(ABuf* b) {
    if(b && --b->refs == 0) { for(int c = 0; c < b->nch; c++) free(b->ch[c]); free(b); }
}

static void node_unref(Node* n);

static void node_free(Node* n) {
    if(n->prev) n->prev->next = n->next; else nodes = n->next;
    if(n->next) n->next->prev = n->prev;
    for(int i = 0; i < n->np; i++) free(n->p[i].ev);
    abuf_release(n->abuf);
    rev_free(n->rev);
    free(n);
}

static void node_unref(Node* n) { if(--n->refs == 0) node_free(n); }

static void connect(Node* a, Node* b, int param) {
    if(a->nout >= MAXIN) return;
    if(param < 0) { if(b->nin >= MAXIN) return; b->ins[b->nin++] = a; }
    else { Param* p = &b->p[param]; if(p->nin >= MAXIN) return; p->ins[p->nin++] = a; }
    a->outs[a->nout].to = b; a->outs[a->nout].param = param; a->nout++;
    a->refs++; b->refs++;
}

static void remove_from(Node** arr, int* n, Node* x) {
    for(int i = 0; i < *n; i++) if(arr[i] == x) { memmove(arr + i, arr + i + 1, sizeof(Node*) * (*n - i - 1)); (*n)--; return; }
}

static void disconnect_all(Node* a) {
    int n = a->nout;
    for(int i = 0; i < n; i++) {
        Node* b = a->outs[i].to;
        if(a->outs[i].param < 0) remove_from(b->ins, &b->nin, a);
        else remove_from(b->p[a->outs[i].param].ins, &b->p[a->outs[i].param].nin, a);
    }
    a->nout = 0;
    Node* tos[MAXIN];
    for(int i = 0; i < n; i++) tos[i] = a->outs[i].to;
    for(int i = 0; i < n; i++) { node_unref(tos[i]); node_unref(a); }
}

/* mix inputs into n->out; returns channel count */
static int mix_inputs(Node* n) {
    int nch = 1;
    for(int j = 0; j < n->nin; j++) { render_node(n->ins[j]); if(n->ins[j]->nch == 2) nch = 2; }
    memset(n->out[0], 0, sizeof(float) * Q);
    if(nch == 2) memset(n->out[1], 0, sizeof(float) * Q);
    for(int j = 0; j < n->nin; j++) {
        Node* s = n->ins[j];
        for(int c = 0; c < nch; c++) {
            const float* src = s->out[s->nch == 2 ? c : 0];
            float* d = n->out[c];
            for(int i = 0; i < Q; i++) d[i] += src[i];
        }
    }
    n->nch = nch;
    return nch;
}

static inline float polyblep(double t, double dt) {
    if(t < dt) { t /= dt; return (float)(t + t - t * t - 1.0); }
    if(t > 1.0 - dt) { t = (t - 1.0) / dt; return (float)(t * t + t + t + 1.0); }
    return 0.f;
}

static void biquad_coeffs(Node* n, float f, float q, float gdb) {
    double nyq = sr / 2;
    double w0 = 2 * M_PI * fmin(fmax(f, 1.0), nyq * 0.999) / sr;
    double cw = cos(w0), sw = sin(w0), alpha, A = pow(10.0, gdb / 40.0);
    double b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
    switch(n->bq) {
    case BQ_LOW: case BQ_HIGH: {
        /* Web Audio: Q is in dB for lowpass/highpass */
        alpha = sw / (2 * pow(10.0, q / 20.0));
        if(n->bq == BQ_LOW) { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; }
        else { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; }
        a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha; break; }
    case BQ_BAND:
        alpha = sw / (2 * fmax(q, 1e-4));
        b0 = alpha; b1 = 0; b2 = -alpha; a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha; break;
    case BQ_NOTCH:
        alpha = sw / (2 * fmax(q, 1e-4));
        b0 = 1; b1 = -2 * cw; b2 = 1; a0 = 1 + alpha; a1 = -2 * cw; a2 = 1 - alpha; break;
    case BQ_PEAK:
        alpha = sw / (2 * fmax(q, 1e-4));
        b0 = 1 + alpha * A; b1 = -2 * cw; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a1 = -2 * cw; a2 = 1 - alpha / A; break;
    default: /* shelves/allpass are unused by the game: pass through */
        break;
    }
    n->b0 = b0 / a0; n->b1 = b1 / a0; n->b2 = b2 / a0; n->a1 = a1 / a0; n->a2 = a2 / a0;
}

/* compressor static curve: soft knee from T to T+K (as in Chrome) */
static inline float comp_curve(float x, float T, float K, float R) {
    if(x <= T) return x;
    if(K > 0 && x < T + K) return x + (1.f / R - 1.f) * (x - T) * (x - T) / (2.f * K);
    return T + K + (1.f / R - 1.f) * K / 2.f + (x - T - K) / R;
}

static void render_node(Node* n) {
    if(n->stamp == stamp) return;
    n->stamp = stamp;
    double t0 = (double)frame_pos / sr, dt = 1.0 / sr;
    switch(n->type) {
    case N_DEST: case N_GAIN: {
        int nch = mix_inputs(n);
        if(n->type == N_GAIN) {
            Param* g = &n->p[0];
            param_compute(g, t0);
            for(int c = 0; c < nch; c++) {
                float* d = n->out[c];
                if(g->has_buf) for(int i = 0; i < Q; i++) d[i] *= g->buf[i];
                else if(g->k != 1.f) for(int i = 0; i < Q; i++) d[i] *= g->k;
            }
        }
        break; }
    case N_OSC: {
        n->nch = 1;
        float* d = n->out[0];
        Param* pf = &n->p[0]; Param* pd = &n->p[1];
        param_compute(pf, t0); param_compute(pd, t0);
        double kdet = pd->has_buf ? 1 : exp2(pd->k / 1200.0);
        for(int i = 0; i < Q; i++) {
            double t = t0 + i * dt;
            if(!n->started || t < n->start_t || (n->stop_t >= 0 && t >= n->stop_t)) { d[i] = 0; continue; }
            double f = (pf->has_buf ? pf->buf[i] : pf->k) * (pd->has_buf ? exp2(pd->buf[i] / 1200.0) : kdet);
            double inc = f / sr;
            if(inc < 0) inc = -inc;
            if(inc > 0.5) inc = 0.5;
            double ph = n->phase;
            float v;
            switch(n->wave) {
            case W_SINE: v = (float)sin(2 * M_PI * ph); break;
            case W_SQUARE: v = (ph < 0.5 ? 1.f : -1.f) + polyblep(ph, inc) - polyblep(fmod(ph + 0.5, 1.0), inc); break;
            case W_SAW: v = (float)(2 * ph - 1) - polyblep(ph, inc); break;
            default: v = (float)(ph < 0.25 ? 4 * ph : ph < 0.75 ? 2 - 4 * ph : 4 * ph - 4); break;
            }
            d[i] = v;
            ph += inc; if(ph >= 1) ph -= 1;
            n->phase = ph;
        }
        break; }
    case N_BUF: {
        ABuf* b = n->abuf;
        n->nch = b && b->nch == 2 ? 2 : 1;
        Param* pr = &n->p[0];
        param_compute(pr, t0);
        double step = b ? (b->sr / sr) * pr->k : 0;
        for(int i = 0; i < Q; i++) {
            double t = t0 + i * dt;
            int on = b && n->started && t >= n->start_t && !(n->stop_t >= 0 && t >= n->stop_t);
            if(on && !n->loop && n->pos >= b->len) on = 0;
            for(int c = 0; c < n->nch; c++) {
                if(!on) { n->out[c][i] = 0; continue; }
                int ip = (int)n->pos;
                n->out[c][i] = b->ch[c][ip < b->len ? ip : b->len - 1];
            }
            if(on) { n->pos += step; if(n->loop && n->pos >= b->len) n->pos -= b->len; }
        }
        break; }
    case N_BIQUAD: {
        int nch = mix_inputs(n);
        Param* pf = &n->p[0]; Param* pq = &n->p[1]; Param* pg = &n->p[2]; Param* pd = &n->p[3];
        param_compute(pf, t0); param_compute(pq, t0); param_compute(pg, t0); param_compute(pd, t0);
        /* coefficients per 32 frames */
        for(int blk = 0; blk < Q; blk += 32) {
            float f = (pf->has_buf ? pf->buf[blk] : pf->k) * (float)exp2((pd->has_buf ? pd->buf[blk] : pd->k) / 1200.0);
            float q = pq->has_buf ? pq->buf[blk] : pq->k, g = pg->has_buf ? pg->buf[blk] : pg->k;
            if(f != n->lastf || q != n->lastq || g != n->lastg) { biquad_coeffs(n, f, q, g); n->lastf = f; n->lastq = q; n->lastg = g; }
            for(int c = 0; c < nch; c++) {
                float* x = n->out[c]; float z1 = n->z[c][0], z2 = n->z[c][1];
                for(int i = blk; i < blk + 32; i++) {
                    float in = x[i];
                    float y = (float)(n->b0 * in) + z1;
                    z1 = (float)(n->b1 * in - n->a1 * y) + z2;
                    z2 = (float)(n->b2 * in - n->a2 * y);
                    x[i] = y;
                }
                if(fabsf(z1) < 1e-20f) z1 = 0; if(fabsf(z2) < 1e-20f) z2 = 0;
                n->z[c][0] = z1; n->z[c][1] = z2;
            }
        }
        break; }
    case N_CONV: {
        int nch = mix_inputs(n);
        if(nch == 2) for(int i = 0; i < Q; i++) n->out[0][i] = 0.5f * (n->out[0][i] + n->out[1][i]);
        float in[Q]; memcpy(in, n->out[0], sizeof in);
        if(n->rev) rev_process(n->rev, in, n->out[0], n->out[1], Q);
        else { memset(n->out[0], 0, sizeof in); memset(n->out[1], 0, sizeof in); }
        n->nch = 2;
        break; }
    case N_COMP: {
        int nch = mix_inputs(n);
        for(int i = 0; i < 5; i++) param_compute(&n->p[i], t0);
        float T = n->p[0].k, K = n->p[1].k, R = n->p[2].k, att = n->p[3].k, rel = n->p[4].k;
        if(R < 1) R = 1;
        float full = comp_curve(0.f, T, K, R);
        float makeup = powf(10.f, -full / 20.f * 0.6f);
        float ka = expf(-1.f / (fmaxf(att, 1e-4f) * (float)sr)), kr = expf(-1.f / (fmaxf(rel, 1e-3f) * (float)sr));
        for(int i = 0; i < Q; i++) {
            float pk = fabsf(n->out[0][i]);
            if(nch == 2) pk = fmaxf(pk, fabsf(n->out[1][i]));
            float xdb = pk > 1e-6f ? 20.f * log10f(pk) : -120.f;
            float red = xdb - comp_curve(xdb, T, K, R); /* >= 0 dB of reduction wanted */
            float k = red > n->env_db ? ka : kr;
            n->env_db = red + (n->env_db - red) * k;
            float gl = powf(10.f, -n->env_db / 20.f) * makeup;
            for(int c = 0; c < nch; c++) n->out[c][i] *= gl;
        }
        break; }
    }
}

/* drop nodes that can never make sound again */
static void collect(double now) {
again:
    for(Node* n = nodes; n; n = n->next) {
        if(!n->finished) {
            int dead = 0;
            if(n->type == N_OSC || n->type == N_BUF) {
                if(n->started && n->stop_t >= 0 && now >= n->stop_t) dead = 1;
                if(n->type == N_BUF && n->started && !n->loop && n->abuf && now >= n->start_t && n->pos >= n->abuf->len) dead = 1;
                if(!n->started && !n->js_alive) dead = 1; /* never started and unreachable from JS */
            } else if(n != dest && !n->js_alive && n->nin == 0) {
                int pin = 0;
                for(int i = 0; i < n->np; i++) pin |= n->p[i].nin;
                if(!pin) dead = 1;
            }
            if(dead) n->finished = 1;
        }
        if(n->finished && n->nout) {
            n->refs++;
            disconnect_all(n);
            node_unref(n);
            goto again;
        }
    }
}

/* render frames of interleaved stereo float */
void hvr_audio_render(float* out, int frames) {
    lock();
    static float rem[2][Q]; static int rem_n = 0, rem_off = 0;
    int w = 0;
    while(w < frames) {
        if(rem_n == 0) {
            stamp++;
            if(running) {
                render_node(dest);
                for(int c = 0; c < 2; c++) memcpy(rem[c], dest->out[dest->nch == 2 ? c : 0], sizeof(float) * Q);
                frame_pos += Q;
                if((frame_pos / Q) % 8 == 0) collect((double)frame_pos / sr);
            } else { memset(rem, 0, sizeof rem); }
            rem_n = Q; rem_off = 0;
        }
        int take = frames - w < rem_n ? frames - w : rem_n;
        for(int i = 0; i < take; i++) {
            float l = rem[0][rem_off + i] * 0.82f, r = rem[1][rem_off + i] * 0.82f; /* -1.7 dB: matches Chrome's output level */
            out[(w + i) * 2] = l > 1 ? 1 : l < -1 ? -1 : l;
            out[(w + i) * 2 + 1] = r > 1 ? 1 : r < -1 ? -1 : r;
        }
        w += take; rem_n -= take; rem_off += take;
    }
    unlock();
}

int hvr_audio_node_count(void) { int k = 0; lock(); for(Node* n = nodes; n; n = n->next) k++; unlock(); return k; }

/* ---------------- JS bindings ---------------- */
static JSClassID node_class, abuf_class;

static void node_js_finalizer(JSRuntime* rt, JSValue v) {
    Node* n = JS_GetOpaque(v, node_class);
    if(!n) return;
    lock(); n->js_alive = 0; node_unref(n); unlock();
}
static void abuf_js_finalizer(JSRuntime* rt, JSValue v) {
    ABuf* b = JS_GetOpaque(v, abuf_class);
    if(b) { lock(); abuf_release(b); unlock(); }
}

static Node* NODE(JSContext* ctx, JSValueConst v) { return JS_GetOpaque2(ctx, v, node_class); }

static JSValue a_new(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    int type; JS_ToInt32(ctx, &type, argv[0]);
    if(type == N_DEST) { lock(); dest->refs++; unlock(); JSValue o = JS_NewObjectClass(ctx, node_class); JS_SetOpaque(o, dest); return o; }
    lock(); Node* n = node_new(type); unlock();
    JSValue o = JS_NewObjectClass(ctx, node_class);
    JS_SetOpaque(o, n);
    return o;
}
static JSValue a_connect(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    Node* a = NODE(ctx, argv[0]); Node* b = NODE(ctx, argv[1]);
    if(!a || !b) return JS_EXCEPTION;
    int p = -1; if(argc > 2) JS_ToInt32(ctx, &p, argv[2]);
    if(p >= b->np) p = -1;
    lock(); if(!a->finished) connect(a, b, p); unlock();
    return JS_UNDEFINED;
}
static JSValue a_disconnect(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    Node* a = NODE(ctx, argv[0]); if(!a) return JS_EXCEPTION;
    lock(); a->refs++; disconnect_all(a); node_unref(a); unlock();
    return JS_UNDEFINED;
}
static JSValue a_param(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    Node* n = NODE(ctx, argv[0]); if(!n) return JS_EXCEPTION;
    int i, kind; double v = 0, t = 0, tau = 0;
    JS_ToInt32(ctx, &i, argv[1]); JS_ToInt32(ctx, &kind, argv[2]);
    if(argc > 3) JS_ToFloat64(ctx, &v, argv[3]);
    if(argc > 4) JS_ToFloat64(ctx, &t, argv[4]);
    if(argc > 5) JS_ToFloat64(ctx, &tau, argv[5]);
    if(i < 0 || i >= n->np || !isfinite(v) || !isfinite(t)) return JS_UNDEFINED;
    lock();
    Param* p = &n->p[i];
    double now = (double)frame_pos / sr;
    switch(kind) {
    case 0: /* .value = v */
        if(p->nev == 0) { p->base_v = v; p->base_t = now; p->target_mode = 0; p->k = (float)v; }
        else ev_insert(p, (Ev){EV_SET, now, v, 0});
        break;
    case 1: ev_insert(p, (Ev){EV_SET, fmax(t, 0), v, 0}); break;
    case 2: ev_insert(p, (Ev){EV_LIN, fmax(t, 0), v, 0}); break;
    case 3: ev_insert(p, (Ev){EV_EXP, fmax(t, 0), v, 0}); break;
    case 4: ev_insert(p, (Ev){EV_TARGET, fmax(t, 0), v, tau}); break;
    case 5: { int k = 0; while(k < p->nev && p->ev[k].t < t) k++; p->nev = k; break; } /* cancelScheduledValues */
    }
    unlock();
    return JS_UNDEFINED;
}
static JSValue a_param_get(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    Node* n = NODE(ctx, argv[0]); if(!n) return JS_EXCEPTION;
    int i; JS_ToInt32(ctx, &i, argv[1]);
    if(i < 0 || i >= n->np) return JS_NewFloat64(ctx, 0);
    lock();
    double v = param_value_at(&n->p[i], (double)frame_pos / sr);
    unlock();
    return JS_NewFloat64(ctx, v);
}
static JSValue a_set(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    Node* n = NODE(ctx, argv[0]); if(!n) return JS_EXCEPTION;
    const char* key = JS_ToCString(ctx, argv[1]);
    if(!key) return JS_EXCEPTION;
    lock();
    if(!strcmp(key, "type")) {
        const char* v = JS_ToCString(ctx, argv[2]);
        if(v) {
            if(n->type == N_OSC) n->wave = !strcmp(v, "square") ? W_SQUARE : !strcmp(v, "sawtooth") ? W_SAW : !strcmp(v, "triangle") ? W_TRI : W_SINE;
            if(n->type == N_BIQUAD) {
                n->bq = !strcmp(v, "highpass") ? BQ_HIGH : !strcmp(v, "bandpass") ? BQ_BAND : !strcmp(v, "notch") ? BQ_NOTCH :
                        !strcmp(v, "peaking") ? BQ_PEAK : !strcmp(v, "lowshelf") ? BQ_LOWSHELF : !strcmp(v, "highshelf") ? BQ_HIGHSHELF :
                        !strcmp(v, "allpass") ? BQ_ALL : BQ_LOW;
                n->lastf = -1;
            }
            JS_FreeCString(ctx, v);
        }
    } else if(!strcmp(key, "loop")) n->loop = JS_ToBool(ctx, argv[2]);
    else if(!strcmp(key, "buffer")) {
        ABuf* b = JS_GetOpaque(argv[2], abuf_class);
        if(b) {
            b->refs++;
            abuf_release(n->abuf);
            n->abuf = b;
            if(n->type == N_CONV) { rev_free(n->rev); n->rev = rev_new(b->len / b->sr); }
        }
    } else if(!strcmp(key, "start")) {
        double t = 0; JS_ToFloat64(ctx, &t, argv[2]);
        double off = 0; if(argc > 3) JS_ToFloat64(ctx, &off, argv[3]);
        if(!n->started) { n->started = 1; n->start_t = t; if(n->abuf) n->pos = off * n->abuf->sr; }
    } else if(!strcmp(key, "stop")) {
        double t = 0; JS_ToFloat64(ctx, &t, argv[2]);
        n->stop_t = t;
    }
    unlock();
    JS_FreeCString(ctx, key);
    return JS_UNDEFINED;
}
/* N.aBuffer([Float32Array...], sampleRate) -> native buffer (data copied) */
static JSValue a_buffer(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    ABuf* b = calloc(1, sizeof *b);
    b->refs = 1;
    double r = 48000; JS_ToFloat64(ctx, &r, argv[1]); b->sr = (float)r;
    int32_t nch = 0; { JSValue L = JS_GetPropertyStr(ctx, argv[0], "length"); JS_ToInt32(ctx, &nch, L); JS_FreeValue(ctx, L); }
    if(nch > 2) nch = 2;
    b->nch = (int)nch;
    for(int c = 0; c < nch; c++) {
        JSValue arr = JS_GetPropertyUint32(ctx, argv[0], c);
        size_t off, len, bpe;
        JSValue ab = JS_GetTypedArrayBuffer(ctx, arr, &off, &len, &bpe);
        size_t sz; uint8_t* p = JS_IsException(ab) ? NULL : JS_GetArrayBuffer(ctx, &sz, ab);
        int n = p ? (int)(len / 4) : 0;
        b->len = c == 0 ? n : (n < b->len ? n : b->len);
        b->ch[c] = calloc(n ? n : 1, sizeof(float));
        if(p) memcpy(b->ch[c], p + off, n * 4);
        JS_FreeValue(ctx, ab); JS_FreeValue(ctx, arr);
    }
    JSValue o = JS_NewObjectClass(ctx, abuf_class);
    JS_SetOpaque(o, b);
    return o;
}
static JSValue a_time(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    lock(); double t = (double)frame_pos / sr; unlock();
    return JS_NewFloat64(ctx, t);
}
static JSValue a_resume(JSContext* ctx, JSValueConst this_val, int argc, JSValueConst* argv) {
    lock(); running = 1; unlock(); return JS_UNDEFINED;
}

static JSClassDef node_cd = { "NativeAudioNode", .finalizer = node_js_finalizer };
static JSClassDef abuf_cd = { "NativeAudioBuffer", .finalizer = abuf_js_finalizer };

void hvr_audio_init(JSContext* ctx, JSValue native, int sample_rate) {
    pthread_mutexattr_t at;
    pthread_mutexattr_init(&at);
    pthread_mutexattr_settype(&at, PTHREAD_MUTEX_RECURSIVE);
    pthread_mutex_init(&mtx, &at);
    sr = sample_rate;
    dest = node_new(N_DEST);
    dest->js_alive = 1;
    JSRuntime* rt = JS_GetRuntime(ctx);
    JS_NewClassID(&node_class); JS_NewClass(rt, node_class, &node_cd);
    JS_NewClassID(&abuf_class); JS_NewClass(rt, abuf_class, &abuf_cd);
    JS_SetPropertyStr(ctx, native, "aNew", JS_NewCFunction(ctx, a_new, "aNew", 1));
    JS_SetPropertyStr(ctx, native, "aConnect", JS_NewCFunction(ctx, a_connect, "aConnect", 3));
    JS_SetPropertyStr(ctx, native, "aDisconnect", JS_NewCFunction(ctx, a_disconnect, "aDisconnect", 1));
    JS_SetPropertyStr(ctx, native, "aParam", JS_NewCFunction(ctx, a_param, "aParam", 6));
    JS_SetPropertyStr(ctx, native, "aParamGet", JS_NewCFunction(ctx, a_param_get, "aParamGet", 2));
    JS_SetPropertyStr(ctx, native, "aSet", JS_NewCFunction(ctx, a_set, "aSet", 4));
    JS_SetPropertyStr(ctx, native, "aBuffer", JS_NewCFunction(ctx, a_buffer, "aBuffer", 2));
    JS_SetPropertyStr(ctx, native, "aTime", JS_NewCFunction(ctx, a_time, "aTime", 0));
    JS_SetPropertyStr(ctx, native, "aResume", JS_NewCFunction(ctx, a_resume, "aResume", 0));
    JS_SetPropertyStr(ctx, native, "sampleRate", JS_NewInt32(ctx, sample_rate));
}
