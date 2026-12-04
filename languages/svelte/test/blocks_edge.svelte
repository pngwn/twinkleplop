<!-- block heads share the same brace-tracking as `{expression}`: strings, -->
<!-- `//…\n` / `/*…*/` comments, regex literals and nested `{...}` are -->
<!-- handled, so a `}` in a regex does not close the head. -->

<!-- 1. regex literal containing `}` inside an `#if` head. -->
{#if /}/.test(s)}
	<p>matched</p>
{/if}

<!-- 2. the same inside an `#each` iterable. -->
{#each items.filter((x) => /}/.test(x)) as item}
	<li>{item}</li>
{/each}

<!-- 3. the same inside an `@const` body. -->
{@const marker = /}/}
