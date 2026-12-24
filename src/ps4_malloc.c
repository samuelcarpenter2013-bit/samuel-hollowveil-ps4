// The toolchain's libc (musl) only locks its heap when musl itself created the program's threads.
// Our threads come from the console's libkernel, so its counter stays at zero and malloc/free ran with
// no lock at all: the game and audio threads corrupted the heap sooner or later (a crash after a while,
// most often seen on the menu). The linker routes every allocation through these locked versions
// (see --wrap in Makefile.ps4).
#include <stdatomic.h>
#include <stddef.h>
#include <string.h>
#include <emmintrin.h>
#include <orbis/libkernel.h>

void* __real_malloc(size_t); void __real_free(void*); void* __real_realloc(void*, size_t);
static atomic_flag lk = ATOMIC_FLAG_INIT;
static inline void lock(void) {
    int spins = 0;
    while(atomic_flag_test_and_set_explicit(&lk, memory_order_acquire)) { if(++spins < 200) _mm_pause(); else sceKernelUsleep(1); }
}
static inline void unlock(void) { atomic_flag_clear_explicit(&lk, memory_order_release); }
void* __wrap_malloc(size_t n) { lock(); void* p = __real_malloc(n); unlock(); return p; }
void __wrap_free(void* p) { if(!p) return; lock(); __real_free(p); unlock(); }
void* __wrap_realloc(void* p, size_t n) { lock(); void* q = __real_realloc(p, n); unlock(); return q; }
void* __wrap_calloc(size_t a, size_t b) {
    size_t n; if(__builtin_mul_overflow(a, b, &n)) return NULL;
    void* p = __wrap_malloc(n); if(p) memset(p, 0, n); return p;
}
