# ---- basics.mk ----
# Build settings for a small tool
PROGRAM  = greeter
SOURCES := main.c greet.c util.c
OBJECTS  = $(SOURCES:.c=.o)
PREFIX  ?= /usr/local
CFLAGS  += -Wall -O2
STAMP   != date +%Y%m%d
EAGER  ::= $(PROGRAM)-$(STAMP)
LATE  :::= $(EAGER) # an immediate value with a comment

.PHONY: all clean install

all: $(PROGRAM)

$(PROGRAM): $(OBJECTS)
	$(CC) $(LDFLAGS) -o $@ $^ $(LDLIBS)

%.o: %.c greet.h
	@echo "compiling $<"
	$(CC) $(CFLAGS) -c $< -o $@

clean:
	-rm -f $(PROGRAM) $(OBJECTS)

install: all
	+$(MAKE) -C docs install
	install -m 755 $(PROGRAM) $(DESTDIR)$(PREFIX)/bin/$(PROGRAM)


# ---- conditionals.mk ----
ifeq ($(OS),Windows_NT)
  EXE := .exe
else ifeq "$(shell uname -s)" "Darwin"
  EXE :=
  LDFLAGS += -framework CoreFoundation
else ifneq '$(findstring linux,$(TARGET))' ''
  EXE :=
else
  $(error unsupported system)
endif

ifdef VERBOSE
  Q :=
else
  Q := @
endif

ifndef CC
CC = cc
endif # CC

run: app$(EXE)
ifeq ($(MODE),fast)
	$(Q)./app$(EXE) --fast
else
	$(Q)./app$(EXE)
endif
	@echo finished


# ---- continuations.mk ----
SOURCES = one.c \
          two.c \
          three.c

# a comment that runs on \
   to the next line
target: dep1 \
        dep2
	gcc -o $@ \
	    $^ \
	    -lm
	echo "two backslashes end the line" \\
NEXT = value
long_name\
 := split


# ---- define.mk ----
define HELP
Usage: make [target]
  all     build everything # not a comment
  clean   remove build output
endef

define program_template =
$(1): $$($(1)_OBJS)
	$$(CC) -o $$@ $$^
endef

define EMPTY :=
endef

define outer
define inner
nested $(value)
endef
	endef inside a recipe-prefixed line does not end it
endef # back at the top

override define FLAGS +=
-Wextra
endef

$(eval $(call program_template,tool))


# ---- directives.mk ----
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


# ---- recipe-prefix.mk ----
.RECIPEPREFIX = >

all: build
> @echo "recipe lines start with >"
> $(MAKE) -C sub \
>   VERBOSE=1
	VALUE = a tab line is not a recipe here

.RECIPEPREFIX =
legacy:
	@echo back to tabs


# ---- references.mk ----
SRC     := $(wildcard src/*.c lib/**/*.c)
OBJ      = $(patsubst src/%.c,build/%.o,$(SRC))
DEPS     = ${OBJ:%.o=%.d}
NAMES    = $(notdir $(basename $(SRC)))
UPPER    = $(shell echo $(NAMES) | tr a-z A-Z)
FIRST    = $(firstword $(filter-out main,$(NAMES)))
PICK     = $(word 2,$(NAMES))
JOINED   = $(subst $(space),$(comma),$(strip $(NAMES)))
MAYBE    = $(if $(DEBUG),-g,-O2)
EITHER   = $(or $(CC_OVERRIDE),$(CC),cc)
SAME     = $(intcmp $(LEVEL),3,lower,equal,higher)
WHERE    = $(origin CC) $(flavor SRC) $(value OBJ)
empty   :=
space   := $(empty) $(empty)
comma   := ,

define compile_rule
$(1).o: $(1).c
	$$(CC) -c $$< -o $$@
endef

$(foreach name,$(NAMES),$(eval $(call compile_rule,$(name))))
$(info sources: $(SRC))
$(warning $(words $(SRC)) files)

show:
	@echo $@ $< $^ $+ $* $? $| $(@D) $(@F) ${<D}
	@echo "$$HOME and $${USER}" $(shell (cd src && ls))
	@printf '%s\n' $(SRC)


# ---- rules.mk ----
objects := a.o b.o c.o

# static pattern rule with an order-only prerequisite
$(objects): %.o: %.c | build
	cp $< build/$@

build:
	mkdir -p $@

# double-colon rules run separately
notes:: first.txt
	cat $< >> $@
notes:: second.txt
	cat $< >> $@

# grouped targets made by one recipe
parser.c parser.h &: parser.y
	bison --defines=parser.h -o parser.c $<

# a recipe on the rule line
quick: ; @echo done
check: test lint ; ./run-checks --all # passed to the shell

# target-specific and pattern-specific variables
debug: CFLAGS += -g -O0
release: override CFLAGS := -O3
%.so: private LDFLAGS = -shared
export-me: export PATH := $(CURDIR)/bin:$(PATH)

.SUFFIXES:
.DELETE_ON_ERROR:
.SECONDARY: gen.c
.NOTPARALLEL: slow
world: one .WAIT two three

# escaped characters in names
file\:with\:colons: input\#1
	touch '$@'


# ---- unfinished-conditional.mk ----
ifeq ($(A),
B = 1
ifneq "x
C = 2
ifdef
D = 3


# ---- unfinished-define.mk ----
A = before
define NEVER_CLOSED
line one $(ref)
ifeq (a,b)
all: x


# ---- unfinished-reference.mk ----
X = $(patsubst %.c,%.o,$(SRC
Y = ${HOME
all: $(OBJ
	echo $(shell date
Z = done
