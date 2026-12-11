export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 8,
		"match": "location"
	},
	{
		"type": "punctuation",
		"start": 11,
		"end": 12,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 17,
		"end": 26,
		"match": "try_files"
	},
	{
		"type": "variable",
		"start": 27,
		"end": 31,
		"match": "$uri"
	},
	{
		"type": "variable",
		"start": 32,
		"end": 36,
		"match": "$uri"
	},
	{
		"type": "variable",
		"start": 49,
		"end": 54,
		"match": "$args"
	},
	{
		"type": "punctuation",
		"start": 54,
		"end": 55,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 56,
		"end": 57,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 58,
		"end": 66,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 67,
		"end": 68,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 82,
		"end": 83,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 84,
		"end": 94,
		"match": "access_log"
	},
	{
		"type": "boolean",
		"start": 95,
		"end": 98,
		"match": "off"
	},
	{
		"type": "punctuation",
		"start": 98,
		"end": 99,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 100,
		"end": 113,
		"match": "log_not_found"
	},
	{
		"type": "boolean",
		"start": 114,
		"end": 117,
		"match": "off"
	},
	{
		"type": "punctuation",
		"start": 117,
		"end": 118,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 119,
		"end": 120,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 121,
		"end": 129,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 130,
		"end": 132,
		"match": "^~"
	},
	{
		"type": "punctuation",
		"start": 142,
		"end": 143,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 144,
		"end": 151,
		"match": "expires"
	},
	{
		"type": "number",
		"start": 152,
		"end": 155,
		"match": "30d"
	},
	{
		"type": "punctuation",
		"start": 155,
		"end": 156,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 157,
		"end": 158,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 159,
		"end": 167,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 168,
		"end": 169,
		"match": "~"
	},
	{
		"type": "regex",
		"start": 170,
		"end": 176,
		"match": "\\.php$"
	},
	{
		"type": "punctuation",
		"start": 177,
		"end": 178,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 183,
		"end": 195,
		"match": "fastcgi_pass"
	},
	{
		"type": "punctuation",
		"start": 222,
		"end": 223,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 228,
		"end": 241,
		"match": "fastcgi_param"
	},
	{
		"type": "variable",
		"start": 258,
		"end": 272,
		"match": "$document_root"
	},
	{
		"type": "variable",
		"start": 272,
		"end": 292,
		"match": "$fastcgi_script_name"
	},
	{
		"type": "punctuation",
		"start": 292,
		"end": 293,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 294,
		"end": 295,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 296,
		"end": 304,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 305,
		"end": 307,
		"match": "~*"
	},
	{
		"type": "regex",
		"start": 308,
		"end": 326,
		"match": "\\.(gif|jpe?g|png)$"
	},
	{
		"type": "punctuation",
		"start": 327,
		"end": 328,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 329,
		"end": 336,
		"match": "expires"
	},
	{
		"type": "number",
		"start": 337,
		"end": 339,
		"match": "1y"
	},
	{
		"type": "punctuation",
		"start": 339,
		"end": 340,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 341,
		"end": 342,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 343,
		"end": 351,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 352,
		"end": 354,
		"match": "~*"
	},
	{
		"type": "regex",
		"start": 355,
		"end": 373,
		"match": "\"\\.(css|js){1,2}$\""
	},
	{
		"type": "punctuation",
		"start": 374,
		"end": 375,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 376,
		"end": 386,
		"match": "add_header"
	},
	{
		"type": "string",
		"start": 401,
		"end": 409,
		"match": "\"public\""
	},
	{
		"type": "punctuation",
		"start": 409,
		"end": 410,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 411,
		"end": 412,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 413,
		"end": 421,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 422,
		"end": 423,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 430,
		"end": 432,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 433,
		"end": 441,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 442,
		"end": 444,
		"match": "^~"
	},
	{
		"type": "punctuation",
		"start": 452,
		"end": 454,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 455,
		"end": 463,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 464,
		"end": 466,
		"match": "~*"
	},
	{
		"type": "regex",
		"start": 466,
		"end": 472,
		"match": "\\.txt$"
	},
	{
		"type": "punctuation",
		"start": 473,
		"end": 475,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 476,
		"end": 484,
		"match": "location"
	},
	{
		"type": "operator",
		"start": 485,
		"end": 486,
		"match": "~"
	},
	{
		"type": "regex",
		"start": 486,
		"end": 499,
		"match": "/regex/(\\d+)$"
	},
	{
		"type": "punctuation",
		"start": 500,
		"end": 502,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 503,
		"end": 511,
		"match": "location"
	},
	{
		"type": "punctuation",
		"start": 522,
		"end": 523,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 528,
		"end": 538,
		"match": "proxy_pass"
	},
	{
		"type": "punctuation",
		"start": 553,
		"end": 554,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 555,
		"end": 556,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 557,
		"end": 565,
		"match": "location"
	},
	{
		"type": "punctuation",
		"start": 572,
		"end": 574,
		"match": "{}"
	},
	{
		"type": "keyword",
		"start": 575,
		"end": 587,
		"match": "limit_except"
	},
	{
		"type": "punctuation",
		"start": 597,
		"end": 598,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 603,
		"end": 607,
		"match": "deny"
	},
	{
		"type": "punctuation",
		"start": 611,
		"end": 612,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 613,
		"end": 614,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 615,
		"end": 622,
		"match": "rewrite"
	},
	{
		"type": "regex",
		"start": 623,
		"end": 634,
		"match": "^/old/(.*)$"
	},
	{
		"type": "variable",
		"start": 640,
		"end": 642,
		"match": "$1"
	},
	{
		"type": "punctuation",
		"start": 652,
		"end": 653,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 654,
		"end": 661,
		"match": "rewrite"
	},
	{
		"type": "regex",
		"start": 662,
		"end": 677,
		"match": "\"^/q/(\\w{2,})$\""
	},
	{
		"type": "variable",
		"start": 688,
		"end": 690,
		"match": "$1"
	},
	{
		"type": "punctuation",
		"start": 695,
		"end": 696,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 697,
		"end": 703,
		"match": "return"
	},
	{
		"type": "number",
		"start": 704,
		"end": 707,
		"match": "301"
	},
	{
		"type": "variable",
		"start": 716,
		"end": 721,
		"match": "$host"
	},
	{
		"type": "variable",
		"start": 721,
		"end": 733,
		"match": "$request_uri"
	},
	{
		"type": "punctuation",
		"start": 733,
		"end": 734,
		"match": ";"
	}
];
