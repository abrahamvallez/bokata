---
name: bokata-status
description: Read-only summary of where a bokata initiative stands — phase, open slices, current increment and next step, open unknowns, each slice's backlog of bites, and features not yet sliced. Use it when the user asks "where am I", "what's next", "status of <initiative>", or resumes work in a new session or another tool.
---

# bokata-status

Read the files; change nothing. The only thing it may run is the `bokata-render` script described
at the end, which rewrites `story-map.html` from the markdown — never a state change.

## Configuration

Read `.bokata.json` at the project root if it exists (`docs` defaults to `docs/initiatives`).

## What to read

`<docs>/<slug>/`: `pitch.md`, `features.md`, the slice **indexes** `slices/<nn>-<name>.md`, the
`slices/<nn>-<name>/inc-<n>.md` of the increments that are not done (`State`, `Unknowns`, `Pending`) and
the `Pending` of the done ones, and `plan.md` (only what is in flight). Do not open `slicing/`,
`context.md` or the Gherkin: status never needs them. If no slug is given, list the
initiatives under `<docs>/` that have a `pitch.md`, `features.md` or `slices/`, and ask
which one (or summarise them all in one line each).

## What to report

Answer in the user's language, in this shape and nothing more:

```
<initiative> — <phase: shaping | shaped | mapped | slicing | planned | building | done>
Pitch: <size>, <ambition>                                   (if a pitch exists)
Features: <n> · sliced: <list of features with a slice> · not yet: <list>
Slice <nn>-<name> (open | done) — Features F1, F2
  ✔ <built increments>   ▶ Inc <n> <name> — next step: "<first unchecked step>"
    ▲ <k> unknowns: <first one>     | ▼ no unknowns
    ⏳ <k> pending (not in the code): <first one>
    ~ <open nice-to-have scenarios>
  Backlog: <k> bites (<m> must-have · <d> deferred) — <first two, by ID and title>
Next: <the skill or hand-off to run next>
```

Rules:
- **State of an increment**: `State: done` in its `inc-<n>.md` → done (also every Inc of a slice with
  `Status: done`); otherwise its section in `plan.md` (the checkboxes under `## Slice <nn>` →
  `### Inc <n>`): some checked → building, none → planned; no section → its own `State` (`sliced` or
  `planned`). `plan.md` is temporary: a done Inc has no section there, and that is normal.
- **Phase** comes from what exists: pitch only → shaped; features → mapped; a slice with an Inc in
  `sliced` (no plan yet) → slicing; Incs planned and none building → planned; some Inc building →
  building; every slice done and no Feature left without a slice → done. A `features.md` carrying `<!-- Mode: single -->` was written by
  `bokata-slice` in single mode, not by a feature map: it never makes the phase "mapped".
- One block per slice, open slices first; done slices get one line (`Slice <nn> done —
  <k> bites left`). **Backlog** is the slice's `## Backlog` section: its bites that no `Inc` has taken
  (`must-have` ones counted separately; `~nice-to-have` and deferred are the rest).
  Which Features have a slice comes from their `**Slice:**` lines in `features.md`. In single
  mode the `Features:` line is `Features: 1 (single mode)`.
- **▲ / ▼** is the `Unknowns` line of the increment in flight (its `inc-<n>.md`): open questions mean it
  still needs the user (▲), none means only execution is left (▼). **⏳** counts the `## Pending` items
  of any Inc, done ones included: manual or owner checks that are not in the code.
- **Next** is the first that applies: unknowns open → resolve them with the user; slice without
  a plan → `bokata-plan`; unchecked steps → the executor hand-off line; increment built and backlog left →
  `bokata-slice <nn> --next` (or `--done` if the user is finished with it); Features without a
  slice → `bokata-slice` on them; nothing left → done.
- Quote steps and unknowns exactly as written. If a file is malformed, say which and where;
  never guess its content.

## Catch-up story map

`story-map.html` is a render of the markdown and can lag (an undone render, a manual edit, a
session that closed early). After reporting, if `story_map` is not `false` and `story-map.html`
is missing or older than the newest of `features.md`, anything under `slices/` and `plan.md`, run the
`bokata-render` script (milliseconds, no model) and add one line to the report saying the map was
brought up to date:

```bash
node .agents/skills/bokata-render/scripts/render.mjs <docs>/<slug>
```

If it prints an error, report it. If `story_map` is `false`, do nothing.
