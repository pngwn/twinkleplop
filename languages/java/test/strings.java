class Strings {
    String plain = "hello, world";
    String escapes = "tab\there\nnew \"quoted\" back\\slash \' \s end";
    String octal = "\0 \7 \12 \101 \377 \400";
    String unicode = "\u0041 \uuu00e9 \uD83D\uDE00 \u12 é 😀";
    String empty = "";
    char a = 'a', quote = '\'', nl = '\n', oct = '\177', uni = '\u00e9', dq = '"';
    String block = """
        Dear "user",
          indented \"""  and \t escapes
        line one \
        continued, then a trailing space\s
        """;
    String inline = """
        one""" + "two";
    String keys = """
        {"key": "value"}""";
}
