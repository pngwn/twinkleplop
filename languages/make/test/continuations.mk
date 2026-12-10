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
