open module com.example.app {
    requires transitive java.sql;
    requires static com.example.util;
    exports com.example.api;
    exports com.example.internal to com.example.test, com.example.bench;
    opens com.example.model;
    uses com.example.spi.Plugin;
    provides com.example.spi.Plugin with com.example.impl.DefaultPlugin;
}
