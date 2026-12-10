#define TRACE_ON
#undef LEGACY
#nullable enable
#region Helpers and things
#if DEBUG && !(RELEASE || TRACE_ON) // comment
static void Log(string s) => Console.WriteLine(s);
#elif NET8_0_OR_GREATER
static void Log(string s) { }
#else
#error Unsupported target
#endif
#pragma warning disable CS0168, CA1822 // unused
#pragma warning restore CS0168
#warning Check this later
#line 200 "Generated.cs"
#line default
#line hidden
#nullable restore annotations
#endregion
int after = 1;
