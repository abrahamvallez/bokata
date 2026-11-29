# Slice 01 — Skeleton

- Initiative: [Clip Coach](../pitch.md) · Features: F1 Coach reviews a clip
- Status: open
- Current increment: Inc 2 — sliced

## Slicing

<details>
<summary>F1 — Coach reviews a clip · 2 User Tasks · 3 Steps · 5 options</summary>

### User Task: Pick a clip
- **S1 Show Library** · UI — the coach sees clips
  - F1-1.1 Show hardcoded list — three fixed clips · Dummy to Dynamic · covers R1 fake → Inc 1
  - F1-1.2 Show uploaded clips — the real library · Dummy to Dynamic · covers R1 total · F1-a → target
  - strategies: Dummy to Dynamic, Zero/One/Many

### User Task: Mark a moment
- **S2 Pin Note** · UI — a note on the timeline
  - F1-2.1 Pin one note — a single note per clip · Zero/One/Many → Inc 1
  - F1-2.2 Pin many notes — any number of notes · Zero/One/Many · F1-b
  - F1-2.3 Pin voice notes — the coach speaks · Data Variation · F1-d1
  - strategies: Zero/One/Many, Data Variation

#### Coverage
- R1 The library lists clips — F1-1.1 fake, F1-1.2 total

</details>

## Increments

### Inc 1 — Walking skeleton: the coach picks a hardcoded clip and pins one note  **[Pick a clip]** **[Mark a moment]**

- Options: F1-1.1, F1-2.1
- Bites: —
- Unknowns: none
- Parallel-safe: yes

```gherkin
Scenario: Pick the first clip
  Given 3 hardcoded clips
  When the coach picks "Match 1"
  Then the player opens "Match 1"

Scenario: Pin a note
  Given the player is open
  When the coach pins "Good press" at 00:12
  Then the note shows at 00:12
```

Plan: → ../plan.md (Slice 01 · Inc 1)

### Inc 2 — The coach sees real clips  **[Pick a clip]**

- Options: F1-1.2
- Bites: F1-a
- Unknowns: none
- Parallel-safe: no

```gherkin
Scenario: Uploaded clips are listed
  Given 2 uploaded clips
  When the coach opens the library
  Then both clips are listed
```

Plan: → ../plan.md (Slice 01 · Inc 2)

## Backlog

### Proposed increments

| Inc | Bites | What the user gains | Why this order |
|---|---|---|---|
| Inc 3 — Many notes | F1-b | The coach pins several notes | Only needs Inc 1 |
| Later | deferred F1-d1 | Voice notes | — |

### F1 — Coach reviews a clip

- **[Pick a clip]**
  - **F1-a · Ana sees the real clip list** (must-have) → Inc 2 — F1-1.2 · depends on: Inc 1 · value: the list is the library · check: two uploaded clips are listed
- **[Mark a moment]**
  - ~**F1-b · Ana pins several notes on one clip** (nice-to-have) — F1-2.2 · depends on: Inc 1 · value: the review is complete · check: three notes show on the timeline
- **[Deferred]**
  - **F1-d1 · Ana speaks a note** (deferred: needs microphone access) — F1-2.3 · prune and split when recovered

## Notes

- **Pruned** (1 · obsolete 1 · dominated 0 · filler 0 · contradicts 0)
  - F1-1.0 Show nothing — `obsolete`: below F1-1.1

## Trio notes

- none
