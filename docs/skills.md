# Skills in depth

The [README](../README.md) says in a few lines what each step does. This page goes one level
down for each skill: **what it is for, how it works step by step, what it reads and writes, the
rules it enforces, and why it is built that way.** For the quick tables (agents, files, states,
how to run each harness) see [reference.md](reference.md).

**Contents:** [Mechanics shared by every skill](#mechanics-shared-by-every-skill) ·
[bokata-shape](#bokata-shape) · [bokata-feature-map](#bokata-feature-map) ·
[bokata-slice](#bokata-slice) · [bokata-spec](#bokata-spec) · [bokata-plan](#bokata-plan) ·
[bokata-tdd and code-executor](#bokata-tdd-and-code-executor) ·
[bokata-refactor and design-reviewer](#bokata-refactor-and-design-reviewer) ·
[bokata-status](#bokata-status) · [bokata-render](#bokata-render) · [Sources](#sources)

---

## Mechanics shared by every skill

### The Product Trio and the neutral coordinator

Teresa Torres' *Product Trio* (product manager, designer, engineer) inspires three read-only
subagents, each with its own lens. They are lenses on the same documents, not three people
in contact with customers, and there is no tester lens:

| Agent | Lens | Looks for |
|---|---|---|
| `bokata-product-manager` | Viability and value | Is it worth it at this ambition? Is the skeleton the minimum that still gives observable value? Does any pruning throw away value? Which bites unlock the most next? |
| `bokata-product-designer` | UX/UI craft | Is the journey coherent? Which user-facing states (empty, loading, error, denied) are missing? Does the skeleton compose into one coherent minimal interface? Do bite titles read on their own? |
| `bokata-product-engineer` | Feasibility and technical sustainability | Which rabbit holes does the real code hide? Is each shortcut reversible? Are dependencies right and acyclic? Does a pruned option break a contract a later bite relies on? |

They are always dispatched **together, in one message, blocking**, so all three have answered
before anything is reconciled; if a harness has no subagents, the main thread runs the three
lenses itself, one pass each, and says so. Each finding is tagged with a **severity**
(`Critical` or `Suggested`) and a **type** (`factual/scope` or `trade-off`).

The main thread is the **neutral coordinator**: it adds no fourth opinion and arbitrates no
product trade-off. Every finding goes into one of three buckets:

1. **Non-conflicting improvement:** applied directly.
2. **Factual or scope conflict:** decidable against an artifact (the pitch, the code, an ADR, the
   constitution). It is resolved against that artifact, and a one-line note records which one.
3. **Genuine product trade-off:** no artifact settles it. All of them are collected first (never
   a drip of questions) and shown as **one numbered decision**, each with both positions
   attributed to their lens, the one-sentence crux, and a **recommended default** (the smaller,
   more reversible option). In non-interactive runs the default is applied and the note carries
   `⚠ flagged for human review`.

**Why:** the lenses disagree productively (value against UX against sustainability), and the
human only has to rule on the disagreements that really need judgment.

### How skills ask

- **In rounds.** Every question that can be asked now is asked together, numbered, each with a
  recommended answer worded so that "yes" accepts it. The skill waits, then asks the next round.
- **Only about gaps.** If the input already settles scope or rules, the skill says so and asks
  only about what is missing. A pitch's chosen approach, cuts and no-gos are never re-opened by
  a later skill; changing one means going back to `bokata-shape`.
- **Facts from the code, decisions from you.** The skill explores the code (read-only explore
  subagent where the harness has one) rather than asking what the code already says.

### Scope decisions defer, they do not delete

When you cut something ("preview only, no sound for now") the cut becomes a **deferred** option:
still listed, still in the backlog, in a bite of its own, so a later slice can pick it up.

### Subagents get paths, never pasted content

A trace can be tens of kilobytes. Coordinators hand subagents the **paths** of the files; the
subagents read them. A slicer writes to the one file it is given and replies in a few lines.

### Methods are slots

`grill`, `domain`, `code` and `refactor` are skills named in `.bokata.json`. Bokata fixes *what*
a phase produces and *where* it goes; the method decides *how*. See
[configuration.md](configuration.md).

### Footprint and guarantees

What bokata reads, writes and guarantees, for anyone evaluating it:

| | |
|---|---|
| **Installer** | Project-local only: copies skills to `.agents/skills/`, symlinks them to `.claude/skills/` and `.cursor/skills/`, generates agents per harness from one neutral source, writes `.bokata.json`. No network calls, nothing outside the project. Re-running it is safe and removes what a version retired. |
| **Reads** | The constitution, glossary, coding standards, ADRs and `AGENTS.md` (paths in `memory`), plus the code. A file that does not exist is skipped, never created empty. |
| **Creates a glossary** | When a term settles during `bokata-shape`, `bokata-feature-map` or `bokata-spec`, the `domain` method adds it to `memory.glossary`, which is created the first time. Only terms, never implementation detail. Its *Avoid* list is applied to every later artifact. |
| **Creates ADRs** | Only when a decision is hard to reverse, surprising without context and the result of a real trade-off, at `memory.adrs` with `memory.adr_template` (a light MADR template by default). |
| **Working documents** | One folder per initiative under `docs`: `pitch.md`, `approaches.md` (optional), `features.md`, `appetites/`, `plan.md`, `story-map.html`. Designed to be deleted when the initiative ships. |
| **Code and git** | Only `code-executor`. One Conventional Commit per step, explicit paths. Never pushes, stashes, amends or rebases. Before each slice's first step it commits an expected-failure acceptance test. |
| **Precedence** | Constitution, `AGENTS.md` and coding standards beat any method; `.bokata.json` paths and formats beat a method's own defaults. |
| **Cost** | Subagents: Shape 3 (one Trio pass) · feature-map 6 (review + rules) · appetite N slicers + 3 reviewers (+ up to two retries per failing trace; `--from` has no slicers) · spec 3 · executor 1 + a `design-reviewer` per non-trivial step. Render, `--check` and status use no model. |
| **Limits** | "Read" agents have no edit tool but keep a shell; their prompt forbids writing, which the harness does not enforce. Without subagents the Trio lenses run sequentially. The default grill and domain methods are external skills. |

---

## bokata-shape

**Turns a raw idea into a pitch.** Output: `<docs>/<slug>/pitch.md`.

**Based on** Ryan Singer's *Shape Up* (pitches, breadboards, fat-marker sketches, rabbit holes,
no-gos) and Teresa Torres' Product Trio (continuous discovery). The grill and domain methods are
Matt Pocock's.

**When:** you start an initiative or want to work out what to build. Resumes if a pitch already
exists.

### How it works

1. **Read** the constitution, the glossary and the ADR index, if they exist.
2. **Narrow the problem (the grill).** It loads the skill in `methods.grill` (default
   `grill-with-docs`) and `methods.domain` (`domain-modeling`), then follows bokata's rules on
   top: questions in rounds with a recommended answer; facts from the code; a constant return to
   *"what is the specific situation where the current way fails?"*; glossary terms and ADRs
   written **inline, when they settle**. An ADR is offered only when the decision is hard to
   reverse, surprising without context and the result of a real trade-off. The grill stops when
   two people would sketch roughly the same solution space.
3. **Find the elements.** Two or three approaches, each as a **Mermaid breadboard** (places,
   affordances and the connections between them), at the altitude Shape Up recommends: concrete
   enough to judge, rough enough to leave room for design. A low-fi *fat-marker* HTML sketch is
   added only when spatial layout is part of the decision. They live in `approaches.md` while
   you work.
4. **One Trio pass** over the approaches (never during the grill): is each approach solving the
   narrowed problem and worth it (PM); is the flow coherent and are states missing (Designer);
   which rabbit holes does the code hide and what needs a spike (Engineer). The coordinator
   reconciles as described above and you choose the approach, the cuts and the no-gos. Each
   rabbit hole is resolved, cut or declared a no-go.
5. **Write the pitch** from the template: problem, solution, chosen approach, rabbit holes,
   no-gos, a one-line **ambition**. `approaches.md` is deleted if the pitch's one line per
   approach says it all, or kept as an optional annex (nothing downstream reads it).
6. **Propose the size** and let you confirm it:

   | Size | Meaning | Next |
   |---|---|---|
   | **S** | A fix or a tweak, no pitch was needed | plan mode + `bokata-tdd` |
   | **M** | One clear feature | `bokata-slice` (single mode) |
   | **L** | Several features | `bokata-feature-map` |

### Why it works this way

- Shape Up's idea is to solve the problem *before* committing to build, at the right altitude.
  Bokata keeps that, minus the time budget: there are **no estimates**, and the one-line
  *ambition* ("minimum a coach can use in a real match", "fully polished") is the tie-breaker
  when two solutions are close.
- The Trio runs once, on the approaches, because that is where an expensive mistake is cheapest
  to catch. During the grill it would only interrupt.

---

## bokata-feature-map

**Maps a large initiative into Features and User Tasks, with functional acceptance criteria.**
Output: `features.md` (and the story map). Only for **L** initiatives.

**Input:** a bokata pitch, a PRD, free text, or existing docs, in any combination.

### How it works

1. **Resolve the slug** and create `<docs>/<slug>/`.
2. **Discovery, once.** Rounds of questions about scope, actors, flows and constraints. If the
   input is rich, it states what is already resolved and asks only about the gaps. The result is
   one `Discovery Context — Backbone` block that every later step receives.
3. **Backbone.** `bokata-feature-mapper` drafts it using User Story Mapping:
   - **Feature** = a user goal, `[Actor] [Verb] [Object]`.
   - **User Task** = a step toward it, `[Verb] [Object]`, no actor.
   - **System Task** = an *autonomous* workflow transition. A System Task is created only when
     nothing the user does triggers it; a response to a direct user action is written into
     that User Task instead (the "System Task guard").
4. **Trio review** of the backbone (scope right-sizing, Task granularity, missing value, missing
   states, coupling between Features, data-model implications), reconciled as above. The
   outcomes land in `## Trio Reconciliation Notes`.
5. **Trio contributes Rules.** Each lens writes candidate *Rules* for each User Task (business
   rules and launch-blocking value; empty/error/denied states and component reuse; data
   constraints, permissions, concurrency, contracts). They do **not** write scenarios.
6. **Functional ACs.** `bokata-acceptance-criteria --functional` merges the Rules and applies
   *Example Mapping*: each Rule becomes a `SHALL` requirement with a primary and a variant
   scenario in WHEN/THEN. Depth is deliberately shallow.
7. **Domain pass.** Every term is checked against the glossary: a term listed under *Avoid* is
   replaced, two words for one concept (or one word for two) are put to you, and a new concept
   is named with you and added to the glossary.
8. **Write `features.md`** (backbone, ACs under each User Task, a `**Appetite:** not sliced yet`
   line per Feature, the reconciliation notes) and run `bokata-render`.

### Why it works this way

- *Mile wide, inch deep* (Patton): map the whole journey before drilling into any part, so a
  appetite can be chosen from one place.
- Functional ACs state each rule **once, per Feature, independently of any slice**. The
  detailed scenarios are deferred to `bokata-spec`, where they are scoped to what is built.

---

## bokata-slice

**Takes an appetite — a sentence about what you want for now, and the Features (usually 1–4) that
deliver it — cuts it into the smallest end-to-end pieces and proposes the order to build them.**
It **specifies nothing**. Output: the appetite index and its folder.

**Calls:** `bokata-slice ["<appetite>"] [<features…>]` creates an appetite (with no argument it
proposes two or three example appetites to pick from) · `bokata-slice ["<appetite>"] --from <nn>`
creates one that adopts the leftover of a done appetite · `bokata-slice <nn> --check` validates
your hand edits · `bokata-slice <nn> --done` closes the appetite.

**One run, one appetite.** `bokata-slice` never creates several appetites at once and you never create
one by hand. Each run takes the appetite you state or pick and the Features that deliver it (1–4 is a
suggestion, not a limit), numbers the appetite after the existing ones (`01`, `02`…) and refuses a
Feature that has another *open* appetite. To
slice the rest of the initiative you run it again with other Features, or with `--from <nn>` to
continue what a done appetite left. In single mode (one pitch, one Feature) you work with one
appetite at a time, and it grows through slices.

**Two modes.** *Trio mode* (a `features.md` written by `bokata-feature-map`): the three Trio
subagents review. *Single mode* (only a pitch, or `features.md` with `<!-- Mode: single -->`):
the pitch is the one Feature, bokata proposes 3–6 User Tasks for you to confirm, and the Trio
lenses run as separate passes in the main thread.

### How it works

1. **State the appetite and pick the Features.** The appetite is one sentence: what you want to have
   when this is enough. Without one, bokata proposes two or three (only the skeleton · plus the
   must-haves · everything), each with its cut line. The Features are usually 1–4, because that is
   often what a flow that already gives value takes; some Feature's thinnest path is not to do it.
2. **Discovery.** Rounds of questions on technical clarity, layer ambiguity, appetite scope,
   dependencies and constraints, only where the answer changes a Step or an option.
3. **Wave 1: one `feature-slicer` per Feature, in parallel.** Each runs the
   `bokata-feature-slicer` method in four phases:

   | Phase | It does |
   |---|---|
   | **1. Steps** | Cuts every User Task into **Steps**: one functional responsibility each (the *what*, never the *how*), named `[Action] [Object]` and placed in one layer: UI, Logic, Data or Integration. Aims for 4+ per task. |
   | **2. Options** | Writes **3+ options per Step**, cheapest first. At least two strategies from the toolkit below, and at least one from the *cheap family*. Each option says what changes for the user **and names its shortcut openly** ("the list is hardcoded"). No endpoint or field names. |
   | **3. Coverage and skeleton** | Only now opens the functional ACs and marks which options cover each requirement (`total`, `partial` or `fake`); an uncovered requirement is a gap that needs a new option. Then picks, per User Task, the option per Step that makes the flow run end to end with the least: "if we had to ship tomorrow, which one?" It should feel uncomfortably minimal. Covering every User Task is a strong suggestion (one skipped goes on a `Left out of the skeleton:` line, with its reason), and a `Seams:` line says what runs real and what is faked. |
   | **4. Bite-sizing** | Prunes, sets a target per Step and groups the rest into bites (below). |

   **The splitting toolkit** (`breakdown-strategies.md`): it starts by scanning the wording for
   *linguistic signals* (a conjunction, a vague verb like "manage", a sequence word, an
   either/or) that reveal bundled work, and falls back to the **Automation Gradient**, bokata's own lens (manual →
   hardcoded → semi-automated → automated → scalable). The 16 strategies include: start with
   the outputs, workflow simplification, zero/one/many, business-rule progression, data
   variation reduction, user-segment narrowing, use-case isolation, *walking skeleton on
   crutches*, split by capacity, *dummy to dynamic*, simplify outputs, split learning from
   earning, extract basic utility, and SPIDR (Spikes, Paths, Interfaces, Data, Rules), which the
   toolkit keeps as a lookup index to the others. They draw on Richard Lawrence's story-splitting
   patterns, Gojko Adzic and David Evans' *Fifty Quick Ideas* and Mike Cohn's SPIDR.

   **Pruning.** Every discarded option gets one of four reasons, and "I prefer the other one" is
   not among them:

   | Reason | Means |
   |---|---|
   | `obsolete` | Sits below the option the skeleton took in the same Step |
   | `dominated` | Another option gives clearly more for a similar cost |
   | `filler` | Exists only to meet the three-option quota |
   | `contradicts` | Goes against the PRD, an ADR, the constitution or the Discovery Context |

   Skeleton options, deferred options and options a slice has taken are never pruned.
   Pruned options leave the trace and live in `pruned.md`, so a reviewer can object.

   **Bites** (Bill Wake's INVEST): every live option not in the skeleton goes into **exactly
   one** bite, **per User Task**, with an ID (`F1-a`), a title in user language with a subject,
   `must-have` or `~nice-to-have`, its options, what it depends on, one line of value and a
   one-sentence check. A bite over about five options is split, and deferred options form their
   own bites. The skeleton's bites are `F1-w1`, `F1-w2`…
4. **Mechanical gate.** Before anyone reviews, the coordinator *counts*, without judging: every
   Step had at least three options before pruning and at least two strategies, a cheap option or
   a stated reason, every requirement in Coverage, every deferral present, every Step with one
   target, every option in one bite, no dependency cycle, self-check counts matching. A failing
   trace is sent back to **that** slicer, with the list of failures and the path of its previous
   output (at most two retries).
5. **Resolve cross-Feature dependencies.** A slicer only sees its own Feature, so a bite that
   needs another Feature says `depends on: F7 (…)`. The coordinator rewrites each into the ID of
   the bite that provides it and checks there is no cycle.
6. **Wave 2: Trio review**, of the **full traces and the bites** (never a summary: you can only
   object to a pruning you can read). The PM asks whether a cheaper option is missing and
   whether any pruning throws away value; the Designer whether the skeleton is one coherent
   experience; the Engineer whether each shortcut is reversible. Reconcile as above. Added
   options go into one bite; options are alternatives and are never deleted because a reviewer
   prefers another. The Engineer also says which seams are real or faked and which uncertainty a
   bite resolves or leaves open; the PM weighs that against value.
7. **Propose Slice 1** as the union of the skeleton proposals, grouped into **skeleton bites**,
   one per User Task, so the owner can edit it like any other row. Name the appetite.
8. **Write the appetite** (see below) and the **roadmap**: `### Proposed slices`, a table
   of the bites still free grouped into slices, ordered by dependency first and value
   second, with a reason per row (Slice 1 says which seams are real and which faked; a row can say
   what it *leaves open*) and the nice-to-have bites in a *Later* row. Uncertainty can move a row
   earlier, but it is a factor, not a rule: an early slice may give value without entering the
   riskiest unknown. It is a proposal you edit freely; `--check` validates the result.

### What it writes

```
appetites/<nn>-<name>.md              the index: header with the `Appetite:` sentence, Slices (empty at
                                   first), Backlog of bites, Proposed slices, links
appetites/<nn>-<name>/slicing/F<k>.md one Feature's trace: User Task → Step → options
appetites/<nn>-<name>/pruned.md       every pruned option and its reason
appetites/<nn>-<name>/context.md      Discovery Context, notes, Trio notes
```

There is **no `slice-<n>.md` and no concrete AC**: the appetite index is kept short so every later
skill reads a few KB instead of the whole history.

### Why it works this way

- **Explore wide, backlog narrow.** Many options are generated on purpose so nothing cheap is
  missed. Pruning with reasons and grouping into bites turns that into something a person can
  prioritize at a glance.
- **The trace is the output.** Phases 1 and 2 are written out, not hidden reasoning, so a
  skipped phase shows.
- **A cheap family per Step** forces the thinnest viable path onto the table, which makes the
  walking skeleton genuinely minimal.
- **Proposing is not committing.** Rearranging a roadmap costs a table edit; rewriting
  acceptance criteria does not.
- No durations anywhere. "Simplest" means fewest dependencies, least infrastructure, most
  reversible.

### `--done`

Only when you ask: nothing closes an appetite by itself. First a **sweep** lists what is still open
(a slice not done, unchecked plan steps, `Pending` items, proposed slices never
specified) and compares what is built with the `Appetite:` sentence: what the user can do now,
what the sentence still asks for, which `must-have` bites are untaken. *Done* means *enough*, so
you may close it with must-haves left; they go into the closing note. Then it asks whether to go
on, sets `Status: done`, records which bites stay in the backlog and updates `features.md`. The
backlog and the proposals stay as what the appetite left.

### `--from <nn>`: continue what a done appetite left

A done appetite is not reopened. To build more of the same Features, `bokata-slice "<appetite>"
--from <nn>` creates a **new** appetite that adopts the leftover: the untaken bites (must-have,
nice-to-have and deferred), their options and the pruned list. You state the new sentence and pick
the bites that serve it; the others stay in the old appetite, adoptable later.

- **Bites and options move, they are not copied** (one place for each). The Step structure comes
  along, with a note on the Steps whose options the old appetite built; the pruned lines are copied.
- **No skeleton and no slicers.** The skeleton is already built, so Slice 1 of the new appetite is
  just the first bites to build, numbered from 1. A dependency on something already built reads
  `built (<nn> · Slice <n>)`.
- **Review** is one Trio pass over the adopted bites, with what the old appetite built as context.
- The index carries an `Adopts:` line, and `bokata-spec` also reads the `## Learned` notes of the
  source appetite.

---

## bokata-spec

**Specifies exactly one slice.** The walking skeleton (Slice 1) and every later slice go
through it. Output: `appetites/<nn>-<name>/slice-<n>.md` with `State: specified`.

| Call | Takes |
|---|---|
| `bokata-spec` | the next proposed slice (first row of the roadmap) |
| `bokata-spec 3` | the row labelled Slice 3, with your hand edits |
| `bokata-spec F1-b F2-c` | a new slice made of exactly those bites |
| `… --appetite <nn>` | picks the appetite when several are open |

A slice already specified is not re-run (edit its file by hand).

**What the built slices taught.** A slice may carry an optional `## Learned` section: one or two
lines per entry, tagged `technical | user | business | uncertainty`, with an `Affects:` line naming
the bites or options it touches. The executor can write it when it closes the slice; you can write
it by hand at any time. `bokata-spec` reads it before the next slice and, for each entry that
affects a live bite, says so and offers to reword, reorder, split or move it to `Later` — it never
changes a bite on its own. An appetite that adopts another's leftover reads the source's notes too.

### How it works

1. **Read** the appetite index, `context.md`, `pruned.md`, the traces of the Features involved and
   the functional ACs. It does **not** read the Gherkin of slices already built.
2. **Choose the bites.** Resolve the call into a set of bites and check that each exists and is
   not taken, and that its dependencies are met (it offers to add the missing bite or to
   continue and flag an unknown). A deferred bite cannot be taken as-is: it asks whether its
   reason still holds. Slice 1 should cover **every User Task** of the appetite's Features (a
   strong suggestion: a skipped one must say why; an adopting appetite has no skeleton), and every
   part must work on its own. A request that no bite has becomes a new option, in the trace
   and in a bite, before it is used. You answer a single question, "take these bites as
   Slice *n*?", with a recommendation; **you decide**.
3. **Re-prune.** Choosing a slice raises the floor of its Steps: a live option now below
   what it builds is `obsolete` and moves to `pruned.md`. It never prunes an option an
   slice has taken. A removal that would cost a bite its value comes to you as one decision.
4. **Concrete ACs, for this slice only.**
   - The Trio contributes **Rules** in parallel, *respecting the slice's shortcuts*: an
     option marked fake, hardcoded or manual gets rules for what the user sees, not for the
     real thing.
   - `bokata-acceptance-criteria --concrete` writes full Given/When/Then with concrete example
     data: happy path, edge cases, boundaries, error states, negative permissions, concurrency.
   - A domain pass checks the words against the glossary.
5. **Review gate.** A draft with `State: draft` is written and you see the rules, the scenario
   titles per User Task, what was pruned and the unknowns. You answer **approve**, **change** or
   **cancel** (cancel deletes the draft and touches nothing else). Nothing proceeds until you
   approve; until then the proposed rows are untouched.
6. **Write.** `State: specified`; the Slice is added to the index and its bites are marked
   `→ Slice n`; the options in the trace are marked; `### Proposed slices` is redone without
   it; `features.md` and the story map are refreshed and validated.

### Why it works this way

- **Just-in-time specs.** Concrete scenarios are expensive and perishable. Written only for the
  slice you are about to build, none are wasted on one you never build.
- **One decision point.** The approval gate is the last place where a wrong scenario is cheap.
- **Shortcuts are honoured.** A skeleton that fakes a database is specified as a skeleton, not
  as the real thing.

---

## bokata-plan

**Writes the checklist an executor will follow.** It is a *contract* for your harness's own plan
mode, not a replacement for it. Output: a section of `<docs>/<slug>/plan.md` per slice.

**Refuses** a slice that is not specified (no `slice-<n>.md` means no approved ACs) and never
re-plans a built one.

### How it works

1. **Read** the Slice's file and index lines, the Feature's trace, the pitch's rabbit holes and
   no-gos, the constitution, `AGENTS.md`, the glossary, relevant ADRs and the code the appetite
   touches (using parallel read-only explore agents if available). It never assumes an API
   exists: it finds it.
2. **Plan.**
   - **Step 1 is the slice's acceptance test**: its scenario as one test, at the highest
     seam the project's unit runner reaches cheaply. Naming the seam is a design decision, so
     it is made here.
   - Every other step is **one small, tested change that ends in a commit**, roughly one test
     file and one or two production files, and names the scenario it proves.
   - Steps follow the project's build order (domain → use case → view model → component → copy,
     for example); must-have scenarios first.
   - An option that says "hardcoded" is built hardcoded.
   - When more than one slice is unbuilt, each is marked `Parallel-safe: yes` only if its
     steps touch no file another unbuilt slice touches.
   - What it cannot settle from the code goes into `Unknowns`; decisions only you can make
     (two readings, a new pattern, a new dependency) are asked **once, in a round**, and recorded
     as `Owner decision:`.
3. **Write** the plan, set the Slice's `State: planned` and refresh the story map.
4. **Hand off** with an exact line the executor can be given.

It never writes code and never edits the ACs: a wrong scenario goes back to `bokata-spec`.

### Why it works this way

The executor is often another tool running another model, possibly in another worktree. The
plan fixes **where** the work lands and **in what shape**, so that executor and `bokata-status`
can read it. It is **temporary**, deleted when the slice is done, because the tests and the
code are the record.

---

## bokata-tdd and code-executor

`code-executor` builds a planned slice; `bokata-tdd` is the default method it loads
(`methods.code`). Together they produce **commits**.

### The two loops

**Outer loop: the acceptance test (once per slice).** Before the first step the slice's
scenario is written as one test and run, to check it fails for the right reason. It is committed
on its own as an **expected failure** that turns red the moment it passes (`it.fails`,
`test.failing`, pytest `xfail(strict=True)`). The step that makes the scenario pass removes the
marker in the same commit. If the plan's first step test already *is* the scenario, the loops
merge.

**Inner loop: one baby step at a time.**

| | |
|---|---|
| 0. Make the change easy | If a step would land awkwardly, tidy first, in its own `refactor` commit |
| 1. RED | One failing test from the step's scenario, failing for the right reason |
| 2. GREEN | The minimum code that passes. Faking is fine until a second test forces generality |
| 3. REFACTOR | With all green, one behaviour-preserving move at a time (the `design-reviewer` helps) |
| 4. VERIFY | Run the touched tests, then the full suite, lint and type-check |
| 5. COMMIT | One Conventional Commit per step, explicit paths, never `git add -A`, never amend, rebase or push |

### Evidence rules and guardrails

- Prove RED in the commit body; never commit red; never claim "already implemented" without the
  test and commit that prove it; record real gate output.
- The executor checks off the plan step **in the same commit**, fills the slice's `Tests:`
  and keeps `Unknowns` honest. When the slice is done it sets `State: done`, moves what is
  not in the code to `Pending`, optionally records what it learned under `## Learned`, and deletes
  its plan section.
- **Stop and ask** when a scenario, an ADR, an owner decision and the plan disagree; when a
  requirement has two readings; when a step needs an uncovered dependency or pattern; when
  behaviour changes outside the scenario; or when a failure is unexplained after an honest try.
- The project's constitution, `AGENTS.md` and coding standards are read first and win over the
  method.

### Why it works this way

Small proven steps keep the code the source of truth and make a slice reviewable commit by
commit. An acceptance test per slice means "done" is a passing scenario, not a last commit.

---

## bokata-refactor and design-reviewer

`bokata-refactor` (`methods.refactor`) is the default refactor method; the `design-reviewer`
subagent applies it to **one step's diff** while everything is green.

- **Arbiter: Kent Beck's four rules of simple design**, in priority order: passes the tests →
  reveals intention (names from the glossary and the scenarios) → no duplication of
  *knowledge* (two lines that look alike but change for different reasons are left alone) →
  fewest elements (no speculative option, single-use abstraction or dead branch).
- **Moves:** Beck's *Tidy First?* tidyings (the smallest safe structure changes) and Martin
  Fowler's code smells, each mapped to the move that fixes it; coupling and cohesion as the
  reason to tidy.
- A refactor changes structure only, is tested before and after and is committed apart from any
  `feat` or `fix`. The reviewer proposes the smallest changes; it is read-only.

---

## bokata-status

**Read-only.** Reports the initiative's phase, open appetites, each slice's state
(proposed, specified, planned, building, done) and next step, open unknowns, pending checks, each
appetite's backlog of bites and the Features not yet sliced. It reads the indexes, the files of
slices that are not done and `plan.md`; it never opens traces, context or Gherkin. The only
thing it may run is the render script, to redraw the story map if it lags.

---

## bokata-render

**A deterministic script, no model.** `npx bokata render <docs>/<slug>` (also run by the other
skills and by `code-executor` whenever the markdown changes) parses the initiative and writes
one self-contained `story-map.html`. `--check` validates the markdown without writing anything
and prints every problem as `file:line: problem` (a bite with no line, an option missing from the
trace, a proposed row naming an unknown bite, a bite in two rows, an unknown state…); the fix is
always in the markdown, never in the parser. The views are described in
[The story map](../README.md#the-story-map).

**Why a script:** the board must be instant, reproducible and cheap, so it can be redrawn after
every change without spending a model call.

---

## Sources

Bokata packages other people's ideas. The [README](../README.md#sources) has the full table: for
each source, what bokata takes and whether it does so faithfully, with an adaptation, or on its
own. The short list:

- **Teresa Torres**, the Product Trio lenses (*Continuous Discovery Habits*).
- **Ryan Singer**, *Shape Up*: pitches, breadboards, fat-marker sketches, rabbit holes, no-gos;
  and appetite, adapted to scope with no clock.
- **Jeff Patton**, *User Story Mapping*: backbone, release slices.
- **Alistair Cockburn**, walking skeleton; incremental and iterative development.
- **Gojko Adzic**, the hamburger method; **Gojko Adzic and David Evans**, *Fifty Quick Ideas to
  Improve Your User Stories*; **Richard Lawrence**, *Patterns for Splitting User Stories*; **Mike
  Cohn**, SPIDR.
- **Bill Wake**, INVEST.
- **Matt Wynne**, Example Mapping; **Dan North**, Given/When/Then, for the acceptance criteria.
- **Steve Freeman and Nat Pryce**, *Growing Object-Oriented Software, Guided by Tests*: the
  acceptance test first.
- **Kent Beck**, TDD, the four rules of simple design and *Tidy First?*; **Martin Fowler**,
  *Refactoring* and code smells.
- **Matt Pocock**, `grill-with-docs` and `domain-modeling`, the default grill and domain methods.
