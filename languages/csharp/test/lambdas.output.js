export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 4,
		"end": 11,
		"match": "doubled"
	},
	{
		"type": "operator",
		"start": 12,
		"end": 13,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 14,
		"end": 19,
		"match": "items"
	},
	{
		"type": "punctuation",
		"start": 19,
		"end": 20,
		"match": "."
	},
	{
		"type": "function",
		"start": 20,
		"end": 26,
		"match": "Select"
	},
	{
		"type": "punctuation",
		"start": 26,
		"end": 27,
		"match": "("
	},
	{
		"type": "parameter",
		"start": 27,
		"end": 28,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 29,
		"end": 31,
		"match": "=>"
	},
	{
		"type": "identifier",
		"start": 32,
		"end": 33,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 34,
		"end": 35,
		"match": "*"
	},
	{
		"type": "number",
		"start": 36,
		"end": 37,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 37,
		"end": 39,
		"match": ")."
	},
	{
		"type": "function",
		"start": 39,
		"end": 44,
		"match": "Where"
	},
	{
		"type": "punctuation",
		"start": 44,
		"end": 45,
		"match": "("
	},
	{
		"type": "parameter",
		"start": 45,
		"end": 46,
		"match": "n"
	},
	{
		"type": "operator",
		"start": 47,
		"end": 49,
		"match": "=>"
	},
	{
		"type": "identifier",
		"start": 50,
		"end": 51,
		"match": "n"
	},
	{
		"type": "operator",
		"start": 52,
		"end": 53,
		"match": ">"
	},
	{
		"type": "number",
		"start": 54,
		"end": 55,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 55,
		"end": 57,
		"match": ");"
	},
	{
		"type": "keyword",
		"start": 58,
		"end": 61,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 62,
		"end": 65,
		"match": "map"
	},
	{
		"type": "operator",
		"start": 66,
		"end": 67,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 68,
		"end": 73,
		"match": "items"
	},
	{
		"type": "punctuation",
		"start": 73,
		"end": 74,
		"match": "."
	},
	{
		"type": "function",
		"start": 74,
		"end": 86,
		"match": "ToDictionary"
	},
	{
		"type": "punctuation",
		"start": 86,
		"end": 87,
		"match": "("
	},
	{
		"type": "parameter",
		"start": 87,
		"end": 88,
		"match": "k"
	},
	{
		"type": "operator",
		"start": 89,
		"end": 91,
		"match": "=>"
	},
	{
		"type": "identifier",
		"start": 92,
		"end": 93,
		"match": "k"
	},
	{
		"type": "punctuation",
		"start": 93,
		"end": 94,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 94,
		"end": 96,
		"match": "Id"
	},
	{
		"type": "punctuation",
		"start": 96,
		"end": 97,
		"match": ","
	},
	{
		"type": "parameter",
		"start": 98,
		"end": 99,
		"match": "v"
	},
	{
		"type": "operator",
		"start": 100,
		"end": 102,
		"match": "=>"
	},
	{
		"type": "identifier",
		"start": 103,
		"end": 104,
		"match": "v"
	},
	{
		"type": "punctuation",
		"start": 104,
		"end": 105,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 105,
		"end": 109,
		"match": "Name"
	},
	{
		"type": "punctuation",
		"start": 109,
		"end": 111,
		"match": ");"
	},
	{
		"type": "class_name",
		"start": 112,
		"end": 118,
		"match": "Action"
	},
	{
		"type": "identifier",
		"start": 119,
		"end": 123,
		"match": "noop"
	},
	{
		"type": "operator",
		"start": 124,
		"end": 125,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 126,
		"end": 128,
		"match": "()"
	},
	{
		"type": "operator",
		"start": 129,
		"end": 131,
		"match": "=>"
	},
	{
		"type": "punctuation",
		"start": 132,
		"end": 133,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 134,
		"end": 136,
		"match": "};"
	},
	{
		"type": "class_name",
		"start": 137,
		"end": 141,
		"match": "Func"
	},
	{
		"type": "punctuation",
		"start": 141,
		"end": 142,
		"match": "<"
	},
	{
		"type": "keyword",
		"start": 142,
		"end": 145,
		"match": "int"
	},
	{
		"type": "punctuation",
		"start": 145,
		"end": 146,
		"match": ","
	},
	{
		"type": "keyword",
		"start": 147,
		"end": 150,
		"match": "int"
	},
	{
		"type": "punctuation",
		"start": 150,
		"end": 151,
		"match": ","
	},
	{
		"type": "keyword",
		"start": 152,
		"end": 155,
		"match": "int"
	},
	{
		"type": "punctuation",
		"start": 155,
		"end": 156,
		"match": ">"
	},
	{
		"type": "identifier",
		"start": 157,
		"end": 160,
		"match": "add"
	},
	{
		"type": "operator",
		"start": 161,
		"end": 162,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 163,
		"end": 164,
		"match": "("
	},
	{
		"type": "identifier",
		"start": 164,
		"end": 165,
		"match": "a"
	},
	{
		"type": "punctuation",
		"start": 165,
		"end": 166,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 167,
		"end": 168,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 168,
		"end": 169,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 170,
		"end": 172,
		"match": "=>"
	},
	{
		"type": "identifier",
		"start": 173,
		"end": 174,
		"match": "a"
	},
	{
		"type": "operator",
		"start": 175,
		"end": 176,
		"match": "+"
	},
	{
		"type": "identifier",
		"start": 177,
		"end": 178,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 178,
		"end": 179,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 180,
		"end": 183,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 184,
		"end": 189,
		"match": "first"
	},
	{
		"type": "operator",
		"start": 190,
		"end": 191,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 192,
		"end": 196,
		"match": "list"
	},
	{
		"type": "operator",
		"start": 196,
		"end": 198,
		"match": "?."
	},
	{
		"type": "function",
		"start": 198,
		"end": 212,
		"match": "FirstOrDefault"
	},
	{
		"type": "punctuation",
		"start": 212,
		"end": 214,
		"match": "()"
	},
	{
		"type": "operator",
		"start": 214,
		"end": 216,
		"match": "?."
	},
	{
		"type": "identifier",
		"start": 216,
		"end": 220,
		"match": "Name"
	},
	{
		"type": "operator",
		"start": 221,
		"end": 223,
		"match": "??"
	},
	{
		"type": "string",
		"start": 224,
		"end": 230,
		"match": "\"none\""
	},
	{
		"type": "punctuation",
		"start": 230,
		"end": 231,
		"match": ";"
	},
	{
		"type": "identifier",
		"start": 232,
		"end": 237,
		"match": "cache"
	},
	{
		"type": "operator",
		"start": 238,
		"end": 241,
		"match": "??="
	},
	{
		"type": "keyword",
		"start": 242,
		"end": 245,
		"match": "new"
	},
	{
		"type": "punctuation",
		"start": 245,
		"end": 248,
		"match": "();"
	},
	{
		"type": "keyword",
		"start": 249,
		"end": 252,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 253,
		"end": 256,
		"match": "len"
	},
	{
		"type": "operator",
		"start": 257,
		"end": 258,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 259,
		"end": 263,
		"match": "text"
	},
	{
		"type": "operator",
		"start": 263,
		"end": 264,
		"match": "!"
	},
	{
		"type": "punctuation",
		"start": 264,
		"end": 265,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 265,
		"end": 271,
		"match": "Length"
	},
	{
		"type": "punctuation",
		"start": 271,
		"end": 272,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 273,
		"end": 279,
		"match": "string"
	},
	{
		"type": "operator",
		"start": 279,
		"end": 280,
		"match": "?"
	},
	{
		"type": "identifier",
		"start": 281,
		"end": 286,
		"match": "maybe"
	},
	{
		"type": "operator",
		"start": 287,
		"end": 288,
		"match": "="
	},
	{
		"type": "null",
		"start": 289,
		"end": 293,
		"match": "null"
	},
	{
		"type": "punctuation",
		"start": 293,
		"end": 294,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 295,
		"end": 298,
		"match": "int"
	},
	{
		"type": "operator",
		"start": 298,
		"end": 299,
		"match": "?"
	},
	{
		"type": "identifier",
		"start": 300,
		"end": 305,
		"match": "count"
	},
	{
		"type": "operator",
		"start": 306,
		"end": 307,
		"match": "="
	},
	{
		"type": "null",
		"start": 308,
		"end": 312,
		"match": "null"
	},
	{
		"type": "punctuation",
		"start": 312,
		"end": 313,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 314,
		"end": 317,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 318,
		"end": 322,
		"match": "last"
	},
	{
		"type": "operator",
		"start": 323,
		"end": 324,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 325,
		"end": 328,
		"match": "arr"
	},
	{
		"type": "punctuation",
		"start": 328,
		"end": 329,
		"match": "["
	},
	{
		"type": "operator",
		"start": 329,
		"end": 330,
		"match": "^"
	},
	{
		"type": "number",
		"start": 330,
		"end": 331,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 331,
		"end": 333,
		"match": ".."
	},
	{
		"type": "punctuation",
		"start": 333,
		"end": 335,
		"match": "];"
	},
	{
		"type": "keyword",
		"start": 336,
		"end": 339,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 340,
		"end": 344,
		"match": "flag"
	},
	{
		"type": "operator",
		"start": 345,
		"end": 346,
		"match": "="
	},
	{
		"type": "operator",
		"start": 347,
		"end": 348,
		"match": "!"
	},
	{
		"type": "identifier",
		"start": 348,
		"end": 352,
		"match": "done"
	},
	{
		"type": "punctuation",
		"start": 352,
		"end": 353,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 354,
		"end": 357,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 358,
		"end": 363,
		"match": "range"
	},
	{
		"type": "operator",
		"start": 364,
		"end": 365,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 366,
		"end": 369,
		"match": "arr"
	},
	{
		"type": "punctuation",
		"start": 369,
		"end": 370,
		"match": "["
	},
	{
		"type": "number",
		"start": 370,
		"end": 371,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 371,
		"end": 374,
		"match": "..^"
	},
	{
		"type": "number",
		"start": 374,
		"end": 375,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 375,
		"end": 377,
		"match": "];"
	},
	{
		"type": "identifier",
		"start": 378,
		"end": 379,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 380,
		"end": 381,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 382,
		"end": 383,
		"match": "y"
	},
	{
		"type": "operator",
		"start": 384,
		"end": 385,
		"match": "?"
	},
	{
		"type": "identifier",
		"start": 386,
		"end": 387,
		"match": "z"
	},
	{
		"type": "punctuation",
		"start": 388,
		"end": 389,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 390,
		"end": 391,
		"match": "w"
	},
	{
		"type": "punctuation",
		"start": 391,
		"end": 392,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 393,
		"end": 398,
		"match": "event"
	},
	{
		"type": "class_name",
		"start": 399,
		"end": 411,
		"match": "EventHandler"
	},
	{
		"type": "identifier",
		"start": 412,
		"end": 419,
		"match": "Clicked"
	},
	{
		"type": "punctuation",
		"start": 420,
		"end": 421,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 422,
		"end": 425,
		"match": "add"
	},
	{
		"type": "punctuation",
		"start": 426,
		"end": 427,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 428,
		"end": 430,
		"match": "_h"
	},
	{
		"type": "operator",
		"start": 431,
		"end": 433,
		"match": "+="
	},
	{
		"type": "keyword",
		"start": 434,
		"end": 439,
		"match": "value"
	},
	{
		"type": "punctuation",
		"start": 439,
		"end": 440,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 441,
		"end": 442,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 443,
		"end": 449,
		"match": "remove"
	},
	{
		"type": "punctuation",
		"start": 450,
		"end": 451,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 452,
		"end": 454,
		"match": "_h"
	},
	{
		"type": "operator",
		"start": 455,
		"end": 457,
		"match": "-="
	},
	{
		"type": "keyword",
		"start": 458,
		"end": 463,
		"match": "value"
	},
	{
		"type": "punctuation",
		"start": 463,
		"end": 464,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 465,
		"end": 466,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 467,
		"end": 468,
		"match": "}"
	}
];
