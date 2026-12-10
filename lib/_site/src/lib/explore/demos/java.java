package shop;

import java.util.*;
import java.util.stream.Collectors;

/**
 * A small inventory with a report.
 *
 * @param <T> the kind of item
 * @since 2.0
 */
public sealed interface Inventory<T extends Item> permits Shelf {
    int MAX_ITEMS = 1_000;

    List<T> items();

    /// The total price, with tax.
    /// @param rate the tax rate, as in {@code 0.2}
    default double total(double rate) {
        return items().stream().mapToDouble(Item::price).sum() * (1 + rate);
    }
}

record Item(String name, double price, Set<String> tags) {
    Item {
        if (price < 0) throw new IllegalArgumentException("price < 0: " + name);
    }

    boolean onSale() {
        return tags.contains("sale");
    }
}

@SuppressWarnings("unused")
final class Shelf implements Inventory<Item> {
    private final Map<String, List<Item>> byTag = new HashMap<>();
    private final List<Item> items = new ArrayList<>();

    @Override
    public List<Item> items() {
        return Collections.unmodifiableList(items);
    }

    void add(Item item) {
        items.add(item);
        for (var tag : item.tags()) byTag.computeIfAbsent(tag, k -> new ArrayList<>()).add(item);
    }

    String report(String title) {
        var lines = items.stream()
            .sorted(Comparator.comparingDouble(Item::price).reversed())
            .map(i -> "%-12s %8.2f".formatted(i.name(), i.price()))
            .collect(Collectors.joining("\n"));
        return """
            %s (%d items, %d on sale)
            %s
            """.formatted(title, items.size(), items.stream().filter(Item::onSale).count(), lines);
    }

    static String label(Object o) {
        return switch (o) {
            case Item(var name, double price, var tags) when price > 2 -> name + ": premium";
            case Item i -> i.name();
            case null, default -> "\u2014";
        };
    }

    public static void main(String[] args) {
        Shelf shelf = new Shelf();
        shelf.add(new Item("apple", 1.25, Set.of()));
        shelf.add(new Item("fig", 3.0, Set.of("sale")));
        System.out.println(shelf.report("Stock") + '\n' + label(shelf.items.get(0)));
        long mask = 0xFF_FFL & 0b1010;
        float half = .5f;
    }
}
