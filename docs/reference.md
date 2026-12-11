# Reference

Detail behind the [README](../README.md): skills, agents, files, slice states and how to run
bokata in each harness.

## Skills

One line each here; [skills.md](skills.md) explains every skill in depth.

| Skill | What it does | Writes |
|---|---|---|
| `bokata-shape` | Grill (the configured method) + Shape Up shaping: narrow the problem, 2–3 approaches as Mermaid breadboards (low-fi HTML sketch when layout matters), one trio pass, rabbit holes and no-gos | `pitch.md` |
| `bokata-feature-map` | Features Backbone + functional ACs with the trio; asks only about gaps in its input | `features.md` + the initiative's `story-map.html` dashboard (drawn by the `bokata-render` script) |
| `bokata-slice` | State an appetite and pick its features (usually 1–4) → one `feature-slicer` per feature writes Steps and 3+ options per Step, prunes them (each drop with a reason), and groups the rest into small INVEST bites per User Task → the trio reviews the full trace and the bites → it **proposes** the Walking Skeleton (as skeleton bites) and a roadmap of slices (`### Proposed slices`). **No specs yet**: you review the index and edit it by hand — move bites between slices, add or drop, reorder. `--check` validates it; `--done` marks the appetite done (comparing it with the `Appetite:` sentence); `--from <nn>` creates a new appetite that adopts the leftover of a done one, with no skeleton | `appetites/<nn>-<name>.md` (the index: the backlog of bites and the proposed slices) + `appetites/<nn>-<name>/` (`slicing/`, `context.md`, `pruned.md`); a one-line `**Appetite:**` summary per feature in `features.md`; the proposed slices and the backlog in `story-map.html` |
| `bokata-spec` | **Specifies one slice**, Slice 1 included: `bokata-spec` takes the next proposed one (the first row), `bokata-spec 3` the one labelled Slice 3, `bokata-spec F1-b F2-c` builds a new one out of those bites (`--appetite <nn>` when several appetites are open). It re-prunes what the slice makes obsolete, the trio contributes rules, concrete ACs (Gherkin) are written **only for it**, and **you approve them** before anything is planned | `appetites/<nn>-<name>/slice-<n>.md` (`State: specified`); the Slice in the index, its bites marked `→ Slice n`, the proposed slices redone |
| `bokata-plan` | A contract for your harness's own plan mode: the plan of a *specified* slice becomes a checklist, starting with its acceptance test (a proposed slice is sent back to `bokata-spec`) | the initiative's `plan.md`; redraws `story-map.html` |
| `bokata-tdd` | Default code method: an acceptance test per slice, then strict small-step TDD with evidence rules | commits |
| `bokata-refactor` | Default refactor method: Kent Beck's four rules of simple design, tidyings, code smells mapped to the move that fixes each | `refactor` commits |
| `bokata-status` | Read-only: phase, open appetites, each slice's state and next step, open unknowns, pending checks, each appetite's backlog of bites, features not yet sliced; redraws the story map if it lags | — |
| `bokata-render` | Draws `story-map.html` from the markdown with a script, no model: Features and User Tasks as columns, a band of bite cards per slice, a Backlog band, a minimap and a page per slice, bite, User Task and Feature. `--check` validates the markdown. Run by the other skills and `code-executor`, or by you with `npx bokata render <docs>/<slug>` | `story-map.html` |
| `bokata-feature-mapper`, `bokata-feature-slicer`, `bokata-acceptance-criteria` | The methods the phases use; usable on their own | — |

## Agents

| Agent | Role | Access |
|---|---|---|
| `bokata-product-manager` / `-designer` / `-engineer` | Product Trio lens reviewers (`bokata-slice`) and rule contributors (`bokata-spec`); the designer also loads `methods.design` when set and reads `memory.design` and `memory.product` if they exist | read |
| `code-executor` | Builds an appetite's planned slice with `methods.code` (and `methods.design` on UI steps, when set); checks off `plan.md` as it goes and, when the Slice is done, sets `State: done`, moves what is not in the code to `Pending`, can record what it learned under `## Learned`, and deletes its plan section; never pushes | write |
| `design-reviewer` | Reviews one step's diff with `methods.refactor` and the coding standards | read |
| `feature-slicer` | Loads `bokata-feature-slicer` and slices one feature into Steps and options, writing its output to the one file it is given; `bokata-slice` dispatches one per feature, in parallel | write-own |

