<?php
declare(strict_types=1);

enum Suit: string
{
    case Hearts = 'H';
    case Spades = 'S';

    public function color(): string
    {
        return match ($this) {
            Suit::Hearts => 'Red',
            Suit::Spades => 'Black',
        };
    }
}

final readonly class Point
{
    public function __construct(
        public int $x = 0,
        public ?int $y = null,
        private array|Countable $tags = [],
        protected (A&B)|null $both = null,
    ) {}
}

interface Shape extends Countable, Stringable {}
trait Named { abstract public function name(): string; }

$double = fn(int $n): int => $n * 2;
$length = strlen(...);
$point = new Point(y: 2, x: 1);
$email = $user?->profile?->email ?? 'none';
$class = $point::class;
$items = [...$first, ...$second];
$value = $flag ? CONSTANT_A : self::OTHER;
static fn() => yield from generate();
echo PHP_VERSION, __LINE__, __CLASS__, TRUE, null, False;
