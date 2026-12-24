/* Vector row operations on premultiplied ARGB pixels (SSE2: every PS4 and PC has it). */
#ifndef HVR_PIXELS_H
#define HVR_PIXELS_H
#include <emmintrin.h>
#include <stdint.h>
#include <string.h>
static inline uint32_t px1_mul(uint32_t x, uint32_t a) {
    uint32_t rb = (x & 0xff00ff) * a + 0x800080; rb = (rb + ((rb >> 8) & 0xff00ff)) >> 8;
    uint32_t ag = ((x >> 8) & 0xff00ff) * a + 0x800080; ag = (ag + ((ag >> 8) & 0xff00ff)) >> 8;
    return (rb & 0xff00ff) | ((ag & 0xff00ff) << 8);
}
static inline uint32_t px1_add(uint32_t p, uint32_t q) { return (uint32_t)_mm_cvtsi128_si32(_mm_adds_epu8(_mm_cvtsi32_si128((int)p), _mm_cvtsi32_si128((int)q))); }
/* (x*a)/255 rounded, for eight 16-bit lanes */
static inline __m128i mul255(__m128i x, __m128i a) {
    __m128i t = _mm_add_epi16(_mm_mullo_epi16(x, a), _mm_set1_epi16(128));
    return _mm_srli_epi16(_mm_add_epi16(t, _mm_srli_epi16(t, 8)), 8);
}
/* four pixels times one factor */
static inline __m128i px4_mul1(__m128i p, __m128i a16) {
    __m128i z = _mm_setzero_si128();
    return _mm_packus_epi16(mul255(_mm_unpacklo_epi8(p, z), a16), mul255(_mm_unpackhi_epi8(p, z), a16));
}
/* four pixels times (255 - alpha of s) */
static inline __m128i px4_mul_inva(__m128i d, __m128i s) {
    __m128i z = _mm_setzero_si128(), ff = _mm_set1_epi16(255);
    __m128i sl = _mm_unpacklo_epi8(s, z), sh = _mm_unpackhi_epi8(s, z);
    __m128i al = _mm_shufflehi_epi16(_mm_shufflelo_epi16(sl, 0xff), 0xff), ah = _mm_shufflehi_epi16(_mm_shufflelo_epi16(sh, 0xff), 0xff);
    return _mm_packus_epi16(mul255(_mm_unpacklo_epi8(d, z), _mm_sub_epi16(ff, al)), mul255(_mm_unpackhi_epi8(d, z), _mm_sub_epi16(ff, ah)));
}
static inline void span_over(uint32_t* d, const uint32_t* s, int n, uint32_t ca) {
    int i = 0; const __m128i am = _mm_set1_epi32((int)0xff000000), z = _mm_setzero_si128(), c16 = _mm_set1_epi16((short)ca);
    for(; i + 4 <= n; i += 4) {
        __m128i p = _mm_loadu_si128((const __m128i*)(s + i));
        __m128i a = _mm_and_si128(p, am);
        if(_mm_movemask_epi8(_mm_cmpeq_epi32(p, z)) == 0xffff) continue;
        if(ca >= 255) { if(_mm_movemask_epi8(_mm_cmpeq_epi32(a, am)) == 0xffff) { _mm_storeu_si128((__m128i*)(d + i), p); continue; } }
        else p = px4_mul1(p, c16);
        __m128i q = _mm_loadu_si128((const __m128i*)(d + i));
        _mm_storeu_si128((__m128i*)(d + i), _mm_adds_epu8(p, px4_mul_inva(q, p)));
    }
    for(; i < n; i++) { uint32_t p = s[i]; if(!p) continue; if(ca < 255) p = px1_mul(p, ca); d[i] = px1_add(p, px1_mul(d[i], 255 - (p >> 24))); }
}
static inline void span_plus(uint32_t* d, const uint32_t* s, int n, uint32_t ca) {
    int i = 0; const __m128i z = _mm_setzero_si128(), c16 = _mm_set1_epi16((short)ca);
    for(; i + 4 <= n; i += 4) {
        __m128i p = _mm_loadu_si128((const __m128i*)(s + i));
        if(_mm_movemask_epi8(_mm_cmpeq_epi32(p, z)) == 0xffff) continue;
        if(ca < 255) p = px4_mul1(p, c16);
        _mm_storeu_si128((__m128i*)(d + i), _mm_adds_epu8(p, _mm_loadu_si128((const __m128i*)(d + i))));
    }
    for(; i < n; i++) { uint32_t p = s[i]; if(!p) continue; if(ca < 255) p = px1_mul(p, ca); d[i] = px1_add(p, d[i]); }
}
static inline void span_dstout(uint32_t* d, const uint32_t* s, int n, uint32_t ca) {
    int i = 0; const __m128i z = _mm_setzero_si128(), c16 = _mm_set1_epi16((short)ca);
    for(; i + 4 <= n; i += 4) {
        __m128i p = _mm_loadu_si128((const __m128i*)(s + i));
        if(_mm_movemask_epi8(_mm_cmpeq_epi32(p, z)) == 0xffff) continue;
        if(ca < 255) p = px4_mul1(p, c16);
        _mm_storeu_si128((__m128i*)(d + i), px4_mul_inva(_mm_loadu_si128((const __m128i*)(d + i)), p));
    }
    for(; i < n; i++) { uint32_t a = s[i] >> 24; if(ca < 255) a = (a * ca + 127) / 255; d[i] = px1_mul(d[i], 255 - a); }
}
static inline void span_solid_over(uint32_t* d, uint32_t col, int n) {
    int i = 0; uint32_t ia = 255 - (col >> 24); const __m128i c = _mm_set1_epi32((int)col), a16 = _mm_set1_epi16((short)ia);
    if(!ia) { for(; i + 4 <= n; i += 4) _mm_storeu_si128((__m128i*)(d + i), c); for(; i < n; i++) d[i] = col; return; }
    for(; i + 4 <= n; i += 4) _mm_storeu_si128((__m128i*)(d + i), _mm_adds_epu8(c, px4_mul1(_mm_loadu_si128((const __m128i*)(d + i)), a16)));
    for(; i < n; i++) d[i] = px1_add(col, px1_mul(d[i], ia));
}
static inline void span_solid_plus(uint32_t* d, uint32_t col, int n) {
    int i = 0; const __m128i c = _mm_set1_epi32((int)col);
    for(; i + 4 <= n; i += 4) _mm_storeu_si128((__m128i*)(d + i), _mm_adds_epu8(c, _mm_loadu_si128((const __m128i*)(d + i))));
    for(; i < n; i++) d[i] = px1_add(col, d[i]);
}
/* doubles a row; the destination may be write-combining video memory (16-byte aligned) */
static inline void span_double_stream(uint32_t* d, const uint32_t* s, int n) {
    const __m128i am = _mm_set1_epi32((int)0xff000000); int i = 0;
    for(; i + 4 <= n; i += 4) { __m128i p = _mm_or_si128(_mm_loadu_si128((const __m128i*)(s + i)), am);
        _mm_stream_si128((__m128i*)(d + i * 2), _mm_unpacklo_epi32(p, p)); _mm_stream_si128((__m128i*)(d + i * 2 + 4), _mm_unpackhi_epi32(p, p)); }
    for(; i < n; i++) d[i * 2] = d[i * 2 + 1] = s[i] | 0xff000000u;
}
#endif
