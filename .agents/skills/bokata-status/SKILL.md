---
name: bokata-status
description: Read-only summary of where a bokata initiative stands — phase, open appetites, each slice's state (proposed, specified, planned, building, done) and next step, open unknowns, each appetite's backlog of bites, and features not yet sliced. Use it when the user asks "where am I", "what's next", "status of <initiative>", or resumes work in a new session or another tool.
---

# bokata-status

Read the files; change nothing. The only thing it may run is the `bokata-render` script described
at the end, which rewrites `story-map.html` from the markdown — never a state change.

## Configuration

Read `.bokata.json` at the project root if it exists (`docs` defaults to `docs/initiatives`).

## What to read

`<docs>/<slug>/`: `pitch.md`, `features.md`, the appetite **indexes** `appetites/<nn>-<name>.md`, the
`appetites/<nn>-<name>/slice-<n>.md` of the slices that are not done (`State`, `Unknowns`, `Pending`; a proposed
slice has none: read its row of `### Proposed slices`) and
the `Pending` of the done ones, and `plan.md` (only what is in flight). Do not open `slicing/`,
`context.md` or the Gherkin: status never needs them. If no slug is given, list the
initiatives under `<docs>/` that have a `pitch.md`, `features.md` or `appetites/`, and ask
which one (or summarise them all in one line each).

## What to report

Answer in the user's language, in this shape and nothing more:

```
<initiative> — <phase: shaping | shaped | mapped | slicing | planned | building | done>
Pitch: <size>, <ambition>                                   (if a pitch exists)
Features: <n> · sliced: <list of features with an appetite> · not yet: <list>
Appetite <nn>-<name> (open | done) — Features F1, F2
  ✔ <built slices>   ▶ Slice <n> <name> — <specified | planned | building>: next step "<first unchecked step>"
    ▲ <k> unknowns: <first one>     | ▼ no unknowns
    ⏳ <k> pending (not in the code): <first one>
    ~ <open nice-to-have scenarios>
  ◇ Proposed: Slice <n> <name> (<bite IDs>) · Slice <m> <name> (<bite IDs>) …     (the next one first)
  Backlog: <k> bites (<m> must-have · <d> deferred) — <first two, by ID and title>
Next: <the skill or hand-off to run next>
```

Rules:
- **State of a slice**: with no `slice-<n>.md` it is **proposed**: only a row of `### Proposed
  slices` (the table is in the index's `## Backlog`; the first row is the next one). Otherwise
  `State: done` in its `slice-<n>.md` → done (also every Slice of an appetite with `Status: done`); else its
  section in `plan.md` (the checkboxes under `## Appetite <nn>` → `### Slice <n>`): some checked →
  building, none → planned; no section → its own `State` (`specified` or `planned`; an old `sliced`
  means `specified`). `plan.md` is temporary: a done Slice has no section there, and that is normal.
- **Phase** comes from what exists: pitch only → shaped; features → mapped; an appetite with no Slice
  specified yet (only proposed ones), or a Slice in `specified` (no plan yet) → slicing; Slices planned
  and none building → planned; some Slice building → building; every appetite done and no Feature left
  without an appetite → done. A `features.md` carrying `<!-- Mode: single -->` was written by
  `bokata-slice` in single mode, not by a feature map: it never makes the phase "mapped".
- One block per appetite, open appetites first; done appetites get one line (`Appetite <nn> done —
  <k> bites left`, and `adopted by <mm>` once a later appetite took them). **Backlog** is the appetite's `## Backlog` section: its bites that no `Slice` has taken
  (`must-have` ones counted separately; `~nice-to-have` and deferred are the rest).
  Which Features have an appetite comes from their `**Appetite:**` lines in `features.md`. In single
  mode the `Features:` line is `Features: 1 (single mode)`.
- **▲ / ▼** is the `Unknowns` line of the slice in flight (its `slice-<n>.md`): open questions mean it
  still needs the user (▲), none means only execution is left (▼). **⏳** counts the `## Pending` items
  of any Slice, done ones included: manual or owner checks that are not in the code.
- **Next** is the first that applies: unknowns open → resolve them with the user; a Slice `specified`
  with no plan → `bokata-plan`; unchecked steps → the executor hand-off line; no Slice in flight and a
  proposed slice left → `bokata-spec` (the first proposed row; the user may review the proposal in the
  index first), or `--done` (`bokata-slice <nn> --done`) if the user is finished with the appetite;
  Features without an appetite → `bokata-slice` on them; nothing left → done.
- Quote steps and unknowns exactly as written. If a file is malformed, say which and where;
  never guess its content.

## Catch-up story map

`story-map.html` is a render of the markdown and can lag (an undone render, a manual edit, a
session that closed early). After reporting, if `story_map` is not `false` and `story-map.html`
is missing or older than the newest of `features.md`, anything under `appetites/` and `plan.md`, run the
`bokata-render` script (milliseconds, no model) and add one line to the report saying the map was
brought up to date:

```bash
node .agents/skills/bokata-render/scripts/render.mjs <docs>/<slug>
```

If it prints an error, report it. If `story_map` is `false`, do nothing.
