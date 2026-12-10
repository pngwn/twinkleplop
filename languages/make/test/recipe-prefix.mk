.RECIPEPREFIX = >

all: build
> @echo "recipe lines start with >"
> $(MAKE) -C sub \
>   VERBOSE=1
	VALUE = a tab line is not a recipe here

.RECIPEPREFIX =
legacy:
	@echo back to tabs
