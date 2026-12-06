# Slice 2 — Real clips

- State: planned
- Unknowns: none
- Parallel-safe: no

```gherkin
Scenario: Uploaded clips are listed
  Given 2 uploaded clips
  When the coach opens the library
  Then both clips are listed
```
