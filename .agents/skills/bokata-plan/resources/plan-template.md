# Plan — <initiative>

<!-- One file per initiative: <docs>/<slug>/plan.md. TEMPORARY: it holds only the slices in flight.
     Written by bokata-plan, checked off by the executor commit by commit; when a Slice is done the
     executor deletes its section (what is not in the code moves to `## Pending` of its slice-<n>.md,
     and the State there becomes done). A section per appetite, a subsection per slice. The headings
     are the keys the story map and bokata-status read ("## Appetite <nn>" and "### Slice <n>"), so keep them.
     What the owner decides (Gherkin, Unknowns, Parallel-safe, decisions) stays in the Slice's slice-<n>.md.
     Edit only your own slice's section: Slices built in parallel worktrees then touch different lines. -->

## Appetite <nn> — <name>

<!-- Appetite index: appetites/<nn>-<name>.md · Slice files: appetites/<nn>-<name>/slice-<n>.md -->

### Slice 1 — <name>

Plan:
- [ ] Acceptance: "<scenario>" in `<test file>`, marked expected failure
- [ ] <step — one small, tested change that ends in a commit> — proves "<scenario>"

Tests:
- <scenario> → <test file> › <test name>

### Slice 2 — <name>

Plan:
- [ ] <step>

Tests:
- <scenario> → <test file> › <test name>

## Appetite <nn> — <name>

### Slice 1 — <name>
…
