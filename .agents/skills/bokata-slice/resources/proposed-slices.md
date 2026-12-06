# Proposed slices

The roadmap of an appetite: the bites that no slice has taken yet, grouped into the slices the
coordinator suggests building. It lives in the appetite index, under `## Backlog`, as
`### Proposed slices`. **`bokata-slice` writes it** (Slice 1, the Walking Skeleton, is its first row)
and **`bokata-spec` redoes it** every time a slice is specified.

It is a **proposal, never a decision**. The owner edits it freely by hand — moves a bite to another
row, adds or drops a row, reorders the rows — and `bokata-slice <nn> --check` validates the result.
Nothing is specified until the owner runs `bokata-spec`.

```markdown
| Slice | Bites | What the user gains | Why this order |
|---|---|---|---|
| Slice 1 — Walking skeleton | F1-w1 · F2-w1 | <one line, in user language> | the thinnest path that runs end to end · real: <seams that are real> · faked: <seams that are crutches> |
| Slice 2 — <name> | F1-a · F2-b | <one line, in user language> | <value or dependency: "unlocks F1-c", "needs Slice 1 only"> · leaves open: <uncertainty> |
| Slice 3 — <name> | F1-c | <…> | <…> |
| Later | ~F1-d · ~F1-e · deferred F1-d1 | <nice-to-have and deferred, no order promised> | — |
```

## How to write it

You compose it from what the trio already said (the PM's value order and "bites to build next", the
Engineer's dependencies). You add no new opinion on value.

- **One row per Slice**: `Slice <n> — <name>`, its bites (1–3, across User Tasks if they belong
  together), what the user gains (user language, one line), and **why this order** (the value it
  unlocks or the dependency it satisfies).
- **Order of the rows**: `depends on` first, then value, must-have before `~nice-to-have`. A row
  never takes a bite before the bite it depends on. **The first row is the next slice**: it
  is what `bokata-spec` with no argument takes, whatever its number.
- **Every must-have bite, and every skeleton bite, appears in exactly one row.** The
  `~nice-to-have` and `deferred` bites go in a final `Later` row, with no order promised; they can
  still be taken by naming them: `bokata-spec F1-d F1-e`.
- **Declare the seams and the uncertainty in "Why this order".** Slice 1's reason says which seams are
  real and which are faked (that is what its crutches are). A row says what it **leaves open** when
  that matters: "leaves open: can the clip decoder keep up on a phone?" — an uncertainty or rabbit
  hole the row does not touch. No new column, and not every row needs it.
- **Uncertainty is a conditioning factor, not a rule.** Order by value and dependency; let the biggest
  open uncertainty move a row earlier only when learning it early changes what you would build next.
  A slice can give value (to the business, to the user) before it enters a rabbit hole. The Engineer
  flags the uncertainties; the PM weighs them against value.
- **Each row is a candidate for INVEST**: small, independent of the rows after it, valuable, testable.
- **The numbers are labels.** The number of a specified Slice never changes. A row keeps its number
  while it is in the table; a row written fresh takes the highest number in use (specified or
  proposed) plus one. Gaps are fine. The same number never appears twice in the table nor in
  `## Slices`.
- **Drop the rows of specified Slices**: they live in `## Slices`. A bite that a Slice took is in
  no row.
- If the owner states an order, use it and keep the reason.