**read** means no edit tool, not no shell: read-only agents keep a shell to run read commands, and
their instructions forbid writing files (including `>`, `tee`, `sed -i`); the harness does not
enforce that last part.

During trio reviews the **main thread** is the neutral coordinator: it applies non-conflicting
findings, settles factual conflicts against the artifacts, and escalates genuine product
trade-offs to you as one decision point with a recommended default.

## Files of an initiative

```
Initiative (pitch.md)
 └ Features (features.md — the summary: backbone, functional ACs, one Appetite line per feature)
    └ Appetite (appetites/<nn>-<name>.md — a short index with the `Appetite:` sentence; usually 1–4 features → usable end to end; open until you mark it done)
       ├ Slicing (appetites/<nn>-<name>/slicing/F<k>.md — per feature: User Task → Step → options F1-2.3,
       │          with strategy and coverage; pruned with a reason in pruned.md, a target per Step)
       ├ Bites (F1-a… in the index's Backlog: INVEST groups of options per User Task, titled for the
       │        user; the skeleton bites are F1-w1… — they stay in the Backlog while the appetite lives)
       ├ Proposed slices (### Proposed slices in the index — the roadmap: the bites grouped into the
       │                      slices to build, Slice 1 first; a proposal you edit by hand, no specs yet)
       └ Slice (appetites/<nn>-<name>/slice-<n>.md — one or more bites the user can see; Slice 1 = the
          │         skeleton bites; written by bokata-spec with concrete ACs you approve; proposed → State:
          │         specified | planned | done; Unknowns ▲ / none ▼; Pending = what is not in the code; Learned = optional notes on whether the path is right)
          └ Plan steps (in the initiative's plan.md while the Slice is in flight; checked off commit by
                        commit; deleted when the Slice is done)
```

The index is short on purpose, and nothing is said twice: a Slice's outcome and bites live in the
index, its state and decisions in its own file, so `bokata-spec`, the plan and the executor read a
few KB instead of the whole history, and Slices built in parallel worktrees never edit the same
file. `npx bokata render <docs>/<slug>` draws the whole initiative as one page you can open in a
browser, and `--check` validates the markdown.

An **option** is one way to do one Step; a **bite** groups the options of one or several Steps
that make sense together (small, INVEST); a **slice** is the walking skeleton or one or more
bites, whatever lets the user see or do something new. Options are pruned with a reason
(`obsolete`, `dominated`, `filler`, `contradicts`).

## Slice states

| State | What it is | Who moves it | Where it lives |
|---|---|---|---|
| **proposed** | a row of the roadmap: some bites, a name, a reason; no specs | `bokata-slice` writes it, **you edit it** | `### Proposed slices` in the appetite index |
| **specified** | its bites are fixed and its concrete ACs are approved | `bokata-spec` (you approve the ACs) | `slice-<n>.md` (`State: specified`) + the Slice in the index |
| **planned** | it has a checklist, starting with its acceptance test | `bokata-plan` | `plan.md` + `State: planned` |
| **building** | some steps are checked | `code-executor`, commit by commit | derived from `plan.md`; nobody writes it |
| **done** | built; what is not in the code is in `Pending` | `code-executor` | `State: done`; its section of `plan.md` is deleted |

An **appetite** has its own, simpler status: `open` or `done`, set by you (`bokata-slice <nn> --done`).
*Done* means *enough*, not *complete*. A done appetite is not reopened: the next one adopts what it left
(`bokata-slice "<appetite>" --from <nn>`), and a Feature has at most one open appetite.

## Running it

The flow is **skills you name in conversation**; agents are selected or dispatched depending on
the harness. Install first (`npx bokata@latest install`), then:

