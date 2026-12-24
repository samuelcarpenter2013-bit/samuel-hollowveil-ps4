// The toolchain's libc (musl) only locks its heap when musl itself created the program's threads.
// Our threads come from the console's libkernel, so its counter stays at zero and malloc/free ran with
// no lock at all: the game and audio threads corrupted the heap sooner or later (a crash after a while,
// most often seen on the menu). The linker routes every allocation through these locked versions
// (see --wrap in Makefile.ps4).
//
// The lock is RE-ENTRANT. musl's realloc and calloc call malloc themselves, and --wrap sends those inner
// calls back through __wrap_malloc while the lock is already held. With a plain lock that thread waited on
// itself forever: the game froze on start-up (the first realloc that had to move a block).
#include <stdatomic.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>
#include <emmintrin.h>
#include <pthread.h>
#include <orbis/libkernel.h>

void* __real_malloc(size_t); void __real_free(void*); void* __real_realloc(void*, size_t);
static atomic_flag lk = ATOMIC_FLAG_INIT;
static _Atomic uintptr_t owner;   /* thread holding the lock, 0 when free */
static int depth;                 /* only touched by the owner */
volatile unsigned hvr_heap_long_waits; /* times a thread waited unusually long for the heap */
uintptr_t hvr_heap_owner(void) { return atomic_load(&owner); }
int hvr_heap_depth(void) { return depth; }
static inline uintptr_t self(void) { return (uintptr_t)pthread_self(); }
static inline void lock(void) {
    uintptr_t me = self();
    if(atomic_load_explicit(&owner, memory_order_relaxed) == me) { depth++; return; }
    int spins = 0;
    while(atomic_flag_test_and_set_explicit(&lk, memory_order_acquire)) { if(++spins < 200) _mm_pause(); else { if(spins == 20000) hvr_heap_long_waits++; sceKernelUsleep(1); } }
    atomic_store_explicit(&owner, me, memory_order_relaxed);
    depth = 1;
}
static inline void unlock(void) {
    if(--depth > 0) return;
    atomic_store_explicit(&owner, 0, memory_order_relaxed);
    atomic_flag_clear_explicit(&lk, memory_order_release);
}
void* __wrap_malloc(size_t n) { lock(); void* p = __real_malloc(n); unlock(); return p; }
void __wrap_free(void* p) { if(!p) return; lock(); __real_free(p); unlock(); }
void* __wrap_realloc(void* p, size_t n) { lock(); void* q = __real_realloc(p, n); unlock(); return q; }
void* __wrap_calloc(size_t a, size_t b) {
    size_t n; if(__builtin_mul_overflow(a, b, &n)) return NULL;
    void* p = __wrap_malloc(n); if(p) memset(p, 0, n); return p;
}
