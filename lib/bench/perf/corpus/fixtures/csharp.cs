// A small inventory service for a seed library.
#nullable enable
#pragma warning disable CS1591
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Diagnostics.CodeAnalysis;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Packets = System.Collections.Generic.Dictionary<string, Seeds.Packet>;

[assembly: CLSCompliant(false)]

namespace Seeds;

/// <summary>
/// How a packet of seeds should be stored.
/// </summary>
[Flags]
public enum Storage : byte
{
    None = 0,
    Cool = 1 << 0,
    Dry = 1 << 1,
    Dark = 1 << 2,
    Sealed = Cool | Dry | Dark,
}

/// <summary>One packet on the shelf.</summary>
/// <param name="Code">Shelf code, such as <c>TOM-0042</c>.</param>
/// <param name="Grams">Weight of the seeds in grams.</param>
public sealed record Packet(string Code, decimal Grams, Storage Storage = Storage.None)
{
    public DateOnly Harvested { get; init; } = DateOnly.FromDateTime(DateTime.UtcNow);
    public int? Germination { get; set; }
    public bool IsFresh => (DateTime.UtcNow.Year - Harvested.Year) is >= 0 and <= 2;

    public override string ToString() => $"{Code} ({Grams:0.00} g, {Storage})";
}

public interface IShelf<TKey, TItem>
    where TKey : notnull
    where TItem : class
{
    bool TryTake(TKey key, [NotNullWhen(true)] out TItem? item);
    ValueTask PutAsync(TKey key, TItem item, CancellationToken token = default);
    IAsyncEnumerable<TItem> ScanAsync(Func<TItem, bool> keep);
}

public abstract class ShelfBase<TKey, TItem> : IShelf<TKey, TItem>
    where TKey : notnull
    where TItem : class
{
    protected readonly ConcurrentDictionary<TKey, TItem> Items = new();
    private int _version;

    public int Version => Volatile.Read(ref _version);

    public bool TryTake(TKey key, [NotNullWhen(true)] out TItem? item)
    {
        if (Items.TryRemove(key, out item))
        {
            Interlocked.Increment(ref _version);
            return true;
        }
        item = null;
        return false;
    }

    public virtual ValueTask PutAsync(TKey key, TItem item, CancellationToken token = default)
    {
        token.ThrowIfCancellationRequested();
        Items[key] = item ?? throw new ArgumentNullException(nameof(item));
        Interlocked.Increment(ref _version);
        return ValueTask.CompletedTask;
    }

    public async IAsyncEnumerable<TItem> ScanAsync(Func<TItem, bool> keep)
    {
        foreach (var (_, item) in Items)
        {
            if (!keep(item)) continue;
            await Task.Yield();
            yield return item;
        }
    }
}

public sealed class SeedShelf : ShelfBase<string, Packet>
{
    private const double Threshold = 0.75d;
    private static readonly char[] Separators = ['-', '_', '\t'];
    private readonly Packets _archive = new(StringComparer.OrdinalIgnoreCase);

    public required string Room { get; init; }
    public int Count => Items.Count;

    public Packet? this[string code]
    {
        get => Items.TryGetValue(code, out var packet) ? packet : null;
        set
        {
            if (value is null) Items.TryRemove(code, out _);
            else Items[code] = value;
        }
    }

    public override async ValueTask PutAsync(string key, Packet item, CancellationToken token = default)
    {
        if (_archive.ContainsKey(key))
        {
            _archive.Remove(key);
        }
        await base.PutAsync(key.ToUpperInvariant(), item, token).ConfigureAwait(false);
    }

    public IEnumerable<IGrouping<string, Packet>> ByCrop() =>
        from packet in Items.Values
        let crop = packet.Code.Split(Separators)[0]
        where packet.Grams > 0.5m && packet.IsFresh
        orderby crop ascending, packet.Grams descending
        group packet by crop into g
        select g;

