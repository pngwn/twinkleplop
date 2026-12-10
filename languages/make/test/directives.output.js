export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 7,
		"match": "include"
	},
	{
		"type": "variable",
		"start": 18,
		"end": 20,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 20,
		"end": 28,
		"match": "wildcard"
	},
	{
		"type": "variable",
		"start": 39,
		"end": 40,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 41,
		"end": 49,
		"match": "-include"
	},
	{
		"type": "variable",
		"start": 50,
		"end": 57,
		"match": "$(DEPS)"
	},
	{
		"type": "keyword",
		"start": 58,
		"end": 66,
		"match": "sinclude"
	},
	{
		"type": "keyword",
		"start": 80,
		"end": 85,
		"match": "vpath"
	},
	{
		"type": "constant",
		"start": 86,
		"end": 87,
		"match": "%"
	},
	{
		"type": "keyword",
		"start": 98,
		"end": 103,
		"match": "vpath"
	},
	{
		"type": "constant",
		"start": 104,
		"end": 105,
		"match": "%"
	},
	{
		"type": "keyword",
		"start": 116,
		"end": 121,
		"match": "vpath"
	},
	{
		"type": "keyword",
		"start": 123,
		"end": 129,
		"match": "export"
	},
	{
		"type": "variable",
		"start": 130,
		"end": 134,
		"match": "PATH"
	},
	{
		"type": "keyword",
		"start": 135,
		"end": 141,
		"match": "export"
	},
	{
		"type": "variable",
		"start": 142,
		"end": 146,
		"match": "LANG"
	},
	{
		"type": "operator",
		"start": 147,
		"end": 148,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 151,
		"end": 157,
		"match": "export"
	},
	{
		"type": "keyword",
		"start": 158,
		"end": 166,
		"match": "unexport"
	},
	{
		"type": "variable",
		"start": 167,
		"end": 176,
		"match": "MAKEFLAGS"
	},
	{
		"type": "variable",
		"start": 177,
		"end": 183,
		"match": "SECRET"
	},
	{
		"type": "keyword",
		"start": 184,
		"end": 192,
		"match": "override"
	},
	{
		"type": "variable",
		"start": 193,
		"end": 199,
		"match": "CFLAGS"
	},
	{
		"type": "operator",
		"start": 200,
		"end": 202,
		"match": "+="
	},
	{
		"type": "keyword",
		"start": 209,
		"end": 216,
		"match": "private"
	},
	{
		"type": "variable",
		"start": 217,
		"end": 223,
		"match": "HIDDEN"
	},
	{
		"type": "operator",
		"start": 224,
		"end": 225,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 236,
		"end": 244,
		"match": "override"
	},
	{
		"type": "keyword",
		"start": 245,
		"end": 251,
		"match": "define"
	},
	{
		"type": "variable",
		"start": 252,
		"end": 258,
		"match": "BANNER"
	},
	{
		"type": "variable",
		"start": 268,
		"end": 275,
		"match": "$(USER)"
	},
	{
		"type": "keyword",
		"start": 276,
		"end": 281,
		"match": "endef"
	},
	{
		"type": "keyword",
		"start": 282,
		"end": 288,
		"match": "export"
	},
	{
		"type": "keyword",
		"start": 289,
		"end": 297,
		"match": "override"
	},
	{
		"type": "variable",
		"start": 298,
		"end": 305,
		"match": "VERSION"
	},
	{
		"type": "operator",
		"start": 306,
		"end": 308,
		"match": ":="
	},
	{
		"type": "keyword",
		"start": 313,
		"end": 321,
		"match": "undefine"
	},
	{
		"type": "variable",
		"start": 322,
		"end": 333,
		"match": "OLD_SETTING"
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
		"end": 351,
		"match": "undefine"
	},
	{
		"type": "variable",
		"start": 352,
		"end": 357,
		"match": "OTHER"
	},
	{
		"type": "keyword",
		"start": 359,
		"end": 363,
		"match": "load"
	},
	{
		"type": "keyword",
		"start": 376,
		"end": 381,
		"match": "-load"
	},
	{
		"type": "comment",
		"start": 401,
		"end": 434,
		"match": "# words that look like directives"
	},
	{
		"type": "function",
		"start": 435,
		"end": 446,
		"match": "include-dir"
	},
	{
		"type": "operator",
		"start": 446,
		"end": 447,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 461,
		"end": 463,
		"match": "$<"
	},
	{
		"type": "variable",
		"start": 464,
		"end": 470,
		"match": "export"
	},
	{
		"type": "operator",
		"start": 471,
		"end": 472,
		"match": "="
	},
	{
		"type": "function",
		"start": 489,
		"end": 496,
		"match": "endif.o"
	},
	{
		"type": "operator",
		"start": 496,
		"end": 497,
		"match": ":"
	}
];
