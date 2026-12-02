# Bokata

**Shape, slice and build in small steps** — a small, configurable set of agent skills for
Claude Code, OpenCode, Codex and Cursor, built on Teresa Torres' Product Trio.

```
shape  →  feature map  →  slice      →  inc          →  plan       →  code (TDD)
pitch     features        bites and     one increment:   checklist     commits
                          a roadmap     bites + ACs
```

- **Skills only, no commands.** Every phase is a skill you invoke by name. Use all of them or
  just the ones you want.
- **Spec-first, code as truth.** The documents bokata writes are working material for the
  initiative at hand. Delete them when it ships and nothing is lost: the tests describe the
  behaviour, and the ADRs record the *why*.
- **Product Trio** (PM, Designer, Engineer) subagents review approaches, features and slices
  in parallel; you coordinate and decide.
- **Agnostic.** Output folder, templates and the method skills (grill, domain, code,
  refactor) are set in `.bokata.json`. Orchestration (Orca, tmux, plain terminals) stays yours.

## Install

```bash
npx bokata@latest install          # detects .claude/ .cursor/ .opencode/ .codex/
npx bokata@latest install --claude --opencode
npx bokata@latest sync             # regenerate agents after editing .bokata.json
```

- Skills are copied once to `.agents/skills/` and **symlinked** from `.claude/skills/` and
  `.cursor/skills/`. OpenCode and Codex read `.agents/skills/` directly.
- Agents are generated per harness from one neutral source: `.claude/agents/*.md`,
  `.opencode/agents/*.md`, `.codex/agents/*.toml`, `.cursor/agents/*.md`.
- The model of each role (`trio`, `executor`, `reviewer`) is asked at install time and saved
  in `.bokata.json`; change it there and run `sync`.
- Re-running `install` is safe. It also removes the commands bokata 2.x installed. (2.x also
  wrote `~/.codex/prompts/bokata-*.md` globally; delete those by hand if you used Codex.)
