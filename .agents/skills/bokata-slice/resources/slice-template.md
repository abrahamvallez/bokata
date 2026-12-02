<!-- THE SLICE INDEX: slices/<nn>-<name>.md. Short on purpose: it is what `bokata-inc`, the story map and
     the owner read first. Everything bulky lives in the folder next to it, `slices/<nn>-<name>/`:

       inc-<n>.md           one specified increment: State, Unknowns, Gherkin, rules, decisions, Pending (bokata-inc writes it)
       slicing/F<k>.md      one Feature's trace: User Task → Step → options (written once)
       context.md           the Discovery Context of Step 2, then the slice-wide notes and the Trio notes
       pruned.md            options pruned after the slicing, one line each with its reason

     Nothing is said twice. The index holds what never changes once written (outcome, bites); the
     state of an increment lives only in its `inc-<n>.md`, so Incs built in parallel worktrees never
     touch the same file. A new slice has no `inc-<n>.md` and an EMPTY `## Increments`: everything is
     still a proposal, and the owner edits the Backlog and the proposed increments by hand. -->

# Slice <nn> — <name>

- Initiative: [<initiative>](../pitch.md) · Features: F1 <name>, F2 <name>
- When it is done, the user can: <one or two sentences — the end-to-end flow>
- Rabbit holes that touch it: <from the pitch, or "none">
- Status: open | done                 <!-- set by the user: `bokata-slice <nn> --done`; a done slice shows every Inc as done -->

## Increments

<!-- EMPTY when the slice is created. `bokata-inc` adds one entry per increment it specifies, in number
     order, once the owner has approved its ACs. Inc 1 is the Walking Skeleton; every other Inc is one
     or several bites. Each is functional on its own. Its State is in inc-<n>.md. A bite is listed
     once, in the Backlog below; an Inc only names the bites it takes. An entry looks like this
     (flush left, as a real heading — here it is indented so the story map does not read it):

     ### Inc 1 — Walking skeleton
     - Outcome: <one sentence, in user language: what the user can do when this is done>
     - Bites: F1-w1, F2-w1                       <the skeleton bites: one per User Task the skeleton covers>
     - Detail: [inc-1.md](<nn>-<name>/inc-1.md)
-->

## Backlog

<!-- Every bite of the slice, one line each (INVEST group of options), per Feature and User Task, ordered
     by value. Titles say who does what, so they read without the Step. A bite an Inc took ends its
     priority tag with "→ Inc n" (`bokata-inc` adds it, the skeleton bites included: `(skeleton) → Inc 1`). The story map draws the taken ones inside their Inc and the rest
     here, in the Backlog band: keep one bite per line, in this shape. Untaken bites stay here for as
     long as the slice lives, even when every Inc is done. -->

### Proposed increments

<!-- A PROPOSAL, not a decision: the roadmap, written by `bokata-slice` (Inc 1, the Walking Skeleton, is
     the first row) and redone by every `bokata-inc`. The owner edits it freely: move a bite to another
     row, add or drop rows, reorder them. The FIRST row is the next increment `bokata-inc` takes. Each row
     = one Inc (1–3 bites; must-have first, ~nice-to-have last, dependencies respected); rows of
     specified Incs are dropped, they live in ## Increments. Rules: bokata-slice/resources/proposed-increments.md -->

| Inc | Bites | What the user gains | Why this order |
|---|---|---|---|
| Inc 1 — Walking skeleton | F1-w1 · F2-w1 | <one line, in user language> | <the thinnest path that runs end to end> |
| Inc 2 — <name> | F1-a · F2-b | <one line, in user language> | <value or dependency: "unlocks F1-c", "needs Inc 1 only"> |
| Inc 3 — <name> | F1-c | <…> | <…> |
| Later | ~F1-b · ~F1-e · deferred F1-d1 | <nice-to-have and deferred, no order promised> | — |

### F1 — <Feature name>

- **[<User Task>]**
  - **F1-w1 · <Who does or sees what in the skeleton>** (skeleton) — F1-1.1, F1-2.1
  - **F1-a · <Who does or sees what>** (must-have) — F1-1.2, F1-3.3 · depends on: Inc 1 · value: <one line> · check: <one sentence a test can answer>
  - ~**F1-b · <Who does or sees what>** (nice-to-have) — F1-2.3 · depends on: F1-a · value: <…> · check: <…>
- **[Deferred]**
  - **F1-d1 · <title>** (deferred: <reason, e.g. needs F9>) — F1-1.4, F1-5.2 · prune and split when recovered

## Files

- Slicing: [F1](<nn>-<name>/slicing/F1.md) · [F2](<nn>-<name>/slicing/F2.md)
- [Context: Discovery, notes and trio notes](<nn>-<name>/context.md) · [Pruned options](<nn>-<name>/pruned.md)
