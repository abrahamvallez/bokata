# Plan — <initiative>

<!-- One file per initiative: <docs>/<slug>/plan.md. TEMPORARY: it holds only the increments in flight.
     Written by bokata-plan, checked off by the executor commit by commit; when an Inc is done the
     executor deletes its section (what is not in the code moves to `## Pending` of its inc-<n>.md,
     and the State there becomes done). A section per slice, a subsection per increment. The headings
     are the keys the story map and bokata-status read ("## Slice <nn>" and "### Inc <n>"), so keep them.
     What the owner decides (Gherkin, Unknowns, Parallel-safe, decisions) stays in the Inc's inc-<n>.md.
     Edit only your own increment's section: Incs built in parallel worktrees then touch different lines. -->

## Slice <nn> — <name>

<!-- Slice index: slices/<nn>-<name>.md · Inc files: slices/<nn>-<name>/inc-<n>.md -->

### Inc 1 — <name>

Plan:
- [ ] Acceptance: "<scenario>" in `<test file>`, marked expected failure
- [ ] <step — one small, tested change that ends in a commit> — proves "<scenario>"

Tests:
- <scenario> → <test file> › <test name>

### Inc 2 — <name>

Plan:
- [ ] <step>

Tests:
- <scenario> → <test file> › <test name>

## Slice <nn> — <name>

### Inc 1 — <name>
…
