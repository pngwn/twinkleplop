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
