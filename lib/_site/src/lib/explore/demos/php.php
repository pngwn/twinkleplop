<?php
declare(strict_types=1);

namespace App\Garden;

use App\Models\{Plant, Pot};

#[Route('/plants/{id}', methods: ['GET'])]
final readonly class PlantCard
{
    public function __construct(
        private Plant $plant,
        private ?Pot $pot = null,
    ) {}

    public function label(): string
    {
        $water = match (true) {
            $this->plant->thirsty() => 'today',
            default => 'next week',
        };

        return "{$this->plant->name} needs water $water";
    }

    public function notes(): string
    {
        return <<<TEXT
            Light: {$this->plant->light}
            Pot: {$this->pot?->size}
            TEXT;
    }
}

$cards = array_map(fn(Plant $p) => new PlantCard($p), Plant::all());
?>
<ul class="cards">
  <?php foreach ($cards as $card): ?>
    <li title="<?= htmlspecialchars($card->label()) ?>"><?= $card->notes() ?></li>
  <?php endforeach; ?>
</ul>
<script>
  const count = <?= count($cards) ?>;
</script>
