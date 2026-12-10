export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "<?php"
	},
	{
		"type": "comment",
		"start": 6,
		"end": 23,
		"match": "// a line comment"
	},
	{
		"type": "comment",
		"start": 24,
		"end": 40,
		"match": "# a hash comment"
	},
	{
		"type": "comment",
		"start": 41,
		"end": 63,
		"match": "/* a block\n   comment "
	},
	{
		"type": "comment",
		"start": 63,
		"end": 65,
		"match": "*/"
	},
	{
		"type": "comment",
		"start": 66,
		"end": 110,
		"match": "/**\n * A doc comment.\n * @param int $count\n "
	},
	{
		"type": "comment",
		"start": 110,
		"end": 112,
		"match": "*/"
	},
	{
		"type": "punctuation",
		"start": 113,
		"end": 115,
		"match": "#["
	},
	{
		"type": "decorator",
		"start": 115,
		"end": 124,
		"match": "Attribute"
	},
	{
		"type": "punctuation",
		"start": 124,
		"end": 125,
		"match": "("
	},
	{
		"type": "class_name",
		"start": 125,
		"end": 134,
		"match": "Attribute"
	},
	{
		"type": "operator",
		"start": 134,
		"end": 136,
		"match": "::"
	},
	{
		"type": "constant",
		"start": 136,
		"end": 148,
		"match": "TARGET_CLASS"
	},
	{
		"type": "operator",
		"start": 149,
		"end": 150,
		"match": "|"
	},
	{
		"type": "class_name",
		"start": 151,
		"end": 160,
		"match": "Attribute"
	},
	{
		"type": "operator",
		"start": 160,
		"end": 162,
		"match": "::"
	},
	{
		"type": "constant",
		"start": 162,
		"end": 175,
		"match": "TARGET_METHOD"
	},
	{
		"type": "punctuation",
		"start": 175,
		"end": 177,
		"match": ")]"
	},
	{
		"type": "punctuation",
		"start": 178,
		"end": 180,
		"match": "#["
	},
	{
		"type": "decorator",
		"start": 180,
		"end": 185,
		"match": "Route"
	},
	{
		"type": "punctuation",
		"start": 185,
		"end": 186,
		"match": "("
	},
	{
		"type": "string",
		"start": 186,
		"end": 200,
		"match": "'/plants/{id}'"
	},
	{
		"type": "punctuation",
		"start": 200,
		"end": 201,
		"match": ","
	},
	{
		"type": "parameter",
		"start": 202,
		"end": 209,
		"match": "methods"
	},
	{
		"type": "operator",
		"start": 209,
		"end": 210,
		"match": ":"
	},
	{
		"type": "punctuation",
		"start": 211,
		"end": 212,
		"match": "["
	},
	{
		"type": "string",
		"start": 212,
		"end": 217,
		"match": "'GET'"
	},
	{
		"type": "punctuation",
		"start": 217,
		"end": 218,
		"match": ","
	},
	{
		"type": "string",
		"start": 219,
		"end": 225,
		"match": "'POST'"
	},
	{
		"type": "punctuation",
		"start": 225,
		"end": 228,
		"match": "]),"
	},
	{
		"type": "decorator",
		"start": 229,
		"end": 234,
		"match": "Cache"
	},
	{
		"type": "punctuation",
		"start": 234,
		"end": 235,
		"match": "("
	},
	{
		"type": "parameter",
		"start": 235,
		"end": 241,
		"match": "maxAge"
	},
	{
		"type": "operator",
		"start": 241,
		"end": 242,
		"match": ":"
	},
	{
		"type": "number",
		"start": 243,
		"end": 245,
		"match": "60"
	},
	{
		"type": "punctuation",
		"start": 245,
		"end": 247,
		"match": ")]"
	},
	{
		"type": "keyword",
		"start": 248,
		"end": 253,
		"match": "final"
	},
	{
		"type": "keyword",
		"start": 254,
		"end": 259,
		"match": "class"
	},
	{
		"type": "class_name",
		"start": 260,
		"end": 275,
		"match": "PlantController"
	},
	{
		"type": "punctuation",
		"start": 276,
		"end": 278,
		"match": "{}"
	},
	{
		"type": "variable",
		"start": 279,
		"end": 281,
		"match": "$x"
	},
	{
		"type": "operator",
		"start": 282,
		"end": 283,
		"match": "="
	},
	{
		"type": "number",
		"start": 284,
		"end": 285,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 285,
		"end": 286,
		"match": ";"
	},
	{
		"type": "comment",
		"start": 287,
		"end": 300,
		"match": "// ends here "
	},
	{
		"type": "keyword",
		"start": 300,
		"end": 302,
		"match": "?>"
	},
	{
		"type": "punctuation",
		"start": 303,
		"end": 304,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 304,
		"end": 305,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 305,
		"end": 306,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 318,
		"end": 320,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 320,
		"end": 321,
		"match": "p"
	},
	{
		"type": "punctuation",
		"start": 321,
		"end": 322,
		"match": ">"
	},
	{
		"type": "keyword",
		"start": 323,
		"end": 328,
		"match": "<?php"
	},
	{
		"type": "variable",
		"start": 329,
		"end": 331,
		"match": "$y"
	},
	{
		"type": "operator",
		"start": 332,
		"end": 333,
		"match": "="
	},
	{
		"type": "number",
		"start": 334,
		"end": 335,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 335,
		"end": 336,
		"match": ";"
	},
	{
		"type": "comment",
		"start": 337,
		"end": 349,
		"match": "# also ends "
	},
	{
		"type": "keyword",
		"start": 349,
		"end": 351,
		"match": "?>"
	},
	{
		"type": "punctuation",
		"start": 351,
		"end": 352,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 352,
		"end": 353,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 353,
		"end": 354,
		"match": ">"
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
		"end": 361,
		"match": "b"
	},
	{
		"type": "punctuation",
		"start": 361,
		"end": 362,
		"match": ">"
	}
];
