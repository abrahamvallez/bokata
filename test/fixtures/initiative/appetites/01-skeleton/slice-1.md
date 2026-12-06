# Slice 1 — Walking skeleton

- State: done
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

## Decisions and notes of this Slice

- Owner decision: the skeleton pins a single note.

## Pending

- Walk through the player on a real phone
