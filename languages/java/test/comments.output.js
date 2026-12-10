export const test = [
	{
		"type": "comment",
		"start": 0,
		"end": 48,
		"match": "// a line comment with \"quotes\" and /* an opener"
	},
	{
		"type": "comment",
		"start": 49,
		"end": 98,
		"match": "/* a block comment\n   over lines, with // inside "
	},
	{
		"type": "comment",
		"start": 98,
		"end": 100,
		"match": "*/"
	},
	{
		"type": "comment",
		"start": 101,
		"end": 105,
		"match": "/**/"
	},
	{
		"type": "keyword",
		"start": 106,
		"end": 109,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 110,
		"end": 115,
		"match": "empty"
	},
	{
		"type": "punctuation",
		"start": 115,
		"end": 116,
		"match": ";"
	},
	{
		"type": "comment",
		"start": 117,
		"end": 120,
		"match": "/**"
	},
	{
		"type": "comment",
		"start": 120,
		"end": 122,
		"match": "*/"
	},
	{
		"type": "keyword",
		"start": 123,
		"end": 126,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 127,
		"end": 132,
		"match": "stars"
	},
	{
		"type": "punctuation",
		"start": 132,
		"end": 133,
		"match": ";"
	},
	{
		"type": "comment",
		"start": 134,
		"end": 179,
		"match": "/**\n * Returns the sum of two values, as in {"
	},
	{
		"type": "keyword",
		"start": 179,
		"end": 184,
		"match": "@code"
	},
	{
		"type": "comment",
		"start": 184,
		"end": 208,
		"match": " add(1, 2) == 3} or\n * {"
	},
	{
		"type": "keyword",
		"start": 208,
		"end": 213,
		"match": "@link"
	},
	{
		"type": "comment",
		"start": 213,
		"end": 302,
		"match": " Math#addExact(int, int)}. An email someone@example.com is text.\n *\n * <p>Nested braces {"
	},
	{
		"type": "keyword",
		"start": 302,
		"end": 307,
		"match": "@code"
	},
	{
		"type": "comment",
		"start": 307,
		"end": 355,
		"match": " new int[] {1, {2}}} stay inside the tag.\n *\n * "
	},
	{
		"type": "keyword",
		"start": 355,
		"end": 361,
		"match": "@param"
	},
	{
		"type": "comment",
		"start": 361,
		"end": 362,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 362,
		"end": 363,
		"match": "a"
	},
	{
		"type": "comment",
		"start": 363,
		"end": 383,
		"match": " the first value\n * "
	},
	{
		"type": "keyword",
		"start": 383,
		"end": 389,
		"match": "@param"
	},
	{
		"type": "comment",
		"start": 389,
		"end": 390,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 390,
		"end": 393,
		"match": "<T>"
	},
	{
		"type": "comment",
		"start": 393,
		"end": 414,
		"match": " a type parameter\n * "
	},
	{
		"type": "keyword",
		"start": 414,
		"end": 421,
		"match": "@return"
	},
	{
		"type": "comment",
		"start": 421,
		"end": 433,
		"match": " the sum\n * "
	},
	{
		"type": "keyword",
		"start": 433,
		"end": 440,
		"match": "@throws"
	},
	{
		"type": "comment",
		"start": 440,
		"end": 441,
		"match": " "
	},
	{
		"type": "class_name",
		"start": 441,
		"end": 470,
		"match": "java.lang.ArithmeticException"
	},
	{
		"type": "comment",
		"start": 470,
		"end": 492,
		"match": " when it overflows\n * "
	},
	{
		"type": "keyword",
		"start": 492,
		"end": 502,
		"match": "@exception"
	},
	{
		"type": "comment",
		"start": 502,
		"end": 503,
		"match": " "
	},
	{
		"type": "class_name",
		"start": 503,
		"end": 524,
		"match": "IllegalStateException"
	},
	{
		"type": "comment",
		"start": 524,
		"end": 534,
		"match": " never\n * "
	},
	{
		"type": "keyword",
		"start": 534,
		"end": 538,
		"match": "@see"
	},
	{
		"type": "comment",
		"start": 538,
		"end": 547,
		"match": " Math\n * "
	},
	{
		"type": "keyword",
		"start": 547,
		"end": 558,
		"match": "@deprecated"
	},
	{
		"type": "comment",
		"start": 558,
		"end": 564,
		"match": " use {"
	},
	{
		"type": "keyword",
		"start": 564,
		"end": 569,
		"match": "@link"
	},
	{
		"type": "comment",
		"start": 569,
		"end": 586,
		"match": " Math#addExact}\n "
	},
	{
		"type": "comment",
		"start": 586,
		"end": 588,
		"match": "*/"
	},
	{
		"type": "keyword",
		"start": 589,
		"end": 592,
		"match": "int"
	},
	{
		"type": "function",
		"start": 593,
		"end": 596,
		"match": "add"
	},
	{
		"type": "punctuation",
		"start": 596,
		"end": 597,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 597,
		"end": 600,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 601,
		"end": 602,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 602,
		"end": 603,
		"match": ","
	},
	{
		"type": "keyword",
		"start": 604,
		"end": 607,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 608,
		"end": 609,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 609,
		"end": 610,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 611,
		"end": 612,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 613,
		"end": 619,
		"match": "return"
	},
	{
		"type": "identifier",
		"start": 620,
		"end": 621,
		"match": "a"
	},
	{
		"type": "operator",
		"start": 622,
		"end": 623,
		"match": "+"
	},
	{
		"type": "identifier",
		"start": 624,
		"end": 625,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 625,
		"end": 626,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 627,
		"end": 628,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 630,
		"end": 634,
		"match": "/** "
	},
	{
		"type": "keyword",
		"start": 634,
		"end": 641,
		"match": "@return"
	},
	{
		"type": "comment",
		"start": 641,
		"end": 651,
		"match": " one line "
	},
	{
		"type": "comment",
		"start": 651,
		"end": 653,
		"match": "*/"
	},
	{
		"type": "keyword",
		"start": 654,
		"end": 657,
		"match": "int"
	},
	{
		"type": "function",
		"start": 658,
		"end": 661,
		"match": "one"
	},
	{
		"type": "punctuation",
		"start": 661,
		"end": 663,
		"match": "()"
	},
	{
		"type": "punctuation",
		"start": 664,
		"end": 665,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 666,
		"end": 672,
		"match": "return"
	},
	{
		"type": "number",
		"start": 673,
		"end": 674,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 674,
		"end": 675,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 676,
		"end": 677,
		"match": "}"
	},
	{
		"type": "comment",
		"start": 679,
		"end": 706,
		"match": "/// A Markdown doc comment."
	},
	{
		"type": "comment",
		"start": 707,
		"end": 711,
		"match": "/// "
	},
	{
		"type": "keyword",
		"start": 711,
		"end": 717,
		"match": "@param"
	},
	{
		"type": "comment",
		"start": 717,
		"end": 718,
		"match": " "
	},
	{
		"type": "parameter",
		"start": 718,
		"end": 719,
		"match": "x"
	},
	{
		"type": "comment",
		"start": 719,
		"end": 740,
		"match": " a value, with `code`"
	},
	{
		"type": "comment",
		"start": 741,
		"end": 746,
		"match": "/// {"
	},
	{
		"type": "keyword",
		"start": 746,
		"end": 757,
		"match": "@inheritDoc"
	},
	{
		"type": "comment",
		"start": 757,
		"end": 758,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 759,
		"end": 763,
		"match": "void"
	},
	{
		"type": "function",
		"start": 764,
		"end": 772,
		"match": "markdown"
	},
	{
		"type": "punctuation",
		"start": 772,
		"end": 773,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 773,
		"end": 776,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 777,
		"end": 778,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 778,
		"end": 779,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 780,
		"end": 782,
		"match": "{}"
	}
];
