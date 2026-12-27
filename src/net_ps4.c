/* PS4 updater: HTTPS downloads on a background thread (to memory or to a file), and installing a package
   through the system's background download service (the same way homebrew stores install). */
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <pthread.h>
#include <sys/stat.h>
#include <orbis/Net.h>
#include <orbis/Ssl.h>
#include <orbis/Http.h>
#include <orbis/Sysmodule.h>
#include <orbis/Bgft.h>
#include <orbis/AppInstUtil.h>
#include "hvr.h"

static int net_ready = 0, net_pool = -1, ssl_ctx = -1, http_ctx = -1;
static volatile int dl_state = 0; /* 0 idle, 1 running, 2 done, 3 failed */
static volatile long long dl_got = 0, dl_total = 0;
static volatile int dl_err = 0;
static char dl_url[2048], dl_path[512];
static char* dl_mem = NULL; static size_t dl_mem_len = 0;
static volatile int dl_stage = 0; /* 1 init 2 template 3 connect 4 request 5 send 6 status 7 read 8 file */
static char dl_final[2048];
/* every attempt is written to /data/hollowveil-updater.log, so a failure can be read back later */
static void ulog(const char* fmt, long long a, long long b) { FILE* l = fopen("/data/hollowveil-updater.log", "a"); if (!l) return; fprintf(l, fmt, a, b); fputc('\n', l); fclose(l); }

static int net_init(void) {
    if (net_ready) return 0;

    sceSysmoduleLoadModuleInternal(ORBIS_SYSMODULE_INTERNAL_NET);
    sceSysmoduleLoadModuleInternal(ORBIS_SYSMODULE_INTERNAL_SSL);
    sceSysmoduleLoadModuleInternal(ORBIS_SYSMODULE_INTERNAL_HTTP);
    sceNetInit();
    net_pool = sceNetPoolCreate("hvrnet", 64 * 1024, 0); if (net_pool < 0) return net_pool;
    ssl_ctx = sceSslInit(256 * 1024); if (ssl_ctx < 0) return ssl_ctx;
    http_ctx = sceHttpInit(net_pool, ssl_ctx, 256 * 1024); if (http_ctx < 0) return http_ctx;
    net_ready = 1; return 0;
}

/* one request; follows redirects by hand, opening a fresh connection for each new address (GitHub sends release
   files from a different server, and the library's own redirect kept asking the first one, which answers 404) */
static int open_req(int tpl, char* url, int* conn_out, int* req_out) {
    for (int hop = 0; hop < 6; hop++) {
        dl_stage = 3; int conn = sceHttpCreateConnectionWithURL(tpl, url, 1); if (conn < 0) return conn;
        dl_stage = 4; int req = sceHttpCreateRequestWithURL(conn, 0 /* GET */, url, 0); if (req < 0) { sceHttpDeleteConnection(conn); return req; }
        ((int (*)(int, int))sceHttpSetAutoRedirect)(req, 0);
        if (strstr(url, "api.github.com")) sceHttpAddRequestHeader(req, "Accept", "application/vnd.github+json", 0);
        dl_stage = 5; int r = sceHttpSendRequest(req, NULL, 0); if (r < 0) { sceHttpDeleteRequest(req); sceHttpDeleteConnection(conn); return r; }
        dl_stage = 6; int status = 0; sceHttpGetStatusCode(req, &status);
        if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
            char* hdr = NULL; size_t hs = 0; char next[2048]; next[0] = 0;
            if (sceHttpGetAllResponseHeaders(req, &hdr, &hs) >= 0 && hdr) {
                for (size_t i = 0; i + 9 < hs; i++) {
                    if ((i == 0 || hdr[i - 1] == '\n') && !strncasecmp(hdr + i, "location:", 9)) {
                        size_t j = i + 9; while (j < hs && (hdr[j] == ' ' || hdr[j] == '\t')) j++;
                        size_t k = 0; while (j < hs && hdr[j] != '\r' && hdr[j] != '\n' && k < sizeof next - 1) next[k++] = hdr[j++];
                        next[k] = 0; break;
                    }
                }
            }
            sceHttpDeleteRequest(req); sceHttpDeleteConnection(conn);
            if (!next[0]) return -status;
            snprintf(url, 2048, "%s", next); continue;
        }
        if (status < 200 || status >= 300) { sceHttpDeleteRequest(req); sceHttpDeleteConnection(conn); return -status; }
        snprintf(dl_final, sizeof dl_final, "%s", url); *conn_out = conn; *req_out = req; return 0;
    }
    return -310; /* too many redirects */
}

