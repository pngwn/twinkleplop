export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 8,
		"match": "@charset"
	},
	{
		"type": "string",
		"start": 9,
		"end": 16,
		"match": "\"UTF-8\""
	},
	{
		"type": "keyword",
		"start": 17,
		"end": 27,
		"match": "@font-face"
	},
	{
		"type": "property",
		"start": 30,
		"end": 41,
		"match": "font-family"
	},
	{
		"type": "punctuation",
		"start": 41,
		"end": 42,
		"match": ":"
	},
	{
		"type": "string",
		"start": 43,
		"end": 52,
		"match": "\"My Font\""
	},
	{
		"type": "property",
		"start": 55,
		"end": 58,
		"match": "src"
	},
	{
		"type": "punctuation",
		"start": 58,
		"end": 59,
		"match": ":"
	},
	{
		"type": "function",
		"start": 60,
		"end": 63,
		"match": "url"
	},
	{
		"type": "punctuation",
		"start": 63,
		"end": 64,
		"match": "("
	},
	{
		"type": "string",
		"start": 64,
		"end": 74,
		"match": "font.woff2"
	},
	{
		"type": "punctuation",
		"start": 74,
		"end": 75,
		"match": ")"
	},
	{
		"type": "function",
		"start": 76,
		"end": 82,
		"match": "format"
	},
	{
		"type": "punctuation",
		"start": 82,
		"end": 83,
		"match": "("
	},
	{
		"type": "string",
		"start": 83,
		"end": 90,
		"match": "\"woff2\""
	},
	{
		"type": "punctuation",
		"start": 90,
		"end": 91,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 93,
		"end": 99,
		"match": "@media"
	},
	{
		"type": "keyword",
		"start": 100,
		"end": 106,
		"match": "screen"
	},
	{
		"type": "keyword",
		"start": 107,
		"end": 110,
		"match": "and"
	},
	{
		"type": "punctuation",
		"start": 111,
		"end": 112,
		"match": "("
	},
	{
		"type": "property",
		"start": 112,
		"end": 121,
		"match": "max-width"
	},
	{
		"type": "punctuation",
		"start": 121,
		"end": 122,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 123,
		"end": 130,
		"match": "$tablet"
	},
	{
		"type": "operator",
		"start": 131,
		"end": 132,
		"match": "-"
	},
	{
		"type": "number",
		"start": 133,
		"end": 134,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 134,
		"end": 136,
		"match": "px"
	},
	{
		"type": "punctuation",
		"start": 136,
		"end": 137,
		"match": ")"
	},
	{
		"type": "selector_class",
		"start": 140,
		"end": 144,
		"match": ".nav"
	},
	{
		"type": "property",
		"start": 149,
		"end": 156,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 156,
		"end": 157,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 158,
		"end": 162,
		"match": "none"
	},
	{
		"type": "keyword",
		"start": 164,
		"end": 173,
		"match": "@supports"
	},
	{
		"type": "punctuation",
		"start": 174,
		"end": 175,
		"match": "("
	},
	{
		"type": "property",
		"start": 175,
		"end": 182,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 182,
		"end": 183,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 184,
		"end": 188,
		"match": "grid"
	},
	{
		"type": "punctuation",
		"start": 188,
		"end": 189,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 190,
		"end": 193,
		"match": "and"
	},
	{
		"type": "punctuation",
		"start": 194,
		"end": 195,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 195,
		"end": 198,
		"match": "not"
	},
	{
		"type": "punctuation",
		"start": 199,
		"end": 200,
		"match": "("
	},
	{
		"type": "property",
		"start": 200,
		"end": 207,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 207,
		"end": 208,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 209,
		"end": 215,
		"match": "inline"
	},
	{
		"type": "punctuation",
		"start": 215,
		"end": 217,
		"match": "))"
	},
	{
		"type": "selector_class",
		"start": 220,
		"end": 225,
		"match": ".grid"
	},
	{
		"type": "property",
		"start": 230,
		"end": 237,
		"match": "display"
	},
	{
		"type": "punctuation",
		"start": 237,
		"end": 238,
		"match": ":"
	},
	{
		"type": "identifier",
		"start": 239,
		"end": 243,
		"match": "grid"
	},
	{
		"type": "punctuation",
		"start": 245,
		"end": 247,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 247,
		"end": 251,
		"match": "$sel"
	},
	{
		"type": "punctuation",
		"start": 251,
		"end": 252,
		"match": "}"
	},
	{
		"type": "selector",
		"start": 252,
		"end": 254,
		"match": "-x"
	},
	{
		"type": "punctuation",
		"start": 254,
		"end": 255,
		"match": ","
	},
	{
		"type": "selector_class",
		"start": 256,
		"end": 259,
		"match": ".y-"
	},
	{
		"type": "punctuation",
		"start": 259,
		"end": 261,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 261,
		"end": 266,
		"match": "$name"
	},
	{
		"type": "punctuation",
		"start": 266,
		"end": 267,
		"match": "}"
	},
	{
		"type": "punctuation",
		"start": 270,
		"end": 272,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 272,
		"end": 277,
		"match": "$prop"
	},
	{
		"type": "punctuation",
		"start": 277,
		"end": 278,
		"match": "}"
	},
	{
		"type": "property",
		"start": 278,
		"end": 283,
		"match": "-left"
	},
	{
		"type": "punctuation",
		"start": 283,
		"end": 284,
		"match": ":"
	},
	{
		"type": "number",
		"start": 285,
		"end": 286,
		"match": "1"
	},
	{
		"type": "unit",
		"start": 286,
		"end": 288,
		"match": "px"
	},
	{
		"type": "css_variable",
		"start": 291,
		"end": 300,
		"match": "--custom-"
	},
	{
		"type": "punctuation",
		"start": 300,
		"end": 302,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 302,
		"end": 304,
		"match": "$k"
	},
	{
		"type": "punctuation",
		"start": 304,
		"end": 306,
		"match": "}:"
	},
	{
		"type": "punctuation",
		"start": 307,
		"end": 309,
		"match": "#{"
	},
	{
		"type": "variable",
		"start": 309,
		"end": 311,
		"match": "$v"
	},
	{
		"type": "punctuation",
		"start": 311,
		"end": 312,
		"match": "}"
	}
];
