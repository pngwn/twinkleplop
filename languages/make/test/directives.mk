include config.mk $(wildcard local/*.mk)
-include $(DEPS)
sinclude optional.mk

vpath %.c src:lib
vpath %.h include
vpath

export PATH
export LANG = C
export
unexport MAKEFLAGS SECRET
override CFLAGS += -fPIC
private HIDDEN = only here
override define BANNER
built by $(USER)
endef
export override VERSION := 1.2
undefine OLD_SETTING
override undefine OTHER

load ./plugin.so
-load ./maybe.so(setup)

# words that look like directives
include-dir: include/
	ls $<
export = not a directive
endif.o: endif.c
