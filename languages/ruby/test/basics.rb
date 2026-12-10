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
