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
