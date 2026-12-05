---
"@twinkleplop/core": patch
---

`OverlayResult` has an optional `removed_ranges`, pairs inside `skip_ranges` whose hidden bytes render with no width. `overlays()`, `visible_text()` and ranged renders keep them, and a `hide` item over one still renders at full width.
