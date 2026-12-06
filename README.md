# Bokata

**Shape, slice and build in small steps.** A small, configurable set of agent skills for
Claude Code, OpenCode, Codex and Cursor, built on Teresa Torres' Product Trio.

Big features fail in a predictable way: you specify everything up front, build layer by layer,
and learn that something was wrong only when the last layer lands. Bokata does the opposite. It
cuts the work into **thin vertical slices that run end to end**, grows them **one increment at a
time**, and writes the detailed spec **only for the increment you are about to build**.

Built on Teresa Torres' Product Trio, Ryan Singer's *Shape Up*, Gojko Adzic's the hamburger method and *Fifty Quick Ideas to Improve Your User Stories,* Jeff Patton's story mapping, Kent Beck's TDD and more: see [Sources](#sources).

```
shape  →  feature map  →  slice       →  inc           →  plan       →  code (TDD)
pitch     features        a proposal:    one increment:    checklist     commits
                          bites and      concrete ACs
                          a roadmap      you approve
```

- **Skills only, no commands.** Every phase is a skill you invoke by name. Use all of them or
  just the ones you want.
- **Spec-first, code as truth.** The documents bokata writes are working material for the
  initiative at hand. Delete them when it ships and nothing is lost: the tests describe the
  behaviour and the ADRs record the *why*.
- **Product Trio** (PM, Designer, Engineer) subagents review approaches, features and slices
  in parallel; you coordinate and decide.
- **Agnostic.** Output folder, templates and the method skills (grill, domain, code, refactor)
  are set in `.bokata.json`. Orchestration (Orca, tmux, plain terminals) stays yours.

**Quick index**

