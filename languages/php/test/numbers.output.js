export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "<?php"
	},
	{
		"type": "variable",
		"start": 6,
		"end": 14,
		"match": "$numbers"
	},
	{
		"type": "operator",
		"start": 15,
		"end": 16,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 17,
		"end": 18,
		"match": "["
	},
	{
		"type": "number",
		"start": 18,
		"end": 19,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 19,
		"end": 20,
		"match": ","
	},
	{
		"type": "number",
		"start": 21,
		"end": 23,
		"match": "42"
	},
	{
		"type": "punctuation",
		"start": 23,
		"end": 24,
		"match": ","
	},
	{
		"type": "number",
		"start": 25,
		"end": 26,
		"match": "1"
	},
	{
		"type": "number",
		"start": 26,
		"end": 30,
		"match": "_000"
	},
	{
		"type": "number",
		"start": 30,
		"end": 34,
		"match": "_000"
	},
	{
		"type": "punctuation",
		"start": 34,
		"end": 35,
		"match": ","
	},
	{
		"type": "number",
		"start": 36,
		"end": 40,
		"match": "0x1F"
	},
	{
		"type": "punctuation",
		"start": 40,
		"end": 41,
		"match": ","
	},
	{
		"type": "number",
		"start": 42,
		"end": 46,
		"match": "0XFF"
	},
	{
		"type": "number",
		"start": 46,
		"end": 49,
		"match": "_EC"
	},
	{
		"type": "punctuation",
		"start": 49,
		"end": 50,
		"match": ","
	},
	{
		"type": "number",
		"start": 51,
		"end": 57,
		"match": "0b1010"
	},
	{
		"type": "punctuation",
		"start": 57,
		"end": 58,
		"match": ","
	},
	{
		"type": "number",
		"start": 59,
		"end": 65,
		"match": "0B1111"
	},
	{
		"type": "number",
		"start": 65,
		"end": 70,
		"match": "_0000"
	},
	{
		"type": "punctuation",
		"start": 70,
		"end": 71,
		"match": ","
	},
	{
		"type": "number",
		"start": 72,
		"end": 76,
		"match": "0o17"
	},
	{
		"type": "punctuation",
		"start": 76,
		"end": 77,
		"match": ","
	},
	{
		"type": "number",
		"start": 78,
		"end": 83,
		"match": "0O777"
	},
	{
		"type": "punctuation",
		"start": 83,
		"end": 84,
		"match": ","
	},
	{
		"type": "number",
		"start": 85,
		"end": 89,
		"match": "0755"
	},
	{
		"type": "punctuation",
		"start": 89,
		"end": 91,
		"match": "];"
	},
	{
		"type": "variable",
		"start": 92,
		"end": 99,
		"match": "$floats"
	},
	{
		"type": "operator",
		"start": 100,
		"end": 101,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 102,
		"end": 103,
		"match": "["
	},
	{
		"type": "number",
		"start": 103,
		"end": 106,
		"match": "1.5"
	},
	{
		"type": "punctuation",
		"start": 106,
		"end": 107,
		"match": ","
	},
	{
		"type": "number",
		"start": 108,
		"end": 110,
		"match": ".5"
	},
	{
		"type": "punctuation",
		"start": 110,
		"end": 111,
		"match": ","
	},
	{
		"type": "number",
		"start": 112,
		"end": 114,
		"match": "1."
	},
	{
		"type": "punctuation",
		"start": 114,
		"end": 115,
		"match": ","
	},
	{
		"type": "number",
		"start": 116,
		"end": 117,
		"match": "1"
	},
	{
		"type": "number",
		"start": 117,
		"end": 120,
		"match": "e10"
	},
	{
		"type": "punctuation",
		"start": 120,
		"end": 121,
		"match": ","
	},
	{
		"type": "number",
		"start": 122,
		"end": 125,
		"match": "1.5"
	},
	{
		"type": "number",
		"start": 125,
		"end": 128,
		"match": "E-3"
	},
	{
		"type": "punctuation",
		"start": 128,
		"end": 129,
		"match": ","
	},
	{
		"type": "number",
		"start": 130,
		"end": 131,
		"match": "2"
	},
	{
		"type": "number",
		"start": 131,
		"end": 134,
		"match": "e+8"
	},
	{
		"type": "punctuation",
		"start": 134,
		"end": 135,
		"match": ","
	},
	{
		"type": "number",
		"start": 136,
		"end": 137,
		"match": "1"
	},
	{
		"type": "number",
		"start": 137,
		"end": 145,
		"match": "_000.000"
	},
	{
		"type": "number",
		"start": 145,
		"end": 147,
		"match": "_1"
	},
	{
		"type": "punctuation",
		"start": 147,
		"end": 148,
		"match": ","
	},
	{
		"type": "number",
		"start": 149,
		"end": 154,
		"match": "6.674"
	},
	{
		"type": "number",
		"start": 154,
		"end": 158,
		"match": "_083"
	},
	{
		"type": "number",
		"start": 158,
		"end": 162,
		"match": "e-11"
	},
	{
		"type": "punctuation",
		"start": 162,
		"end": 164,
		"match": "];"
	},
	{
		"type": "variable",
		"start": 165,
		"end": 169,
		"match": "$not"
	},
	{
		"type": "operator",
		"start": 170,
		"end": 171,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 172,
		"end": 173,
		"match": "["
	},
	{
		"type": "number",
		"start": 173,
		"end": 174,
		"match": "1"
	},
	{
		"type": "identifier",
		"start": 174,
		"end": 175,
		"match": "e"
	},
	{
		"type": "punctuation",
		"start": 175,
		"end": 176,
		"match": ","
	},
	{
		"type": "number",
		"start": 177,
		"end": 178,
		"match": "1"
	},
	{
		"type": "identifier",
		"start": 178,
		"end": 179,
		"match": "_"
	},
	{
		"type": "punctuation",
		"start": 179,
		"end": 180,
		"match": ","
	},
	{
		"type": "number",
		"start": 181,
		"end": 182,
		"match": "0"
	},
	{
		"type": "identifier",
		"start": 182,
		"end": 183,
		"match": "x"
	},
	{
		"type": "punctuation",
		"start": 183,
		"end": 184,
		"match": ","
	},
	{
		"type": "number",
		"start": 185,
		"end": 186,
		"match": "0"
	},
	{
		"type": "identifier",
		"start": 186,
		"end": 188,
		"match": "b2"
	},
	{
		"type": "punctuation",
		"start": 188,
		"end": 189,
		"match": ","
	},
	{
		"type": "variable",
		"start": 190,
		"end": 192,
		"match": "$a"
	},
	{
		"type": "number",
		"start": 192,
		"end": 194,
		"match": ".5"
	},
	{
		"type": "punctuation",
		"start": 194,
		"end": 196,
		"match": "];"
	},
	{
		"type": "variable",
		"start": 197,
		"end": 203,
		"match": "$casts"
	},
	{
		"type": "operator",
		"start": 204,
		"end": 205,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 206,
		"end": 208,
		"match": "[("
	},
	{
		"type": "type",
		"start": 208,
		"end": 211,
		"match": "int"
	},
	{
		"type": "punctuation",
		"start": 211,
		"end": 212,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 213,
		"end": 215,
		"match": "$a"
	},
	{
		"type": "punctuation",
		"start": 215,
		"end": 216,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 217,
		"end": 218,
		"match": "("
	},
	{
		"type": "type",
		"start": 218,
		"end": 223,
		"match": "float"
	},
	{
		"type": "punctuation",
		"start": 223,
		"end": 224,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 224,
		"end": 226,
		"match": "$b"
	},
	{
		"type": "punctuation",
		"start": 226,
		"end": 227,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 228,
		"end": 229,
		"match": "("
	},
	{
		"type": "type",
		"start": 230,
		"end": 236,
		"match": "string"
	},
	{
		"type": "punctuation",
		"start": 237,
		"end": 238,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 239,
		"end": 241,
		"match": "$c"
	},
	{
		"type": "punctuation",
		"start": 241,
		"end": 242,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 243,
		"end": 244,
		"match": "("
	},
	{
		"type": "type",
		"start": 244,
		"end": 248,
		"match": "bool"
	},
	{
		"type": "punctuation",
		"start": 248,
		"end": 249,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 250,
		"end": 252,
		"match": "$d"
	},
	{
		"type": "punctuation",
		"start": 252,
		"end": 253,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 254,
		"end": 255,
		"match": "("
	},
	{
		"type": "type",
		"start": 255,
		"end": 260,
		"match": "array"
	},
	{
		"type": "punctuation",
		"start": 260,
		"end": 261,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 262,
		"end": 264,
		"match": "$e"
	},
	{
		"type": "punctuation",
		"start": 264,
		"end": 265,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 266,
		"end": 267,
		"match": "("
	},
	{
		"type": "type",
		"start": 267,
		"end": 273,
		"match": "object"
	},
	{
		"type": "punctuation",
		"start": 273,
		"end": 274,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 275,
		"end": 277,
		"match": "$f"
	},
	{
		"type": "punctuation",
		"start": 277,
		"end": 278,
		"match": ","
	},
	{
		"type": "punctuation",
		"start": 279,
		"end": 280,
		"match": "("
	},
	{
		"type": "type",
		"start": 280,
		"end": 283,
		"match": "INT"
	},
	{
		"type": "punctuation",
		"start": 283,
		"end": 284,
		"match": ")"
	},
	{
		"type": "variable",
		"start": 285,
		"end": 287,
		"match": "$g"
	},
	{
		"type": "punctuation",
		"start": 287,
		"end": 289,
		"match": "];"
	},
	{
		"type": "variable",
		"start": 290,
		"end": 299,
		"match": "$grouping"
	},
	{
		"type": "operator",
		"start": 300,
		"end": 301,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 302,
		"end": 303,
		"match": "("
	},
	{
		"type": "number",
		"start": 303,
		"end": 304,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 305,
		"end": 306,
		"match": "+"
	},
	{
		"type": "number",
		"start": 307,
		"end": 308,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 308,
		"end": 309,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 310,
		"end": 311,
		"match": "*"
	},
	{
		"type": "punctuation",
		"start": 312,
		"end": 313,
		"match": "("
	},
	{
		"type": "type",
		"start": 313,
		"end": 316,
		"match": "int"
	},
	{
		"type": "variable",
		"start": 317,
		"end": 319,
		"match": "$h"
	},
	{
		"type": "punctuation",
		"start": 319,
		"end": 321,
		"match": ");"
	}
];
