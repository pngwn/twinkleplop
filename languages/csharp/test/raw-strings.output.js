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
		"end": 7,
		"match": "one"
	},
	{
		"type": "operator",
		"start": 8,
		"end": 9,
		"match": "="
	},
	{
		"type": "string",
		"start": 10,
		"end": 32,
		"match": "\"\"\"She said \"hi\" there"
	},
	{
		"type": "string",
		"start": 32,
		"end": 35,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 35,
		"end": 36,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 37,
		"end": 40,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 41,
		"end": 46,
		"match": "block"
	},
	{
		"type": "operator",
		"start": 47,
		"end": 48,
		"match": "="
	},
	{
		"type": "string",
		"start": 49,
		"end": 106,
		"match": "\"\"\"\n    {\n      \"name\": \"box\",\n      \"size\": 3\n    }\n    "
	},
	{
		"type": "string",
		"start": 106,
		"end": 109,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 109,
		"end": 110,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 111,
		"end": 114,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 115,
		"end": 119,
		"match": "four"
	},
	{
		"type": "operator",
		"start": 120,
		"end": 121,
		"match": "="
	},
	{
		"type": "string",
		"start": 122,
		"end": 150,
		"match": "\"\"\"\"\n    Has \"\"\" inside\n    "
	},
	{
		"type": "string",
		"start": 150,
		"end": 154,
		"match": "\"\"\"\""
	},
	{
		"type": "punctuation",
		"start": 154,
		"end": 155,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 156,
		"end": 159,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 160,
		"end": 166,
		"match": "interp"
	},
	{
		"type": "operator",
		"start": 167,
		"end": 168,
		"match": "="
	},
	{
		"type": "string",
		"start": 169,
		"end": 179,
		"match": "$\"\"\"Hello "
	},
	{
		"type": "punctuation",
		"start": 179,
		"end": 180,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 180,
		"end": 184,
		"match": "name"
	},
	{
		"type": "punctuation",
		"start": 184,
		"end": 185,
		"match": "}"
	},
	{
		"type": "string",
		"start": 185,
		"end": 195,
		"match": ", braces {"
	},
	{
		"type": "punctuation",
		"start": 195,
		"end": 196,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 197,
		"end": 201,
		"match": "stay"
	},
	{
		"type": "punctuation",
		"start": 202,
		"end": 203,
		"match": "}"
	},
	{
		"type": "string",
		"start": 203,
		"end": 209,
		"match": "} here"
	},
	{
		"type": "string",
		"start": 209,
		"end": 212,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 212,
		"end": 213,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 214,
		"end": 217,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 218,
		"end": 222,
		"match": "json"
	},
	{
		"type": "operator",
		"start": 223,
		"end": 224,
		"match": "="
	},
	{
		"type": "string",
		"start": 225,
		"end": 249,
		"match": "$$\"\"\"\n    {\n      \"id\": "
	},
	{
		"type": "punctuation",
		"start": 249,
		"end": 251,
		"match": "{{"
	},
	{
		"type": "identifier",
		"start": 251,
		"end": 253,
		"match": "id"
	},
	{
		"type": "punctuation",
		"start": 253,
		"end": 255,
		"match": "}}"
	},
	{
		"type": "string",
		"start": 255,
		"end": 272,
		"match": ",\n      \"tags\": ["
	},
	{
		"type": "punctuation",
		"start": 272,
		"end": 274,
		"match": "{{"
	},
	{
		"type": "keyword",
		"start": 274,
		"end": 280,
		"match": "string"
	},
	{
		"type": "punctuation",
		"start": 280,
		"end": 281,
		"match": "."
	},
	{
		"type": "function",
		"start": 281,
		"end": 285,
		"match": "Join"
	},
	{
		"type": "punctuation",
		"start": 285,
		"end": 286,
		"match": "("
	},
	{
		"type": "string",
		"start": 286,
		"end": 289,
		"match": "\",\""
	},
	{
		"type": "punctuation",
		"start": 289,
		"end": 290,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 291,
		"end": 295,
		"match": "tags"
	},
	{
		"type": "punctuation",
		"start": 295,
		"end": 296,
		"match": ")"
	},
	{
		"type": "punctuation",
		"start": 296,
		"end": 298,
		"match": "}}"
	},
	{
		"type": "string",
		"start": 298,
		"end": 335,
		"match": "],\n      \"inner\": {\"x\": 1}\n    }\n    "
	},
	{
		"type": "string",
		"start": 335,
		"end": 338,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 338,
		"end": 339,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 340,
		"end": 343,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 344,
		"end": 349,
		"match": "three"
	},
	{
		"type": "operator",
		"start": 350,
		"end": 351,
		"match": "="
	},
	{
		"type": "string",
		"start": 352,
		"end": 361,
		"match": "$$$\"\"\"{{ "
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 364,
		"match": "{{{"
	},
	{
		"type": "identifier",
		"start": 364,
		"end": 369,
		"match": "value"
	},
	{
		"type": "punctuation",
		"start": 369,
		"end": 372,
		"match": "}}}"
	},
	{
		"type": "string",
		"start": 372,
		"end": 375,
		"match": " }}"
	},
	{
		"type": "string",
		"start": 375,
		"end": 378,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 378,
		"end": 379,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 380,
		"end": 383,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 384,
		"end": 387,
		"match": "run"
	},
	{
		"type": "operator",
		"start": 388,
		"end": 389,
		"match": "="
	},
	{
		"type": "string",
		"start": 390,
		"end": 396,
		"match": "$$\"\"\"{"
	},
	{
		"type": "punctuation",
		"start": 396,
		"end": 398,
		"match": "{{"
	},
	{
		"type": "identifier",
		"start": 398,
		"end": 399,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 399,
		"end": 401,
		"match": "}}"
	},
	{
		"type": "string",
		"start": 401,
		"end": 402,
		"match": "}"
	},
	{
		"type": "string",
		"start": 402,
		"end": 405,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 405,
		"end": 406,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 407,
		"end": 410,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 411,
		"end": 414,
		"match": "fmt"
	},
	{
		"type": "operator",
		"start": 415,
		"end": 416,
		"match": "="
	},
	{
		"type": "string",
		"start": 417,
		"end": 422,
		"match": "$$\"\"\""
	},
	{
		"type": "punctuation",
		"start": 422,
		"end": 424,
		"match": "{{"
	},
	{
		"type": "identifier",
		"start": 424,
		"end": 428,
		"match": "when"
	},
	{
		"type": "punctuation",
		"start": 428,
		"end": 429,
		"match": ":"
	},
	{
		"type": "string",
		"start": 429,
		"end": 433,
		"match": "yyyy"
	},
	{
		"type": "punctuation",
		"start": 433,
		"end": 435,
		"match": "}}"
	},
	{
		"type": "string",
		"start": 435,
		"end": 438,
		"match": "\"\"\""
	},
	{
		"type": "punctuation",
		"start": 438,
		"end": 439,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 440,
		"end": 443,
		"match": "var"
	},
	{
		"type": "identifier",
		"start": 444,
		"end": 447,
		"match": "utf"
	},
	{
		"type": "operator",
		"start": 448,
		"end": 449,
		"match": "="
	},
	{
		"type": "string",
		"start": 450,
		"end": 456,
		"match": "\"\"\"raw"
	},
	{
		"type": "string",
		"start": 456,
		"end": 459,
		"match": "\"\"\""
	},
	{
		"type": "string",
		"start": 459,
		"end": 461,
		"match": "u8"
	},
	{
		"type": "punctuation",
		"start": 461,
		"end": 462,
		"match": ";"
	}
];
