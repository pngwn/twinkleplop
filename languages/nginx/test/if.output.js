export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 2,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 3,
		"end": 4,
		"match": "("
	},
	{
		"type": "variable",
		"start": 4,
		"end": 19,
		"match": "$request_method"
	},
	{
		"type": "operator",
		"start": 20,
		"end": 21,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 26,
		"end": 27,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 28,
		"end": 29,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 30,
		"end": 36,
		"match": "return"
	},
	{
		"type": "number",
		"start": 37,
		"end": 40,
		"match": "405"
	},
	{
		"type": "punctuation",
		"start": 40,
		"end": 41,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 42,
		"end": 43,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 44,
		"end": 46,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 47,
		"end": 48,
		"match": "("
	},
	{
		"type": "variable",
		"start": 48,
		"end": 64,
		"match": "$http_user_agent"
	},
	{
		"type": "operator",
		"start": 65,
		"end": 67,
		"match": "~*"
	},
	{
		"type": "regex",
		"start": 68,
		"end": 82,
		"match": "\"(bot|spider)\""
	},
	{
		"type": "punctuation",
		"start": 82,
		"end": 83,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 84,
		"end": 85,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 90,
		"end": 96,
		"match": "return"
	},
	{
		"type": "number",
		"start": 97,
		"end": 100,
		"match": "403"
	},
	{
		"type": "punctuation",
		"start": 100,
		"end": 101,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 102,
		"end": 103,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 104,
		"end": 106,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 107,
		"end": 108,
		"match": "("
	},
	{
		"type": "variable",
		"start": 108,
		"end": 112,
		"match": "$uri"
	},
	{
		"type": "operator",
		"start": 113,
		"end": 115,
		"match": "!~"
	},
	{
		"type": "regex",
		"start": 116,
		"end": 131,
		"match": "^/(api|static)/"
	},
	{
		"type": "punctuation",
		"start": 131,
		"end": 132,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 133,
		"end": 134,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 135,
		"end": 142,
		"match": "rewrite"
	},
	{
		"type": "regex",
		"start": 143,
		"end": 144,
		"match": "^"
	},
	{
		"type": "punctuation",
		"start": 162,
		"end": 163,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 164,
		"end": 165,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 166,
		"end": 168,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 169,
		"end": 170,
		"match": "("
	},
	{
		"type": "operator",
		"start": 170,
		"end": 172,
		"match": "-f"
	},
	{
		"type": "variable",
		"start": 173,
		"end": 190,
		"match": "$request_filename"
	},
	{
		"type": "punctuation",
		"start": 190,
		"end": 191,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 192,
		"end": 193,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 194,
		"end": 199,
		"match": "break"
	},
	{
		"type": "punctuation",
		"start": 199,
		"end": 200,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 201,
		"end": 202,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 203,
		"end": 205,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 206,
		"end": 207,
		"match": "("
	},
	{
		"type": "operator",
		"start": 207,
		"end": 210,
		"match": "!-e"
	},
	{
		"type": "variable",
		"start": 211,
		"end": 228,
		"match": "$request_filename"
	},
	{
		"type": "punctuation",
		"start": 228,
		"end": 229,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 230,
		"end": 231,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 236,
		"end": 243,
		"match": "rewrite"
	},
	{
		"type": "regex",
		"start": 244,
		"end": 250,
		"match": "^(.*)$"
	},
	{
		"type": "variable",
		"start": 264,
		"end": 266,
		"match": "$1"
	},
	{
		"type": "punctuation",
		"start": 271,
		"end": 272,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 273,
		"end": 274,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 275,
		"end": 277,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 278,
		"end": 279,
		"match": "("
	},
	{
		"type": "variable",
		"start": 280,
		"end": 285,
		"match": "$args"
	},
	{
		"type": "operator",
		"start": 286,
		"end": 288,
		"match": "!="
	},
	{
		"type": "string",
		"start": 289,
		"end": 291,
		"match": "\"\""
	},
	{
		"type": "punctuation",
		"start": 292,
		"end": 293,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 294,
		"end": 295,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 296,
		"end": 299,
		"match": "set"
	},
	{
		"type": "variable",
		"start": 300,
		"end": 310,
		"match": "$cache_key"
	},
	{
		"type": "variable",
		"start": 311,
		"end": 315,
		"match": "$uri"
	},
	{
		"type": "variable",
		"start": 315,
		"end": 323,
		"match": "$is_args"
	},
	{
		"type": "variable",
		"start": 323,
		"end": 328,
		"match": "$args"
	},
	{
		"type": "punctuation",
		"start": 328,
		"end": 329,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 330,
		"end": 331,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 332,
		"end": 334,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 335,
		"end": 336,
		"match": "("
	},
	{
		"type": "variable",
		"start": 336,
		"end": 338,
		"match": "$a"
	},
	{
		"type": "punctuation",
		"start": 338,
		"end": 339,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 340,
		"end": 341,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 342,
		"end": 343,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 344,
		"end": 346,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 347,
		"end": 348,
		"match": "("
	},
	{
		"type": "variable",
		"start": 348,
		"end": 353,
		"match": "$host"
	},
	{
		"type": "operator",
		"start": 354,
		"end": 355,
		"match": "~"
	},
	{
		"type": "regex",
		"start": 356,
		"end": 370,
		"match": "^(www\\.)?(.+)$"
	},
	{
		"type": "punctuation",
		"start": 370,
		"end": 371,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 372,
		"end": 373,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 374,
		"end": 377,
		"match": "set"
	},
	{
		"type": "variable",
		"start": 378,
		"end": 385,
		"match": "$domain"
	},
	{
		"type": "variable",
		"start": 386,
		"end": 388,
		"match": "$2"
	},
	{
		"type": "punctuation",
		"start": 388,
		"end": 389,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 390,
		"end": 391,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 392,
		"end": 394,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 395,
		"end": 396,
		"match": "("
	},
	{
		"type": "variable",
		"start": 396,
		"end": 408,
		"match": "$request_uri"
	},
	{
		"type": "operator",
		"start": 409,
		"end": 410,
		"match": "~"
	},
	{
		"type": "regex",
		"start": 411,
		"end": 418,
		"match": "^/(a|b)"
	},
	{
		"type": "comment",
		"start": 420,
		"end": 429,
		"match": "# comment"
	},
	{
		"type": "punctuation",
		"start": 430,
		"end": 431,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 432,
		"end": 433,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 434,
		"end": 435,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 436,
		"end": 438,
		"match": "if"
	},
	{
		"type": "punctuation",
		"start": 439,
		"end": 440,
		"match": "("
	},
	{
		"type": "variable",
		"start": 440,
		"end": 445,
		"match": "$slow"
	},
	{
		"type": "punctuation",
		"start": 445,
		"end": 446,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 447,
		"end": 448,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 453,
		"end": 463,
		"match": "limit_rate"
	},
	{
		"type": "number",
		"start": 464,
		"end": 467,
		"match": "10k"
	},
	{
		"type": "punctuation",
		"start": 467,
		"end": 468,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 469,
		"end": 470,
		"match": "}"
	}
];
