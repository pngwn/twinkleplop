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
