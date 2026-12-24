/* Private heap for the script engine. Only the game thread touches it, so it needs no locks:
   small blocks come from per-size free lists, larger ones from malloc. */
#include <stdlib.h>
#include <string.h>
#include "quickjs.h"
#define JH_MAX 512
#define JH_CLASSES (JH_MAX / 16 + 1)
#define JH_SLAB (128 * 1024)
typedef struct JhFree { struct JhFree* next; } JhFree;
static JhFree* jh_free[JH_CLASSES];
static char *jh_cur, *jh_end;
static size_t jh_bytes; /* memory in use by scripts, for the log */
/* an 8-byte header before each block holds its usable size */
static inline size_t* jh_hdr(const void* p) { return (size_t*)p - 1; }
static size_t jh_usable(const void* p) { return p ? *jh_hdr(p) : 0; }
static void* jh_malloc(JSMallocState* op, size_t n) {
    if(n <= JH_MAX - 8) {
        size_t c = (n + 8 + 15) / 16, sz = c * 16; JhFree* f = jh_free[c]; char* b;
        if(f) { jh_free[c] = f->next; b = (char*)f; }
        else {
            if((size_t)(jh_end - jh_cur) < sz) { jh_cur = malloc(JH_SLAB); if(!jh_cur) { jh_end = NULL; return NULL; } jh_end = jh_cur + JH_SLAB; }
            b = jh_cur; jh_cur += sz;
        }
        size_t* h = (size_t*)b; *h = sz - 8; jh_bytes += sz; return h + 1;
    }
    size_t* h = malloc(n + 8 + 8); if(!h) return NULL;
    h++; *h = n; jh_bytes += n; return h + 1; /* keeps 16-byte alignment for big blocks */
}
static void jh_freep(JSMallocState* op, void* p) {
    if(!p) return; size_t u = *jh_hdr(p);
    if(u <= JH_MAX - 8) { size_t c = (u + 8) / 16; JhFree* f = (JhFree*)jh_hdr(p); f->next = jh_free[c]; jh_free[c] = f; jh_bytes -= u + 8; }
    else { jh_bytes -= u; free(jh_hdr(p) - 1); }
}
static void* jh_realloc(JSMallocState* op, void* p, size_t n) {
    if(!p) return n ? jh_malloc(op, n) : NULL;
    if(!n) { jh_freep(op, p); return NULL; }
    size_t u = *jh_hdr(p);
    if(u <= JH_MAX - 8) { if(n <= u) return p; }
    else if(n > JH_MAX - 8) { size_t* h = realloc(jh_hdr(p) - 1, n + 16); if(!h) return NULL; h++; *h = n; jh_bytes += n - u; return h + 1; }
    void* q = jh_malloc(op, n); if(!q) return NULL;
    memcpy(q, p, u < n ? u : n); jh_freep(op, p); return q;
}
static const JSMallocFunctions jh_funcs = { .js_malloc = jh_malloc, .js_free = jh_freep, .js_realloc = jh_realloc, .js_malloc_usable_size = jh_usable };
