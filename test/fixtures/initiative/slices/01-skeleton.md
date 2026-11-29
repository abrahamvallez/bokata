# Slice 01 — Skeleton

- Initiative: [Clip Coach](../pitch.md) · Features: F1 Coach reviews a clip
- When it is done, the user can: pick a clip and review it with notes
- Status: open

## Increments

### Inc 1 — Walking skeleton
- Outcome: The coach picks a hardcoded clip and pins one note on it.
- Bites: F1-w1, F1-w2
- Detail: [inc-1.md](01-skeleton/inc-1.md)

### Inc 2 — Real clips
- Outcome: The coach sees the clips that were uploaded.
- Bites: F1-a
- Detail: [inc-2.md](01-skeleton/inc-2.md)

## Backlog

### Proposed increments

| Inc | Bites | What the user gains | Why this order |
|---|---|---|---|
| Inc 3 — Many notes | F1-b | The coach pins several notes | Only needs Inc 1 |
| Later | deferred F1-d1 | Voice notes | — |

### F1 — Coach reviews a clip

- **[Pick a clip]**
  - **F1-w1 · Coach picks a hardcoded clip** (skeleton) → Inc 1 — F1-1.1
  - **F1-a · Ana sees the real clip list** (must-have) → Inc 2 — F1-1.2 · depends on: Inc 1 · value: the list is the library · check: two uploaded clips are listed
- **[Mark a moment]**
  - **F1-w2 · Coach pins one note** (skeleton) → Inc 1 — F1-2.1
  - ~**F1-b · Ana pins several notes on one clip** (nice-to-have) — F1-2.2 · depends on: Inc 1 · value: the review is complete · check: three notes show on the timeline
- **[Deferred]**
  - **F1-d1 · Ana speaks a note** (deferred: needs microphone access) — F1-2.3 · prune and split when recovered

## Files

- Slicing: [F1](01-skeleton/slicing/F1.md)
- [Notes and trio notes](01-skeleton/notes.md) · [Pruned options](01-skeleton/pruned.md) · [Discovery Context](01-skeleton/discovery.md)
