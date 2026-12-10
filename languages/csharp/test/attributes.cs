[assembly: InternalsVisibleTo("Garden.Tests")]
[module: SkipLocalsInit]

[Serializable]
[Obsolete("Use Planter", error: false), DebuggerDisplay("{Name}")]
public class Old
{
    [JsonPropertyName("n")] public string Name { get; set; }

    [return: NotNull]
    public string Get([FromBody] Request req, [Range(1, 10)] int count) => "";

    [field: NonSerialized]
    public event EventHandler Changed;

    [Theory]
    [InlineData(1, "a")]
    [Generic<int>]
    [System.Diagnostics.Conditional("DEBUG")]
    public void Check([CallerMemberName] string caller = "") { }
}

var items = list[0];
int[] squares = [1, 4, 9];
var matrix = new int[2, 3];
var lambda = [Pure] (int x) => x;
