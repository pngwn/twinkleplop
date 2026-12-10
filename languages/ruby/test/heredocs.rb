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
