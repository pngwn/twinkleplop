var kind = shape switch
{
    Circle { Radius: > 10 } c => $"big {c.Radius}",
    Circle => "circle",
    Rectangle(var w, var h) when w == h => "square",
    Rectangle r => "rect",
    null => "none",
    [1, 2, .. var rest] => "list",
    > 0 and < 10 or 100 => "small",
    not null => "other",
    _ => throw new ArgumentException(nameof(shape)),
};
if (o is string { Length: > 0 } s && s is not "x") { }
if (o is int or long) { }
switch (code)
{
    case 1 or 2:
    case int n when n > 3:
        break;
    default:
        goto case 1;
}
var (x, y) = point;
var t = (Name: "a", Age: 3);
