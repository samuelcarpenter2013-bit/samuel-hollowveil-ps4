/* HollowVeil Portable "plus" features (the New 3DS build): Home Island and its shops, glimmer coins,
 * mana orbs, crits, element effects, Veil Seers, and the touch-screen map and bag. */
#ifndef PLUS_H
#define PLUS_H
int  plus_bag_add(int item);
void plus_bag_take(int slot);
int  plus_bag_count(int slot);
int  plus_crit(int n, float x, float y);
void plus_element(Foe* f, int form);
void plus_on_kill(Foe* f);
void plus_glim(int n, float x, float y);
float plus_soles(void);
void plus_update(void);
void plus_draw_world(float cx, float cy);
void plus_draw_top(float cx, float cy);
void plus_hud(void);
int  plus_seer_hunts(Foe* f);
void plus_arcade_seers(int seg);
void home_start(void);
int  plus_play_tick(void);   /* 1 = it used this frame's input (shop open, a talk began) */
void plus_ui_draw(void);
void plus_load(void);
void plus_touch_tick(void);
void plus_bottom(void);
extern int plus_glimmer(void);
#endif
