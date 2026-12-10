name = "world"
plain = 'single #{not} \' quoted'
greet = "hello, #{name}! #{"nested #{name.upcase} too"}"
escapes = "tab\t newline\n unicode é \u{1F600 1F601} hex \x41 octal \101 ctrl \C-a \M-a \cx"
globals = "#@name #@@count #$stdout #$1"
cmd = `ls #{dir}`
sym = :plain
quoted_sym = :"with #{name} space"
single_sym = :'raw sym'
ops = [:+, :-@, :[]=, :<=>, :==, :!, :call?, :set=, :@ivar, :@@cvar, :$gvar, :$1]
hash = { key: 1, "quoted key": 2, 'single': 3, Const: 4, if: 5, "#{name}": 6 }
call(key: 1, other: value)
chars = [?a, ?\n, ?é, ?", ?#, ?é]
words = %w[one two #{three}]
iwords = %W(one #{name} three)
syms = %i<a b c>
isyms = %I{a #{name} c}
single = %q(it's (nested (parens)) here)
double = %Q[value #{name} [nested]]
bare = %(also #{name} works)
regex = %r{^/path/(\d+)$}i
symbol = %s(symbol)
shell = %x(echo #{name})
same = %w|a b c| + %q!bang! + %Q^caret #{name}^
concat = "one" "two" \
  "three"
