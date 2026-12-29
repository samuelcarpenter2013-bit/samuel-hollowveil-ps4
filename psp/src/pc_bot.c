/* PC test bots: scripted controllers for the headless build. */
#include "hv.h"
#include <stdlib.h>
#include <stdio.h>
extern u32 (*pc_input_hook)(int frame, float* ax, float* ay);
void inf_debug_start(int what); void cl_enter(void);
extern int g_mode; extern int TALKING;
static int start_what = 0, mode_classic = 0, started = 0;
/* a walker: runs right, jumps and dashes now and then, strikes often, skips dialogue */
static u32 walker(int f, float* ax, float* ay) {
    u32 b = 0;
    if(!started && f == 5) { started = 1; if(mode_classic) { g_mode = MODE_CLASSIC; cl_enter(); } else { g_mode = MODE_INF; inf_debug_start(start_what); } }
    if(f < 8) return 0;
    if(mode_classic && f < 40) return (f % 10 == 0) ? B_X : 0;   /* title: NEW GAME is the first item without a save */
    b |= B_RIGHT;
    if(f % 47 < 12) b |= B_X;            /* jump, hold a little */
    if(f % 23 == 0) b |= B_SQ;
    if(f % 9 == 0) b |= B_X & 0;
    if(f % 90 == 45) *ax = 1;            /* dash flick */
    if(f % 300 == 150) *ay = -1;         /* bolt */
    if(f % 17 == 0) b |= B_X;            /* also skips text */
    if(f % 70 == 35) b |= B_O;           /* special */
    return b;
}
void pc_bot_install(const char* name) {
    if(!strncmp(name, "step", 4)) start_what = atoi(name + 4);
    else if(!strncmp(name, "bonus", 5)) start_what = 100 + atoi(name + 5);
    else if(!strcmp(name, "arcade")) start_what = -1;
    else if(!strcmp(name, "classic")) mode_classic = 1;
    else if(!strcmp(name, "menu")) { pc_input_hook = NULL; return; }
    pc_input_hook = walker;
}
