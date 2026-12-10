class Names {
    void words(Object record, int var, int yield, String to, boolean sealed) {
        var permits = record.toString();
        record.hashCode();
        var x = var + 1;
        Thread.yield();
        int when = 0, module = 1, with = 2, open = 3;
        if (to instanceof String) when++;
        boolean b = sealed && !sealed;
        when(record);
        record(x);
    }

    record Point(int x, int y) {
        Point {
            if (x < 0) throw new IllegalArgumentException();
        }
    }

    sealed interface Shape permits Circle {}
    non-sealed class Circle implements Shape {}

    void lambdas() {
        BiFunction<Integer, Integer, Integer> add = (var a, var b) -> a + b;
        Runnable r = () -> {};
        Function<String, Integer> len = String::length;
        Supplier<List<String>> make = ArrayList::new;
        Function<Integer, int[]> arr = int[]::new;
        Consumer<Object> print = System.out::println;
        Comparator<String> cmp = Comparator.<String, Integer>comparing(String::length).reversed();
        int _ = 0;
        for (var _ : List.of(1)) {}
        URL url = new URL("http://example.com");
        int MAX = URL.MAX;
    }
}
