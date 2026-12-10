using System;
using System.Collections.Generic;
using static System.Math;
using Point = (int X, int Y);
global using Lines = System.Collections.Generic.List<string>;

namespace Garden.Tools;

public sealed class Planter<TSeed> : IDisposable where TSeed : notnull
{
    private readonly List<TSeed> _seeds = new();
    private int _count;

    public event EventHandler? Sprouted;

    public Planter(int capacity) => _seeds = new List<TSeed>(capacity);

    public int Count
    {
        get => _count;
        private set { _count = value < 0 ? 0 : value; }
    }

    public string Name { get; init; } = "plot";

    public void Sow(TSeed seed, int depth = 2)
    {
        _seeds.Add(seed);
        Count++;
        Sprouted?.Invoke(this, EventArgs.Empty);
    }

    public static Planter<T> Create<T>() where T : notnull => new Planter<T>(4);

    public void Dispose() { _seeds.Clear(); }
}

internal interface IWaterable { void Water(double liters); }

public enum Season : byte { Spring = 1, Summer, Autumn, Winter }

public readonly record struct Plot(int Row, int Column);

public record Bed(string Label, Plot At) : IComparable<Bed>
{
    public int CompareTo(Bed? other) => string.Compare(Label, other?.Label, StringComparison.Ordinal);
}

file static class Helpers
{
    public static unsafe int Measure(int* p, delegate*<int, void> f) => *p;
}
