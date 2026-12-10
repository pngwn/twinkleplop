export const test = [
	{
		"type": "keyword",
		"start": 0,
		"end": 5,
		"match": "class"
	},
	{
		"type": "class_name",
		"start": 6,
		"end": 13,
		"match": "Numbers"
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
		"end": 23,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 24,
		"end": 25,
		"match": "i"
	},
	{
		"type": "operator",
		"start": 26,
		"end": 27,
		"match": "="
	},
	{
		"type": "number",
		"start": 28,
		"end": 29,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 29,
		"end": 30,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 31,
		"end": 32,
		"match": "j"
	},
	{
		"type": "operator",
		"start": 33,
		"end": 34,
		"match": "="
	},
	{
		"type": "number",
		"start": 35,
		"end": 37,
		"match": "42"
	},
	{
		"type": "punctuation",
		"start": 37,
		"end": 38,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 39,
		"end": 40,
		"match": "k"
	},
	{
		"type": "operator",
		"start": 41,
		"end": 42,
		"match": "="
	},
	{
		"type": "number",
		"start": 43,
		"end": 52,
		"match": "1_000_000"
	},
	{
		"type": "punctuation",
		"start": 52,
		"end": 53,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 54,
		"end": 57,
		"match": "oct"
	},
	{
		"type": "operator",
		"start": 58,
		"end": 59,
		"match": "="
	},
	{
		"type": "number",
		"start": 60,
		"end": 64,
		"match": "0777"
	},
	{
		"type": "punctuation",
		"start": 64,
		"end": 65,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 66,
		"end": 71,
		"match": "under"
	},
	{
		"type": "operator",
		"start": 72,
		"end": 73,
		"match": "="
	},
	{
		"type": "number",
		"start": 74,
		"end": 77,
		"match": "0_7"
	},
	{
		"type": "punctuation",
		"start": 77,
		"end": 78,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 83,
		"end": 87,
		"match": "long"
	},
	{
		"type": "identifier",
		"start": 88,
		"end": 91,
		"match": "big"
	},
	{
		"type": "operator",
		"start": 92,
		"end": 93,
		"match": "="
	},
	{
		"type": "number",
		"start": 94,
		"end": 120,
		"match": "9_223_372_036_854_775_807L"
	},
	{
		"type": "punctuation",
		"start": 120,
		"end": 121,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 122,
		"end": 127,
		"match": "small"
	},
	{
		"type": "operator",
		"start": 128,
		"end": 129,
		"match": "="
	},
	{
		"type": "number",
		"start": 130,
		"end": 132,
		"match": "1l"
	},
	{
		"type": "punctuation",
		"start": 132,
		"end": 133,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 138,
		"end": 141,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 142,
		"end": 145,
		"match": "hex"
	},
	{
		"type": "operator",
		"start": 146,
		"end": 147,
		"match": "="
	},
	{
		"type": "number",
		"start": 148,
		"end": 152,
		"match": "0xFF"
	},
	{
		"type": "punctuation",
		"start": 152,
		"end": 153,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 154,
		"end": 158,
		"match": "hex2"
	},
	{
		"type": "operator",
		"start": 159,
		"end": 160,
		"match": "="
	},
	{
		"type": "number",
		"start": 161,
		"end": 172,
		"match": "0X1234_abcd"
	},
	{
		"type": "punctuation",
		"start": 172,
		"end": 173,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 174,
		"end": 177,
		"match": "bin"
	},
	{
		"type": "operator",
		"start": 178,
		"end": 179,
		"match": "="
	},
	{
		"type": "number",
		"start": 180,
		"end": 186,
		"match": "0b1010"
	},
	{
		"type": "punctuation",
		"start": 186,
		"end": 187,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 188,
		"end": 192,
		"match": "bin2"
	},
	{
		"type": "operator",
		"start": 193,
		"end": 194,
		"match": "="
	},
	{
		"type": "number",
		"start": 195,
		"end": 206,
		"match": "0B1111_0000"
	},
	{
		"type": "punctuation",
		"start": 206,
		"end": 207,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 212,
		"end": 216,
		"match": "long"
	},
	{
		"type": "identifier",
		"start": 217,
		"end": 224,
		"match": "hexLong"
	},
	{
		"type": "operator",
		"start": 225,
		"end": 226,
		"match": "="
	},
	{
		"type": "number",
		"start": 227,
		"end": 239,
		"match": "0xFFFF_FFFFL"
	},
	{
		"type": "punctuation",
		"start": 239,
		"end": 240,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 241,
		"end": 248,
		"match": "binLong"
	},
	{
		"type": "operator",
		"start": 249,
		"end": 250,
		"match": "="
	},
	{
		"type": "number",
		"start": 251,
		"end": 255,
		"match": "0b1L"
	},
	{
		"type": "punctuation",
		"start": 255,
		"end": 256,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 261,
		"end": 267,
		"match": "double"
	},
	{
		"type": "identifier",
		"start": 268,
		"end": 269,
		"match": "d"
	},
	{
		"type": "operator",
		"start": 270,
		"end": 271,
		"match": "="
	},
	{
		"type": "number",
		"start": 272,
		"end": 275,
		"match": "1.5"
	},
	{
		"type": "punctuation",
		"start": 275,
		"end": 276,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 277,
		"end": 278,
		"match": "e"
	},
	{
		"type": "operator",
		"start": 279,
		"end": 280,
		"match": "="
	},
	{
		"type": "number",
		"start": 281,
		"end": 284,
		"match": "1e3"
	},
	{
		"type": "punctuation",
		"start": 284,
		"end": 285,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 286,
		"end": 287,
		"match": "f"
	},
	{
		"type": "operator",
		"start": 288,
		"end": 289,
		"match": "="
	},
	{
		"type": "number",
		"start": 290,
		"end": 296,
		"match": "1.5e-3"
	},
	{
		"type": "punctuation",
		"start": 296,
		"end": 297,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 298,
		"end": 299,
		"match": "g"
	},
	{
		"type": "operator",
		"start": 300,
		"end": 301,
		"match": "="
	},
	{
		"type": "number",
		"start": 302,
		"end": 307,
		"match": "2E+10"
	},
	{
		"type": "punctuation",
		"start": 307,
		"end": 308,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 309,
		"end": 310,
		"match": "h"
	},
	{
		"type": "operator",
		"start": 311,
		"end": 312,
		"match": "="
	},
	{
		"type": "number",
		"start": 313,
		"end": 315,
		"match": ".5"
	},
	{
		"type": "punctuation",
		"start": 315,
		"end": 316,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 317,
		"end": 318,
		"match": "w"
	},
	{
		"type": "operator",
		"start": 319,
		"end": 320,
		"match": "="
	},
	{
		"type": "number",
		"start": 321,
		"end": 323,
		"match": "1."
	},
	{
		"type": "punctuation",
		"start": 323,
		"end": 324,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 325,
		"end": 326,
		"match": "z"
	},
	{
		"type": "operator",
		"start": 327,
		"end": 328,
		"match": "="
	},
	{
		"type": "number",
		"start": 329,
		"end": 332,
		"match": "0.0"
	},
	{
		"type": "punctuation",
		"start": 332,
		"end": 333,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 338,
		"end": 343,
		"match": "float"
	},
	{
		"type": "identifier",
		"start": 344,
		"end": 346,
		"match": "fl"
	},
	{
		"type": "operator",
		"start": 347,
		"end": 348,
		"match": "="
	},
	{
		"type": "number",
		"start": 349,
		"end": 353,
		"match": "1e3f"
	},
	{
		"type": "punctuation",
		"start": 353,
		"end": 354,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 355,
		"end": 358,
		"match": "fl2"
	},
	{
		"type": "operator",
		"start": 359,
		"end": 360,
		"match": "="
	},
	{
		"type": "number",
		"start": 361,
		"end": 366,
		"match": "3.14F"
	},
	{
		"type": "punctuation",
		"start": 366,
		"end": 367,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 368,
		"end": 371,
		"match": "fl3"
	},
	{
		"type": "operator",
		"start": 372,
		"end": 373,
		"match": "="
	},
	{
		"type": "number",
		"start": 374,
		"end": 376,
		"match": "2f"
	},
	{
		"type": "punctuation",
		"start": 376,
		"end": 377,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 378,
		"end": 381,
		"match": "fl4"
	},
	{
		"type": "operator",
		"start": 382,
		"end": 383,
		"match": "="
	},
	{
		"type": "number",
		"start": 384,
		"end": 387,
		"match": ".5f"
	},
	{
		"type": "punctuation",
		"start": 387,
		"end": 388,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 389,
		"end": 392,
		"match": "fl5"
	},
	{
		"type": "operator",
		"start": 393,
		"end": 394,
		"match": "="
	},
	{
		"type": "number",
		"start": 395,
		"end": 398,
		"match": "1.f"
	},
	{
		"type": "punctuation",
		"start": 398,
		"end": 399,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 404,
		"end": 410,
		"match": "double"
	},
	{
		"type": "identifier",
		"start": 411,
		"end": 413,
		"match": "dd"
	},
	{
		"type": "operator",
		"start": 414,
		"end": 415,
		"match": "="
	},
	{
		"type": "number",
		"start": 416,
		"end": 418,
		"match": "1d"
	},
	{
		"type": "punctuation",
		"start": 418,
		"end": 419,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 420,
		"end": 423,
		"match": "dd2"
	},
	{
		"type": "operator",
		"start": 424,
		"end": 425,
		"match": "="
	},
	{
		"type": "number",
		"start": 426,
		"end": 430,
		"match": "2.5D"
	},
	{
		"type": "punctuation",
		"start": 430,
		"end": 431,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 432,
		"end": 435,
		"match": "dd3"
	},
	{
		"type": "operator",
		"start": 436,
		"end": 437,
		"match": "="
	},
	{
		"type": "number",
		"start": 438,
		"end": 443,
		"match": "1e10d"
	},
	{
		"type": "punctuation",
		"start": 443,
		"end": 444,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 449,
		"end": 455,
		"match": "double"
	},
	{
		"type": "identifier",
		"start": 456,
		"end": 464,
		"match": "hexFloat"
	},
	{
		"type": "operator",
		"start": 465,
		"end": 466,
		"match": "="
	},
	{
		"type": "number",
		"start": 467,
		"end": 474,
		"match": "0x1.8p3"
	},
	{
		"type": "punctuation",
		"start": 474,
		"end": 475,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 476,
		"end": 485,
		"match": "hexFloat2"
	},
	{
		"type": "operator",
		"start": 486,
		"end": 487,
		"match": "="
	},
	{
		"type": "number",
		"start": 488,
		"end": 494,
		"match": "0x.8p1"
	},
	{
		"type": "punctuation",
		"start": 494,
		"end": 495,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 496,
		"end": 505,
		"match": "hexFloat3"
	},
	{
		"type": "operator",
		"start": 506,
		"end": 507,
		"match": "="
	},
	{
		"type": "number",
		"start": 508,
		"end": 515,
		"match": "0x1p-2f"
	},
	{
		"type": "punctuation",
		"start": 515,
		"end": 516,
		"match": ","
	},
	{
		"type": "identifier",
		"start": 517,
		"end": 526,
		"match": "hexFloat4"
	},
	{
		"type": "operator",
		"start": 527,
		"end": 528,
		"match": "="
	},
	{
		"type": "number",
		"start": 529,
		"end": 537,
		"match": "0X1P+10d"
	},
	{
		"type": "punctuation",
		"start": 537,
		"end": 538,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 543,
		"end": 546,
		"match": "int"
	},
	{
		"type": "identifier",
		"start": 547,
		"end": 552,
		"match": "range"
	},
	{
		"type": "operator",
		"start": 553,
		"end": 554,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 555,
		"end": 556,
		"match": "i"
	},
	{
		"type": "operator",
		"start": 557,
		"end": 558,
		"match": "<"
	},
	{
		"type": "number",
		"start": 559,
		"end": 561,
		"match": "10"
	},
	{
		"type": "operator",
		"start": 562,
		"end": 563,
		"match": "?"
	},
	{
		"type": "operator",
		"start": 564,
		"end": 565,
		"match": "-"
	},
	{
		"type": "number",
		"start": 565,
		"end": 566,
		"match": "1"
	},
	{
		"type": "operator",
		"start": 567,
		"end": 568,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 569,
		"end": 570,
		"match": "+"
	},
	{
		"type": "number",
		"start": 570,
		"end": 571,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 571,
		"end": 572,
		"match": ";"
	},
	{
		"type": "keyword",
		"start": 577,
		"end": 580,
		"match": "int"
	},
	{
		"type": "punctuation",
		"start": 580,
		"end": 582,
		"match": "[]"
	},
	{
		"type": "identifier",
		"start": 583,
		"end": 586,
		"match": "arr"
	},
	{
		"type": "operator",
		"start": 587,
		"end": 588,
		"match": "="
	},
	{
		"type": "punctuation",
		"start": 589,
		"end": 590,
		"match": "{"
	},
	{
		"type": "number",
		"start": 590,
		"end": 591,
		"match": "1"
	},
	{
		"type": "punctuation",
		"start": 591,
		"end": 592,
		"match": ","
	},
	{
		"type": "number",
		"start": 593,
		"end": 594,
		"match": "2"
	},
	{
		"type": "punctuation",
		"start": 594,
		"end": 595,
		"match": ","
	},
	{
		"type": "number",
		"start": 596,
		"end": 597,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 597,
		"end": 599,
		"match": "},"
	},
	{
		"type": "identifier",
		"start": 600,
		"end": 605,
		"match": "sized"
	},
	{
		"type": "operator",
		"start": 606,
		"end": 607,
		"match": "="
	},
	{
		"type": "keyword",
		"start": 608,
		"end": 611,
		"match": "new"
	},
	{
		"type": "keyword",
		"start": 612,
		"end": 615,
		"match": "int"
	},
	{
		"type": "punctuation",
		"start": 615,
		"end": 616,
		"match": "["
	},
	{
		"type": "number",
		"start": 616,
		"end": 618,
		"match": "10"
	},
	{
		"type": "punctuation",
		"start": 618,
		"end": 620,
		"match": "];"
	},
	{
		"type": "class_name",
		"start": 625,
		"end": 631,
		"match": "Object"
	},
	{
		"type": "identifier",
		"start": 632,
		"end": 633,
		"match": "x"
	},
	{
		"type": "operator",
		"start": 634,
		"end": 635,
		"match": "="
	},
	{
		"type": "identifier",
		"start": 636,
		"end": 639,
		"match": "arr"
	},
	{
		"type": "punctuation",
		"start": 639,
		"end": 640,
		"match": "["
	},
	{
		"type": "number",
		"start": 640,
		"end": 641,
		"match": "0"
	},
	{
		"type": "punctuation",
		"start": 641,
		"end": 642,
		"match": "]"
	},
	{
		"type": "operator",
		"start": 643,
		"end": 644,
		"match": "*"
	},
	{
		"type": "number",
		"start": 645,
		"end": 646,
		"match": "2"
	},
	{
		"type": "operator",
		"start": 647,
		"end": 648,
		"match": "%"
	},
	{
		"type": "number",
		"start": 649,
		"end": 650,
		"match": "3"
	},
	{
		"type": "punctuation",
		"start": 650,
		"end": 651,
		"match": ";"
	},
	{
		"type": "punctuation",
		"start": 652,
		"end": 653,
		"match": "}"
	}
];