    public static string Label(Packet packet) => packet switch
    {
        { Storage: Storage.Sealed } => "keep sealed",
        { Germination: null } => "untested",
        { Germination: < 50 } p => $"weak ({p.Germination}%)",
        { Grams: > 100m, Storage: var s } when s.HasFlag(Storage.Dark) => "bulk, dark",
        _ => "ok",
    };

    public string Report()
    {
        var builder = new StringBuilder(capacity: 1_024);
        builder.AppendLine($$"""
            {
              "room": "{{Room}}",
              "count": {{Count}},
              "threshold": {{Threshold:F2}}
            }
            """);
        foreach (var group in ByCrop())
        {
            var total = group.Sum(p => p.Grams);
            builder.Append(group.Key).Append(':').Append(' ').AppendLine(total.ToString("0.0"));
        }
        builder.AppendLine(@"C:\seeds\archive\" + Room);
        builder.AppendLine($@"saved to ""{Room}"" at {DateTime.Now:yyyy-MM-dd}");
        return builder.ToString();
    }
}

public static class PacketMath
{
    public const int Mask = 0x7FFF_FFFF;
    public const long Big = 0b_1010_0101L;
    public const ulong Max = 18_446_744_073_709_551_615UL;
    public const float Ratio = 2.5e-3f;

    public static int Hash(ReadOnlySpan<char> code)
    {
        unchecked
        {
            var hash = (int)2166136261u;
            foreach (var c in code)
            {
                hash = (hash ^ c) * 16777619;
            }
            return hash & Mask;
        }
    }

    public static T Clamp<T>(T value, T low, T high) where T : IComparable<T> =>
        value.CompareTo(low) < 0 ? low : value.CompareTo(high) > 0 ? high : value;

    public static bool Fits(int rows, int width) => rows < width && width > 0 || rows == 0;

    public static unsafe int Sum(int* values, int length)
    {
        var total = 0;
        for (var i = 0; i < length; i++) total += values[i];
        return total;
    }
}

internal static class Program
{
    private static async Task<int> Main(string[] args)
    {
        using var cancel = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        var shelf = new SeedShelf { Room = args.Length > 0 ? args[0] : "north" };
        Packet[] packets =
        [
            new("TOM-0042", 12.5m, Storage.Cool | Storage.Dry),
            new("BEAN-0007", 140m) { Germination = 91 },
            new("PEA-0013", 0.25m, Storage.Sealed) { Germination = 40 },
        ];

        foreach (var packet in packets)
        {
            await shelf.PutAsync(packet.Code, packet, cancel.Token);
        }

        Action<string> log = static message => Console.Error.WriteLine(message);
        Func<Packet, bool> heavy = p => p.Grams >= 100m;
        var names = packets.Select((p, i) => (Index: i, p.Code)).ToList();

        await foreach (var packet in shelf.ScanAsync(heavy))
        {
            log($"heavy: {packet} -> {SeedShelf.Label(packet)}");
        }

        if (shelf.TryTake("PEA-0013", out var pea) && pea is { Germination: not null } tested)
        {
            log($"took {tested.Code}");
        }

        var first = shelf["tom-0042"]?.Code ?? "none";
        shelf["BEAN-0007"]!.Germination ??= 0;
        object boxed = names.Count;
        string kind = boxed switch
        {
            int n and > 2 => "many",
            int n => n.ToString(),
            _ => "unknown",
        };

        try
        {
            checked
            {
                var overflow = int.MaxValue;
                overflow++;
            }
        }
        catch (OverflowException ex) when (ex.Message.Length > 0)
        {
            log(ex.Message);
        }
        finally
        {
            Console.WriteLine(shelf.Report());
        }

#if DEBUG
        log($"first={first}, kind={kind}, version={shelf.Version}");
#elif TRACE
        log("trace build");
#endif
        return shelf.Count is 0 ? 1 : 0;
    }
}