| I want to… | Go to |
|---|---|
| See what each skill does, how and why | [What happens at each step](#what-happens-at-each-step) |
| Check what it reads, writes and costs before adopting it | [What it touches in your project](#what-it-touches-in-your-project-and-what-it-costs) |
| Change a method, a template, a path or a model | [What you can configure](#what-you-can-configure) |
| Install it | [Install](#install) |
| Understand the levels (initiative, slice, increment, bite) | [The idea, with one example](#the-idea-with-one-example) |
| See the visual board | [The story map](#the-story-map) |
| Pick a path by size (S, M, L) and see the lifecycle | [How it flows](#how-it-flows) |
| Learn the method (vertical slicing, iterative vs incremental) | [The method](#the-method-vertical-slicing-iterative-and-incremental) |
| Know whose ideas it is built on | [Sources](#sources) |
| Go deeper (per-skill pages, reference, config) | [Going deeper](#going-deeper) |

## What happens at each step

Every step is a skill you name in conversation. This is what each one does, how, and why it is
built that way. (Terms such as *bite* or *walking skeleton* are explained in
[The idea](#the-idea-with-one-example) below; each skill has an exhaustive page in
[docs/skills.md](docs/skills.md).)

### Three habits shared by every step

- **A Product Trio reviews, you decide.** Where a decision is hard to reverse, three subagents
  read the same material in parallel, each from one lens: the **Product Manager** (value and
  viability), the **Designer** (UX/UI craft and states) and the **Engineer** (feasibility and
  technical sustainability). The main thread acts as a *neutral coordinator*: it applies what
  does not conflict, settles factual disagreements against the pitch, the code or the ADRs, and
  brings you only the genuine trade-offs, **all at once**, as one numbered decision with each
  lens's position and a recommended default.
- **It asks in rounds, and only where it is blocked.** Questions come together, numbered, each
  with a recommended answer worded so that "yes" accepts it. It reads the code before asking
  what the code already says, and skips whatever your pitch or spec has already settled.
  Facts come from the code; decisions are yours.
- **Explore wide, commit late.** Options are generated generously, pruned with a stated reason
  and specified only when picked. Subagents receive file paths, never pasted content, and the
  visual story map is drawn by a script, not by a model.

### 1. `bokata-shape` — decide what to build → `pitch.md`

- **Based on.** Ryan Singer's *Shape Up* (pitch, breadboards, fat-marker sketches, rabbit holes,
  no-gos) and Teresa Torres' Product Trio, which reviews the approaches.
- **What.** Turns a raw idea into a *pitch*: the narrowed problem, the chosen approach, rabbit
  holes, no-gos, a one-line ambition and a size (S, M or L).
- **How.** A grill interview narrows the problem until two people would sketch the same
  solution space, always returning to Shape Up's question, "what is the specific situation where
  the current way fails?". Glossary terms and ADRs are written as they settle. Then it sketches
  2–3 approaches as Mermaid *breadboards* (a rough low-fi HTML sketch only when layout is part
  of the decision), runs one Trio pass over them, and lets you choose the approach, the cuts
  and the no-gos.
- **Why.** Shaping before slicing means the team solves the right, bounded problem. There are no
  time estimates: the *ambition* line ("minimum a coach can use in a real match") is the
  tie-breaker when two solutions compete.
- **Configurable.** The grill method (`methods.grill`, default `grill-with-docs`) and the
  domain method (`methods.domain`, default `domain-modeling`; `null` skips the domain passes) are
  skills you can swap for your own. Also the pitch template (`templates.pitch`), where your
  constitution, glossary and ADRs live (`memory.*`) and the trio's model.

### 2. `bokata-feature-map` — map the whole journey (L only) → `features.md`

- **What.** Breaks a large initiative into *Features* (`[Actor] [Verb] [Object]`) and *User Tasks*
  (`[Verb] [Object]`), each with functional acceptance criteria.
- **How.** It uses Jeff Patton's story-mapping backbone and asks only about the gaps your pitch
  leaves. The Trio reviews the backbone; then each lens contributes *Rules* (not scenarios) and
  an Example Mapping pass turns them into short WHEN/THEN scenarios. A domain pass checks every
  word against your glossary. A *System Task* is kept only when it is an autonomous transition,
  never as a reaction to something the user already does.
- **Why.** "Mile wide, inch deep": see the whole scope before drilling into any part. Functional
  ACs state each rule once, independent of how you later slice the work.
- **Configurable.** The domain method, the `features` template, the trio's model and
  `story_map` (`false` writes markdown only, with no HTML board).

### 3. `bokata-slice` — cut thin, end to end → a proposal

- **What.** Takes 1–4 Features and produces the *backlog of bites* plus a *proposed roadmap* of
  increments, the walking skeleton first. It writes **no specs**: you review the roadmap and edit
  it by hand.
- **How.** One `feature-slicer` subagent per Feature, in parallel, works in four phases. It cuts
  each User Task into **Steps** (one responsibility, one layer). It writes **3+ options per
  Step**, cheapest first, using at least two of 16 splitting strategies drawn from Richard
  Lawrence's story-splitting patterns, Gojko Adzic's hamburger method, Mike Cohn's SPIDR and
  linguistic cues, and always including a cheap one (a manual crutch, fake data, zero/one/many).
  It checks coverage against the functional ACs, picks the walking skeleton, then **prunes** each
  discarded option with a reason (`obsolete`, `dominated`, `filler`, `contradicts`) and groups
  the rest into INVEST bites (Bill Wake) titled in the user's language. A mechanical gate counts
  everything before the Trio reviews the full traces and the bites; real trade-offs come to you.
- **Why.** Exploring is wide so nothing cheap is missed, while the backlog stays narrow: you read
  ten bites, not a hundred option IDs. The whole trace is written out, so every drop can be
  audited and challenged.
- **Configurable.** The `slice` template and the trio's model (the slicers use it too).
  **One run creates one slice**: you pick the 1–4 Features still free, and run `bokata-slice`
  again for the next slice (`01`, `02`, `03`…). You never create a slice by hand; what you edit
  by hand is its roadmap of increments.

### 4. `bokata-inc` — specify one increment → `inc-<n>.md`

- **What.** Commits to one increment (the next, `bokata-inc 3`, or bites you name) and writes
  its concrete acceptance criteria in Given/When/Then, which **you approve**.
- **How.** It checks that the bites are free and their dependencies met, and that Inc 1 covers
  every User Task. It re-prunes whatever the increment makes obsolete, but never an option an
  increment has taken. The Trio contributes rules *respecting each option's shortcut* (a faked
  option gets scenarios for what the user sees, not for the real thing). Then the AC skill
  writes the scenarios with concrete data: happy path, edge cases, boundaries, errors,
  permissions. It writes a *draft* and waits for your approve / change / cancel.
- **Why.** Specs go stale and you may never build that increment, so they are written *just in
  time*, only for what you are about to build. The approval gate is the last point where a wrong
  scenario is cheap.
- **Configurable.** The domain method and the trio's model.

### 5. `bokata-plan` — turn it into a checklist → `plan.md`

- **What.** A contract for your harness's own plan mode: it turns a *specified* increment into
  a checklist. It refuses an increment that is not specified yet.
- **How.** The first step is the increment's **acceptance test**, at the highest seam the unit
  runner reaches cheaply. Every other step is one small, tested change that ends in a commit
  and names the scenario it proves. Shortcuts are respected (a "hardcoded list" is built
  hardcoded). Increments that touch disjoint files are marked `Parallel-safe`, and decisions
  only you can make are asked in one round.
- **Why.** The executor is often a different tool and model, so the plan fixes where it lands
  and in what shape. It is temporary: deleted when the increment is done.
- **Configurable.** Mostly nothing: it follows your harness's plan mode. The domain method is
  loaded only when the plan needs a concept the glossary lacks.

### 6. `code-executor` with `bokata-tdd` — build it → commits

- **What.** Builds the planned increment in small committed steps and checks the plan off.
- **How.** An acceptance test comes first, committed as an expected failure. Then each step is
  strict TDD: one failing test, the minimum code, a separate refactor, a verification run and
  one Conventional Commit. Evidence rules apply: prove the RED in the commit body, never commit
  red, record real gate output. A `design-reviewer` subagent reviews each non-trivial diff with
  `bokata-refactor` (Kent Beck's four rules of simple design, *Tidy First?* tidyings, Fowler's
  code smells). The executor never pushes, and it stops and asks when a scenario, an ADR and
  the plan disagree.
- **Why.** Small, proven steps keep the code the source of truth and make an increment
  reviewable commit by commit.
- **Configurable.** The code method (`methods.code`, default `bokata-tdd`), the refactor method
  (`methods.refactor`, default `bokata-refactor`), your own coding rules (`memory.standards`, which
  always win over any method) and the executor and reviewer models.

### Around the flow: `bokata-status` and `bokata-render`

- **`bokata-status`** (read-only) tells you the phase, each increment's state, open unknowns and
  the next step.
- **`bokata-render`** (a script, no model) draws `story-map.html` from the markdown: instant,
  deterministic and reproducible. See [The story map](#the-story-map).

## What you can configure

Everything is optional and lives in `.bokata.json` (defaults in
[docs/configuration.md](docs/configuration.md)); `npx bokata sync` regenerates the agents after
you edit it.

| You can change | Key | Example |
|---|---|---|
| **The method behind a job** | `methods.grill`, `domain`, `code`, `refactor` | Your own interview style in `bokata-shape`, your own TDD flavour in the executor |
| **Where your project memory lives** | `memory.constitution`, `glossary`, `standards`, `adrs`, `adr_template` | `docs/adr/` instead of `docs/adrs`; your own ADR template |
| **The shape of the documents** | `templates.pitch`, `features`, `slice` | Point to your own pitch template |
| **Where initiatives are written** | `docs` | `specs/` instead of `docs/initiatives/` |
| **The story map** | `story_map`, `--lang en` or `es` | Turn the HTML board off; render it in Spanish |
| **The model of each role, per harness** | `models.<harness>.trio`, `reviewer`, `executor` | A strong planner for the trio and reviewer, a cheaper coder for the executor; `null` = the harness default |
| **Which harnesses are installed** | `npx bokata install --claude --opencode …` | Claude Code and OpenCode only |

A swapped method only has to do its slot's job: bokata keeps the output contract, the paths and
the formats, and your constitution and coding standards win over any method.

## What it touches in your project, and what it costs

Useful to know before you adopt it:

- **The installer is local.** It copies skills to `.agents/skills/`, symlinks them into
  `.claude/` and `.cursor/`, generates the agents of each harness and writes `.bokata.json`. It
  writes nothing outside the project and makes no network calls.
- **It reads your project's memory**, if the files exist: `CONSTITUTION.md`, `GLOSSARY.md`,
  `CODING_STANDARDS.md`, `AGENTS.md`, your ADRs and, always, the code. A missing file is skipped,
  never created empty.
- **It grows a glossary and ADRs for you.** While you shape, map and specify, the *domain* method
  challenges your words: a term your glossary lists under *Avoid* is replaced, two words for one
  concept (or one for two) are put to you, and a new concept is named **with you** and added to
  `GLOSSARY.md`, which is created the first time a term settles. Later skills then use those words
  in names, scenarios and plan steps. An ADR is offered only when a decision is hard to reverse,
  surprising without context and the result of a real trade-off.
- **Its working documents live in one folder** per initiative (`docs/initiatives/<slug>/`:
  `pitch.md`, `features.md`, `slices/`, `plan.md`, `story-map.html`). They are temporary: delete
  them when the initiative ships and the tests and the ADRs remain.
- **It does not touch git beyond the code.** `code-executor` makes one Conventional Commit per
  step with explicit paths. It never pushes, stashes, amends or rebases.
- **Cost scales with subagents.** Shape runs one Trio pass (3 subagents); feature-map two (6);
  slice runs one slicer per Feature plus one Trio pass; inc one Trio pass (3); the executor adds
  a reviewer on non-trivial steps. Rendering, validation and status cost nothing. If your harness
  has no subagents, the lenses run one after another in the main thread.
- **Honest limits.** "Read-only" agents have no edit tool, but they keep a shell; their
  instructions forbid writing files and the harness does not enforce it. The default grill and
  domain methods are third-party skills you install yourself (or replace). Cursor's agent format
  is generated on a best-effort basis.

## Install

```bash
npx bokata@latest install          # detects .claude/ .cursor/ .opencode/ .codex/
npx bokata@latest install --claude --opencode
npx bokata@latest sync             # regenerate agents after editing .bokata.json
```

Skills are copied once to `.agents/skills/` and symlinked into `.claude/` and `.cursor/`;
agents are generated per harness from one neutral source. Re-running `install` is safe. The
default grill and domain methods are
[`grill-with-docs` and `domain-modeling`](https://github.com/mattpocock/skills) by Matt Pocock:
install them with their own installer or point `methods.grill` / `methods.domain` elsewhere
([configuration](docs/configuration.md)).

## The idea, with one example

Say you have a video-analysis app where users draw annotations on moments of a clip. The
initiative is **"download a clip with its annotations burned in"**: today "Download" returns the
plain video and the drawings are lost. Bokata works on it in levels, from the *why* down to the
pieces you actually build:

| Level | It answers | In the example |
|---|---|---|
| **Initiative** | Why are we doing this, and what is out? | `pitch.md`: a user wants to take an annotated clip to a room with no internet, or into a video editor. Chosen approach: render in the browser, no new server. Out: sharing links, editing annotations from the export. |
| **Feature** | What can the user achieve? | *Download an annotated video*, split into User Tasks: start the download, follow the progress, cancel it, receive the file, recover from a failure. |
| **Slice** | Which part do we make work, end to end? | Slice 01 takes that feature and aims to make the download usable. It stays open until **you** say it is enough. |
| **Increment** | What can the user see or do that is new? | **Inc 1**, the *walking skeleton*: press Download and get an MP4 with each annotation drawn and held for 5 seconds. **Inc 2**: a real progress percentage. **Inc 3**: recover from a failure. |
| **Bite** | What is the smallest worthwhile piece to pick? | "Show the progress as a percentage", "Retry or download without annotations". An increment is made of one or more bites. |

Underneath the bites sits the explored space. Each User Task is cut into **Steps** (one
responsibility, one layer), and each Step has **options**, three or more ways to do it, cheapest
first. For *Follow the progress*, the Step "show the progress" has the options: a spinner → a
percentage → a percentage with named phases ("Preparing…", "Creating the video…") → the
percentage in the browser tab title. Options are explored widely and then **pruned**, and every
drop gets a reason: "email me when it is ready" is dropped as `contradicts`, because the pitch
chose to render in the browser, with no server to send mail from. What survives is grouped into
bites, so you read a handful of bites instead of a hundred option IDs.

```
Initiative ─ pitch.md
 └ Feature ─ User Tasks · functional ACs (the rule, before any slicing)
    └ Slice ─ 1–4 features, cut so that it works end to end
       ├ Steps → options → prune → Bites   (the backlog)
       └ Increments                        (a roadmap of bites, edited by you)
            └ concrete ACs (Given/When/Then) — written only when the increment is picked
                 └ plan checklist → TDD commits → done
```

A feature belongs to one slice only, and `bokata-slice` creates **one slice per run**: you pick
the 1–4 Features that make sense together, and run it again for the next group. What grows
inside a slice are its *increments*, not more slices. Nothing is built, and no detailed AC written,
until you pick an increment.

### What a roadmap looks like

After `bokata-slice`, the example slice is a short table you can edit by hand. Nothing is specified
yet:

| Inc | Outcome | Bites |
|---|---|---|
| **1 — Walking skeleton** | Press Download on an annotated clip and get an MP4 with each annotation drawn and held for 5 s, with the original audio. Cancel works; a failure shows an error. Progress is a plain spinner. | F1-w1 … F1-w4 |
| **2 — Look like the app** | Annotation text uses the same font as in the app, and the file is named after the clip. | F1-m, F1-p |
| **3 — Recover** | After a failure the dialog stays open: retry, or download without annotations. | F1-t |
| **4 — Progress and responsive cancel** | A percentage that advances, and cancelling frees the computer at once. | F1-e, F1-i |
| **5 — Browsers that cannot render** | They get the plain MP4 with a notice that says why and how to get the annotations. | F1-a, F1-d |
| *Backlog* | Progress in the tab title, a share sheet on mobile, a choice of hold time… | untaken bites |

You specify Inc 1, build it, learn from it, and only then specify Inc 2, so a change of mind costs
a table edit. If after Inc 5 the users are happy, you run `bokata-slice 01 --done` and the backlog
stays untouched. A bigger initiative looks the same: say a turn-based mobile game, with seven
features and three slices, each with its own roadmap.

## The story map

`bokata-render` reads the markdown of an initiative and produces a single, self-contained
`story-map.html`: no external CSS, JS, fonts or images, no model call. It is generated
automatically by the skills and `code-executor` whenever the markdown changes, or on demand with
`npx bokata render docs/initiatives/<slug>`. Open it in any browser.

The page is a small SPA routed by the URL hash. Five views, one file:

| View | Hash | Shows |
|---|---|---|
| **Map** | `#/` | The story map: Features and User Tasks as columns, a band per increment with the bites that live in it, and a Backlog band of untaken bites. Zoom (L/M/S/XS), filters by state and priority, fold features, hide empty columns, minimap to pan. |
| **Increment** | `#/inc/<slice>-<n>` | Outcome, bites, features and User Tasks it touches, pending, unknowns, the full Gherkin scenarios and the body of `inc-<n>.md`. |
| **Bite** | `#/bite/<key>` | The *layers*: every Step that the bite crosses, and next to each Step the options it offers, coloured by which bite takes them (this one highlighted, the others as links). Shows what the user gets, how it is checked, and what was pruned. |
| **User Task** | `#/ut/<id>` | What bites and increments cover it, and the full options of each Step — the place to decide which options become the next bite. |
| **Feature** | `#/feature/<code>` | Its User Tasks, the bites that anchor on them, and the increments that touch the Feature. |

Click any card, label or header to drill down; breadcrumbs bring you back. The page is bilingual
(`--lang en` or `es`), and the UI state (zoom, collapsed features, minimap) is kept in
`sessionStorage` so it survives a reload.

**The map.** Features as colour-coded columns, User Tasks underneath, a band per increment with
its bites, and a Backlog of untaken ones:

![The story map — map view](docs/images/story-map/story-map-main.png)

**The bite — layers view.** Every Step that the bite crosses, with the options it offers. The
options of *this* bite are highlighted; the ones taken by other bites are shown as links; the
pruned ones are crossed out:

![The story map — bite layers](docs/images/story-map/story-map-bite-layers.png)

**The increment.** Outcome, bites, User Tasks, pending, unknowns, and the full Gherkin detail
behind a collapsible:

![The story map — increment detail](docs/images/story-map/story-map-increment-detail.png)

**The User Task.** What bites and increments cover it, and the full options of each Step — the
place where bites are chosen:

![The story map — User Task](docs/images/story-map/story-map-user-task.png)

**The Feature.** User Tasks, bites, and increments that touch it:

![The story map — Feature](docs/images/story-map/story-map-feature.png)

## How it flows

`bokata-shape` proposes the size; you confirm it.

| Size | Path |
|---|---|
| **S** — a fix or tweak | plan mode → `bokata-tdd` (no documents) |
| **M** — one clear feature | `bokata-shape` → `bokata-slice` → `bokata-inc` → `bokata-plan` → `code-executor` |
| **L** — several features | `bokata-shape` → `bokata-feature-map` → `bokata-slice` (1–4 features) → `bokata-inc` → `bokata-plan` → `code-executor` |

Each skill is described under [What happens at each step](#what-happens-at-each-step).

Every increment, the walking skeleton included, goes through the same loop:

```
proposed  →  specified  →  planned  →  building  →  done
 slice        inc            plan        executor     executor
(you edit)   (you approve                            
              the ACs)
```

When you decide the slice is enough, run `bokata-slice <nn> --done`. The full command reference,
the agents, the files each skill writes and how to run each harness are in
[docs/reference.md](docs/reference.md).

## The method: vertical slicing, iterative and incremental

This section is the *why* behind the levels. You do not need it to run the skills, but it is the
quickest way to learn the practice bokata automates.

### Vertical, not horizontal

A **horizontal** split cuts by technical layer: first the database, then the API, then the
screens. Nothing works until the last layer lands, and you learn nothing until then. A
**vertical** slice cuts through every layer for a thin piece of behaviour, so it works end to end
and can be shown, tested and corrected. Jeff Patton calls the first one a *release slice* of the
story map and Alistair Cockburn a *walking skeleton*: the thinnest thing that really runs from the
user's action to the stored result.

*In the example:* "build the rendering engine, then the progress API, then the download dialog" is
horizontal. Inc 1 is vertical: pressing Download produces a file that really carries the
annotations, with a plain spinner and no polish, and you can already demo it.

### Iterative and incremental are two different moves

They are often used as one word. They are not (Cockburn, *Using Both Incremental and Iterative
Development*; Larman and Basili, *Iterative and Incremental Development: A Brief History*):

| | Incremental | Iterative |
|---|---|---|
| Strategy | **Staging**: grow the product piece by piece, each piece finished | **Rework**: come back to something already built and improve it |
| Question | "What do we add next?" | "What did we learn that makes us revisit it?" |
| Patton's picture | Paint the Mona Lisa one finished square at a time | Sketch the whole Mona Lisa, then refine it in passes |
| In bokata | `bokata-inc` specifies the next increment | Reopening a slice, or a new increment that takes a better option of a Step already built |

Bokata has **no "iteration" level** on purpose. An iteration is a unit of *time* (a Sprint, a
Shape Up cycle) and bokata plans *scope*. A time box can finish half an increment or three, and
mixing the two makes the plan depend on the calendar. Iterating is something you *do* to a slice,
not a layer it contains.

### How a slice lives

1. **A slice is the minimum that works.** Its Inc 1 is the thinnest version that goes end to end:
   fake or hardcoded where that is cheaper, but the whole path runs.
2. **Increments thicken the slice.** Each one adds something the user can see or use. If a group
   of bites cannot be used or shown on its own, it is part of an increment, not one. Increments
   are *proposed* all at once, as a roadmap you can rearrange, and *specified* one at a time, so a
   change of mind costs a table edit and not a rewrite of ACs.
3. **Enough is a valid ending.** You will often stop with bites left in the backlog because the
   initiative does not need them (say, progress in the tab title or a share sheet on mobile). That is the *appetite* of
   Shape Up and Patton's "build less, learn more". Nothing is lost: the untaken bites stay in the
   backlog and on the story map as dashed cards.
4. **You can go back.** If what you learn says a slice needs more, set it `Status: open` again and
   specify more increments. Never open a second slice for the same Feature.
5. **Another slice, another cut.** When the first slice works, the next one takes other Features
   and starts with its own thin skeleton.

### Two depths of acceptance criteria

- **Functional ACs** describe the rule per Feature, before any slicing, and never depend on an
  increment: "downloading a clip with annotations produces a video that shows them".
- **Concrete ACs** (Given/When/Then, edge cases, errors) are written for **one increment** and only
  for what its options promise. If Inc 1 shows a plain spinner, its scenarios cover the spinner, not a
  percentage that advances. `bokata-inc` writes them, and writing them earlier is waste, because
  you may never build that increment.

**Proposing is not committing.** `bokata-slice` proposes increments and `bokata-inc` commits to
one. Between the two, the roadmap is plain markdown you can rearrange, and
`bokata-slice <nn> --check` validates your edits.

### Rules of thumb

- If you cannot demo it, it is not an increment.
- A bite belongs to one User Task. If it touches several, it is too big: split it per User Task.
- Prefer the cheapest option that still makes the path run, then thicken. Replace "later" with the
  name of the bite that will do it.
- Do not size in days. "Simplest" means fewest dependencies, least infrastructure, most reversible.
- Do not write ACs for increments you have not picked.
- Treat `done` as "enough for now", not "everything built".

**Further reading.** Jeff Patton, *User Story Mapping* · Alistair Cockburn, *Using Both
Incremental and Iterative Development* · Craig Larman and Victor Basili, *Iterative and
Incremental Development: A Brief History* · Gojko Adzic, "Splitting User Stories — the hamburger
method" · Richard Lawrence, *Patterns for Splitting User Stories* · Ryan Singer, *Shape Up* ·
Bill Wake, *INVEST in Good Stories*.

## Sources

Bokata packages other people's ideas; these are the ones it leans on.

- **Teresa Torres**, the Product Trio (continuous discovery).
- **Ryan Singer**, *Shape Up*: pitches, breadboards, fat-marker sketches, rabbit holes, no-gos,
  appetite.
- **Jeff Patton**, *User Story Mapping*: backbone, release slices.
- **Alistair Cockburn**, walking skeleton; incremental and iterative development.
- **Richard Lawrence**, *Patterns for Splitting User Stories*; **Gojko Adzic**, the hamburger
  method and *Fifty Quick Ideas to Improve Your User Stories*; **Mike Cohn**, SPIDR.
- **Bill Wake**, INVEST.
- **Matt Wynne**, Example Mapping; **Dan North**, Given/When/Then, for the acceptance criteria.
- **Kent Beck**, TDD, the four rules of simple design and *Tidy First?*; **Martin Fowler**,
  *Refactoring* and code smells.
- **Matt Pocock**, `grill-with-docs` and `domain-modeling`, the default grill and domain methods.

## Going deeper

- [docs/skills.md](docs/skills.md): every skill in depth: how it works step by step, what it
  reads and writes, the rules it enforces, why, and the sources behind it.
- [docs/reference.md](docs/reference.md): the quick tables: agents, the files of an initiative,
  increment states, how to run each harness and orchestrator.
- [docs/configuration.md](docs/configuration.md): `.bokata.json`, swapping methods, default models.

## Development

```bash
npm test      # installer tests (node:test, no dependencies)
```

## License

MIT
