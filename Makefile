# Linux build of the runtime: used for testing the port on a PC.
CC ?= gcc
CFLAGS ?= -O2 -g
QJS = third_party/quickjs
PVG = third_party/plutovg
QJS_SRC = $(QJS)/quickjs.c $(QJS)/libregexp.c $(QJS)/libunicode.c $(QJS)/cutils.c $(QJS)/dtoa.c
PVG_SRC = $(wildcard $(PVG)/source/*.c)
APP_SRC = src/core.c src/canvas.c src/audio.c src/workers.c src/plat_linux.c
OBJ = $(patsubst %.c,build/linux/%.o,$(QJS_SRC) $(PVG_SRC) $(APP_SRC))
DEFS = -D_GNU_SOURCE -DCONFIG_VERSION=\"hvr\" -DPLUTOVG_BUILD_STATIC
INC = -I$(QJS) -I$(PVG)/include -Isrc

all: hvr-linux assets/game.js

hvr-linux: $(OBJ)
	$(CC) $(CFLAGS) -o $@ $^ -lm -lpthread

build/linux/%.o: %.c
	@mkdir -p $(dir $@)
	$(CC) $(CFLAGS) $(DEFS) $(INC) -w -MMD -c -o $@ $<

assets/game.js: game/Hollowveil-Remastered-PS4.html tools/extract_game.py
	python3 tools/extract_game.py $< $@

assets/shim.js: src/shim.js
	cp $< $@

all: assets/shim.js

clean:
	rm -rf build hvr-linux
.PHONY: all clean

# rebuild when a header changes
-include $(OBJ:.o=.d)
