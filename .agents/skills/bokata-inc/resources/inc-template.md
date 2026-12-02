<!-- ONE INCREMENT: slices/<nn>-<name>/inc-<n>.md. Written by `bokata-inc` as a draft and approved by the
     owner; after that the owner edits Unknowns and decisions, `bokata-plan` sets the State to planned,
     and the executor sets it to done. The Inc's name, outcome and bites are in the slice index: do not
     copy them here. -->

# Inc <n> — <short name>

- State: specified | planned | done      <!-- draft: bokata-inc is still writing it and the owner has not approved it (the index does not list the Inc yet) · specified: ACs approved · planned: bokata-plan wrote its steps · done: built (the executor sets it). "building" is not written: it is derived from the checked steps of plan.md -->
- Unknowns: <open questions, or "none">
- Parallel-safe: <yes | no — set by bokata-plan>

<concrete Acceptance Criteria returned by bokata-acceptance-criteria --concrete: the fixtures, the
Rules and, under `#### [<User Task>]`, the Gherkin scenarios — kept exactly as returned>

```gherkin
Scenario: <concrete name>
  Given <concrete data>
  When <action>
  Then <observable result>
```

## Decisions and notes of this Inc

<!-- What the owner and the trio decided about THIS increment, and what building it discovered.
     Slice-wide decisions go in context.md (## Notes). Optional until there is something to say. -->

- Owner decision: <…>

## Pending

<!-- Added by the executor when the Inc is closed: only what is NOT in the code — a manual or owner check
     still to do (a phone test, a real-device walkthrough), a scenario no automated test covers. The
     plan.md section of a done Inc is deleted; this is all that survives of it. Omit the section when
     nothing is pending. -->

- <manual check not done yet>
