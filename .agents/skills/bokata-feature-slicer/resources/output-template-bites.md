<!-- Phase 4 output — pruned list and bites per User Task. Each live option in the trace also
     carries its bite (· F1-a) and each Step has one "→ target". Bite IDs are letters per
     Feature (a…z, then aa, ab…) and never change; deferred bites are F1-d1, F1-d2…; option IDs are
     never renumbered after pruning.

     THE CANONICAL BITE LINE. Copy it as written, never reformat it: bokata-slice pastes it into
     the appetite's Backlog unchanged and the story map parses it.
       - **<ID> · <title>** (must-have) — <options> · depends on: <…> · value: <…> · check: <…>
       - ~**<ID> · <title>** (nice-to-have) — <options> · depends on: <…> · value: <…> · check: <…>
       - **<ID> · <title>** (deferred: <reason>) — <options> · prune and split when recovered
     `depends on` is another bite ID, `Slice 1`, `none`, or `F<n> (<what it needs>)` for another Feature. -->

### Pruned
- F1-2.1 [Action] [Object] — `obsolete` | `dominated` | `filler` | `contradicts`: [one line why]

### Bites
- **[User Task name]**
  - **F1-a · [title in user language, with a subject]** (must-have) — F1-2.2, F1-4.3 · depends on: Slice 1 · value: [one line] · check: [one sentence a test can answer]
  - ~**F1-b · [title]** (nice-to-have) — F1-3.4 · depends on: F1-a · value: [one line] · check: [one sentence]
- **Deferred**
  - **F1-d1 · [title]** (deferred: [reason]) — F1-5.3, F1-6.1 · prune and split when recovered
