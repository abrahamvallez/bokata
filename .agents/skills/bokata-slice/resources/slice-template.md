<!-- THE SLICE INDEX: slices/<nn>-<name>.md. Short on purpose: it is what `--next`, the story map and
     the owner read first. Everything bulky lives in the folder next to it, `slices/<nn>-<name>/`:

       inc-<n>.md           one increment: State, Unknowns, Gherkin, rules, decisions, Pending (inc-template.md)
       slicing/F<k>.md      one Feature's trace: User Task → Step → options (written once)
       notes.md             slice-wide notes and the Trio notes
       pruned.md            options pruned after the slicing, one line each with its reason
       discovery.md         the Discovery Context of Step 2

     Nothing is said twice. The index holds what never changes once written (outcome, bites); the
     state of an increment lives only in its `inc-<n>.md`, so Incs built in parallel worktrees never
     touch the same file. -->

# Slice <nn> — <name>

- Initiative: [<initiative>](../pitch.md) · Features: F1 <name>, F2 <name>
- When it is done, the user can: <one or two sentences — the end-to-end flow>
- Rabbit holes that touch it: <from the pitch, or "none">
- Status: open | done                 <!-- set by the user: `bokata-slice <nn> --done`; a done slice shows every Inc as done -->

## Increments

<!-- Added one at a time, in order. Inc 1 is the Walking Skeleton; every other Inc is one or several
     bites. Each is functional on its own. Its State is in inc-<n>.md. A bite is listed once, in the
     Backlog below; an Inc only names the bites it takes. -->

### Inc 1 — Walking skeleton
- Outcome: <one sentence, in user language: what the user can do when this is done>
- Bites: F1-w1, F2-w1                       <!-- the skeleton bites of 3e: one per User Task the skeleton covers -->
- Detail: [inc-1.md](<nn>-<name>/inc-1.md)

### Inc 2 — <short name>
- Outcome: <…>
- Bites: F1-a, F2-c
- Detail: [inc-2.md](<nn>-<name>/inc-2.md)

## Backlog

<!-- Every bite of the slice, one line each (INVEST group of options), per Feature and User Task, ordered
     by value. Titles say who does what, so they read without the Step. A bite an Inc took ends its
     priority tag with "→ Inc n". The story map draws the taken ones inside their Inc and the rest
     here, in the Backlog band: keep one bite per line, in this shape. Untaken bites stay here for as
     long as the slice lives, even when every Inc is done. -->

### Proposed increments

<!-- A PROPOSAL, not a decision: the order the coordinator suggests for the bites left, written after
     Inc 1 is fixed and redone by every `--next`. The owner edits it freely. Each row = one Inc
     (1–3 bites; must-have first, ~nice-to-have last, dependencies respected). The next row is what
     `--next` recommends first. Rows of built Incs are dropped; they live in ## Increments. -->

| Inc | Bites | What the user gains | Why this order |
|---|---|---|---|
| Inc 2 — <name> | F1-a · F2-b | <one line, in user language> | <value or dependency: "unlocks F1-c", "needs Inc 1 only"> |
| Inc 3 — <name> | F1-c | <…> | <…> |
| Later | ~F1-d · ~F1-e · deferred F1-d1 | <nice-to-have and deferred, no order promised> | — |

### F1 — <Feature name>

- **[<User Task>]**
  - **F1-w1 · <Who does or sees what in the skeleton>** (skeleton) → Inc 1 — F1-1.1, F1-2.1
  - **F1-a · <Who does or sees what>** (must-have) — F1-1.2, F1-3.3 · depends on: Inc 1 · value: <one line> · check: <one sentence a test can answer>
  - ~**F1-b · <Who does or sees what>** (nice-to-have) → Inc 2 — F1-2.3 · depends on: F1-a · value: <…> · check: <…>
- **[Deferred]**
  - **F1-d1 · <title>** (deferred: <reason, e.g. needs F9>) — F1-1.4, F1-5.2 · prune and split when recovered

## Files

- Slicing: [F1](<nn>-<name>/slicing/F1.md) · [F2](<nn>-<name>/slicing/F2.md)
- [Notes and trio notes](<nn>-<name>/notes.md) · [Pruned options](<nn>-<name>/pruned.md) · [Discovery Context](<nn>-<name>/discovery.md)
