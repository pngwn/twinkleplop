export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 4,
		"match": "ifeq"
	},
	{
		"type": "punctuation",
		"start": 5,
		"end": 6,
		"match": "("
	},
	{
		"type": "variable",
		"start": 6,
		"end": 11,
		"match": "$(OS)"
	},
	{
		"type": "punctuation",
		"start": 11,
		"end": 12,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 22,
		"end": 23,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 26,
		"end": 29,
		"match": "EXE"
	},
	{
		"type": "operator",
		"start": 30,
		"end": 32,
		"match": ":="
	},
	{
		"type": "keyword",
		"start": 38,
		"end": 42,
		"match": "else"
	},
	{
		"type": "keyword",
		"start": 43,
		"end": 47,
		"match": "ifeq"
	},
	{
		"type": "string",
		"start": 48,
		"end": 49,
		"match": "\""
	},
	{
		"type": "variable",
		"start": 49,
		"end": 51,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 51,
		"end": 56,
		"match": "shell"
	},
	{
		"type": "variable",
		"start": 65,
		"end": 66,
		"match": ")"
	},
	{
		"type": "string",
		"start": 66,
		"end": 67,
		"match": "\""
	},
	{
		"type": "string",
		"start": 68,
		"end": 76,
		"match": "\"Darwin\""
	},
	{
		"type": "variable",
		"start": 79,
		"end": 82,
		"match": "EXE"
	},
	{
		"type": "operator",
		"start": 83,
		"end": 85,
		"match": ":="
	},
	{
		"type": "variable",
		"start": 88,
		"end": 95,
		"match": "LDFLAGS"
	},
	{
		"type": "operator",
		"start": 96,
		"end": 98,
		"match": "+="
	},
	{
		"type": "keyword",
		"start": 125,
		"end": 129,
		"match": "else"
	},
	{
		"type": "keyword",
		"start": 130,
		"end": 135,
		"match": "ifneq"
	},
	{
		"type": "string",
		"start": 136,
		"end": 137,
		"match": "'"
	},
	{
		"type": "variable",
		"start": 137,
		"end": 139,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 139,
		"end": 149,
		"match": "findstring"
	},
	{
		"type": "punctuation",
		"start": 155,
		"end": 156,
		"match": ","
	},
	{
		"type": "variable",
		"start": 156,
		"end": 166,
		"match": "$(TARGET))"
	},
	{
		"type": "string",
		"start": 166,
		"end": 167,
		"match": "'"
	},
	{
		"type": "string",
		"start": 168,
		"end": 170,
		"match": "''"
	},
	{
		"type": "variable",
		"start": 173,
		"end": 176,
		"match": "EXE"
	},
	{
		"type": "operator",
		"start": 177,
		"end": 179,
		"match": ":="
	},
	{
		"type": "keyword",
		"start": 180,
		"end": 184,
		"match": "else"
	},
	{
		"type": "variable",
		"start": 187,
		"end": 189,
		"match": "$("
	},
	{
		"type": "builtin",
		"start": 189,
		"end": 194,
		"match": "error"
	},
	{
		"type": "variable",
		"start": 213,
		"end": 214,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 215,
		"end": 220,
		"match": "endif"
	},
	{
		"type": "keyword",
		"start": 222,
		"end": 227,
		"match": "ifdef"
	},
	{
		"type": "variable",
		"start": 228,
		"end": 235,
		"match": "VERBOSE"
	},
	{
		"type": "variable",
		"start": 238,
		"end": 239,
		"match": "Q"
	},
	{
		"type": "operator",
		"start": 240,
		"end": 242,
		"match": ":="
	},
	{
		"type": "keyword",
		"start": 243,
		"end": 247,
		"match": "else"
	},
	{
		"type": "variable",
		"start": 250,
		"end": 251,
		"match": "Q"
	},
	{
		"type": "operator",
		"start": 252,
		"end": 254,
		"match": ":="
	},
	{
		"type": "keyword",
		"start": 257,
		"end": 262,
		"match": "endif"
	},
	{
		"type": "keyword",
		"start": 264,
		"end": 270,
		"match": "ifndef"
	},
	{
		"type": "variable",
		"start": 271,
		"end": 273,
		"match": "CC"
	},
	{
		"type": "variable",
		"start": 274,
		"end": 276,
		"match": "CC"
	},
	{
		"type": "operator",
		"start": 277,
		"end": 278,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 282,
		"end": 287,
		"match": "endif"
	},
	{
		"type": "comment",
		"start": 288,
		"end": 292,
		"match": "# CC"
	},
	{
		"type": "function",
		"start": 294,
		"end": 297,
		"match": "run"
	},
	{
		"type": "operator",
		"start": 297,
		"end": 298,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 302,
		"end": 308,
		"match": "$(EXE)"
	},
	{
		"type": "keyword",
		"start": 309,
		"end": 313,
		"match": "ifeq"
	},
	{
		"type": "punctuation",
		"start": 314,
		"end": 315,
		"match": "("
	},
	{
		"type": "variable",
		"start": 315,
		"end": 322,
		"match": "$(MODE)"
	},
	{
		"type": "punctuation",
		"start": 322,
		"end": 323,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 327,
		"end": 328,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 330,
		"end": 334,
		"match": "$(Q)"
	},
	{
		"type": "variable",
		"start": 339,
		"end": 345,
		"match": "$(EXE)"
	},
	{
		"type": "keyword",
		"start": 353,
		"end": 357,
		"match": "else"
	},
	{
		"type": "variable",
		"start": 359,
		"end": 363,
		"match": "$(Q)"
	},
	{
		"type": "variable",
		"start": 368,
		"end": 374,
		"match": "$(EXE)"
	},
	{
		"type": "keyword",
		"start": 375,
		"end": 380,
		"match": "endif"
	},
	{
		"type": "operator",
		"start": 382,
		"end": 383,
		"match": "@"
	}
];
