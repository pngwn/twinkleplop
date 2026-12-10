<?php
// a line comment
# a hash comment
/* a block
   comment */
/**
 * A doc comment.
 * @param int $count
 */
#[Attribute(Attribute::TARGET_CLASS | Attribute::TARGET_METHOD)]
#[Route('/plants/{id}', methods: ['GET', 'POST']), Cache(maxAge: 60)]
final class PlantController {}
$x = 1; // ends here ?> <p>back to html</p>
<?php
$y = 2; # also ends ?><b>bold</b>
