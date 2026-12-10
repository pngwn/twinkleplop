@SuppressWarnings({"unchecked", "rawtypes"})
@java.lang.Deprecated(since = "9", forRemoval = true)
public @interface Config {
    String name() default "";
    int[] values() default {1, 2};
    Class<?> type() default Object.class;
    Retention retention() default @Retention(RetentionPolicy.RUNTIME);
}

@FunctionalInterface
interface Op { int apply(@Nullable Integer a, final @NonNull Integer b); }

class Uses {
    @Override public String toString() { return super.toString(); }
    @Inject @Named("db") Object db;
    void m() throws @Checked Exception { new @Interned String(); }
}
