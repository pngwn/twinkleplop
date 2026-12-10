<?php
$plain = 'it\'s a \\ path\n';
$double = "tab\there \x41\101\u{1F331} \$not \"quoted\" \q";
$simple = "hi $name, item $list[0] and $list[-1] and $map[key] and $map[$i]";
$props = "owner: $user->name, maybe $user?->email, not $user->";
$complex = "total {$order->total()} for {$items['first']} and {$a["b"]}";
$dollar = "${name} and ${ expr } and $ alone and {not code}";
$shell = `ls -la $dir`;
$binary = b'raw bytes' . B"more $bytes";
$multi = "line one
line two $x";
