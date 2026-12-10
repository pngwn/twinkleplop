# A small inventory with a report.
require "json"

module Shop
  class Item < Struct.new(:name, :price, :tags)
    TAX = 0.2r

    def self.parse(line) = new(*line.split(","))

    def total(qty = 1) = price * qty * (1 + TAX)
    def on_sale? = tags&.include?(:sale)
    def <=>(other) = price <=> other.price
  end

  def self.report(items, title: "Stock")
    lines = items.sort.map { |item| "#{item.name.ljust(12)} #{format("%8.2f", item.total)}" }
    <<~REPORT
      #{title} (#{items.size} items, #{items.count(&:on_sale?)} on sale)
      #{lines.join("\n")}
    REPORT
  end
end

items = %w[apple:1.25 pear:0.8 fig:3].map do |pair|
  name, price = pair.split(":")
  Shop::Item.new(name, price.to_f, name =~ /^f/ ? [:sale] : [])
end

case items.first
in { name: String => name, price: Float => price } if price > 1
  puts "#{name}: #{price / 2} at half price"
in nil
  warn "empty", uplevel: 1
end

puts Shop.report(items), $PROGRAM_NAME, ?!
__END__
item data
