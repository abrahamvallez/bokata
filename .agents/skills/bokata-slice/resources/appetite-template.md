<!-- THE APPETITE INDEX: appetites/<nn>-<name>.md. Short on purpose: it is what `bokata-spec`, the story map and
     the owner read first. Everything bulky lives in the folder next to it, `appetites/<nn>-<name>/`:

       slice-<n>.md           one specified slice: State, Unknowns, Gherkin, rules, decisions, Pending (bokata-spec writes it)
       slicing/F<k>.md      one Feature's trace: User Task → Step → options (written once)
       context.md           the Discovery Context of Step 2, then the appetite-wide notes and the Trio notes
       pruned.md            options pruned after the slicing, one line each with its reason

     Nothing is said twice. The index holds what never changes once written (outcome, bites); the
     state of a slice lives only in its `slice-<n>.md`, so Slices built in parallel worktrees never
     touch the same file. A new appetite has no `slice-<n>.md` and an EMPTY `## Slices`: everything is
     still a proposal, and the owner edits the Backlog and the proposed slices by hand. -->

# Appetite <nn> — <name>

- Initiative: [<initiative>](../pitch.md) · Features: F1 <name>, F2 <name>
- Adopts: [<nn>-<name>](<nn>-<name>.md)      <!-- only when this appetite continues the leftover of a done one (`bokata-slice --from <nn>`); delete otherwise -->
- Appetite: <one or two sentences, in user language: what you want to have when this is enough — the end-to-end flow, and where you stop. `must-have` means the appetite is not satisfied without it; `--done` compares against this line>
- Rabbit holes that touch it: <from the pitch, or "none">
- Status: open | done                 <!-- set by the user: `bokata-slice <nn> --done`; a done appetite shows every Slice as done -->

## Slices

<!-- EMPTY when the appetite is created. `bokata-spec` adds one entry per slice it specifies, in number
     order, once the owner has approved its ACs. Slice 1 is the Walking Skeleton; every other Slice is one
     or several bites. Each is functional on its own. Its State is in slice-<n>.md. A bite is listed
     once, in the Backlog below; a Slice only names the bites it takes. An entry looks like this
     (flush left, as a real heading — here it is indented so the story map does not read it):

     ### Slice 1 — Walking skeleton
     - Outcome: <one sentence, in user language: what the user can do when this is done>
     - Bites: F1-w1, F2-w1                       <the skeleton bites: one per User Task the skeleton covers>
     - Detail: [slice-1.md](<nn>-<name>/slice-1.md)
-->

## Backlog

<!-- Every bite of the appetite, one line each (INVEST group of options), per Feature and User Task, ordered
     by value. Titles say who does what, so they read without the Step. A bite a Slice took ends its
     priority tag with "→ Slice n" (`bokata-spec` adds it, the skeleton bites included: `(skeleton) → Slice 1`). The story map draws the taken ones inside their Slice and the rest
     here, in the Backlog band: keep one bite per line, in this shape. Untaken bites stay here for as
     long as the appetite lives, even when every Slice is done. -->

### Proposed slices

<!-- A PROPOSAL, not a decision: the roadmap, written by `bokata-slice` (Slice 1, the Walking Skeleton, is
     the first row) and redone by every `bokata-spec`. The owner edits it freely: move a bite to another
     row, add or drop rows, reorder them. The FIRST row is the next slice `bokata-spec` takes. Each row
     = one Slice (1–3 bites; must-have first, ~nice-to-have last, dependencies respected); rows of
     specified Slices are dropped, they live in ## Slices. Rules: bokata-slice/resources/proposed-slices.md -->

| Slice | Bites | What the user gains | Why this order |
|---|---|---|---|
| Slice 1 — Walking skeleton | F1-w1 · F2-w1 | <one line, in user language> | <the thinnest path that runs end to end> |
| Slice 2 — <name> | F1-a · F2-b | <one line, in user language> | <value or dependency: "unlocks F1-c", "needs Slice 1 only"> |
| Slice 3 — <name> | F1-c | <…> | <…> |
| Later | ~F1-b · ~F1-e · deferred F1-d1 | <nice-to-have and deferred, no order promised> | — |

### F1 — <Feature name>

- **[<User Task>]**
  - **F1-w1 · <Who does or sees what in the skeleton>** (skeleton) — F1-1.1, F1-2.1
  - **F1-a · <Who does or sees what>** (must-have) — F1-1.2, F1-3.3 · depends on: Slice 1 · value: <one line> · check: <one sentence a test can answer>
  - ~**F1-b · <Who does or sees what>** (nice-to-have) — F1-2.3 · depends on: F1-a · value: <…> · check: <…>
- **[Deferred]**
  - **F1-d1 · <title>** (deferred: <reason, e.g. needs F9>) — F1-1.4, F1-5.2 · prune and split when recovered

## Files

- Slicing: [F1](<nn>-<name>/slicing/F1.md) · [F2](<nn>-<name>/slicing/F2.md)
- [Context: Discovery, notes and trio notes](<nn>-<name>/context.md) · [Pruned options](<nn>-<name>/pruned.md)
