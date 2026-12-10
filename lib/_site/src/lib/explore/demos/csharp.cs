#nullable enable
using System.Text.Json;
using static System.Math;

namespace Garden.Beds;

/// <summary>A raised bed with a few rows of plants.</summary>
/// <param name="Rows">How many rows fit in the bed.</param>
[Serializable]
public sealed record Bed(string Name, int Rows) : IComparable<Bed>
{
    private readonly List<Plant> _plants = [];
    public required string Owner { get; init; }
    public double Area => Rows * 1.5e2 + 0x1F - 0b1010 + 1_000m;

    public int CompareTo(Bed? other) => other is null ? 1 : Rows.CompareTo(other.Rows);

    public async Task<int> WaterAsync(CancellationToken token = default)
    {
        var dry = from p in _plants
                  where p.Moisture < 0.25f
                  orderby p.Name descending
                  select p;
        await foreach (var plant in Fetch(dry, token))
        {
            plant.Moisture ??= 0.5f;
            Console.WriteLine($"Watered {plant.Name,-12} at {DateTime.Now:HH:mm}");
        }
        return _plants.Count(p => p.Moisture is > 0.3f and < 0.9f);
    }

    public string Describe() => this switch
    {
        { Rows: 0 } => "empty",
        { Rows: < 4, Name: not null } b => $@"small bed ""{b.Name}""",
        _ => """
            a "large" bed
            """,
    };

    static char Mark(bool ok) => ok ? '\u2713' : '\'';
}

#region helpers
file static class Extensions
{
    public static T Pick<T>(this IList<T> items, int i) where T : notnull => items[i % items.Count]!;
    public static string Json(this Bed bed) => $$"""{"name": "{{bed.Name}}"}""";
}
#endregion
