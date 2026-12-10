package garden.plots;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.stream.Collectors;

import static java.util.Objects.requireNonNull;

/**
 * A garden of plots, each with rows of plants and a watering schedule.
 *
 * <p>Plots are kept in insertion order. A plot that is never watered dries
 * out after {@value #DRY_AFTER_DAYS} days, see {@link #dryPlots(int)}.
 *
 * @param <P> the kind of plant
 * @author nobody in particular
 * @since 1.4
 */
public final class Garden<P extends Plant & Comparable<P>> implements Iterable<Plot<P>> {
    public static final int DRY_AFTER_DAYS = 7;
    private static final Duration TICK = Duration.ofMinutes(15);
    private static final String BANNER = """
        +-------------------+
        |  "Garden" report  |
        +-------------------+\
        """;

    private final Map<String, Plot<P>> plots = new LinkedHashMap<>();
    private final ConcurrentHashMap<String, List<Map.Entry<Integer, Long>>> log = new ConcurrentHashMap<>();
    private volatile boolean closed;
    private int waterings = 0;

    /// Adds a plot under a name.
    /// @param name the name, unique in this garden
    /// @param plot the plot
    /// @throws IllegalStateException if the garden is closed
    public void add(String name, Plot<P> plot) {
        if (closed) throw new IllegalStateException("closed: " + name);
        plots.put(requireNonNull(name), plot);
    }

    @Override
    public Iterator<Plot<P>> iterator() {
        return Collections.unmodifiableCollection(plots.values()).iterator();
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    public <R extends Comparable<? super R>> List<R> sorted(Function<? super Plot<P>, ? extends R> key) {
        var out = new ArrayList<R>();
        for (Plot<P> plot : this) out.add(key.apply(plot));
        out.sort(Comparator.naturalOrder());
        return out;
    }

    public List<String> dryPlots(int today) {
        return plots.entrySet().stream()
            .filter(e -> today - e.getValue().lastWatered() > DRY_AFTER_DAYS)
            .map(Map.Entry::getKey)
            .collect(Collectors.toList());
    }

    public int water(String name, int litres) {
        Plot<P> plot = plots.get(name);
        if (plot == null || litres <= 0) {
            return -1;
        }
        int before = plot.moisture();
        plot.water(litres * 1_000L > Integer.MAX_VALUE ? Integer.MAX_VALUE : litres * 1_000);
        waterings++;
        log.computeIfAbsent(name, k -> new ArrayList<>())
            .add(Map.entry(litres, System.nanoTime() >>> 10));
        return plot.moisture() - before;
    }

    static String describe(Object o) {
        return switch (o) {
            case null -> "nothing";
            case Integer i when i > 0 && i < 10 -> "a few: " + i;
            case Integer i -> "number " + i;
            case Plot<?>(var name, var rows, int moisture) when rows.isEmpty() -> "empty plot " + name;
            case Plot<?> p -> {
                String state = p.moisture() >= 50 ? "wet" : "dry";
                yield p.name() + " is " + state;
            }
            case String s -> '"' + s + '"';
            default -> o.toString();
        };
    }

    static int legacy(char c) {
        int score;
        switch (c) {
            case 'a': case 'e': case 'i': case 'o': case 'u':
                score = 1;
                break;
            case '\t':
            case '\n':
                score = 0;
                break;
            case '\u00e9':
                score = 2;
                break;
            default:
                score = c < 'a' ? -1 : 3;
        }
        return score;
    }

    public synchronized void close() {
        closed = true;
    }

    public static void main(String... args) throws Exception {
        Garden<Rose> garden = new Garden<>();
        garden.add("front", new Plot<>("front", new ArrayList<>(), 40));
        garden.water("front", 3);
        double ratio = 0x1.8p1 / 2e3 + .5f - 1_000.0d;
        long mask = 0xFFFF_0000L | 0b1010_1010 | 017;
        System.out.printf("%s%n%.2f %d%n", BANNER, ratio, mask);
        Runnable r = () -> System.out.println(describe(garden.plots.get("front")));
        r.run();
        int[] counts = new int[] {1, 2, 3};
        int total = Arrays.stream(counts).map(x -> x << 1).sum();
        assert total == 12 : "expected 12, got " + total;
        String escapes = "tab\tquote\"back\\slash\u0041 \101 end";
        for (int i = 0, j = counts.length - 1; i < j; i++, j--) {
            int t = counts[i];
            counts[i] = counts[j];
            counts[j] = t;
        }
        outer:
        for (var plot : garden) {
            for (var row : plot.rows()) {
                if (row == null) continue outer;
                if (row.length() > 80) break outer;
            }
        }
        try (var scanner = new Scanner(System.in)) {
            while (scanner.hasNextLine() && !garden.closed) {
                String line = scanner.nextLine().trim();
                if (line.isEmpty()) continue;
                do {
                    line = line.substring(1);
                } while (line.startsWith("#"));
            }
        } catch (IllegalStateException | NoSuchElementException e) {
            System.err.println(e.getMessage());
        } finally {
            garden.close();
        }
    }
}

/* A plant. */
interface Plant {
    String species();

    default boolean isPerennial() {
        return false;
    }
}

record Rose(String species, int petals) implements Plant, Comparable<Rose> {
    Rose {
        if (petals < 0) throw new IllegalArgumentException("petals < 0");
    }

    @Override
    public int compareTo(Rose other) {
        return Integer.compare(petals, other.petals);
    }
}

record Plot<P>(String name, List<String> rows, int moisture) {
    private static int lastDay;

    int lastWatered() {
        return lastDay;
    }

    void water(long millilitres) {
        lastDay = (int) (millilitres / 1000);
    }
}

sealed interface Weather permits Sun, Rain, Weather.Fog {
    record Fog(double density) implements Weather {}
}

final class Sun implements Weather {}

non-sealed class Rain implements Weather {
    protected transient int drops;
}

enum Season {
    SPRING(3), SUMMER(6), AUTUMN(9), WINTER(12);

    private final int firstMonth;

    Season(int firstMonth) {
        this.firstMonth = firstMonth;
    }

    Season next() {
        return values()[(ordinal() + 1) % values().length];
    }
}

@interface Watered {
    int times() default 1;
    String[] notes() default {};
}
