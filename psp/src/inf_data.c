/* Parses the "levels" blob made by tools/pack.py: themes, enemy kinds, chapters, arcade stretches, forms. */
#include "inf.h"
#include <stdlib.h>
#include <stdio.h>

Theme THM[24]; int NTHM;
EKind EKS[16]; int NEK;
ChapDef CHS[48]; int NCH;
int ORDER[40], NORDER;
ChapDef ARCS[32]; int NARC;
FormDef FORMS[9];

int theme_of(const char* name) { for(int i = 0; i < NTHM; i++) if(!strcmp(THM[i].name, name)) return i; return 0; }
const EKind* ek_of(char k) { for(int i = 0; i < NEK; i++) if(EKS[i].k == k) return &EKS[i]; return NULL; }
ChapDef* chap_by_idx(int idx) { for(int i = 0; i < NCH; i++) if(CHS[i].idx == idx) return &CHS[i]; return NULL; }

static void talk_add(Talk* t, const char* s) {
    const char* bar = strchr(s, '|'); if(!bar) return;
    t->l = realloc(t->l, sizeof(Line) * (t->n + 1)); Line* L = &t->l[t->n++];
    int n = (int)(bar - s); if(n > 11) n = 11; memcpy(L->who, s, n); L->who[n] = 0; L->text = strdup(bar + 1);
}

