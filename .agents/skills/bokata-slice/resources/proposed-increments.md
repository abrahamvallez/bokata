# Proposed increments

The roadmap of a slice: the bites that no increment has taken yet, grouped into the increments the
coordinator suggests building. It lives in the slice index, under `## Backlog`, as
`### Proposed increments`. **`bokata-slice` writes it** (Inc 1, the Walking Skeleton, is its first row)
and **`bokata-inc` redoes it** every time an increment is specified.

It is a **proposal, never a decision**. The owner edits it freely by hand — moves a bite to another
row, adds or drops a row, reorders the rows — and `bokata-slice <nn> --check` validates the result.
Nothing is specified until the owner runs `bokata-inc`.

```markdown
| Inc | Bites | What the user gains | Why this order |
|---|---|---|---|
| Inc 1 — Walking skeleton | F1-w1 · F2-w1 | <one line, in user language> | the thinnest path that runs end to end |
| Inc 2 — <name> | F1-a · F2-b | <one line, in user language> | <value or dependency: "unlocks F1-c", "needs Inc 1 only"> |
| Inc 3 — <name> | F1-c | <…> | <…> |
| Later | ~F1-d · ~F1-e · deferred F1-d1 | <nice-to-have and deferred, no order promised> | — |
```

## How to write it

You compose it from what the trio already said (the PM's value order and "bites to build next", the
Engineer's dependencies). You add no new opinion on value.

- **One row per Inc**: `Inc <n> — <name>`, its bites (1–3, across User Tasks if they belong
  together), what the user gains (user language, one line), and **why this order** (the value it
  unlocks or the dependency it satisfies).
- **Order of the rows**: `depends on` first, then value, must-have before `~nice-to-have`. A row
  never takes a bite before the bite it depends on. **The first row is the next increment**: it
  is what `bokata-inc` with no argument takes, whatever its number.
- **Every must-have bite, and every skeleton bite, appears in exactly one row.** The
  `~nice-to-have` and `deferred` bites go in a final `Later` row, with no order promised; they can
  still be taken by naming them: `bokata-inc F1-d F1-e`.
- **Each row is a candidate for INVEST**: small, independent of the rows after it, valuable, testable.
- **The numbers are labels.** The number of a specified Inc never changes. A row keeps its number
  while it is in the table; a row written fresh takes the highest number in use (specified or
  proposed) plus one. Gaps are fine. The same number never appears twice in the table nor in
  `## Increments`.
- **Drop the rows of specified Incs**: they live in `## Increments`. A bite that an Inc took is in
  no row.
- If the owner states an order, use it and keep the reason.
