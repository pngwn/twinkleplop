export const test = [
	{
		"type": "variable",
		"start": 0,
		"end": 7,
		"match": "objects"
	},
	{
		"type": "operator",
		"start": 8,
		"end": 10,
		"match": ":="
	},
	{
		"type": "comment",
		"start": 24,
		"end": 77,
		"match": "# static pattern rule with an order-only prerequisite"
	},
	{
		"type": "variable",
		"start": 78,
		"end": 88,
		"match": "$(objects)"
	},
	{
		"type": "operator",
		"start": 88,
		"end": 89,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 90,
		"end": 91,
		"match": "%"
	},
	{
		"type": "operator",
		"start": 93,
		"end": 94,
		"match": ":"
	},
	{
		"type": "constant",
		"start": 95,
		"end": 96,
		"match": "%"
	},
	{
		"type": "operator",
		"start": 99,
		"end": 100,
		"match": "|"
	},
	{
		"type": "variable",
		"start": 111,
		"end": 113,
		"match": "$<"
	},
	{
		"type": "variable",
		"start": 120,
		"end": 122,
		"match": "$@"
	},
	{
		"type": "function",
		"start": 124,
		"end": 129,
		"match": "build"
	},
	{
		"type": "operator",
		"start": 129,
		"end": 130,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 141,
		"end": 143,
		"match": "$@"
	},
	{
		"type": "comment",
		"start": 145,
		"end": 180,
		"match": "# double-colon rules run separately"
	},
	{
		"type": "function",
		"start": 181,
		"end": 186,
		"match": "notes"
	},
	{
		"type": "operator",
		"start": 186,
		"end": 188,
		"match": "::"
	},
	{
		"type": "variable",
		"start": 204,
		"end": 206,
		"match": "$<"
	},
	{
		"type": "variable",
		"start": 210,
		"end": 212,
		"match": "$@"
	},
	{
		"type": "function",
		"start": 213,
		"end": 218,
		"match": "notes"
	},
	{
		"type": "operator",
		"start": 218,
		"end": 220,
		"match": "::"
	},
	{
		"type": "variable",
		"start": 237,
		"end": 239,
		"match": "$<"
	},
	{
		"type": "variable",
		"start": 243,
		"end": 245,
		"match": "$@"
	},
	{
		"type": "comment",
		"start": 247,
		"end": 283,
		"match": "# grouped targets made by one recipe"
	},
	{
		"type": "function",
		"start": 284,
		"end": 292,
		"match": "parser.c"
	},
	{
		"type": "function",
		"start": 293,
		"end": 301,
		"match": "parser.h"
	},
	{
		"type": "operator",
		"start": 302,
		"end": 304,
		"match": "&:"
	},
	{
		"type": "variable",
		"start": 352,
		"end": 354,
		"match": "$<"
	},
	{
		"type": "comment",
		"start": 356,
		"end": 383,
		"match": "# a recipe on the rule line"
	},
	{
		"type": "function",
		"start": 384,
		"end": 389,
		"match": "quick"
	},
	{
		"type": "operator",
		"start": 389,
		"end": 390,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 391,
		"end": 392,
		"match": ";"
	},
	{
		"type": "function",
		"start": 404,
		"end": 409,
		"match": "check"
	},
	{
		"type": "operator",
		"start": 409,
		"end": 410,
		"match": ":"
	},
	{
		"type": "operator",
		"start": 421,
		"end": 422,
		"match": ";"
	},
	{
		"type": "comment",
		"start": 465,
		"end": 513,
		"match": "# target-specific and pattern-specific variables"
	},
	{
		"type": "function",
		"start": 514,
		"end": 519,
		"match": "debug"
	},
	{
		"type": "operator",
		"start": 519,
		"end": 520,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 521,
		"end": 527,
		"match": "CFLAGS"
	},
	{
		"type": "operator",
		"start": 528,
		"end": 530,
		"match": "+="
	},
	{
		"type": "function",
		"start": 538,
		"end": 545,
		"match": "release"
	},
	{
		"type": "operator",
		"start": 545,
		"end": 546,
		"match": ":"
	},
	{
		"type": "keyword",
		"start": 547,
		"end": 555,
		"match": "override"
	},
	{
		"type": "variable",
		"start": 556,
		"end": 562,
		"match": "CFLAGS"
	},
	{
		"type": "operator",
		"start": 563,
		"end": 565,
		"match": ":="
	},
	{
		"type": "constant",
		"start": 570,
		"end": 571,
		"match": "%"
	},
	{
		"type": "function",
		"start": 571,
		"end": 574,
		"match": ".so"
	},
	{
		"type": "operator",
		"start": 574,
		"end": 575,
		"match": ":"
	},
	{
		"type": "keyword",
		"start": 576,
		"end": 583,
		"match": "private"
	},
	{
		"type": "variable",
		"start": 584,
		"end": 591,
		"match": "LDFLAGS"
	},
	{
		"type": "operator",
		"start": 592,
		"end": 593,
		"match": "="
	},
	{
		"type": "function",
		"start": 602,
		"end": 611,
		"match": "export-me"
	},
	{
		"type": "operator",
		"start": 611,
		"end": 612,
		"match": ":"
	},
	{
		"type": "keyword",
		"start": 613,
		"end": 619,
		"match": "export"
	},
	{
		"type": "variable",
		"start": 620,
		"end": 624,
		"match": "PATH"
	},
	{
		"type": "operator",
		"start": 625,
		"end": 627,
		"match": ":="
	},
	{
		"type": "variable",
		"start": 628,
		"end": 637,
		"match": "$(CURDIR)"
	},
	{
		"type": "variable",
		"start": 642,
		"end": 649,
		"match": "$(PATH)"
	},
	{
		"type": "builtin",
		"start": 651,
		"end": 660,
		"match": ".SUFFIXES"
	},
	{
		"type": "operator",
		"start": 660,
		"end": 661,
		"match": ":"
	},
	{
		"type": "builtin",
		"start": 662,
		"end": 678,
		"match": ".DELETE_ON_ERROR"
	},
	{
		"type": "operator",
		"start": 678,
		"end": 679,
		"match": ":"
	},
	{
		"type": "builtin",
		"start": 680,
		"end": 690,
		"match": ".SECONDARY"
	},
	{
		"type": "operator",
		"start": 690,
		"end": 691,
		"match": ":"
	},
	{
		"type": "builtin",
		"start": 698,
		"end": 710,
		"match": ".NOTPARALLEL"
	},
	{
		"type": "operator",
		"start": 710,
		"end": 711,
		"match": ":"
	},
	{
		"type": "function",
		"start": 717,
		"end": 722,
		"match": "world"
	},
	{
		"type": "operator",
		"start": 722,
		"end": 723,
		"match": ":"
	},
	{
		"type": "builtin",
		"start": 728,
		"end": 733,
		"match": ".WAIT"
	},
	{
		"type": "comment",
		"start": 745,
		"end": 774,
		"match": "# escaped characters in names"
	},
	{
		"type": "function",
		"start": 775,
		"end": 779,
		"match": "file"
	},
	{
		"type": "function",
		"start": 779,
		"end": 785,
		"match": "\\:with"
	},
	{
		"type": "function",
		"start": 785,
		"end": 793,
		"match": "\\:colons"
	},
	{
		"type": "operator",
		"start": 793,
		"end": 794,
		"match": ":"
	},
	{
		"type": "variable",
		"start": 812,
		"end": 814,
		"match": "$@"
	}
];
