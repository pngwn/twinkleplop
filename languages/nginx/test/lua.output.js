export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 8,
		"match": "location"
	},
	{
		"type": "punctuation",
		"start": 14,
		"end": 15,
		"match": "{"
	},
	{
		"type": "keyword",
		"start": 20,
		"end": 32,
		"match": "default_type"
	},
	{
		"type": "punctuation",
		"start": 43,
		"end": 44,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 49,
		"end": 69,
		"match": "content_by_lua_block"
	},
	{
		"type": "punctuation",
		"start": 70,
		"end": 71,
		"match": "{"
	},
	{
		"type": "raw_lua",
		"start": 71,
		"end": 117,
		"match": "\n        local t = { a = 1, b = \"}\" }\n        "
	},
	{
		"type": "raw_lua",
		"start": 117,
		"end": 219,
		"match": "-- a comment with a } brace\n        ngx.say(\"hello, \", ngx.var.arg_name or 'world')\n        local s = "
	},
	{
		"type": "raw_lua",
		"start": 219,
		"end": 240,
		"match": "[[ text with { and } "
	},
	{
		"type": "raw_lua",
		"start": 240,
		"end": 251,
		"match": "]]\n        "
	},
	{
		"type": "raw_lua",
		"start": 251,
		"end": 295,
		"match": "--[==[ long comment }\n        still ]] here "
	},
	{
		"type": "raw_lua",
		"start": 295,
		"end": 341,
		"match": "]==]\n        if t.a then ngx.say('{') end\n    "
	},
	{
		"type": "punctuation",
		"start": 341,
		"end": 342,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 347,
		"end": 363,
		"match": "set_by_lua_block"
	},
	{
		"type": "variable",
		"start": 364,
		"end": 368,
		"match": "$res"
	},
	{
		"type": "punctuation",
		"start": 369,
		"end": 370,
		"match": "{"
	},
	{
		"type": "raw_lua",
		"start": 370,
		"end": 396,
		"match": " return 32 + math.cos(32) "
	},
	{
		"type": "punctuation",
		"start": 396,
		"end": 397,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 402,
		"end": 415,
		"match": "access_by_lua"
	},
	{
		"type": "string",
		"start": 416,
		"end": 431,
		"match": "'ngx.exit(403)'"
	},
	{
		"type": "punctuation",
		"start": 431,
		"end": 432,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 433,
		"end": 434,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 435,
		"end": 459,
		"match": "init_worker_by_lua_block"
	},
	{
		"type": "punctuation",
		"start": 460,
		"end": 461,
		"match": "{"
	},
	{
		"type": "raw_lua",
		"start": 461,
		"end": 482,
		"match": "\n    local delay = 5\n"
	},
	{
		"type": "punctuation",
		"start": 482,
		"end": 483,
		"match": "}"
	}
];
