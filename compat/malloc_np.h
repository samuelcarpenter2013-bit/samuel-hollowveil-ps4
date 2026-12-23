/* PS4 (OpenOrbis) shim for the FreeBSD header QuickJS includes.
   The console libc may not export malloc_usable_size; QuickJS treats 0 as "unknown". */
#include <stdlib.h>
#define malloc_usable_size(p) ((size_t)0)
