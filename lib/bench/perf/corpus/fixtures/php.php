<?php
declare(strict_types=1);

namespace Shelf\Library;

use DateTimeImmutable;
use Shelf\Contracts\{Lendable, Searchable};

/**
 * A book that can be lent out and searched for.
 */
#[Entity(table: 'books')]
final class Book implements Lendable, Searchable
{
    public const MAX_DAYS = 21;

    private ?DateTimeImmutable $due = null;

    public function __construct(
        public readonly string $title,
        public readonly string $author,
        private int|float $price = 0x1F,
        protected array $tags = [],
    ) {}

    public function lend(DateTimeImmutable $now, int $days = self::MAX_DAYS): static
    {
        if ($days < 1 || $days > self::MAX_DAYS) {
            throw new \InvalidArgumentException("Bad length: {$days} days");
        }
        $this->due = $now->modify("+$days days");
        return $this;
    }

    public function overdue(DateTimeImmutable $now): bool
    {
        return $this->due?->getTimestamp() < $now->getTimestamp();
    }

    public function matches(string $query): bool
    {
        $haystack = strtolower($this->title . ' ' . $this->author);
        // look in the tags as well
        foreach ($this->tags as $tag) {
            $haystack .= " $tag";
        }
        return str_contains($haystack, strtolower($query));
    }

    public function label(): string
    {
        return match (true) {
            $this->price >= 1_000 => 'rare',
            $this->price > 0b1010 => 'priced',
            default => 'cheap', # a fallback
        };
    }
}

enum Shelf: string
{
    case Fiction = 'fic';
    case History = 'his';

    public static function pick(Book $book): self
    {
        return in_array('past', (array) $book->tags ?? [], true) ? self::History : self::Fiction;
    }
}

$books = array_filter(
    [new Book('Tide', 'R. Lee', 12.5), new Book(title: 'Ash', author: 'M. Ito')],
    fn(Book $b): bool => $b->matches($_GET['q'] ?? ''),
);
?>
<!-- the list -->
<section class="shelf">
  <?php foreach ($books as $i => $book): ?>
    <article data-index="<?= $i ?>">
      <h2><?= htmlspecialchars($book->title) ?></h2>
      <p class="<?= $book->label() ?>">by <?= $book->author ?></p>
    </article>
  <?php endforeach; ?>
</section>
<style>
  .shelf { display: grid; gap: 1rem; }
</style>
<script>
  const total = <?= count($books) ?>;
  document.title = `${total} books`;
</script>
