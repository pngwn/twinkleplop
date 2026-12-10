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
