# A small build for a command line tool
PROGRAM  := lantern
SOURCES  := $(wildcard src/*.c)
OBJECTS   = $(SOURCES:.c=.o)
PREFIX   ?= /usr/local
CFLAGS   += -Wall -O2 -I include
VERSION  != git describe --tags 2>/dev/null || echo dev
override LDFLAGS += -lm
export CC

.PHONY: all clean install
.DEFAULT_GOAL := all

all: $(PROGRAM)

$(PROGRAM): $(OBJECTS) | build
	@echo "linking $@ from $(words $^) objects"
	$(CC) $(LDFLAGS) -o $@ $^

%.o: %.c include/config.h
	$(CC) $(CFLAGS) -DVERSION='"$(VERSION)"' -c $< -o $@

build:
	-mkdir -p $@

debug: CFLAGS += -g -O0
debug: all

ifeq ($(shell uname -s),Darwin)
  LDFLAGS += -framework CoreFoundation
else ifdef CROSS
  CC := $(CROSS)gcc
endif

define test_rule
test-$(1): $(PROGRAM)
	./$(PROGRAM) --check tests/$(1).txt
endef
$(foreach t,basic unicode,$(eval $(call test_rule,$(t))))

install: all
	install -m 0755 $(PROGRAM) $(DESTDIR)$(PREFIX)/bin/
	for f in docs/*.md; do echo "$$f"; done

clean:
	$(RM) $(OBJECTS) $(PROGRAM) \
	  $(patsubst %.c,%.d,$(SOURCES))

-include $(OBJECTS:.o=.d)
vpath %.h include