void inf_data_load(void) {
    char* s = dat_text("levels"); if(!s) return;
    ChapDef* C = NULL; ArenaDef* A = NULL; int rows = 0, cap = 0;
    char* save = NULL;
    for(char* l = strtok_r(s, "\n", &save); l; l = strtok_r(NULL, "\n", &save)) {
        char a[16][48];
        if(!strncmp(l, "FORM ", 5)) {
            char id[8]; int n = 0; sscanf(l + 5, "%7s %n", id, &n); int fi = -1;
            static const char* ids[9] = { "vael", "ember", "storm", "grave", "frost", "blood", "void", "star", "crown" };
            for(int i = 0; i < 9; i++) if(!strcmp(ids[i], id)) fi = i;
            if(fi >= 0) { FormDef* F = &FORMS[fi]; strcpy(F->id, id); char* p = l + 5 + n; char* f[4] = { 0 }; int k = 0; f[k++] = p;
                for(; *p && k < 4; p++) if(*p == '|') { *p = 0; f[k++] = p + 1; }
                snprintf(F->name, 24, "%s", f[0] ? f[0] : ""); snprintf(F->sub, 32, "%s", f[1] ? f[1] : ""); F->col = hexcol(f[2]); snprintf(F->desc, 120, "%s", f[3] ? f[3] : ""); }
        }
        else         if(!strncmp(l, "THEME ", 6) && NTHM < 24) {
            Theme* t = &THM[NTHM++]; float amb; int storm;
            if(sscanf(l + 6, "%15s %47s %47s %47s %47s %47s %47s %47s %47s %f %47s %7s %d", t->name, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], &amb, a[8], t->liquid, &storm) == 13) {
                t->stone = hexcol(a[0]); t->top = hexcol(a[1]); t->moss = hexcol(a[2]); t->sky[0] = hexcol(a[3]); t->sky[1] = hexcol(a[4]); t->sky[2] = hexcol(a[5]);
                t->accent = hexcol(a[6]); t->dust = hexcol(a[7]); t->amb = amb; t->amc = hexcol(a[8]); t->storm = storm;
            }
        } else if(!strncmp(l, "EK ", 3) && NEK < 16) {
            EKind* e = &EKS[NEK++]; char k[4], base[4], tint[16];
            sscanf(l + 3, "%3s %11s %d %d %d %f %f %d %f %f %d %d %3s %f %15s %23s", k, e->spr, &e->hp, &e->hw, &e->hh, &e->spd, &e->chase, &e->range, &e->mspd, &e->jump, &e->fly, &e->armor, base, &e->scale, tint, e->name);
            e->k = k[0]; e->base = base[0]; e->tinted = tint[0] == '#'; e->tint = e->tinted ? hexcol(tint) : 0xFFFFFFFF;
            for(char* p = e->name; *p; p++) if(*p == '_') *p = ' ';
        } else if(!strncmp(l, "ORDER ", 6)) {
            char* p = l + 6; int v, n; while(NORDER < 40 && sscanf(p, "%d%n", &v, &n) == 1) { ORDER[NORDER++] = v; p += n; }
        } else if(!strncmp(l, "CH ", 3) && NCH < 48) {
            C = &CHS[NCH++]; memset(C, 0, sizeof *C); A = NULL; char th[16];
            sscanf(l + 3, "%d %15s %15s %d %d %d %d", &C->idx, th, C->music, &C->w, &C->h, &C->bonus, &C->act);
            C->theme = theme_of(th); C->rows = malloc(C->w * C->h); memset(C->rows, '.', C->w * C->h); rows = 0;
        } else if(!strncmp(l, "ARC ", 4) && NARC < 32) {
            C = &ARCS[NARC++]; memset(C, 0, sizeof *C); A = NULL; char th[16];
            sscanf(l + 4, "%15s %d %d", th, &C->w, &C->h); C->theme = theme_of(th); strcpy(C->music, "gauntlet"); strcpy(C->num, "~"); strcpy(C->title, "INFINITE ARCADE");
            C->rows = malloc(C->w * C->h); memset(C->rows, '.', C->w * C->h); rows = 0; C->idx = -1;
        } else if(!C) continue;
        else if(!strncmp(l, "NUM ", 4)) snprintf(C->num, 16, "%s", l + 4);
        else if(!strncmp(l, "TITLE ", 6)) snprintf(C->title, 48, "%s", l + 6);
        else if(!strncmp(l, "SUB ", 4)) snprintf(C->sub, 96, "%s", l + 4);
        else if(!strncmp(l, "ROW ", 4)) { if(rows < C->h) { int n = (int)strlen(l + 4); if(n > C->w) n = C->w; memcpy(C->rows + rows * C->w, l + 4, n); rows++; } }
        else if(!strncmp(l, "ARENA ", 6) && C->na < 3) {
            A = &C->ar[C->na++]; memset(A, 0, sizeof *A);
            sscanf(l + 6, "%d %d %d %d %11s %d %d %d %d %d", &A->x0, &A->x1, &A->top, &A->bot, A->boss, &A->bx, &A->by, &A->sx, &A->sy, &A->final);
            if(A->boss[0] == '-') A->boss[0] = 0;
        } else if(!A) {
            if(!strncmp(l, "HINT ", 5) && C->nh < 6) { int n = 0; sscanf(l + 5, "%d %d %n", &C->hint[C->nh].x, &C->hint[C->nh].y, &n); snprintf(C->hint[C->nh].t, 96, "%s", l + 5 + n); C->nh++; }
            else if(!strncmp(l, "LORE ", 5) && C->nl < 8) C->lore[C->nl++] = strdup(l + 5);
            else if(!strncmp(l, "INTRO ", 6)) talk_add(&C->intro, l + 6);
            else if(!strncmp(l, "AFTER ", 6)) talk_add(&C->after, l + 6);
        }
        if(A) {
            if(!strncmp(l, "AGATE ", 6) && A->ng < 4) { sscanf(l + 6, "%d %d %d", &A->gates[A->ng][0], &A->gates[A->ng][1], &A->gates[A->ng][2]); A->ng++; }
            else if(!strncmp(l, "ALABEL ", 7)) snprintf(A->label, 80, "%s", l + 7);
            else if(!strncmp(l, "ACARD ", 6)) { const char* b = strchr(l, '|'); if(b) { int n = (int)(b - (l + 6)); if(n > 63) n = 63; memcpy(A->card[0], l + 6, n); A->card[0][n] = 0; snprintf(A->card[1], 64, "%s", b + 1); } }
            else if(!strncmp(l, "WAVE ", 5) && A->nw < 8) {
                char* p = l + 5; int n = 0, used; char k; int x, y;
                while(n < 10 && sscanf(p, " %c:%d:%d%n", &k, &x, &y, &used) == 3) { A->w[A->nw][n].k = k; A->w[A->nw][n].x = x; A->w[A->nw][n].y = y; n++; p += used; }
                A->wn[A->nw++] = n;
            }
            else if(!strncmp(l, "AIN ", 4)) talk_add(&A->intro, l + 4);
            else if(!strncmp(l, "AOUT ", 5)) talk_add(&A->outro, l + 5);
            else if(!strncmp(l, "AP2 ", 4)) talk_add(&A->p2, l + 4);
            else if(!strncmp(l, "HINT ", 5) || !strncmp(l, "LORE ", 5) || !strncmp(l, "INTRO ", 6) || !strncmp(l, "AFTER ", 6)) {
                A = NULL;   /* arena block over: handle the line as a chapter line */
                if(!strncmp(l, "HINT ", 5) && C->nh < 6) { int n = 0; sscanf(l + 5, "%d %d %n", &C->hint[C->nh].x, &C->hint[C->nh].y, &n); snprintf(C->hint[C->nh].t, 96, "%s", l + 5 + n); C->nh++; }
                else if(!strncmp(l, "LORE ", 5) && C->nl < 8) C->lore[C->nl++] = strdup(l + 5);
                else if(!strncmp(l, "INTRO ", 6)) talk_add(&C->intro, l + 6);
                else if(!strncmp(l, "AFTER ", 6)) talk_add(&C->after, l + 6);
            }
        }
        if(!strcmp(l, "END")) { C = NULL; A = NULL; }
        (void)cap;
    }
    free(s);
    plat_log("data: %d themes, %d foes, %d chapters, %d story steps, %d arcade stretches", NTHM, NEK, NCH, NORDER, NARC);
}
