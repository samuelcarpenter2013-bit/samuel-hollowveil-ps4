#ifndef HVR_WORKERS_H
#define HVR_WORKERS_H
/* Fork-join helper: splits [y0,y1) rows between the calling thread and a few workers. */
void hvr_workers_start(int extra_threads);
void hvr_parallel_rows(int y0, int y1, int min_rows, void (*fn)(void* arg, int y0, int y1), void* arg);
#endif
