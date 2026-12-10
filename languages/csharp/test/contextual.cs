// contextual keywords where they act as keywords
var total = 0;
var (left, right) = (1, 2);
dynamic bag = new System.Dynamic.ExpandoObject();
nint native = 4;
public async Task<int> LoadAsync() => await Task.FromResult(1);
Func<int, Task> handler = async x => await Task.Delay(x);
public partial class Sheet { }
public required string Title { get; init; }
scoped ref int slot = ref values[0];
file sealed class Hidden { }
public record Note(string Text);
public record struct Pair(int A, int B);
var copy = note with { Text = "b" };
var label = nameof(Sheet);
IEnumerable<int> Count() { yield return 1; yield break; }
global::System.Console.WriteLine();
catch (IOException e) when (e.HResult == 5) { }
if (shape is not null and not Circle or Square) { }
from c in cells where c.Ok orderby c.Row descending, c.Col ascending select c.Value;
var pairs = from a in left join b in right on a.Id equals b.Id into g let n = g.Count() group a by n into h select h;

// the same words where they are names
int var = 1;
var async = 2;
var await = 3;
var value = 4;
var record = Find();
Record record = Find();
foreach (var file in files) file.Delete();
var get = map.get;
var set = new HashSet<int>();
set.Add(1);
int with = 5, when = 6, from = 7, where = 8, select = 9, orderby = 10;
bool not = false, and = true, or = false;
var partial = required + scoped;
var dynamic = nameof + yield;
x.async.await.value.get.set.record;
return record;
if (record is Note n) { }
