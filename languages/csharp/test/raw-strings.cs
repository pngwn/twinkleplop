var one = """She said "hi" there""";
var block = """
    {
      "name": "box",
      "size": 3
    }
    """;
var four = """"
    Has """ inside
    """";
var interp = $"""Hello {name}, braces {{ stay }} here""";
var json = $$"""
    {
      "id": {{id}},
      "tags": [{{string.Join(",", tags)}}],
      "inner": {"x": 1}
    }
    """;
var three = $$$"""{{ {{{value}}} }}""";
var run = $$"""{{{x}}}""";
var fmt = $$"""{{when:yyyy}}""";
var utf = """raw"""u8;
