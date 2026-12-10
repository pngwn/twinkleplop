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
