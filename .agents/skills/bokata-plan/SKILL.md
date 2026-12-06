---
name: bokata-plan
description: Write the technical plan for the specified, not yet planned slices of a bokata appetite (usually the one bokata-spec just specified) as checklists in the initiative's plan.md, one section per appetite and slice, so an executor in another process can follow it and check it off. It is a contract to use inside your harness's own plan mode — it does not replace it. Use it when the user wants to plan a slice, or says "plan <appetite>" after bokata-spec.
---

# bokata-plan

Your harness's plan mode does the planning. This skill only fixes **where the plan lands and
in what shape**, so that the executor (often another tool and another model) and
`bokata-status` can read it. Plan every **specified** slice (`State: specified` in its `slice-<n>.md`) with no
section yet in `plan.md` — usually the one `bokata-spec` just specified. Never re-plan a built slice, and
never plan a proposed one: a slice with no `slice-<n>.md` has no approved ACs, so stop and tell the user
to run `bokata-spec` first.

## Configuration

Read `.bokata.json` at the project root if it exists (`docs` defaults to `docs/initiatives`,
`memory.glossary` to `GLOSSARY.md`, `methods.domain` to `domain-modeling`).

## 1. Read

- The appetite **index** `<docs>/<slug>/appetites/<nn>-<name>.md` (the Slice's outcome and bites, and the
  bite lines in `## Backlog` with their options) and, in the folder next to it, the `slice-<n>.md` of
  each slice to plan (its scenarios, rules, `Unknowns`, decisions). The `slicing/F<k>.md` of the
  Feature says what each option ID means; `context.md` has the Discovery Context (layers, entry points, limits) and the appetite-wide decisions. Read the
  `slice-<n>.md` of **the slices you plan only** — never the built ones. The backlog is not yours
  to plan. Also the initiative's `plan.md` if it exists (what is in flight).
- The pitch's rabbit holes and no-gos, the constitution, `AGENTS.md`, the glossary, and the
  ADRs that touch the area.
- The code the appetite touches. Use read-only explore subagents in parallel if your harness has
  them. Never assume an API exists: find it.

## 2. Plan

For every slice to plan, write the steps that build it:

- **The first step of a slice is its acceptance test**: the scenario as one test at the
  highest seam the project's unit runner reaches cheaply, committed as an expected failure
  (the code method says how). Name the seam — it is a design decision, so make it here.
  Skip it when the first step's own test already is the scenario.
- **One step = one small, tested change** that ends in a commit: roughly one test file and
  one or two production files. Each step names the scenario (or part of it) it proves.
- Name steps, functions and types with the glossary's words. A domain concept the glossary
  lacks is an owner decision (below): once the user settles it, load the skill in
  `methods.domain` (skip it if `null`) and add the term to the glossary — the term, never its
  implementation.
- Order the steps the way the project builds (see `AGENTS.md`; for example domain → use case
  → view model → component → copy).
- Respect each option's shortcut: an option that says "hardcoded list" or "approved by hand"
  is built exactly that way — do not plan the real thing it stands in for.
- Within a slice: steps for its must-have scenarios first, `~` scenarios last.
- When more than one slice is unbuilt, mark each **`Parallel-safe: yes`** only if its steps
  touch no file another unbuilt slice's steps touch; otherwise `no`. With one, write `yes`.
- Add to the slice's `Unknowns` anything you could not settle from the code.
- Decisions that only the user can make (two valid readings, a trade-off, a new pattern or
  dependency): **ask them now**, in rounds — all of them at once, numbered, each with your
  recommendation and worded so "yes" accepts it. Record each answer under `Notes` as
  `Owner decision: …`. A new pattern that needs an ADR is an owner decision too.

Do not write code. Do not change the acceptance criteria: if one is wrong or missing, stop and
tell the user — it goes back to `bokata-spec`.

## 3. Write it into `plan.md`

The plan is **one file per initiative**: `<docs>/<slug>/plan.md`, from
[resources/plan-template.md](resources/plan-template.md). Create it if it is missing. Under
`## Appetite <nn> — <name>` (add the section if the appetite has none), add one `### Slice <n> — <name>`
per slice you plan, with its steps and an empty `Tests:`:

```markdown
### Slice 1 — Walking skeleton: library filter chip

Plan:
- [ ] Acceptance: "chip filters the list" in `useLibraryViewModel.spec`, marked expected failure
- [ ] Domain: `hasDrawings(clip)` pure rule — proves "legacy clip with draws counts"
- [ ] View model: filter flag in `useLibraryViewModel` — proves "chip filters the list"
- [ ] Chip in `LibraryToolbar` + copy in every locale — proves "chip shows its state"

Tests:
- <scenario> → <test file> › <test name>      <!-- filled by the executor -->
```

Never touch another appetite's section or a built slice's. In the Slice's **`slice-<n>.md`** (not in
`plan.md`) keep what is the owner's: set `State: planned`, its `Parallel-safe:` and `Unknowns`, and
write the `Owner decision: …` notes under `## Decisions and notes of this Slice` (appetite-wide ones go in
`context.md`, under `## Notes`). The appetite `Status` stays `open`. `plan.md` is **temporary**: it holds only the Slices in
flight, and the executor deletes a Slice's section when it is done.

If your plan mode does not let you edit files, present the plan for approval first and write
it into the appetite right after the user approves.

## 4. Refresh the story map

After the plan is written, run the `bokata-render` script (skip it if `story_map` is `false`):

```bash
node .agents/skills/bokata-render/scripts/render.mjs <docs>/<slug>
```

The planned slices move to `planned` and the "Next" banner points at the first unchecked
step. It takes milliseconds and uses no model; if it prints an error, show it to the user.

## 5. Hand-off

End with the exact line the user can hand to an executor (by hand, or through an
orchestrator such as Orca):

```
Next: code-executor — build Slice <n> of appetite <docs>/<slug>/appetites/<nn>-<name>.md (Slice file: <nn>-<name>/slice-<n>.md)
      plan: <docs>/<slug>/plan.md (Appetite <nn> · Slice <n>)
      (slices marked Parallel-safe: yes may run in separate worktrees; each edits only its own plan section)
```
