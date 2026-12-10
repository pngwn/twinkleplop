<?php
$numbers = [0, 42, 1_000_000, 0x1F, 0XFF_EC, 0b1010, 0B1111_0000, 0o17, 0O777, 0755];
$floats = [1.5, .5, 1., 1e10, 1.5E-3, 2e+8, 1_000.000_1, 6.674_083e-11];
$not = [1e, 1_, 0x, 0b2, $a.5];
$casts = [(int) $a, (float)$b, ( string ) $c, (bool) $d, (array) $e, (object) $f, (INT) $g];
$grouping = (1 + 2) * (int $h);
