# frozen_string_literal: true

require "set"

module Garden
  class Plot < Base
    include Comparable
    attr_reader :rows, :soil

    MAX_ROWS = 12
    @@count = 0

    def initialize(rows, soil: :loam, **opts, &block)
      @rows = rows
      @soil = soil
      @@count += 1
      super(**opts, &block)
    end

    def self.build(*args) = new(*args)

    def <=>(other)
      rows <=> other.rows
    end

    def [](index) = @rows[index]
    def []=(index, value)
      @rows[index] = value
    end

    def +(other) = Plot.new(rows + other.rows)
    def -@ = self
    def soil=(value)
      @soil = value
    end

    def empty? = rows.empty?
    def clear! = rows.clear

    def water(amount = 1)
      return unless defined?(@rows) && amount.positive?
      rows.each_with_index do |row, i|
        row&.wet!(amount * i)
      end
      rows.map { |row| row.size }.sum
    rescue ArgumentError => e
      warn e.message
      nil
    ensure
      $stdout.flush
    end
  end
end

plot = Garden::Plot.build([1, 2], soil: :clay)
plot.water if plot && !plot.empty?
puts $0, $PROGRAM_NAME, $~, $1, $!
x = Garden::Plot::MAX_ROWS.then { _1 * 2 }
y = [1, 2, 3].map { it + 1 }
z = ->(a, b = 2) { a + b }
loop do
  break if x > 10
  next unless y
  x += 1
end
while x < 20 do x += 1 end
until x.zero? do x -= 1 end
alias_method :size, :length
alias old_water water
alias $new_err $stderr
undef clear!, :+
BEGIN { puts "start" }
END { puts "done" }
__method__ and self.class and nil.to_a or true
text = <<~TEXT
  Indented body with #{name} and #{"nested #{deep}"}
    keeps its inner indent
TEXT

raw = <<~'RAW'
  No #{interpolation} here \n
RAW

dash = <<-DASH
    body
    DASH

plain = <<PLAIN
at column zero #@ivar
PLAIN

pair = merge(<<~ONE, <<~TWO)
  first body
ONE
  second body
TWO

quoted = <<~"QUOTED".strip
  with "quotes" and #{1 + 2}
QUOTED

command = <<~`CMD`
  echo #{dir}
CMD

items.each do |item|
  log <<~LOG, item
    item #{item.id}
  LOG
end

config = { sql: <<~SQL, mode: :strict }
  SELECT * FROM rows WHERE id = #{id}
SQL

shift = list << item
both = 1 << 2
klass = class << self; self; end
inside = "#{<<~INNER}"
  inner body
INNER
after = :done
expected_value = :ok
case event
in { type: "click", x: Integer => x, y: }
  handle(x, y)
in [first, *rest] if rest.any?
  first
in String | Symbol => key
  key
in ^expected_value
  :pinned
in { user: { name: String => name } }
  name
in nil
  :none
else
  raise NoMatchingPatternError
end

config => { host:, port: }
result = data in { status: 200 }
value = case n
        in 0 then :zero
        in Integer if n.positive? then :positive
        end
total = count / 2
ratio = (total / 3) / 4
path = "a" / "b"
match = /ab+c/ix
line =~ /^\s*#{prefix}(\w+)$/
puts /regex as argument/
split = text.split /,\s*/
half = total/2
spaced = total / 2
call_div = size() / 2
array_div = list[0] / 2
if x =~ %r{^https?://}
  found = $~[0]
end
when_regex = case line
  when /^#/ then :comment
  when /\A\z/ then :blank
end
named = /(?<year>\d{4})-(?<month>\d\d)/
escaped = /a\/b\.c/
flags = /x/mixounse
cond = ok ? /yes/ : /no/
modulo = count % 3
format = "%05d" % value
pct = x %w[a]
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
ints = [0, 42, 1_000_000, -7, +3]
radix = [0x1F, 0XFF, 0b1010, 0B1, 0o17, 0O7, 017, 0d99]
floats = [1.5, 1_000.25, 1e10, 1.5e-3, 2E+4]
rationals = [3r, 1.5r, 2/3r]
imaginary = [2i, 3ri, 1.5i]
methods = [1.to_s, 2.5.floor, 3.times, 1..10, 1...5, (1..)]
neg = -1.abs
# a comment with "quotes" and #{braces}
value = 1 # trailing comment

=begin
block comment
  def not_code
=end

=begin with words after
still a comment
=end trailing words
after = 2
puts DATA.read

__END__
raw data, not code: def class "unclosed
