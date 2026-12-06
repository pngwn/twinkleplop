<!-- block heads are read as `{expression}` is: strings, template literals, -->
<!-- regex literals and comments are skipped, so a `}` in a regex does not -->
<!-- close the head. this holds only for a head with no nested `{`, no `${` -->
<!-- hole and no `/` after a `}`, a `)`, a `>` after a value, or `of`. -->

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
