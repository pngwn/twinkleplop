import java.util.*;
import java.util.function.*;

class Generics<K extends Comparable<? super K>, V> implements Map.Entry<K, V> {
    private final Map<String, List<Map<K, Set<V>>>> deep = new HashMap<>();
    private List<? extends Number> numbers = List.of();
    private Map<int[], List<String>[]> arrays;
    private Outer<String>.Inner<Integer> inner;
    private List<@NonNull String> annotated;

    static <T extends Object & Comparable<T>> T max(Collection<? extends T> items) {
        return Collections.<T>max(items);
    }

    boolean compare(int a, int b, int c, int d) {
        boolean one = a < b && c > d;
        boolean two = a < b || c > d;
        boolean three = (a < b) == (c > d);
        int shifted = a << 2 >> 1 >>> 3;
        shifted >>= 1;
        shifted >>>= 2;
        shifted <<= 3;
        for (int i = 0; i<a; i++) {}
        if (a < size >> 1) {}
        if (a<b) return a >= b;
        return a <= b;
    }

    Function<Integer, Integer> twice = x -> x * 2;
    BiFunction<K, V, Map.Entry<K, V>> pair = AbstractMap.SimpleEntry::new;
    Set<Set<Set<Set<Set<Set<Object>>>>>> sixDeep;
    Object cast = (List<String>) (Object) new ArrayList<String>();
}
