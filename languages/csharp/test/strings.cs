var plain = "tab\tnew\nquote\" back\\ hex\x41 \u00e9 \U0001F600 null\0";
var bytes = "ascii"u8;
var path = @"C:\files\""quoted""\end";
var lines = @"first
second ""quoted""
third";
var ch = 'a';
var esc = '\'';
var uni = '\u0041';
var name = "World";
var greet = $"Hello, {name}! {{not a hole}} {name.Length,5:D3} {(name is null ? "?" : name)}";
var nested = $"outer {$"inner {name}"} done";
var verbatimHole = $@"C:\{name}\""x""";
var verbatimHole2 = @$"{name}
next {name.ToUpper()}";
var fmt = $"{DateTime.Now:yyyy-MM-dd HH:mm}";
var aligned = $"{name,-10}|";
var braces = $"{new { A = 1 }.A}";
var call = $"{string.Join(", ", new[] { "a", "b" })}";
var emoji = "😀 é";
