export const test = [
	{
		"type": "punctuation",
		"start": 0,
		"end": 2,
		"match": "<?"
	},
	{
		"type": "tag_name",
		"start": 2,
		"end": 5,
		"match": "xml"
	},
	{
		"type": "attr_name",
		"start": 6,
		"end": 13,
		"match": "version"
	},
	{
		"type": "operator",
		"start": 13,
		"end": 14,
		"match": "="
	},
	{
		"type": "string",
		"start": 14,
		"end": 19,
		"match": "\"1.0\""
	},
	{
		"type": "punctuation",
		"start": 19,
		"end": 21,
		"match": "?>"
	},
	{
		"type": "doctype",
		"start": 22,
		"end": 31,
		"match": "<!DOCTYPE"
	},
	{
		"type": "tag_name",
		"start": 32,
		"end": 41,
		"match": "inventory"
	},
	{
		"type": "keyword",
		"start": 42,
		"end": 48,
		"match": "SYSTEM"
	},
	{
		"type": "string",
		"start": 49,
		"end": 64,
		"match": "\"inventory.dtd\""
	},
	{
		"type": "punctuation",
		"start": 65,
		"end": 66,
		"match": "["
	},
	{
		"type": "comment",
		"start": 69,
		"end": 94,
		"match": "<!-- the internal subset "
	},
	{
		"type": "comment",
		"start": 94,
		"end": 97,
		"match": "-->"
	},
	{
		"type": "punctuation",
		"start": 100,
		"end": 102,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 102,
		"end": 108,
		"match": "ENTITY"
	},
	{
		"type": "operator",
		"start": 109,
		"end": 110,
		"match": "%"
	},
	{
		"type": "entity",
		"start": 111,
		"end": 117,
		"match": "shared"
	},
	{
		"type": "string",
		"start": 118,
		"end": 140,
		"match": "\"label CDATA #IMPLIED\""
	},
	{
		"type": "punctuation",
		"start": 140,
		"end": 141,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 144,
		"end": 146,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 146,
		"end": 152,
		"match": "ENTITY"
	},
	{
		"type": "entity",
		"start": 153,
		"end": 160,
		"match": "company"
	},
	{
		"type": "string",
		"start": 161,
		"end": 176,
		"match": "\"Example Goods\""
	},
	{
		"type": "punctuation",
		"start": 176,
		"end": 177,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 180,
		"end": 182,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 182,
		"end": 188,
		"match": "ENTITY"
	},
	{
		"type": "entity",
		"start": 189,
		"end": 193,
		"match": "logo"
	},
	{
		"type": "keyword",
		"start": 194,
		"end": 200,
		"match": "SYSTEM"
	},
	{
		"type": "string",
		"start": 201,
		"end": 211,
		"match": "\"logo.png\""
	},
	{
		"type": "keyword",
		"start": 212,
		"end": 217,
		"match": "NDATA"
	},
	{
		"type": "variable",
		"start": 218,
		"end": 221,
		"match": "png"
	},
	{
		"type": "punctuation",
		"start": 221,
		"end": 222,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 225,
		"end": 227,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 227,
		"end": 233,
		"match": "ENTITY"
	},
	{
		"type": "entity",
		"start": 234,
		"end": 239,
		"match": "legal"
	},
	{
		"type": "keyword",
		"start": 240,
		"end": 246,
		"match": "PUBLIC"
	},
	{
		"type": "string",
		"start": 247,
		"end": 270,
		"match": "\"-//Example//Legal//EN\""
	},
	{
		"type": "string",
		"start": 271,
		"end": 282,
		"match": "'legal.xml'"
	},
	{
		"type": "punctuation",
		"start": 282,
		"end": 283,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 286,
		"end": 288,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 288,
		"end": 296,
		"match": "NOTATION"
	},
	{
		"type": "variable",
		"start": 297,
		"end": 300,
		"match": "png"
	},
	{
		"type": "keyword",
		"start": 301,
		"end": 307,
		"match": "SYSTEM"
	},
	{
		"type": "string",
		"start": 308,
		"end": 319,
		"match": "\"image/png\""
	},
	{
		"type": "punctuation",
		"start": 319,
		"end": 320,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 323,
		"end": 325,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 325,
		"end": 333,
		"match": "NOTATION"
	},
	{
		"type": "variable",
		"start": 334,
		"end": 337,
		"match": "gif"
	},
	{
		"type": "keyword",
		"start": 338,
		"end": 344,
		"match": "PUBLIC"
	},
	{
		"type": "string",
		"start": 345,
		"end": 366,
		"match": "\"-//Example//GIF//EN\""
	},
	{
		"type": "punctuation",
		"start": 366,
		"end": 367,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 370,
		"end": 372,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 372,
		"end": 379,
		"match": "ELEMENT"
	},
	{
		"type": "tag_name",
		"start": 380,
		"end": 389,
		"match": "inventory"
	},
	{
		"type": "punctuation",
		"start": 390,
		"end": 391,
		"match": "("
	},
	{
		"type": "tag_name",
		"start": 391,
		"end": 395,
		"match": "item"
	},
	{
		"type": "operator",
		"start": 395,
		"end": 396,
		"match": "+"
	},
	{
		"type": "punctuation",
		"start": 396,
		"end": 397,
		"match": ","
	},
	{
		"type": "tag_name",
		"start": 398,
		"end": 402,
		"match": "note"
	},
	{
		"type": "operator",
		"start": 402,
		"end": 403,
		"match": "?"
	},
	{
		"type": "punctuation",
		"start": 403,
		"end": 405,
		"match": ")>"
	},
	{
		"type": "punctuation",
		"start": 408,
		"end": 410,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 410,
		"end": 417,
		"match": "ELEMENT"
	},
	{
		"type": "tag_name",
		"start": 418,
		"end": 422,
		"match": "item"
	},
	{
		"type": "punctuation",
		"start": 423,
		"end": 424,
		"match": "("
	},
	{
		"type": "keyword",
		"start": 424,
		"end": 431,
		"match": "#PCDATA"
	},
	{
		"type": "punctuation",
		"start": 432,
		"end": 433,
		"match": "|"
	},
	{
		"type": "tag_name",
		"start": 434,
		"end": 438,
		"match": "part"
	},
	{
		"type": "punctuation",
		"start": 438,
		"end": 439,
		"match": ")"
	},
	{
		"type": "operator",
		"start": 439,
		"end": 440,
		"match": "*"
	},
	{
		"type": "punctuation",
		"start": 440,
		"end": 441,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 444,
		"end": 446,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 446,
		"end": 453,
		"match": "ELEMENT"
	},
	{
		"type": "tag_name",
		"start": 454,
		"end": 458,
		"match": "part"
	},
	{
		"type": "keyword",
		"start": 459,
		"end": 464,
		"match": "EMPTY"
	},
	{
		"type": "punctuation",
		"start": 464,
		"end": 465,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 468,
		"end": 470,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 470,
		"end": 477,
		"match": "ELEMENT"
	},
	{
		"type": "tag_name",
		"start": 478,
		"end": 482,
		"match": "note"
	},
	{
		"type": "keyword",
		"start": 483,
		"end": 486,
		"match": "ANY"
	},
	{
		"type": "punctuation",
		"start": 486,
		"end": 487,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 490,
		"end": 492,
		"match": "<!"
	},
	{
		"type": "keyword",
		"start": 492,
		"end": 499,
		"match": "ATTLIST"
	},
	{
		"type": "tag_name",
		"start": 500,
		"end": 504,
		"match": "item"
	},
	{
		"type": "attr_name",
		"start": 509,
		"end": 513,
		"match": "code"
	},
	{
		"type": "type",
		"start": 514,
		"end": 516,
		"match": "ID"
	},
	{
		"type": "keyword",
		"start": 517,
		"end": 526,
		"match": "#REQUIRED"
	},
	{
		"type": "attr_name",
		"start": 531,
		"end": 535,
		"match": "refs"
	},
	{
		"type": "type",
		"start": 536,
		"end": 542,
		"match": "IDREFS"
	},
	{
		"type": "keyword",
		"start": 543,
		"end": 551,
		"match": "#IMPLIED"
	},
	{
		"type": "attr_name",
		"start": 556,
		"end": 560,
		"match": "kind"
	},
	{
		"type": "punctuation",
		"start": 561,
		"end": 562,
		"match": "("
	},
	{
		"type": "punctuation",
		"start": 567,
		"end": 568,
		"match": "|"
	},
	{
		"type": "punctuation",
		"start": 574,
		"end": 575,
		"match": "|"
	},
	{
		"type": "punctuation",
		"start": 581,
		"end": 582,
		"match": ")"
	},
	{
		"type": "string",
		"start": 583,
		"end": 589,
		"match": "\"tool\""
	},
	{
		"type": "attr_name",
		"start": 594,
		"end": 598,
		"match": "unit"
	},
	{
		"type": "type",
		"start": 599,
		"end": 607,
		"match": "NOTATION"
	},
	{
		"type": "punctuation",
		"start": 608,
		"end": 609,
		"match": "("
	},
	{
		"type": "punctuation",
		"start": 613,
		"end": 614,
		"match": "|"
	},
	{
		"type": "punctuation",
		"start": 618,
		"end": 619,
		"match": ")"
	},
	{
		"type": "keyword",
		"start": 620,
		"end": 628,
		"match": "#IMPLIED"
	},
	{
		"type": "attr_name",
		"start": 633,
		"end": 638,
		"match": "owner"
	},
	{
		"type": "type",
		"start": 639,
		"end": 644,
		"match": "CDATA"
	},
	{
		"type": "keyword",
		"start": 645,
		"end": 651,
		"match": "#FIXED"
	},
	{
		"type": "string",
		"start": 652,
		"end": 653,
		"match": "\""
	},
	{
		"type": "entity",
		"start": 653,
		"end": 662,
		"match": "&company;"
	},
	{
		"type": "string",
		"start": 662,
		"end": 663,
		"match": "\""
	},
	{
		"type": "entity",
		"start": 668,
		"end": 676,
		"match": "%shared;"
	},
	{
		"type": "punctuation",
		"start": 676,
		"end": 677,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 680,
		"end": 682,
		"match": "<?"
	},
	{
		"type": "tag_name",
		"start": 682,
		"end": 693,
		"match": "subset-hint"
	},
	{
		"type": "attr_name",
		"start": 694,
		"end": 698,
		"match": "keep"
	},
	{
		"type": "punctuation",
		"start": 698,
		"end": 700,
		"match": "?>"
	},
	{
		"type": "entity",
		"start": 703,
		"end": 711,
		"match": "%shared;"
	},
	{
		"type": "punctuation",
		"start": 712,
		"end": 714,
		"match": "]>"
	},
	{
		"type": "punctuation",
		"start": 715,
		"end": 716,
		"match": "<"
	},
	{
		"type": "tag_name",
		"start": 716,
		"end": 725,
		"match": "inventory"
	},
	{
		"type": "punctuation",
		"start": 725,
		"end": 727,
		"match": "><"
	},
	{
		"type": "tag_name",
		"start": 727,
		"end": 731,
		"match": "item"
	},
	{
		"type": "attr_name",
		"start": 732,
		"end": 736,
		"match": "code"
	},
	{
		"type": "operator",
		"start": 736,
		"end": 737,
		"match": "="
	},
	{
		"type": "string",
		"start": 737,
		"end": 741,
		"match": "\"i1\""
	},
	{
		"type": "punctuation",
		"start": 741,
		"end": 742,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 748,
		"end": 750,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 750,
		"end": 754,
		"match": "item"
	},
	{
		"type": "punctuation",
		"start": 754,
		"end": 755,
		"match": ">"
	},
	{
		"type": "punctuation",
		"start": 755,
		"end": 757,
		"match": "</"
	},
	{
		"type": "tag_name",
		"start": 757,
		"end": 766,
		"match": "inventory"
	},
	{
		"type": "punctuation",
		"start": 766,
		"end": 767,
		"match": ">"
	}
];