static void* dl_thread(void* arg) {
    dl_stage = 1; int r = net_init(); int tpl = -1, conn = -1, req = -1; FILE* f = NULL;
    if (r < 0) { dl_err = r; goto fail; }
    dl_stage = 2; tpl = sceHttpCreateTemplate(http_ctx, "HollowVeil-Updater/1.0", 2 /* HTTP/1.1 */, 1);
    if (tpl < 0) { dl_err = tpl; goto fail; }
    sceHttpsDisableOption(tpl, 0x01); /* the console's certificate list is old; we only read our own repository */
    char url[2048]; snprintf(url, sizeof url, "%s", dl_url);
    r = open_req(tpl, url, &conn, &req); if (r < 0) { dl_err = r; goto fail; }
    int res = 0; size_t len = 0;
    if (sceHttpGetResponseContentLength(req, &res, &len) >= 0 && res == 0) dl_total = (long long)len;
    if (dl_path[0]) { if (!strncmp(dl_path, "/data/pkg/", 10)) mkdir("/data/pkg", 0777); f = fopen(dl_path, "wb"); if (!f) { dl_err = -1; goto fail; } }
    dl_stage = 7; static char buf[64 * 1024];
    for (;;) {
        int n = sceHttpReadData(req, buf, sizeof buf);
        if (n < 0) { dl_err = n; goto fail; }
        if (n == 0) break;
        if (f) { if (fwrite(buf, 1, n, f) != (size_t)n) { dl_err = -2; goto fail; } }
        else { char* m = realloc(dl_mem, dl_mem_len + n + 1); if (!m) { dl_err = -3; goto fail; } dl_mem = m; memcpy(dl_mem + dl_mem_len, buf, n); dl_mem_len += n; dl_mem[dl_mem_len] = 0; }
        dl_got += n;
    }
    if (f) fclose(f);
    if (dl_total && dl_got < dl_total) { dl_err = -5; f = NULL; goto fail; }
    sceHttpDeleteRequest(req); sceHttpDeleteConnection(conn); sceHttpDeleteTemplate(tpl);
    ulog("ok %lld bytes (stage %lld)", dl_got, dl_stage); dl_state = 2; return NULL;
fail:
    ulog("failed: code %llx at stage %lld", (long long)(unsigned)dl_err, dl_stage);
    if (f) fclose(f);
    if (req >= 0) sceHttpDeleteRequest(req); if (conn >= 0) sceHttpDeleteConnection(conn); if (tpl >= 0) sceHttpDeleteTemplate(tpl);
    dl_state = 3; return NULL;
}

int plat_net_start(const char* url, const char* path) {
    if (dl_state == 1) return -1;
    snprintf(dl_url, sizeof dl_url, "%s", url); snprintf(dl_path, sizeof dl_path, "%s", path ? path : "");
    free(dl_mem); dl_mem = NULL; dl_mem_len = 0; dl_got = 0; dl_total = 0; dl_err = 0; dl_state = 1;
    dl_stage = 0; dl_final[0] = 0; { FILE* l = fopen("/data/hollowveil-updater.log", "a"); if (l) { fprintf(l, "GET %s\n", dl_url); fclose(l); } }
    pthread_t t; if (pthread_create(&t, NULL, dl_thread, NULL) != 0) { dl_state = 3; dl_err = -4; return -4; }
    pthread_detach(t); return 0;
}
int plat_net_stage(void) { return dl_stage; }
const char* plat_net_final(void) { return dl_final; }
void plat_net_poll(int* state, long long* got, long long* total, int* err, const char** text) {
    *state = dl_state; *got = dl_got; *total = dl_total; *err = dl_err; *text = (dl_state == 2 && dl_mem) ? dl_mem : "";
}

/* install a downloaded package; returns 0 when the system has taken it (it then installs in the background) */
static int bgft_ready = 0;
int plat_pkg_install(const char* path, const char* content_id, const char* name, long long size) {
    if (!bgft_ready) {
        sceSysmoduleLoadModuleInternal(ORBIS_SYSMODULE_INTERNAL_BGFT);
        sceSysmoduleLoadModuleInternal(ORBIS_SYSMODULE_INTERNAL_APP_INST_UTIL);
        sceAppInstUtilInitialize();
        static OrbisBgftInitParams ip; ip.heapSize = 0x100000; ip.heap = malloc(ip.heapSize);
        int r = sceBgftServiceIntInit(&ip); if (r < 0) return r;
        bgft_ready = 1;
    }
    OrbisBgftDownloadParamEx p; memset(&p, 0, sizeof p);
    p.params.entitlementType = 5; p.params.id = content_id; p.params.contentUrl = path; p.params.contentName = name;
    p.params.iconPath = ""; p.params.playgoScenarioId = "0"; p.params.option = ORBIS_BGFT_TASK_OPT_DISABLE_CDN_QUERY_PARAM;
    p.params.packageType = "PS4GD"; p.params.packageSubType = ""; p.params.packageSize = (unsigned long)size; p.slot = 0;
    OrbisBgftTaskId task = -1;
    int r = sceBgftServiceIntDownloadRegisterTaskByStorageEx(&p, &task);
    if (r < 0) return r;
    r = sceBgftServiceDownloadStartTask(task);
    return r < 0 ? r : 0;
}
