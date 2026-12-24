// A tiny fork-join pool. Pixel work (full-screen layers, the copy to the TV) is split by rows;
// every call returns only when all rows are done, so callers never see threading at all.
#include <pthread.h>
#include <stdatomic.h>
#include <emmintrin.h>
#include "workers.h"
void plat_sleep_us(int us);

#define MAXW 7
typedef struct { void (*fn)(void*, int, int); void* arg; int y0, y1, chunk; } Job;
static Job job;
/* rows_left counts rows still to draw. The caller only ever waits on that, and it draws rows itself
   too, so a helper thread the system never schedules can't hold a frame up: the caller just does the
   rows alone. (Waiting on the helpers themselves hung the PS4 at start-up when the caller's spin
   kept them from getting a turn on its core.) */
static atomic_int next_row, rows_left, generation, sleepers;
static int nworkers;
static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t cv = PTHREAD_COND_INITIALIZER;

static void run_chunks(void) {
    for(;;) {
        int chunk = job.chunk;
        int y = atomic_fetch_add_explicit(&next_row, chunk, memory_order_acq_rel);
        if(y >= job.y1) return;
        int e = y + chunk; if(e > job.y1) e = job.y1;
        job.fn(job.arg, y, e);
        atomic_fetch_sub_explicit(&rows_left, e - y, memory_order_release);
    }
}
static void* worker(void* a) {
    int seen = 0;
    for(;;) {
        int g, spins = 0;
        while((g = atomic_load_explicit(&generation, memory_order_acquire)) == seen) {
            if(++spins < 2000) { _mm_pause(); continue; }
            pthread_mutex_lock(&mu);
            atomic_fetch_add(&sleepers, 1);
            while(atomic_load(&generation) == seen) pthread_cond_wait(&cv, &mu);
            atomic_fetch_sub(&sleepers, 1);
            pthread_mutex_unlock(&mu);
        }
        seen = g;
        run_chunks();
    }
    return a;
}
void hvr_workers_start(int extra) {
    if(extra > MAXW) extra = MAXW;
    for(int i = 0; i < extra; i++) {
        pthread_t t; pthread_attr_t at;
        pthread_attr_init(&at); pthread_attr_setstacksize(&at, 256 * 1024);
        if(pthread_create(&t, &at, worker, NULL) != 0) break;
        nworkers++;
    }
}
void hvr_parallel_rows(int y0, int y1, int min_rows, void (*fn)(void*, int, int), void* arg) {
    int n = y1 - y0;
    if(n <= 0) return;
    if(!nworkers || n < min_rows) { fn(arg, y0, y1); return; }
    int chunk = n / ((nworkers + 1) * 2); if(chunk < 8) chunk = 8;
    job = (Job){ fn, arg, y0, y1, chunk };
    atomic_store_explicit(&rows_left, n, memory_order_release);
    atomic_store_explicit(&next_row, y0, memory_order_release);
    atomic_fetch_add(&generation, 1);
    if(atomic_load(&sleepers) > 0) { pthread_mutex_lock(&mu); pthread_cond_broadcast(&cv); pthread_mutex_unlock(&mu); }
    run_chunks();
    int spins = 0;
    while(atomic_load_explicit(&rows_left, memory_order_acquire) > 0) { if(++spins < 2000) _mm_pause(); else plat_sleep_us(20); }
}
