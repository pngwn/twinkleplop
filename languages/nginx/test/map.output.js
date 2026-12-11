export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 3,
		"match": "map"
	},
	{
		"type": "variable",
		"start": 4,
		"end": 14,
		"match": "$http_host"
	},
	{
		"type": "variable",
		"start": 15,
		"end": 20,
		"match": "$name"
	},
	{
		"type": "punctuation",
		"start": 21,
		"end": 22,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 27,
		"end": 36,
		"match": "hostnames"
	},
	{
		"type": "punctuation",
		"start": 36,
		"end": 37,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 42,
		"end": 49,
		"match": "default"
	},
	{
		"type": "number",
		"start": 59,
		"end": 60,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 60,
		"end": 61,
		"match": ";"
	},
	{
		"type": "property",
		"start": 66,
		"end": 77,
		"match": "example.com"
	},
	{
		"type": "number",
		"start": 83,
		"end": 84,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 84,
		"end": 85,
		"match": ";"
	},
	{
		"type": "property",
		"start": 90,
		"end": 103,
		"match": "*.example.com"
	},
	{
		"type": "number",
		"start": 107,
		"end": 108,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 108,
		"end": 109,
		"match": ";"
	},
	{
		"type": "property",
		"start": 114,
		"end": 133,
		"match": "default.example.org"
	},
	{
		"type": "number",
		"start": 134,
		"end": 135,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 135,
		"end": 136,
		"match": ";"
	},
	{
		"type": "operator",
		"start": 141,
		"end": 142,
		"match": "~"
	},
	{
		"type": "regex",
		"start": 142,
		"end": 164,
		"match": "^www\\d+\\.example\\.net$"
	},
	{
		"type": "number",
		"start": 165,
		"end": 166,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 166,
		"end": 167,
		"match": ";"
	},
	{
		"type": "regex",
		"start": 172,
		"end": 182,
		"match": "\"~*mobile\""
	},
	{
		"type": "variable",
		"start": 189,
		"end": 191,
		"match": "$1"
	},
	{
		"type": "punctuation",
		"start": 191,
		"end": 192,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 197,
		"end": 204,
		"match": "include"
	},
	{
		"type": "punctuation",
		"start": 234,
		"end": 235,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 240,
		"end": 248,
		"match": "volatile"
	},
	{
		"type": "punctuation",
		"start": 248,
		"end": 249,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 250,
		"end": 251,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 252,
		"end": 255,
		"match": "geo"
	},
	{
		"type": "variable",
		"start": 256,
		"end": 268,
		"match": "$remote_addr"
	},
	{
		"type": "variable",
		"start": 269,
		"end": 273,
		"match": "$geo"
	},
	{
		"type": "punctuation",
		"start": 274,
		"end": 275,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 280,
		"end": 286,
		"match": "ranges"
	},
	{
		"type": "punctuation",
		"start": 286,
		"end": 287,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 292,
		"end": 299,
		"match": "default"
	},
	{
		"type": "punctuation",
		"start": 309,
		"end": 310,
		"match": ";"
	},
	{
		"type": "property",
		"start": 315,
		"end": 334,
		"match": "127.0.0.1-127.0.0.1"
	},
	{
		"type": "punctuation",
		"start": 337,
		"end": 338,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 343,
		"end": 349,
		"match": "delete"
	},
	{
		"type": "punctuation",
		"start": 370,
		"end": 371,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 376,
		"end": 381,
		"match": "proxy"
	},
	{
		"type": "punctuation",
		"start": 407,
		"end": 408,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 409,
		"end": 410,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 411,
		"end": 424,
		"match": "split_clients"
	},
	{
		"type": "string",
		"start": 425,
		"end": 426,
		"match": "\""
	},
	{
		"type": "variable",
		"start": 426,
		"end": 440,
		"match": "${remote_addr}"
	},
	{
		"type": "string",
		"start": 440,
		"end": 444,
		"match": "AAA\""
	},
	{
		"type": "variable",
		"start": 445,
		"end": 453,
		"match": "$variant"
	},
	{
		"type": "punctuation",
		"start": 454,
		"end": 455,
		"match": "{"
	},
	{
		"type": "property",
		"start": 460,
		"end": 464,
		"match": "0.5%"
	},
	{
		"type": "punctuation",
		"start": 470,
		"end": 471,
		"match": ";"
	},
	{
		"type": "property",
		"start": 476,
		"end": 480,
		"match": "2.0%"
	},
	{
		"type": "punctuation",
		"start": 486,
		"end": 487,
		"match": ";"
	},
	{
		"type": "property",
		"start": 492,
		"end": 493,
		"match": "*"
	},
	{
		"type": "string",
		"start": 498,
		"end": 500,
		"match": "\"\""
	},
	{
		"type": "punctuation",
		"start": 500,
		"end": 501,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 502,
		"end": 503,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 504,
		"end": 509,
		"match": "types"
	},
	{
		"type": "punctuation",
		"start": 510,
		"end": 511,
		"match": "{"
	},
	{
		"type": "property",
		"start": 516,
		"end": 525,
		"match": "text/html"
	},
	{
		"type": "punctuation",
		"start": 543,
		"end": 544,
		"match": ";"
	},
	{
		"type": "property",
		"start": 549,
		"end": 562,
		"match": "image/svg+xml"
	},
	{
		"type": "punctuation",
		"start": 571,
		"end": 572,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 573,
		"end": 574,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 575,
		"end": 586,
		"match": "charset_map"
	},
	{
		"type": "punctuation",
		"start": 600,
		"end": 601,
		"match": "{"
	},
	{
		"type": "property",
		"start": 606,
		"end": 608,
		"match": "C0"
	},
	{
		"type": "punctuation",
		"start": 613,
		"end": 614,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 615,
		"end": 616,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 617,
		"end": 637,
		"match": "map_hash_bucket_size"
	},
	{
		"type": "number",
		"start": 638,
		"end": 640,
		"match": "64"
	},
	{
		"type": "punctuation",
		"start": 640,
		"end": 641,
		"match": ";"
	}
];
