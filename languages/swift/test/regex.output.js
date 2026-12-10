export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 4,
		"end": 10,
		"match": "digits"
	},
	{
		"type": "operator",
		"start": 11,
		"end": 12,
		"match": "="
	},
	{
		"type": "regex",
		"start": 13,
		"end": 18,
		"match": "/\\d+/"
	},
	{
		"type": "keyword",
		"start": 19,
		"end": 22,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 23,
		"end": 27,
		"match": "word"
	},
	{
		"type": "operator",
		"start": 28,
		"end": 29,
		"match": "="
	},
	{
		"type": "regex",
		"start": 30,
		"end": 49,
		"match": "/(?<word>[a-z]+)\\s/"
	},
	{
		"type": "keyword",
		"start": 50,
		"end": 53,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 54,
		"end": 61,
		"match": "classes"
	},
	{
		"type": "operator",
		"start": 62,
		"end": 63,
		"match": "="
	},
	{
		"type": "regex",
		"start": 64,
		"end": 67,
		"match": "/[/"
	},
	{
		"type": "punctuation",
		"start": 67,
		"end": 69,
		"match": "(]"
	},
	{
		"type": "operator",
		"start": 69,
		"end": 71,
		"match": "+/"
	},
	{
		"type": "keyword",
		"start": 72,
		"end": 75,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 76,
		"end": 83,
		"match": "escaped"
	},
	{
		"type": "operator",
		"start": 84,
		"end": 85,
		"match": "="
	},
	{
		"type": "regex",
		"start": 86,
		"end": 95,
		"match": "/a\\/b\\(c/"
	},
	{
		"type": "keyword",
		"start": 96,
		"end": 99,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 100,
		"end": 108,
		"match": "extended"
	},
	{
		"type": "operator",
		"start": 109,
		"end": 110,
		"match": "="
	},
	{
		"type": "regex",
		"start": 111,
		"end": 116,
		"match": "#/a/b"
	},
	{
		"type": "regex",
		"start": 116,
		"end": 118,
		"match": "/#"
	},
	{
		"type": "keyword",
		"start": 119,
		"end": 122,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 123,
		"end": 128,
		"match": "lines"
	},
	{
		"type": "operator",
		"start": 129,
		"end": 130,
		"match": "="
	},
	{
		"type": "regex",
		"start": 131,
		"end": 182,
		"match": "#/\n    (\\d+)   # a number\n    \\s*     # spaces\n    "
	},
	{
		"type": "regex",
		"start": 182,
		"end": 184,
		"match": "/#"
	},
	{
		"type": "keyword",
		"start": 185,
		"end": 188,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 189,
		"end": 195,
		"match": "deeper"
	},
	{
		"type": "operator",
		"start": 196,
		"end": 197,
		"match": "="
	},
	{
		"type": "regex",
		"start": 198,
		"end": 205,
		"match": "##/a/#b"
	},
	{
		"type": "regex",
		"start": 205,
		"end": 208,
		"match": "/##"
	},
	{
		"type": "keyword",
		"start": 209,
		"end": 212,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 213,
		"end": 217,
		"match": "half"
	},
	{
		"type": "operator",
		"start": 218,
		"end": 219,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 220,
		"end": 225,
		"match": "total"
	},
	{
		"type": "operator",
		"start": 226,
		"end": 227,
		"match": "/"
	},
	{
		"type": "identifier",
		"start": 228,
		"end": 233,
		"match": "count"
	},
	{
		"type": "operator",
		"start": 234,
		"end": 235,
		"match": "/"
	},
	{
		"type": "number",
		"start": 236,
		"end": 237,
		"match": "2"
	},
	{
		"type": "keyword",
		"start": 238,
		"end": 241,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 242,
		"end": 247,
		"match": "ratio"
	},
	{
		"type": "operator",
		"start": 248,
		"end": 249,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 250,
		"end": 251,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 251,
		"end": 252,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 252,
		"end": 253,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 254,
		"end": 255,
		"match": "/"
	},
	{
		"type": "punctuation",
		"start": 256,
		"end": 257,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 257,
		"end": 258,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 258,
		"end": 259,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 260,
		"end": 263,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 264,
		"end": 271,
		"match": "slashes"
	},
	{
		"type": "operator",
		"start": 272,
		"end": 273,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 274,
		"end": 275,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 275,
		"end": 276,
		"match": "/"
	},
	{
		"type": "identifier",
		"start": 276,
		"end": 277,
		"match": "y"
	},
	{
		"type": "operator",
		"start": 277,
		"end": 278,
		"match": "/"
	},
	{
		"type": "identifier",
		"start": 278,
		"end": 279,
		"match": "z"
	},
	{
		"type": "keyword",
		"start": 280,
		"end": 282,
		"match": "if"
	},
	{
		"type": "identifier",
		"start": 283,
		"end": 288,
		"match": "input"
	},
	{
		"type": "punctuation",
		"start": 288,
		"end": 289,
		"match": "."
	},
	{
		"type": "function",
		"start": 289,
		"end": 297,
		"match": "contains"
	},
	{
		"type": "punctuation",
		"start": 297,
		"end": 298,
		"match": "("
	},
	{
		"type": "regex",
		"start": 298,
		"end": 305,
		"match": "/[A-Z]/"
	},
	{
		"type": "punctuation",
		"start": 305,
		"end": 306,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 307,
		"end": 309,
		"match": "&&"
	},
	{
		"type": "identifier",
		"start": 310,
		"end": 311,
		"match": "n"
	},
	{
		"type": "operator",
		"start": 312,
		"end": 313,
		"match": "/"
	},
	{
		"type": "number",
		"start": 313,
		"end": 314,
		"match": "2"
	},
	{
		"type": "operator",
		"start": 315,
		"end": 316,
		"match": ">"
	},
	{
		"type": "number",
		"start": 317,
		"end": 318,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 319,
		"end": 320,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 321,
		"end": 322,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 323,
		"end": 326,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 327,
		"end": 332,
		"match": "parts"
	},
	{
		"type": "operator",
		"start": 333,
		"end": 334,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 335,
		"end": 339,
		"match": "line"
	},
	{
		"type": "punctuation",
		"start": 339,
		"end": 340,
		"match": "."
	},
	{
		"type": "function",
		"start": 340,
		"end": 345,
		"match": "split"
	},
	{
		"type": "punctuation",
		"start": 345,
		"end": 346,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 346,
		"end": 355,
		"match": "separator"
	},
	{
		"type": "punctuation",
		"start": 355,
		"end": 356,
		"match": ":"
	},
	{
		"type": "regex",
		"start": 357,
		"end": 366,
		"match": "/\\s*,\\s*/"
	},
	{
		"type": "punctuation",
		"start": 366,
		"end": 367,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 368,
		"end": 371,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 372,
		"end": 380,
		"match": "notRegex"
	},
	{
		"type": "operator",
		"start": 381,
		"end": 382,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 383,
		"end": 384,
		"match": "a"
	},
	{
		"type": "operator",
		"start": 385,
		"end": 386,
		"match": "/"
	},
	{
		"type": "identifier",
		"start": 387,
		"end": 388,
		"match": "b"
	},
	{
		"type": "keyword",
		"start": 389,
		"end": 392,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 393,
		"end": 403,
		"match": "unbalanced"
	},
	{
		"type": "operator",
		"start": 404,
		"end": 405,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 406,
		"end": 407,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 407,
		"end": 408,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 409,
		"end": 410,
		"match": "/"
	},
	{
		"type": "identifier",
		"start": 410,
		"end": 411,
		"match": "y"
	},
	{
		"type": "punctuation",
		"start": 411,
		"end": 412,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 413,
		"end": 414,
		"match": "/"
	},
	{
		"type": "identifier",
		"start": 415,
		"end": 416,
		"match": "z"
	},
	{
		"type": "keyword",
		"start": 417,
		"end": 420,
		"match": "let"
	},
	{
		"type": "identifier",
		"start": 421,
		"end": 428,
		"match": "comment"
	},
	{
		"type": "operator",
		"start": 429,
		"end": 430,
		"match": "="
	},
	{
		"type": "number",
		"start": 431,
		"end": 432,
		"match": "1"
	},
	{
		"type": "comment",
		"start": 433,
		"end": 451,
		"match": "// not a regex /a/"
	}
];
