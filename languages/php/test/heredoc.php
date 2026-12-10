<?php
$sql = <<<SQL
    SELECT id, name
    FROM plants
    WHERE owner = {$owner->id}
    SQL;

$html = <<<"HTML"
<div class="$class">
  SELECT;
  HTMLX
</div>
HTML . "\n";

$raw = <<<'TEXT'
No $interpolation {$here} \n
TEXT;

$args = foo(<<<A
  first
  A, <<<B
  second
  B);

$after = "code after heredocs";
