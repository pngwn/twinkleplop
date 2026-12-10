package org.example.shapes;

import java.util.*;
import static java.lang.Math.PI;

/**
 * Shapes on a plane, with their areas.
 *
 * @param <T> the measure
 * @author someone
 * @since 21
 */
public sealed interface Shape permits Circle, Square, Shape.Empty {
    double area();

    record Empty() implements Shape {
        public double area() { return 0; }
    }

    static Shape parse(String text) throws IllegalArgumentException {
        var parts = text.split(",");
        return switch (parts[0]) {
            case "circle" -> new Circle(Double.parseDouble(parts[1]));
            case "square" -> new Square(Double.parseDouble(parts[1]));
            default -> throw new IllegalArgumentException("unknown: " + text);
        };
    }
}

record Circle(double radius) implements Shape {
    Circle {
        if (radius < 0) throw new IllegalArgumentException();
    }

    @Override
    public double area() {
        return PI * radius * radius;
    }
}

final class Square implements Shape {
    private static final int MAX_SIDE = 1_000;
    private final double side;
    transient volatile boolean seen = false;

    Square(double side) { this.side = side; }

    @Override public double area() { return side * side; }
}

non-sealed class Canvas<T extends Shape & Comparable<T>> {
    private final Map<String, List<T>> layers = new HashMap<>();
    protected int count;

    public <R> R fold(R start, java.util.function.BiFunction<R, ? super T, R> step) {
        R acc = start;
        for (List<T> layer : layers.values()) {
            for (T shape : layer) acc = step.apply(acc, shape);
        }
        return acc;
    }

    synchronized void add(String name, T shape) {
        layers.computeIfAbsent(name, k -> new ArrayList<>()).add(shape);
        count++;
        assert count > 0 : "count";
    }
}