| Step | You say | Produces |
|---|---|---|
| Shape | "Shape this idea: …" (loads `bokata-shape`) | `pitch.md` |
| Feature map (L initiatives) | "bokata-feature-map <slug>" | `features.md`; the dashboard is drawn by the `bokata-render` script |
| Appetite | "bokata-slice <slug> \"<appetite>\"" — say what you want, pick its features | `appetites/<nn>-<name>.md` (bites and proposed slices, no specs) + folder `<nn>-<name>/` |
| Continue | "bokata-slice \"<appetite>\" --from <nn>" — adopt the leftover of a done appetite | a new appetite with the bites you picked, no skeleton; the old one keeps what it built |
| *Review* | Edit the proposed slices in the index: move bites, add or drop, reorder rows; then `bokata-slice <nn> --check` | the roadmap you want |
| Slice | "bokata-spec" (the next one), "bokata-spec 3" (Slice 3) or "bokata-spec F1-b F2-c" (a new one from those bites) — you approve its ACs | `appetites/<nn>-<name>/slice-<n>.md` with `State: specified`; the Slice in the index |
| Plan | In your harness's plan agent: "bokata-plan docs/initiatives/<slug>/appetites/<nn>-<name>.md" | checklists in `plan.md`, `State: planned` in the Slice's file |
| Build | Run `code-executor` with the hand-off line the plan printed | commits, checkboxes, story map kept current |
| Check | "bokata-status <slug>" | phase, next step; redraws the story map if it lags |
| Done | "bokata-slice <nn> --done" | `Status: done` |

The story map has no step of its own: the skills above and `code-executor` run the
`bokata-render` script (instant, no model) whenever the markdown changes.

### Per harness

- **OpenCode** — skills read from `.agents/skills/`; agents install to `.opencode/agents/`.
  Name the skill in the session. Primary-capable agents (`code-executor`) appear in the agent
  switcher (Tab); `mode: subagent` agents (the trio, `feature-slicer`, `design-reviewer`)
  never do — the session dispatches them itself. Headless:
  `opencode run --agent code-executor "Build slice 1 of docs/initiatives/<slug>/appetites/01-<name>.md"`
- **Claude Code** — skills install to `.claude/skills/` (invoke by name or `/bokata-shape`);
  agents to `.claude/agents/`. The session spawns subagents by name. Headless:
  `claude --agent code-executor "Build slice 1 of the appetite …"`
- **Codex** — agents install to `.codex/agents/*.toml`; skills read from `.agents/skills/`.
  Ask in plain language ("use the code-executor agent to build slice 1 of the appetite …"); `/agent` switches
  between agent threads.
- **Cursor** — skills in `.cursor/skills/`, agents in `.cursor/agents/`; pick the agent from
  Cursor's selector or name the skill in chat.

### Orchestrators

Slices marked `Parallel-safe: yes` can run in separate worktrees at the same time.

- **Orca** — spawn the executor in a fresh worktree with the hand-off line:
  `orca worktree create --name <task> --no-parent --agent codex --prompt "<hand-off line>" --json`
  (or `--agent claude`). For a worktree that already exists:
  `orca agent launch --agent codex --worktree <id> --prompt "<hand-off line>"`.
- **Herdr** — split a pane, start the agent in it, and send the line:
  `herdr pane split --current --direction right --cwd "$PWD" --no-focus` →
  `herdr agent start executor --kind codex --pane <id>` →
  `herdr agent prompt executor "<hand-off line>" --wait`
- **Plain terminals** — open a worktree and run your harness's headless command with the
  hand-off line.

## Install details

- Skills are copied once to `.agents/skills/` and **symlinked** from `.claude/skills/` and
  `.cursor/skills/`. OpenCode and Codex read `.agents/skills/` directly.
- Agents are generated per harness from one neutral source: `.claude/agents/*.md`,
  `.opencode/agents/*.md`, `.codex/agents/*.toml`, `.cursor/agents/*.md`.
- The model of each role (`trio`, `executor`, `reviewer`) is asked at install time and saved in
  `.bokata.json`; change it there and run `sync`.
- Re-running `install` is safe. It also removes the commands bokata 2.x installed. (2.x also wrote
  `~/.codex/prompts/bokata-*.md` globally; delete those by hand if you used Codex.)
