sealed interface Expr permits Num, Add, Neg {}
record Num(int value) implements Expr {}
record Add(Expr left, Expr right) implements Expr {}
record Neg(Expr inner) implements Expr {}

class Eval {
    static int eval(Expr e) {
        return switch (e) {
            case Num n -> n.value();
            case Add(Num(var a), Num(var b)) when a > 0 && b > 0 -> a + b;
            case Add(Expr l, Expr r) -> eval(l) + eval(r);
            case Neg(var inner) when inner instanceof Num(int v) -> -v;
            case Neg n -> {
                int v = eval(n.inner());
                yield -v;
            }
        };
    }

    static String day(int d) {
        String result;
        switch (d) {
            case 1, 7:
                result = "weekend";
                break;
            case 2: case 3:
                result = "early";
                break;
            default:
                result = "late";
        }
        var kind = switch (d) {
            case 1 -> "one";
            case int i when i > 5 -> "big";
            default -> { yield "other"; }
        };
        Object o = kind;
        if (o instanceof String s && !s.isEmpty()) return s;
        if (!(o instanceof CharSequence cs)) return null;
        return result + cs;
    }

    enum Color { RED, GREEN(2), BLUE { int x() { return 3; } }; Color() {} Color(int x) {} }
}
