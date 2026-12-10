export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 6,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 7,
		"end": 11,
		"match": "HELP"
	},
	{
		"type": "keyword",
		"start": 106,
		"end": 111,
		"match": "endef"
	},
	{
		"type": "keyword",
		"start": 113,
		"end": 119,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 120,
		"end": 136,
		"match": "program_template"
	},
	{
		"type": "operator",
		"start": 137,
		"end": 138,
		"match": "="
	},
	{
		"type": "variable",
		"start": 139,
		"end": 143,
		"match": "$(1)"
	},
	{
		"type": "string_escape",
		"start": 145,
		"end": 147,
		"match": "$$"
	},
	{
		"type": "variable",
		"start": 148,
		"end": 152,
		"match": "$(1)"
	},
	{
		"type": "string_escape",
		"start": 160,
		"end": 162,
		"match": "$$"
	},
	{
		"type": "string_escape",
		"start": 170,
		"end": 172,
		"match": "$$"
	},
	{
		"type": "string_escape",
		"start": 174,
		"end": 176,
		"match": "$$"
	},
	{
		"type": "keyword",
		"start": 178,
		"end": 183,
		"match": "endef"
	},
	{
		"type": "keyword",
		"start": 185,
		"end": 191,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 192,
		"end": 197,
		"match": "EMPTY"
	},
	{
		"type": "operator",
		"start": 198,
		"end": 200,
		"match": ":="
	},
	{
		"type": "keyword",
		"start": 201,
		"end": 206,
		"match": "endef"
	},
	{
		"type": "keyword",
		"start": 208,
		"end": 214,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 215,
		"end": 220,
		"match": "outer"
	},
	{
		"type": "keyword",
		"start": 221,
		"end": 227,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 228,
		"end": 233,
		"match": "inner"
	},
	{
		"type": "variable",
		"start": 241,
		"end": 249,
		"match": "$(value)"
	},
	{
		"type": "keyword",
		"start": 250,
		"end": 255,
		"match": "endef"
	},
	{
		"type": "keyword",
		"start": 309,
		"end": 314,
		"match": "endef"
	},
	{
		"type": "comment",
		"start": 315,
		"end": 332,
		"match": "# back at the top"
	},
	{
		"type": "keyword",
		"start": 334,
		"end": 342,
		"match": "override"
	},
	{
		"type": "keyword",
		"start": 343,
		"end": 349,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 350,
		"end": 355,
		"match": "FLAGS"
	},
	{
		"type": "operator",
		"start": 356,
		"end": 358,
		"match": "+="
	},
	{
		"type": "keyword",
		"start": 367,
		"end": 372,
		"match": "endef"
	},
	{
		"type": "variable",
		"start": 374,
		"end": 376,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 376,
		"end": 380,
		"match": "eval"
	},
	{
		"type": "variable",
		"start": 381,
		"end": 383,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 383,
		"end": 387,
		"match": "call"
	},
	{
		"type": "punctuation",
		"start": 404,
		"end": 405,
		"match": ","
	},
	{
		"type": "variable",
		"start": 409,
		"end": 411,
		"match": "))"
	}
];
