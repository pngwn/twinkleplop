let plain = "tab\tnew\nquote\"back\\nul\0 \u{1F331}"
let interpolated = "rows: \(plot.rows.count), name: \(plot.name.uppercased())"
let nested = "outer \("inner \(depth + 1) done") end"
let call = "sum \(values.reduce(0, { $0 + $1 })) and \(f(g(1), h("x")))"
let raw = #"a \n stays, \#n escapes, \#(value) reads"#
let rawer = ##"one #"quote"# inside, \##(x) here"##
let single = #"""#
let empty = #""#
let multi = """
    first line
    second "quoted" with \(count) and \
    continued
    """
let rawMulti = #"""
    keeps \n but reads \#(x)
    ends here
    """#
let manyPounds = ####"deep "### still"####
let unicode = "\u{41}\u{1F600}"
let after = 1
