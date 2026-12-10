export const test = [
	{
		"type": "front_matter_marker",
		"start": 0,
		"end": 3,
		"match": "---"
	},
	{
		"type": "raw_front_matter",
		"start": 3,
		"end": 43,
		"match": "\ntitle: Garden notes\ntags: [soil, seeds]"
	},
	{
		"type": "front_matter_marker",
		"start": 43,
		"end": 47,
		"match": "\n---"
	},
	{
		"type": "keyword",
		"start": 49,
		"end": 55,
		"match": "import"
	},
	{
		"type": "punctuation",
		"start": 56,
		"end": 57,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 58,
		"end": 63,
		"match": "Chart"
	},
	{
		"type": "punctuation",
		"start": 64,
		"end": 65,
		"match": "}"
	},
	{
		"type": "keyword",
		"start": 66,
		"end": 70,
		"match": "from"
	},
	{
		"type": "string",
		"start": 71,
		"end": 83,
		"match": "\"./chart.js\""
	},
	{
		"type": "punctuation",
		"start": 83,
		"end": 84,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 85,
		"end": 91,
		"match": "import"
	},
	{
		"type": "identifier",
		"start": 92,
		"end": 96,
		"match": "Note"
	},
	{
		"type": "keyword",
		"start": 97,
		"end": 101,
		"match": "from"
	},
	{
		"type": "string",
		"start": 102,
		"end": 114,
		"match": "\"./note.mdx\""
	},
	{
		"type": "punctuation",
		"start": 114,
		"end": 115,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 117,
		"end": 123,
		"match": "export"
	},
	{
		"type": "keyword",
		"start": 124,
		"end": 129,
		"match": "const"
	},
	{
		"type": "constant",
		"start": 130,
		"end": 134,
		"match": "meta"
	},
	{
		"type": "operator",
		"start": 135,
		"end": 136,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 137,
		"end": 138,
		"match": "{"
	},
	{
		"type": "property",
		"start": 139,
		"end": 145,
		"match": "season"
	},
	{
		"type": "punctuation",
		"start": 145,
		"end": 146,
		"match": ":"
	},
	{
		"type": "string",
		"start": 147,
		"end": 155,
		"match": "\"spring\""
	},
	{
		"type": "punctuation",
		"start": 155,
		"end": 156,
		"match": ","
	},
	{
		"type": "property",
		"start": 157,
		"end": 161,
		"match": "beds"
	},
	{
		"type": "punctuation",
		"start": 161,
		"end": 162,
		"match": ":"
	},
	{
		"type": "number",
		"start": 163,
		"end": 164,
		"match": "4"
	},
	{
		"type": "punctuation",
		"start": 165,
		"end": 167,
		"match": "};"
	},
	{
		"type": "heading_marker",
		"start": 169,
		"end": 170,
		"match": "#"
	},
	{
		"type": "heading",
		"start": 170,
		"end": 183,
		"match": " Planting in "
	},
	{
		"type": "expression",
		"start": 183,
		"end": 184,
		"match": "{"
	},
	{
		"type": "identifier",
		"start": 184,
		"end": 188,
		"match": "meta"
	},
	{
		"type": "punctuation",
		"start": 188,
		"end": 189,
		"match": "."
	},
	{
		"type": "identifier",
		"start": 189,
		"end": 195,
		"match": "season"
	},
	{
		"type": "expression",
		"start": 195,
		"end": 196,
		"match": "}"
	},
	{
		"type": "bold",
		"start": 206,
		"end": 208,
		"match": "**"
	},
	{
		"type": "bold expression",
		"start": 208,
		"end": 209,
		"match": "{"
	},
	{
		"type": "bold identifier",
		"start": 209,
		"end": 213,
		"match": "meta"
	},
	{
		"type": "bold punctuation",
		"start": 213,
		"end": 214,
		"match": "."
	},
	{
		"type": "bold identifier",
		"start": 214,
		"end": 218,
		"match": "beds"
	},
	{
		"type": "bold expression",
		"start": 218,
		"end": 219,
		"match": "}"
	},
	{
		"type": "bold",
		"start": 219,
		"end": 224,
		"match": " beds"
	},
	{
		"type": "bold",
		"start": 224,
		"end": 226,
		"match": "**"
	},
	{
		"type": "italic",
		"start": 233,
		"end": 234,
		"match": "_"
	},
	{
		"type": "italic",
		"start": 234,
		"end": 239,
		"match": "small"
	},
	{
		"type": "italic",
		"start": 239,
		"end": 240,
		"match": "_"
	},
	{
		"type": "punctuation",
		"start": 248,
		"end": 249,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 249,
		"end": 254,
		"match": "Chart"
	},
	{
		"type": "attr_name",
		"start": 255,
		"end": 259,
		"match": "data"
	},
	{
		"type": "operator",
		"start": 259,
		"end": 260,
		"match": "="
	},
	{
		"type": "expression",
		"start": 260,
		"end": 261,
		"match": "{"
	},
	{
		"type": "punctuation",
		"start": 261,
		"end": 262,
		"match": "["
	},
	{
		"type": "number",
		"start": 262,
		"end": 263,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 263,
		"end": 264,
		"match": ","
	},
	{
		"type": "number",
		"start": 265,
		"end": 266,
		"match": "5"
	},
	{
		"type": "punctuation",
		"start": 266,
		"end": 267,
		"match": ","
	},
	{
		"type": "number",
		"start": 268,
		"end": 269,
		"match": "8"
	},
	{
		"type": "punctuation",
		"start": 269,
		"end": 270,
		"match": "]"
	},
	{
		"type": "expression",
		"start": 270,
		"end": 271,
		"match": "}"
	},
	{
		"type": "attr_name",
		"start": 272,
		"end": 277,
		"match": "title"
	},
	{
		"type": "operator",
		"start": 277,
		"end": 278,
		"match": "="
	},
	{
		"type": "string",
		"start": 278,
		"end": 296,
		"match": "\"Sprouts per week\""
	},
	{
		"type": "punctuation",
		"start": 297,
		"end": 299,
		"match": "/>"
	},
	{
		"type": "punctuation",
		"start": 301,
		"end": 302,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 302,
		"end": 306,
		"match": "Note"
	},
	{
		"type": "attr_name",
		"start": 307,
		"end": 311,
		"match": "kind"
	},
	{
		"type": "operator",
		"start": 311,
		"end": 312,
		"match": "="
	},
	{
		"type": "string",
		"start": 312,
		"end": 317,
		"match": "\"tip\""
	},
	{
		"type": "punctuation",
		"start": 317,
		"end": 318,
		"match": ">"
	},
	{
		"type": "bold",
		"start": 331,
		"end": 333,
		"match": "**"
	},
	{
		"type": "bold",
		"start": 333,
		"end": 342,
		"match": "seedlings"
	},
	{
		"type": "bold",
		"start": 342,
		"end": 344,
		"match": "**"
	},
	{
		"type": "punctuation",
		"start": 358,
		"end": 360,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 360,
		"end": 364,
		"match": "Note"
	},
	{
		"type": "punctuation",
		"start": 364,
		"end": 365,
		"match": ">"
	}
];