- The default grill and domain methods are [`grill-with-docs` and
  `domain-modeling`](https://github.com/mattpocock/skills) by Matt Pocock. Install them with
  their own installer, or point `methods.grill` / `methods.domain` elsewhere (see
  [Methods](#methods)).

## The flow

| Size | Path |
|---|---|
| **S** — a fix or tweak | plan mode → `bokata-tdd` (no documents) |
| **M** — one clear feature | `bokata-shape` → `bokata-slice` (single mode: the pitch is the one feature; the bite-sized backlog lives in the slice) → `bokata-inc` → `bokata-plan` → `code-executor` |
| **L** — several features | `bokata-shape` → `bokata-feature-map` → `bokata-slice` (1–4 features) → `bokata-inc` → `bokata-plan` → `code-executor` |

`bokata-shape` proposes the size; you confirm it. After the slice, every increment — the Walking
Skeleton too — goes through the same loop: `bokata-inc` → `bokata-plan` → `code-executor`.

### Skills

| Skill | What it does | Writes |
|---|---|---|
| `bokata-shape` | Grill (the configured method) + Shape Up shaping: narrow the problem, 2–3 approaches as Mermaid breadboards (low-fi HTML sketch when layout matters), one trio pass, rabbit holes and no-gos | `pitch.md` |
| `bokata-feature-map` | Features Backbone + functional ACs with the trio; asks only about gaps in its input | `features.md` + the initiative's `story-map.html` dashboard (drawn by the `bokata-render` script) |
| `bokata-slice` | Pick 1–4 features → one `feature-slicer` per feature writes Steps and 3+ options per Step, prunes them (each drop with a reason), and groups the rest into small INVEST bites per User Task → the trio reviews the full trace and the bites → it **proposes** the Walking Skeleton (as skeleton bites) and a roadmap of increments (`### Proposed increments`). **No specs yet**: you review the index and edit it by hand — move bites between increments, add or drop, reorder. `--check` validates it; `--done` marks the slice done | `slices/<nn>-<name>.md` (the index: the backlog of bites and the proposed increments) + `slices/<nn>-<name>/` (`slicing/`, `context.md`, `pruned.md`); a one-line `**Slice:**` summary per feature in `features.md`; the proposed increments and the backlog in `story-map.html` |
| `bokata-inc` | **Specifies one increment**, Inc 1 included: `bokata-inc` takes the next proposed one (the first row), `bokata-inc 3` the one labelled Inc 3, `bokata-inc F1-b F2-c` builds a new one out of those bites (`--slice <nn>` when several slices are open). It re-prunes what the increment makes obsolete, the trio contributes rules, concrete ACs (Gherkin) are written **only for it**, and **you approve them** before anything is planned | `slices/<nn>-<name>/inc-<n>.md` (`State: specified`); the Inc in the index, its bites marked `→ Inc n`, the proposed increments redone |
| `bokata-plan` | A contract for your harness's own plan mode: the plan of a *specified* increment becomes a checklist, starting with its acceptance test (a proposed increment is sent back to `bokata-inc`) | the initiative's `plan.md`; redraws `story-map.html` |
| `bokata-tdd` | Default code method: an acceptance test per increment, then strict small-step TDD with evidence rules | commits |
| `bokata-refactor` | Default refactor method: Kent Beck's four rules of simple design, tidyings, code smells mapped to the move that fixes each | `refactor` commits |
| `bokata-status` | Read-only: phase, open slices, each increment's state (proposed, specified, planned, building, done) and next step, open unknowns, pending checks, each slice's backlog of bites, features not yet sliced; redraws the story map if it lags | — |
| `bokata-render` | Draws `story-map.html` from the markdown with a script — no model: Features and User Tasks as columns, a band of bite cards per increment, a Backlog band, a minimap and a page per increment, bite, User Task and Feature. `--check` validates the markdown. Run by the other skills and `code-executor`, or by you with `npx bokata render <docs>/<slug>` | `story-map.html` |
| `bokata-feature-mapper`, `bokata-feature-slicer`, `bokata-acceptance-criteria` | The methods the phases use; usable on their own | — |

### Agents

| Agent | Role | Access |
|---|---|---|
| `bokata-product-manager` / `-designer` / `-engineer` | Product Trio reviewers (`bokata-slice`) and rule contributors (`bokata-inc`) | read |
| `code-executor` | Builds a slice's planned increment with `methods.code`; checks off `plan.md` as it goes and, when the Inc is done, sets `State: done`, moves what is not in the code to `Pending` and deletes its plan section; never pushes | write |
| `design-reviewer` | Reviews one step's diff with `methods.refactor` and the coding standards | read |
| `feature-slicer` | Loads `bokata-feature-slicer` and slices one feature into Steps and options, writing its output to the one file it is given; `bokata-slice` dispatches one per feature, in parallel | write-own |

**read** means no edit tool, not no shell: read-only agents keep a shell to run read commands, and
their instructions forbid writing files (including `>`, `tee`, `sed -i`); the harness does not
enforce that last part.

During trio reviews the **main thread** is the neutral coordinator: it applies
non-conflicting findings, settles factual conflicts against the artifacts, and escalates
genuine product trade-offs to you as one decision point with a recommended default.

### Hierarchy

```
Initiative (pitch.md)
 └ Features (features.md — the summary: backbone, functional ACs, one Slice line per feature)
    └ Slice (slices/<nn>-<name>.md — a short index; 1–4 features → usable end to end; open until you mark it done)
       ├ Slicing (slices/<nn>-<name>/slicing/F<k>.md — per feature: User Task → Step → options F1-2.3,
       │          with strategy and coverage; pruned with a reason in pruned.md, a target per Step)
       ├ Bites (F1-a… in the index's Backlog: INVEST groups of options per User Task, titled for the
       │        user; the skeleton bites are F1-w1… — they stay in the Backlog while the slice lives)
       ├ Proposed increments (### Proposed increments in the index — the roadmap: the bites grouped into the
       │                      increments to build, Inc 1 first; a proposal you edit by hand, no specs yet)
       └ Increment (slices/<nn>-<name>/inc-<n>.md — one or more bites the user can see; Inc 1 = the
          │         skeleton bites; written by bokata-inc with concrete ACs you approve; proposed → State:
          │         specified | planned | done; Unknowns ▲ / none ▼; Pending = what is not in the code)
          └ Plan steps (in the initiative's plan.md while the Inc is in flight; checked off commit by
                        commit; deleted when the Inc is done)
```

New to slicing? [The method](#the-method-vertical-slicing-iterative-and-incremental) explains why
the levels are these and how a slice grows.

The index is short on purpose, and nothing is said twice: an Inc's outcome and bites live in the
index, its state and decisions in its own file, so `bokata-inc`, the plan and the executor read a few
KB instead of the whole history, and Incs built in parallel worktrees never edit the same file.
`npx bokata render <docs>/<slug>` draws the whole initiative as one page you can open in a
browser, and `--check` validates the markdown.

A feature belongs to one slice only. An **option** is one way to do one Step; a **bite** groups
the options of one or several Steps that make sense together (small, INVEST); an **increment** is
the walking skeleton or one or more bites — whatever lets the user see or do something new.
Options are explored widely and then pruned (`obsolete`, `dominated`, `filler`, `contradicts`),
so you prioritize a handful of bites instead of a hundred option IDs.

**The life of an increment** is one loop, the Walking Skeleton included. `bokata-slice` leaves it
*proposed*: a row of the roadmap, made of bites, with no specs. You review it and edit it by hand if
you want. `bokata-inc` makes it *specified*: it takes the next row, the row you number or the bites
you name, writes its concrete ACs and waits for your approval. `bokata-plan` makes it *planned*,
the executor builds it and sets it *done*, and you call `bokata-inc` again. When you are done with
the slice, `bokata-slice <nn> --done`.

| State | What it is | Who moves it | Where it lives |
|---|---|---|---|
| **proposed** | a row of the roadmap: some bites, a name, a reason; no specs | `bokata-slice` writes it, **you edit it** | `### Proposed increments` in the slice index |
| **specified** | its bites are fixed and its concrete ACs are approved | `bokata-inc` (you approve the ACs) | `inc-<n>.md` (`State: specified`) + the Inc in the index |
| **planned** | it has a checklist, starting with its acceptance test | `bokata-plan` | `plan.md` + `State: planned` |
| **building** | some steps are checked | `code-executor`, commit by commit | derived from `plan.md`; nobody writes it |
| **done** | built; what is not in the code is in `Pending` | `code-executor` | `State: done`; its section of `plan.md` is deleted |

## The method: vertical slicing, iterative and incremental

This section is the "why" behind the [hierarchy](#hierarchy). You do not need it to run the
skills, but it is the quickest way to learn the practice bokata automates.

### Vertical, not horizontal

A **horizontal** split cuts by technical layer: first the database, then the API, then the screens.
Nothing works until the last layer lands, and you learn nothing until then. A **vertical** slice
cuts through every layer for a thin piece of behaviour, so each slice works end to end and can be
shown, tested and corrected. Jeff Patton calls the first one a *release slice* of the story map
and Alistair Cockburn a *walking skeleton*: the thinnest thing that really runs from the user's
action to the stored result.

### Iterative and incremental are two different moves

They are often used as one word. They are not (Cockburn, *Using Both Incremental and Iterative
Development*; Larman and Basili, *Iterative and Incremental Development: A Brief History*):

| | Incremental | Iterative |
|---|---|---|
| Strategy | **Staging**: grow the product piece by piece, each piece finished | **Rework**: come back to something already built and improve it |
| Question | "What do we add next?" | "What did we learn that makes us revisit it?" |
| Patton's picture | Paint the Mona Lisa one finished square at a time | Sketch the whole Mona Lisa, then refine it in passes |
| In bokata | `bokata-inc` specifies the next increment | Reopening a slice, or a new increment that takes a better option of a Step already built |

Bokata has **no "iteration" level** on purpose. An iteration is a unit of *time* (a Sprint, a Shape
Up cycle, XP's weekly cycle) and bokata plans *scope*. A time box can finish half an increment or
three; mixing the two makes the plan depend on the calendar. Iterating is something you *do* to
a slice, not a layer it contains.

### The levels

| Level | It answers | It is | Close relatives |
|---|---|---|---|
| **Initiative** | Why are we doing this, and what is out? | `pitch.md`: the shaped problem, the chosen approach, rabbit holes and no-gos | Shape Up pitch, epic |
| **Feature** | What can the user achieve? | A goal split into User Tasks, with functional ACs (`features.md`) | Story map backbone (Patton) |
| **Slice** | Which part of the map do we make work, end to end? | A horizontal cut over 1–4 Features; open until *you* say it is enough | Release slice (Patton), walking skeleton (Cockburn) |
| **Increment** | What does the user see or do that is new? | A step that thickens the slice: Inc 1 is the skeleton, the rest add to it | Scrum Increment, minimum marketable feature |
| **Bite** | What is the smallest worthwhile thing to pick? | A group of options of one or several Steps that make sense together (INVEST) | User story (Wake's INVEST), Adzic's hamburger layer choices |

Read it top to bottom as **why → what for → where → in what order → which pieces**.

### How a slice lives

1. **A slice is the minimum that works.** Its Inc 1 is the thinnest version that goes end to end
   (the walking skeleton): fake or hardcoded where that is cheaper, but the whole path runs.
2. **Increments thicken the slice.** Each one adds something the user can see or use, made of one
   bite or several. If a group of bites cannot be used or shown on its own, it is part of an
   increment, not one.
   They are *proposed* first, all at once, as a roadmap you can rearrange, and *specified* one at a
   time (`bokata-inc`), so a change of mind costs a table edit and not a rewrite of ACs.
3. **Enough is a valid ending.** You will often stop with increments and bites left in the
   backlog because the initiative does not need them. That is the appetite of Shape Up and
   Patton's "build less, learn more". Nothing is lost: the untaken bites stay in the slice's
   backlog and on the story map as dashed cards. `bokata-slice <nn> --done` records the decision.
4. **You can go back.** If what you learn says an earlier slice needs more, set its `Status: open`
   again and specify more increments with `bokata-inc`. Never open a second slice for the same Feature.
5. **Another slice, another cut.** When the first slice works, the next one takes other Features
   (or other Steps) and again starts with its own thin skeleton.

### From Feature to code: where options, bites and ACs fit

```
Feature ─ User Tasks               what the user wants     functional ACs (a few Requirements)
   └ Step                          one responsibility, one layer
      └ Options  F1-2.1 … F1-2.n   3+ ways to do that Step, cheapest first (the explored space)
           │  prune (obsolete, dominated, filler, contradicts), a target per Step
           └ Bites  F1-a …         the survivors grouped, titled for the user (the backlog)
                │                    proposed increments: the bites grouped into a roadmap — you edit it
                └ Increment        bokata-inc: the bites you pick to build now
                     └ concrete ACs (Gherkin) — written only when the Inc is picked, you approve them
                          └ plan steps → TDD commits → State: done
```

- **Options** are the wide part. A Step is explored with several strategies (Richard Lawrence's
  story-splitting patterns, Gojko Adzic's hamburger method: layers are Steps, the choices in each
  layer are options of rising quality) so the cheap ways are not missed.
- **Pruning** narrows it, and every drop gets a reason, so you read a handful of bites and not a
  hundred option IDs.
- **ACs come in two depths.** *Functional* ACs describe the rule per Feature, before any slicing,
  and never depend on an increment. *Concrete* ACs (Given/When/Then, edge cases, errors) are
  written for **one increment** and only for what its options promise: a fake option gets
  scenarios for what the user sees, not for the real thing. `bokata-inc` writes them, and writing
  them any earlier is waste (you may never build that increment).
- **Proposing is not committing.** `bokata-slice` proposes increments and `bokata-inc` commits to
  one. Between the two, the roadmap is plain markdown you can rearrange; the story map shows it as
  dashed increments and `bokata-slice <nn> --check` validates your edits.
- **Plan and code** only exist while an increment is in flight: the checklist is deleted when it is
  done, because the tests and the code are the record.

### Rules of thumb

- If you cannot demo it, it is not an increment.
- A bite belongs to one User Task. If it touches several, it is too big or badly grouped: split it
  per User Task.
- Prefer the cheapest option that still makes the path run, then thicken. Replace "later" with the
  name of the bite that will do it.
- Do not size in days. "Simplest" means fewest dependencies, least infrastructure, most reversible.
- Do not write ACs for increments you have not picked.
- Treat `done` as "enough for now", not "everything built".

**Further reading.** Jeff Patton, *User Story Mapping* · Alistair Cockburn, *Using Both Incremental
and Iterative Development* · Craig Larman and Victor Basili, *Iterative and Incremental Development:
A Brief History* · Kent Beck, *Extreme Programming Explained* (2nd ed., weekly and quarterly
cycles, incremental design) · Gojko Adzic, *Fifty Quick Ideas to Improve Your User Stories* and
"Splitting User Stories — the hamburger method" · Richard Lawrence, *Patterns for Splitting User
Stories* · Ryan Singer, *Shape Up* · Bill Wake, *INVEST in Good Stories*.

## Running the harness

The flow is **skills you name in conversation**; agents are selected or dispatched depending on
the harness. Install first (`npx bokata@latest install`), then:

| Step | You say | Produces |
|---|---|---|
| Shape | "Shape this idea: …" (loads `bokata-shape`) | `pitch.md` |
| Feature map (L initiatives) | "bokata-feature-map <slug>" | `features.md`; the dashboard is drawn by the `bokata-render` script |
| Slice | "bokata-slice <slug>" — pick 1–4 features | `slices/<nn>-<name>.md` (bites and proposed increments, no specs) + folder `<nn>-<name>/` |
| *Review* | Edit the proposed increments in the index: move bites, add or drop, reorder rows; then `bokata-slice <nn> --check` | the roadmap you want |
| Increment | "bokata-inc" (the next one), "bokata-inc 3" (Inc 3) or "bokata-inc F1-b F2-c" (a new one from those bites) — you approve its ACs | `slices/<nn>-<name>/inc-<n>.md` with `State: specified`; the Inc in the index |
| Plan | In your harness's plan agent: "bokata-plan docs/initiatives/<slug>/slices/<nn>-<name>.md" | checklists in `plan.md`, `State: planned` in the Inc's file |
| Build | Run `code-executor` with the hand-off line the plan printed | commits, checkboxes, story map kept current |
| Check | "bokata-status <slug>" | phase, next step; redraws the story map if it lags |

The story map has no step of its own: the skills above and `code-executor` run the `bokata-render`
script (instant, no model) whenever the markdown changes.

### Per harness

- **OpenCode** — skills read from `.agents/skills/`; agents install to `.opencode/agents/`.
  Name the skill in the session. Primary-capable agents (`code-executor`) appear in the agent
  switcher (Tab); `mode: subagent` agents (the trio, `feature-slicer`, `design-reviewer`)
  never do — the session dispatches them itself. Headless:
  `opencode run --agent code-executor "Build slice docs/initiatives/<slug>/slices/01-<name>.md"`
- **Claude Code** — skills install to `.claude/skills/` (invoke by name or `/bokata-shape`);
  agents to `.claude/agents/`. The session spawns subagents by name. Headless:
  `claude --agent code-executor "Build slice …"`
- **Codex** — agents install to `.codex/agents/*.toml`; skills read from `.agents/skills/`.
  Ask in plain language ("use the code-executor agent to build slice …"); `/agent` switches
  between agent threads.
- **Cursor** — skills in `.cursor/skills/`, agents in `.cursor/agents/`; pick the agent from
  Cursor's selector or name the skill in chat.

### Orchestrators

Increments marked `Parallel-safe: yes` can run in separate worktrees at the same time.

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

## Configuration — `.bokata.json`

Everything is optional; these are the defaults.

```jsonc
{
  "docs": "docs/initiatives",          // where initiative folders go
  "story_map": true,                   // story-map.html dashboard; false = markdown only
  "memory": {                          // long-lived files bokata reads (and shape updates)
    "constitution": "CONSTITUTION.md",
    "glossary": "GLOSSARY.md",
    "standards": "CODING_STANDARDS.md",
    "adrs": "docs/adrs",
    "adr_template": null               // null = bokata's light MADR template
  },
  "templates": { "pitch": null, "features": null, "slice": null },  // your own templates
  "methods": {                         // swap a method skill (see Methods)
    "grill": "grill-with-docs",
    "domain": "domain-modeling",
    "code": "bokata-tdd",
    "refactor": "bokata-refactor"
  },
  "harnesses": [],                     // filled by install
  "models": { … }                      // per harness: trio | reviewer | executor (see below)
}
```

### Methods

Bokata decides **what** each phase produces and **where** it goes; a method skill decides
**how** one job is done. Each slot names a skill, and you swap one by naming another skill in
`.bokata.json` (then `npx bokata sync` so the agents pick it up).

| Slot | Default | Loaded by | The job |
|---|---|---|---|
| `grill` | `grill-with-docs` | `bokata-shape` | Interview the user until the problem is narrow |
| `domain` | `domain-modeling` | `bokata-shape`, `bokata-feature-map`, `bokata-inc`; `bokata-plan` only for a concept the glossary lacks | Challenge terms against the glossary; write glossary terms and ADRs as they settle |
| `code` | `bokata-tdd` | `code-executor` | Turn plan steps into tested commits |
| `refactor` | `bokata-refactor` | `bokata-tdd`, `design-reviewer` | Change structure without changing behaviour, and name what to change |

A replacement only has to do the slot's job. Bokata layers its own rules on top, and they win
over the method's:

- **Paths and formats come from `memory`.** If a method writes `GLOSSARY.md` or numbered
  `docs/adr/` files and your config says otherwise, the config wins.
- **The output contract stays bokata's.** Whatever the code method, the executor checks off
  plan steps commit by commit, fills `Tests:` and keeps `Unknowns` honest.
- **The project wins over every method.** The constitution, `AGENTS.md` and the coding
  standards are read first and override any method.

Set `domain` to `null` to skip the domain passes. Project-specific coding rules do not need a
slot: they live in `memory.standards`, which the executor and the reviewer always read.

### Default models

Planning and analysis (the trio and the design reviewer) get a planning model; writing code
(the executor) gets a coding model. Planning itself runs in your main session — open it with the
planning model of your harness.

| Harness | Plan and analyse (`trio`, `reviewer`) | Write code (`executor`) |
|---|---|---|
| Claude Code | `opus` | `sonnet` |
| OpenCode | `opencode-go/glm-5.3-flash` | `opencode-go/deepseek-v4.1-flash` |
| Cursor | `glm-flash` | `sonnet` |
| Codex | `gpt-5.6-sol` | `gpt-5.6-luna` |

Set a role to `null` to use the harness's own default model instead.

Cursor's agent format is generated on a best-effort basis (`name`, `description`, `model`,
`readonly`); skills work in Cursor either way.

## Upgrading

Re-run `npx bokata@latest install` after every upgrade: it is safe, and it installs the new skills and agents and removes what a version retired. Then, by the version you come from:

**From 3.0.0-beta.5 or earlier:** specifying moved out of `bokata-slice`. The old `--next` flag of
`bokata-slice` is now `bokata-inc`, and Inc 1 goes through it too: a new slice no longer comes with
`inc-1.md` and its ACs, it comes with Inc 1 as the first row of the proposed increments. Re-run
`npx bokata@latest install` to get the new skill. Slices already written keep working: an increment
state called `sliced` is read as `specified`, and the increments already in `## Increments` stay as they are.

**From 3.0.0-beta.3 or earlier:** the story map is now drawn by a script, not by an agent. Re-run `npx bokata@latest install`: it removes the generated `story-map-renderer` agent and the `render` model from `.bokata.json`. The first skill that touches the initiative, or `npx bokata render <docs>/<slug>`, redraws the board; if a slice file breaks the format, the script says which `file:line`.

**Slices written as one file** (every earlier bokata): `bokata render` reads only the split layout
(index + `<nn>-<name>/` folder, see above). Split each slice by hand or with a one-off script: the
`## Slicing` details to `slicing/F<k>.md`, each `### Inc <n>` body to `inc-<n>.md` with a `State:` line,
Pruned to `pruned.md`, the Discovery Context, Notes and Trio notes to `context.md`, and
leave in the index only each Inc's outcome and bites plus the Backlog. Drop the `Plan:` / `Tests:` of
built Incs and keep whatever is not in the code as `## Pending`. (`closed` is still read as `done`.)

**An initiative sliced with bokata ≤ 2.0** (scopes per feature, `Increment options`
in `features.md`): re-run `npx bokata@latest install` so the `feature-slicer` agent is installed,
let the old slices finish as they are, and slice the remaining features with the new
`bokata-slice`. The story map is redrawn from the markdown by the next skill that touches it (or `npx bokata render <docs>/<slug>`).

## Development

```bash
npm test      # installer tests (node:test, no dependencies)
```

## License

MIT
