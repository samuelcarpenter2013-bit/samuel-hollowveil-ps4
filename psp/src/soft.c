/* A tiny software renderer that draws into an ARGB buffer with real alpha ("over" compositing).
 * Used to paint level tiles once into chunk textures (the 3DS GPU path is slow with thousands of tiny draws). */
#include "hv.h"

static inline void over(u32* d, u32 s) {
    u32 sa = s >> 24; if(!sa) return;
    u32 da = *d >> 24;
    if(sa == 255 || !da) { *d = s; return; }
    u32 oa = sa + da * (255 - sa) / 255; if(!oa) { *d = 0; return; }
    u32 r = (((s >> 16) & 255) * sa + ((*d >> 16) & 255) * da * (255 - sa) / 255) / oa;
    u32 g = (((s >> 8) & 255) * sa + ((*d >> 8) & 255) * da * (255 - sa) / 255) / oa;
    u32 b = ((s & 255) * sa + (*d & 255) * da * (255 - sa) / 255) / oa;
    *d = (oa << 24) | (r << 16) | (g << 8) | b;
}
static inline u32 modc(u32 t, u32 c) {
    u32 a = ((t >> 24) * (c >> 24)) / 255, r = (((t >> 16) & 255) * ((c >> 16) & 255)) / 255, g = (((t >> 8) & 255) * ((c >> 8) & 255)) / 255, b = ((t & 255) * (c & 255)) / 255;
    return (a << 24) | (r << 16) | (g << 8) | b;
}
void soft_img(u32* dst, int W, int H, const u32* src, int tw, int th, float sx, float sy, float sw, float sh, float dx, float dy, float dw, float dh, u32 col, int fl) {
    if(!src || dw <= 0 || dh <= 0) return;
    int x0 = (int)floorf(dx + .5f), y0 = (int)floorf(dy + .5f), x1 = (int)floorf(dx + dw + .5f), y1 = (int)floorf(dy + dh + .5f);
    if(x0 < 0) x0 = 0; if(y0 < 0) y0 = 0; if(x1 > W) x1 = W; if(y1 > H) y1 = H;
    for(int y = y0; y < y1; y++) {
        int v = (int)floorf(sy + (y + .5f - dy) * sh / dh); if(v < 0 || v >= th) continue;
        for(int x = x0; x < x1; x++) {
            float fu = (x + .5f - dx) * sw / dw; int u = (int)floorf((fl & D_FLIPX) ? sx + sw - fu : sx + fu); if(u < 0 || u >= tw) continue;
            over(&dst[y * W + x], modc(src[v * tw + u], col));
        }
    }
}
void soft_rect(u32* dst, int W, int H, float x, float y, float w, float h, u32 col) {
    int x0 = (int)floorf(x + .5f), y0 = (int)floorf(y + .5f), x1 = (int)floorf(x + w + .5f), y1 = (int)floorf(y + h + .5f);
    if(x1 == x0 && w > .2f) x1 = x0 + 1; if(y1 == y0 && h > .2f) y1 = y0 + 1;
    if(x0 < 0) x0 = 0; if(y0 < 0) y0 = 0; if(x1 > W) x1 = W; if(y1 > H) y1 = H;
    for(int yy = y0; yy < y1; yy++) for(int xx = x0; xx < x1; xx++) over(&dst[yy * W + xx], col);
}
