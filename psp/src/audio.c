/* Mixer: one streamed song (IMA ADPCM, 22050 Hz mono, looped, with a crossfade between songs), short
 * sound effects (decoded once to 16-bit), and a tiny oscillator synth for Classic's chiptunes. 44100 Hz stereo out. */
#include "hv.h"
#include <stdlib.h>

static const int ST[89] = { 7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767 };
static const int IT[16] = { -1,-1,-1,-1,2,4,6,8,-1,-1,-1,-1,2,4,6,8 };

typedef struct { u8* data; int n, pos, pred, ix, cur, nxt; float frac, vol, target; char name[24]; } Song;
static Song SONG[2];   /* [0] = playing, [1] = fading out */
static float mvol = .8f, svol = .9f, muffle_k = 1, muffle_target = 1, lp = 0;

static inline int adpcm_next(Song* s) {
    if(s->pos >= s->n) { s->pos = 0; s->pred = 0; s->ix = 0; }
    int b = s->data[s->pos >> 1], code = (s->pos & 1) ? b >> 4 : b & 15; s->pos++;
    int st = ST[s->ix], dq = st >> 3;
    if(code & 4) dq += st; if(code & 2) dq += st >> 1; if(code & 1) dq += st >> 2;
    s->pred += (code & 8) ? -dq : dq; if(s->pred > 32767) s->pred = 32767; if(s->pred < -32768) s->pred = -32768;
    s->ix += IT[code]; if(s->ix < 0) s->ix = 0; if(s->ix > 88) s->ix = 88;
    return s->pred;
}

typedef struct { char name[16]; s16* pcm; int n; } Clip;
static Clip CLIPS[80]; static int NCLIP;
typedef struct { const Clip* c; int pos; float frac, vol; } Voice;
static Voice V[14];

/* chip synth voices for Classic */
typedef struct { float f, ph, vol, decay; int wave, left; } Osc;
static Osc O[24];

static void fill(s16* out, int frames) {
    for(int i = 0; i < frames; i++) {
        float m = 0;
        for(int k = 0; k < 2; k++) {
            Song* s = &SONG[k]; if(!s->data) continue;
            s->vol += (s->target - s->vol) * .00008f;
            if(k == 1 && s->vol < .002f) { free(s->data); s->data = NULL; continue; }
            s->frac += .5f; if(s->frac >= 1) { s->frac -= 1; s->cur = s->nxt; s->nxt = adpcm_next(s); }
            m += lerpf(s->cur, s->nxt, s->frac) * s->vol;
        }
        muffle_k += (muffle_target - muffle_k) * .0005f;
        lp += (m - lp) * muffle_k; m = lp * mvol;
        float e = 0;
        for(int k = 0; k < 14; k++) {
            Voice* v = &V[k]; if(!v->c) continue;
            v->frac += .5f; if(v->frac >= 1) { v->frac -= 1; v->pos++; }
            if(v->pos + 1 >= v->c->n) { v->c = NULL; continue; }
            e += lerpf(v->c->pcm[v->pos], v->c->pcm[v->pos + 1], v->frac) * v->vol;
        }
        e *= svol;
        float c = 0;
        for(int k = 0; k < 24; k++) {
            Osc* o = &O[k]; if(o->left <= 0) continue; o->left--;
            o->ph += o->f / 44100.f; if(o->ph >= 1) o->ph -= 1;
            float w = o->wave == 0 ? (o->ph < .5f ? 1 : -1) : o->wave == 1 ? (o->ph < .5f ? 4 * o->ph - 1 : 3 - 4 * o->ph) : o->wave == 2 ? 2 * o->ph - 1 : sinf(o->ph * 6.2831853f);
            c += w * o->vol; o->vol *= o->decay;
        }
        float v = m + e + c * 32767.f * svol;
        int s = (int)v; if(s > 32767) s = 32767; if(s < -32768) s = -32768;
        out[i * 2] = out[i * 2 + 1] = (s16)s;
    }
}

void snd_init(void) {
    /* sound effects: every "sfx_*" entry, decoded up front */
    static const char* names[] = { "alert","arrow","bark","bash","bolt","bossDown","bruteWind","card","chain","charge","clang","crumble","dash","dashBoss","death","deny","djump","fall","flare","gate","glob","heal","healTick","hit","hitBoss","hurt","jump","kill","land","lantern","leap","menu","open","orb","parry","pillar","possess","rain","read","release","roar","select","shard","shrine","slam","slamBig","slash","slash3","step","summon","swing","swoop","tele","throw","unveil","veil","walljump" };
    for(unsigned i = 0; i < sizeof names / sizeof *names && NCLIP < 80; i++) {
        char nm[32]; snprintf(nm, 32, "sfx_%s", names[i]); int n; u8* d = dat_load(nm, NULL, NULL, NULL, NULL, &n);
        if(!d) continue;
        Song s = { 0 }; s.data = d; s.n = n;
        Clip* c = &CLIPS[NCLIP++]; snprintf(c->name, 16, "%s", names[i]); c->n = n; c->pcm = malloc(n * 2);
        for(int k = 0; k < n; k++) c->pcm[k] = (s16)adpcm_next(&s);
        free(d);
    }
    plat_audio_start(fill);
}
void snd_vol(float music, float sfx) { mvol = music; svol = sfx; }
void snd_muffle(int on) { muffle_target = on ? .08f : 1; }
void snd_music(const char* name) {
    if(!strcmp(SONG[0].name, name)) return;
    char nm[32]; snprintf(nm, 32, "song_%s", name); int n = 0;
    u8* d = name[0] ? dat_load(nm, NULL, NULL, NULL, NULL, &n) : NULL;
    plat_audio_lock();
    if(SONG[1].data) free(SONG[1].data);
    SONG[1] = SONG[0]; SONG[1].target = 0;
    memset(&SONG[0], 0, sizeof(Song));
    snprintf(SONG[0].name, 24, "%s", name);
    if(d) { SONG[0].data = d; SONG[0].n = n; SONG[0].vol = 0; SONG[0].target = 1; }
    plat_audio_unlock();
}
void snd_sfx(const char* name) {
    const Clip* c = NULL; for(int i = 0; i < NCLIP; i++) if(!strcmp(CLIPS[i].name, name)) { c = &CLIPS[i]; break; }
    if(!c) return;
    plat_audio_lock();
    int best = 0; for(int k = 0; k < 14; k++) { if(!V[k].c) { best = k; break; } if(V[k].pos > V[best].pos) best = k; }
    /* the same sound twice in a row restarts instead of stacking */
    for(int k = 0; k < 14; k++) if(V[k].c == c && V[k].pos < 1500) { best = k; break; }
    V[best].c = c; V[best].pos = 0; V[best].frac = 0; V[best].vol = 1;
    plat_audio_unlock();
}
void snd_beep(float hz, float dur, int wave, float vol) {
    plat_audio_lock();
    int best = 0; for(int k = 0; k < 24; k++) { if(O[k].left <= 0) { best = k; break; } if(O[k].left < O[best].left) best = k; }
    Osc* o = &O[best]; o->f = hz; o->ph = 0; o->vol = vol; o->wave = wave; o->left = (int)(dur * 44100);
    o->decay = expf(logf(.001f / (vol > .001f ? vol : .001f)) / (dur * 44100 + 1));   /* exponential ramp to .001, like the original */
    plat_audio_unlock();
}
