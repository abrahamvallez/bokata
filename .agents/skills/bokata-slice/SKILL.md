---
name: bokata-slice
description: Cut an appetite — what you want to have for now, in one sentence, and the Features (usually 1–4) that deliver it — into Steps, options and INVEST bites (one feature-slicer subagent per Feature), have the Product Trio review the full trace and the bites, and leave the appetite as a proposal: the bites, the Walking Skeleton as skeleton bites and a roadmap of proposed slices, with no specs yet. The owner reviews and edits it by hand; bokata-spec then specifies each slice. Takes the appetite as an argument or, with none, proposes example appetites. Also validates the appetite (--check) and marks it done (--done). Use it after bokata-feature-map or a pitch, when the user wants to slice, cut the backlog of bites, or propose a walking skeleton.
---

Create an **appetite**: how much you want to have for now, said in one sentence ("a coach can share a
reviewed clip with the team"), and the Features that deliver it — usually 1–4, because that is often
what it takes for a usable flow. It stays open until you say it is enough. An appetite here is a
budget of *scope*, not of time (Shape Up's appetite is time; bokata plans scope).
`bokata-slice` does the **cutting**: it slices each Feature into Steps and options, groups the
options into bites and **proposes** the slices — the Walking Skeleton first — without writing a single
acceptance criterion. The owner reviews the proposal and edits it by hand; `bokata-spec` then
specifies one slice at a time (Slice 1 too), and the appetite grows from there. The appetite is a
short **index** plus a folder of files, so that no operation has to read the whole history (see
[The appetite layout](#the-appetite-layout)). You are the neutral coordinator; the slicing comes from
`feature-slicer` subagents, and the PM, Designer and Engineer review from their lenses.

```
Appetite          one sentence + its Features (usually 1–4) → a usable flow; open until the user says enough
 ├ Slicing        per Feature: User Task → Step → options (F1-2.3), pruned, with a target per Step
 ├ Bites          F1-a …: INVEST groups of options, per User Task, each titled for the user; the skeleton
 │                bites are F1-w1 …; a Slice takes some, the rest stay in the Backlog while the appetite lives
 ├ Proposed       the roadmap: the bites left, grouped into the slices to build, Slice 1 first
 │  slices        — a proposal the owner edits, not a decision
 └ Slice          proposed → specified (bokata-spec: bites + concrete ACs) → planned → done
    └ Plan steps  in the initiative's plan.md: written by bokata-plan, checked off by the executor,
                  deleted when the Slice is done
```

### The appetite layout

```
appetites/<nn>-<name>.md                 INDEX: header, Slices (the specified ones: outcome + bites), Backlog (bite lines, proposed slices), links
appetites/<nn>-<name>/slice-<n>.md       one specified Slice: State, Unknowns, Gherkin, rules, its decisions, Pending (written by bokata-spec)
appetites/<nn>-<name>/slicing/F<k>.md    one Feature's trace (User Task → Step → options)
appetites/<nn>-<name>/context.md         the Discovery Context, then the appetite-wide Notes and the Trio notes
appetites/<nn>-<name>/pruned.md          the Pruned list, one line per option with its reason
```

A new appetite has **no `slice-<n>.md` and an empty `## Slices`**: its slices are all proposed.

- **Say it once.** An option, a bite, an outcome or a decision lives in one place. The index repeats
  nothing of a Slice but its name, outcome and bite IDs; the Slice's options are the options of its bites.
- **State lives only in `slice-<n>.md`** (`State: specified | planned | done`; `building` is derived from
  the checked steps in `plan.md`; a proposed Slice has no file and no State). A `done` appetite shows every Slice as done.
- **A decision about one Slice goes in that Slice's file** (`## Decisions and notes of this Slice`);
  `context.md` (its `## Notes`) holds only what concerns the whole appetite. Appetites cut earlier have `notes.md` and
  `discovery.md` side by side instead of `context.md`: read them the same way.
- Templates: [appetite-template.md](resources/appetite-template.md) (the index) and
  [slice-template.md](../bokata-spec/resources/slice-template.md) (written by `bokata-spec`).

- **Option ≠ bite ≠ slice.** An option is one way to do one Step. A bite groups the
  options of one or several Steps that make sense together (small, INVEST). A slice is the
  Walking Skeleton or one or more bites — whatever lets the user see or do something new.
- **The backlog is a plan, not an index.** Options are explored widely, then the slicer prunes
  what is obsolete, dominated or filler (each with a reason) and groups the rest into bites.
  Nobody reads loose option IDs.
- **A Feature has at most one open appetite.** If another appetite needs it, that appetite lists it as a
  dependency. When an appetite is `done`, a **new** appetite can adopt its leftover ([Adopt](#adopt---from-nn-continue-what-a-done-appetite-left)); a done appetite is never reopened.
- **No specs here.** Concrete ACs are written just in time by `bokata-spec`, only for the slice
  it specifies. Functional ACs stay in `features.md`.
- **No time estimates.** Never write a duration.

All outputs live under `<docs>/<initiative-slug>/`.

---


## Configuration

Read `.bokata.json` at the project root if it exists. Defaults:

```json
{ "docs": "docs/initiatives",
  "memory": { "constitution": "CONSTITUTION.md", "glossary": "GLOSSARY.md" },
  "templates": { "appetite": null },
  "story_map": true }
```

`<docs>` below is the `docs` value. `templates.appetite: null` means
[resources/appetite-template.md](resources/appetite-template.md). The story map is drawn by the
`bokata-render` script from the markdown; this skill only runs it.

## Operations

| Call | Does |
|------|------|
| `bokata-slice ["<appetite>"] [<features…>]` | **New appetite**: Steps 1–5 below. The appetite is a sentence (what you want to have for now); with none, it proposes some. It ends with a proposal; it specifies nothing |
| `bokata-slice ["<appetite>"] --from <nn>` | **New appetite that adopts the leftover** of the done appetite `<nn>` — see [Adopt](#adopt---from-nn-continue-what-a-done-appetite-left) |
| `bokata-slice <nn> --check` | Validate the appetite and the initiative's markdown (runs the render script's `--check`) |
| `bokata-slice <nn> --done` | Mark the appetite **done** — see [Done](#done---done) |

Specifying a slice — taking the next one, a numbered one or named bites, with its concrete
ACs — is **`bokata-spec`**, not this skill.

## Mode

- **Trio mode (large initiative)** — `features.md` exists and was written by `bokata-feature-map`
  (no `<!-- Mode: single -->` marker). Reviews and Rules come from the three trio subagents.
- **Single mode (one feature)** — there is only a pitch (or a plain description), or a
  `features.md` carrying `<!-- Mode: single -->`. The pitch is the one Feature. Still dispatch
  one `feature-slicer` subagent; run every trio step yourself, one lens at a time. The first
  time, create `features.md` from the features template with **only** that Feature (name and
  `Purpose` from the pitch, its User Tasks from [Step 1b](#step-1b-single-mode-only-derive-the-user-tasks))
  and its `**Appetite:**` line, and put `<!-- Mode: single -->` under its header comment. There are
  no functional ACs in single mode: the Coverage check is skipped (see the gate).

The user can force either mode.

**Feature codes.** `F1`, `F2`, … follow the order of the Features in `features.md` (the journey
order) and never change. Option IDs build on them: `F2-3.1` = Feature 2, Step 3, option 1.

---

## Step 1: Resolve Features & Folders

1. Read `features.md` and the pitch, the constitution, the glossary, and the existing appetites in
   `<docs>/<initiative-slug>/appetites/` (their header and `Status` are enough).
2. **Get the appetite.** It is one sentence in user language: what you want to have when this is
   enough, and where you stop. Four cases:
   - **The user gave a sentence**: restate it as `Appetite: …`, tighten it if it is vague ("so a
     coach can share a reviewed clip, with a link pasted by hand — no accounts") and show it with
     the Features you think deliver it (point 3). "Yes" accepts it.
   - **The user gave only Features**: propose the sentence those Features imply.
   - **The user gave nothing**: read the pitch and `features.md` and propose **2–3 example appetites**,
     each a sentence plus its Features and a **cut line** in the journey ("everything up to the coach
     sharing, nothing about editing"): *only the skeleton* (the flow end to end, with crutches), *the
     skeleton plus the must-haves of the core Features*, *everything these Features say*. Recommend
     one. The user picks, edits or writes their own.
   - **No `features.md` and no pitch**: say so and offer `bokata-shape`.
3. **Pick the Features.** Show which Features already belong to an appetite (from each Feature's
   `**Appetite:**` line) and which are free. **1–4 Features is a suggestion, not a limit**: in
   practice that is often what it takes for a flow that already gives value, and some Feature's
   thinnest path is not to do it, so leave it out. More than four is allowed; say that it is
   probably two appetites, and let the user decide. For the first appetite, recommend the group that
   makes the journey usable end to end. A Feature with an **open** appetite cannot be picked
   again — offer `bokata-spec` on that appetite instead. A Feature whose appetites are all `done` is
   free: if one of them left bites, offer to adopt them (`--from`, see [Adopt](#adopt---from-nn-continue-what-a-done-appetite-left)) before slicing the Feature anew.
4. Number the new appetite (`01`, `02`, … after the existing ones) and `mkdir -p
   <docs>/<initiative-slug>/appetites/<nn>-wip/work`. This **work folder** holds the discovery and the
   slicers' output while the appetite is being made; Step 4 turns it into the final layout and deletes it.
   Every subagent below receives **paths into it, never pasted content**.

## Step 1b: Single mode only — derive the User Tasks

A pitch has no User Tasks, and the slicer needs them as input. Before Step 2, read the pitch's
Solution and Problem and propose **3–6 User Tasks** (`[Verb] [Object]`, no actor, each something
the user does that has observable value, in the journey order). Show them as one numbered round
with your recommendation ("yes" accepts the list; the user can rename, merge, split or add).
The confirmed list is what the slicer receives and what goes into `features.md`. Skip this step
in trio mode: the backbone already has them.

---

## Step 2: Consolidated Discovery (Interactive)

Ask clarifying questions in **rounds** (every question you can ask now, numbered, each with your
recommended answer and worded so "yes" accepts it; wait for the answers before the next round)
about the picked Features, only where the answer changes a Step or an option:
- **Technical Clarity** — User Tasks too vague to decompose into Steps?
- **Layer Ambiguity** — Steps unclear between UI, Logic and Data?
- **Appetite scope** — User Tasks too large to slice without clarification?
- **Dependencies** — between User Tasks, or between the picked Features?
- **Constraints** — architecture or performance limits on which options are viable?

**Scope decisions defer, they do not delete.** When the user cuts something ("preview only", "no
horn for now"), record it as a deferral: the slicers still list those options, marked `deferred`,
and they stay in the backlog.

If the input is already rich, say so and ask only about what is missing:
> "You provided the features + functional ACs for [initiative], which resolves scope and rules. Asking only about [missing categories]."

Produce one `## Discovery Context — Slicer: [Feature Names]` block: Technical Clarifications /
Layer Decisions / Appetite (the sentence, and where it stops) / Appetite Boundaries / Deferred (scope cuts) / Dependencies Confirmed /
Constraints Noted / Assumptions, and **write it to `appetites/<nn>-wip/work/context.md`** (it is the first
section of that file; the Notes and Trio notes are appended to it at the end). Every subagent below receives its path.

---

## Step 3: Slicing — Two Waves of Subagents

Subagents cannot launch subagents in every harness, so **you** launch both waves from the main
thread. Use your harness's subagent tool (Task/Agent in Claude Code, `task` in OpenCode,
`spawn_agents` in Codex, subagents in Cursor). In each wave, issue every call **in a single
assistant message**, all **foreground/blocking**, and do not continue until every result is in.

### 3a. Wave 1 — one `feature-slicer` per Feature (parallel)

**Never slice a Feature yourself**, even when it looks small: dispatch the `feature-slicer`
agent, which runs the `bokata-feature-slicer` skill with its resources.

```
subagent_type: feature-slicer
prompt: "Slice this Feature. Feature code: F<n>.
- Feature: [name and ID] — its Purpose, User Tasks and System Tasks are in <docs>/<slug>/features.md
  (in single mode, the confirmed list of Step 1b was written there)
- Discovery Context: <docs>/<slug>/appetites/<nn>-wip/work/context.md
- Constitution / glossary paths: [from .bokata.json]
- Functional ACs — open ONLY for the Phase 3 coverage check: this Feature's Requirements + Scenarios
  in features.md [in single mode: "none — skip the coverage check"]
- Output file (the only file you may write): <docs>/<slug>/appetites/<nn>-wip/work/F<n>.md
Read the skill and all its resources first (they are in .agents/skills/bokata-feature-slicer/). Run all four phases, including Phase 4 (prune with a
reason, a target per Step, INVEST bites). Write the full output (Slicing trace, Coverage,
Walking Skeleton proposal, Pruned, Bites, Self-check, Assumptions) to the output file and reply in at most
8 lines: the path and the Self-check counts."
```

### 3b. Gate — check each trace before anyone reviews it

Read each `work/F<n>.md` once and, for every trace, check mechanically (count, do not judge):
- [ ] Every User Task of the Feature has Steps, each with a layer
- [ ] Every Step had ≥3 options **before pruning**: its live options in the trace plus its entries
      in `### Pruned` (the Step is the number in the option ID, `F5-4.1` → Step 4) add up to ≥3,
      and the Self-check's `min n/Step` agrees. Pruning deliberately leaves fewer than 3 in the trace.
- [ ] Every Step has a `strategies:` line with ≥2 strategies
- [ ] Every Step has a cheap-family option (crutch, fake/hardcoded data, zero/one/many, simplified
      workflow, basic utility) or a one-line reason why not
- [ ] Every Requirement of the Feature appears in `### Coverage` (single mode has none:
      `### Coverage` says `none — no functional ACs`)
- [ ] Every `Deferred` item from the Discovery Context appears as a `deferred` option
- [ ] The Walking Skeleton proposal uses option IDs and covers every User Task, or lists under `Left out of the skeleton:` each User Task it skips with a reason
- [ ] Every pruned option appears in `### Pruned` with one of the four reasons, is gone from the
      trace, and was not a skeleton or `deferred` option
- [ ] Every Step has one `→ target`
- [ ] Every live option (not skeleton, not pruned) is in **exactly one** bite; none is in two
- [ ] Every bite has an ID, a title with a subject, `must-have` or `~nice-to-have`, its options
      with Steps, `depends on`, a value line and a check; none has more than ~5 options
- [ ] `deferred` options sit in their own bites; no dependency cycle between bites
- [ ] The Self-check counts match the trace

If a trace fails, re-dispatch **that** slicer with the failed items listed ("S4 had 2 options
before pruning; S7 has no cheap option; R3 missing from Coverage; F5-6.4 is in no bite; Step S9
has no target") **and the path of its previous output**: the new subagent has no memory, so it fixes that
file instead of slicing again from scratch. Do not patch the trace yourself. At most two retries; then
show the user what is still missing.

### 3b-bis. Resolve cross-Feature dependencies

Each slicer sees only its own Feature, so a bite that needs another Feature says
`depends on: F7 (<what it needs>)`, never a bite ID of F7. Once every trace passes the gate, edit the
work files to replace
each such reference with the ID of the bite of that Feature that provides what is needed (or
`Slice 1` if its skeleton does). If no bite does, note it under `## Trio notes` as a gap and ask the
user in the decision point of 3d. Then check there is no dependency cycle across Features.

### 3c. Wave 2 — Trio review of the full traces (parallel)

The trio reviews **the complete traces and the bites**, not a summary: they can only miss
options they can see, and only object to a pruning they can read. They are given the **paths** of the
files (`work/F<n>.md`, `work/context.md`, `features.md`) and read them themselves: you never paste a
trace into a prompt, so the traces are not written out again three times.

**Task 1: bokata-product-manager**
```
subagent_type: bokata-product-manager
prompt: "Review the slicing of [Features] from the value/viability lens. You have:
- Full slicing traces (Steps, options, coverage, Walking Skeleton proposal, Pruned, Bites), one file per Feature: [the paths of every work/F<n>.md]
- Backbone + functional ACs (single mode: the pitch and the confirmed User Tasks): <docs>/<slug>/features.md [and the pitch path]
- Discovery Context: <docs>/<slug>/appetites/<nn>-wip/work/context.md
Do NOT ask the user questions. Focus on: Is the skeleton the minimum that still gives observable
value end to end? Is a cheaper option (fake data, manual crutch, one case only) missing for any
Step — propose it with its Step ID. Which options unlock the most value next? Does the order of the bites serve the appetite sentence in the Discovery Context, and is an uncertainty the Engineer flags worth moving earlier — or does an earlier bite give value without entering it? Also review the
Pruned list and the Bites. Is the must-have / nice-to-have split in value order, does any
pruning throw away value (name the option ID), is any bite too big or two bites really one?
Tag every finding with Severity (Critical|Suggested) and Type (factual/scope|trade-off). Return
your review in the format specified in your agent file (Bites section included)."
```

**Task 2: bokata-product-designer**
```
subagent_type: bokata-product-designer
prompt: "Review the slicing of [Features] from the UX/UI lens. You have:
- Full slicing traces, one file per Feature: [the paths of every work/F<n>.md]
- Backbone + functional ACs (single mode: the pitch and the confirmed User Tasks): <docs>/<slug>/features.md [and the pitch path]
- Discovery Context: <docs>/<slug>/appetites/<nn>-wip/work/context.md
Do NOT ask the user questions. Focus on: Does the skeleton combine into a coherent minimal
experience across the Features? Which UI states are essential to the skeleton and which can wait?
Is a cheaper UI option (static screen, one state only, existing component) missing for any Step —
propose it with its Step ID. Also review the Bites. Do the titles read on their own, with no
Step context? Is each bite one coherent thing in the interface, or does it mix two screens or
two interactions? Does any pruning drop a UI state the skeleton needs? Tag every finding with
Severity (Critical|Suggested) and Type (factual/scope|trade-off). Return your review in the format
specified in your agent file (Bites section included)."
```

**Task 3: bokata-product-engineer**
```
subagent_type: bokata-product-engineer
prompt: "Review the slicing of [Features] from the feasibility/technical-sustainability lens. You have:
- Full slicing traces, one file per Feature: [the paths of every work/F<n>.md]
- Backbone + functional ACs (single mode: the pitch and the confirmed User Tasks): <docs>/<slug>/features.md [and the pitch path]
- Discovery Context: <docs>/<slug>/appetites/<nn>-wip/work/context.md
Do NOT ask the user questions. Focus on: Are Steps and layers sound? Is each skeleton option
reversible, and which shortcuts are safe to revisit vs dangerous? Is a cheaper technical option
(in-memory, hardcoded, existing service, manual step) missing for any Step — propose it with its
Step ID. Say which seams of the skeleton are real and which are faked, and which open uncertainty
or rabbit hole each bite resolves or leaves open. Also review the Bites. Are the dependencies right and acyclic, is any bite too big
to size, and does any pruned option break a contract a later bite or Feature relies on (name
the option ID)? Tag every finding with Severity (Critical|Suggested) and Type
(factual/scope|trade-off). Return your review in the format specified in your agent file (Bites
section included)."
```

### 3d. Reconcile (You Are the Neutral Coordinator)

You add no fourth opinion and arbitrate no product trade-off. Classify each finding (use the
reviewer's `Type` tag, but verify it):

- **(a) Non-conflicting improvement** — apply it. A proposed missing option is added to its Step
  with the next free ID **and to exactly one bite** (an existing one, or a new one). Never
  remove an option because a reviewer prefers another — options are alternatives. What **is**
  pruned is the obsolete, the dominated and the filler, each with its reason. A reviewer finding
  can move options between bites, split a bite, or restore a pruned option (back into a
  bite, still with one bite only); the neutral coordinator makes the move.
- **(b) Factual / scope conflict** — decidable against an artifact (`features.md`, the pitch, the
  Discovery Context, the constitution). Resolve it against that artifact, apply the fix, and add a
  one-line `## Trio notes` entry citing it. Do not ask the user.
- **(c) Genuine product trade-off** — a value↔UX / value↔sustainability judgment with no ground
  truth in any artifact (e.g. PM: "F1-3.1 is enough for the skeleton"; Designer: "the skeleton
  needs F1-3.2 to be coherent"; PM: "F5-b is must-have"; Engineer: "it can wait"). This is the
  human's decision.

**Bucket (c):** collect them all first (never one at a time). For each: the two positions with
their lens, the one-sentence crux, and a **recommended default** grounded in the constitution /
Fast Feedback Principle.
- **Interactive (default):** present them as one numbered decision point and wait. Use your
  harness's question tool if it has one (`AskUserQuestion` in Claude Code, `question` in OpenCode;
  one question per conflict; options = each lens position plus your recommended default, marked
  recommended). Otherwise a numbered plain-text prompt. Apply the choices.
- **Non-interactive** (`--no-interactive`, or a headless run): apply the defaults and record each
  in `## Trio notes` with both positions, the applied default, and `⚠ flagged for human review`.

### 3e. Propose Slice 1 — the Walking Skeleton, and name the appetite

Nothing here is committed: the skeleton is a **proposal**, written as bites in the Backlog and as the
first row of the roadmap. The owner reviews it in the index and decides at `bokata-spec 1`.

1. Build the proposal as the union of the reconciled skeleton proposals: the option IDs per User
   Task across the picked Features, so the flow works end to end. **Covering every User Task is a
   strong suggestion**, not a law: a skeleton that skips one is rare but possible (a User Task the
   appetite does not need yet). Each one left out goes in a line `Left out of the skeleton: <User Task> — <reason>` under the
   roadmap table, with its reason. Every part must be functional on its own; if an option has no
   visible effect alone, it travels with the option that makes it visible.
2. **Group it into skeleton bites.** Every slice is made of bites, so that the story map draws it as
   cards, and so that the owner can edit the skeleton as any other row. Make one **skeleton bite per
   User Task** the skeleton covers: ID `F<n>-w<k>` (`F1-w1`, `F1-w2`, … — the `w` plus a digit never
   collides with a slicer's letter IDs), a title with a subject that says what the user does in that
   User Task *with the shortcut* ("Ana picks a hardcoded clip"), tagged `(skeleton)`, its options, no
   `→ Slice` yet.
3. Options that go into a skeleton bite **leave their bite**; if that empties a bite, remove it; if
   it breaks another bite's `depends on`, repoint it to `Slice 1`. The bites left stay the backlog.
4. **Name the appetite.** Propose a short name in kebab-case, with your recommendation ("yes" accepts it).
   Ask it in the decision point of 3d if there is one, otherwise as one short question.
5. Write the **roadmap** — [Proposed slices](resources/proposed-slices.md) — with Slice 1, the
   Walking Skeleton, as its first row, then the bites that are left. In "Why this order", Slice 1
   says which seams are **real** and which **faked**, and each row says what it **leaves open** when
   that matters (an uncertainty or rabbit hole it does not touch). Risk is a conditioning factor, not
   a rule: the Engineer flags it, the PM weighs it against value, and the first slice may give value
   without going into the riskiest unknown.

---

## Step 4: Write the Appetite & the Summary

1. Rename `appetites/<nn>-wip` to `appetites/<nn>-<name>`, `mkdir -p appetites/<nn>-<name>/slicing`, and
   **write** the files of [The appetite layout](#the-appetite-layout) from the (reconciled) files in
   `work/`. **Copy, do not retype**: cut each section out of `work/F<k>.md` with the shell (`sed -n`,
   `awk`, `node -e`) or your editor instead of writing it out again — a trace is tens of KB.
   - `appetites/<nn>-<name>/slicing/F<k>.md` — one per Feature: the `## Slicing` … `### Coverage` part of
     `work/F<k>.md` (the Walking Skeleton proposal, Pruned, Bites and Self-check go elsewhere; the
     Assumptions to the `## Notes` of `context.md`): its reconciled trace (Steps, options,
     strategies, targets, bite of each live option, Coverage) exactly as the slicer wrote it plus the
     trio's added options. The slicer's `skeleton` marker stays on the options of the proposed
     skeleton; `bokata-spec` replaces it with `→ Slice n` when a Slice takes them;
   - `appetites/<nn>-<name>/pruned.md` (the full `### Pruned` list, with its count by reason),
     `context.md` (`work/context.md`, moved, with `## Notes` and `## Trio notes` appended after the Discovery Context);
     then **delete `work/`**. **There is no `slice-<n>.md`**: nothing is specified yet;
   - the index `appetites/<nn>-<name>.md` from [appetite-template.md](resources/appetite-template.md):
     header with the `Appetite:` sentence and `Status: open`; an **empty** `## Slices` (its comment only); `## Backlog` with
     **every bite**, grouped by Feature and User Task and ordered by value (must-have first,
     `~nice-to-have` after), each on one line **copied as the slicer returned it** (the canonical
     bite line of `output-template-bites.md`; never reformat it), the skeleton bites as
     `(skeleton)` lines with no `→ Slice`; `deferred` bites (`F1-d1`, …) in their own group; never a flat
     list of option IDs. Put **`### Proposed slices`** above the bites (3e); and `## Files` linking
     everything above.
2. In `features.md`, set each picked Feature's `**Appetite:**` line:
   `**Appetite:** → <nn>-<name> · 0/<total> options · next: <bite ID> <bite title>` (the first bite of
   the first proposed row). Nothing else about the slicing goes into `features.md`.
3. **Refresh the story map** (if `story_map`): run the `bokata-render` script, in the foreground:
   ```bash
   node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug>
   ```
   If it prints a `file:line: problem`, the appetite or `features.md` broke the format: fix it and run it again.

---

## Step 5: Verify & Summarize

- [ ] Every picked Feature was sliced by a `feature-slicer` subagent and passed the gate
- [ ] The trio reviewed the full traces and the bites; their added options are in the Slicing
      and each in exactly one bite
- [ ] The appetite has its index (the `Appetite:` sentence, empty `## Slices`, Backlog of bites, `### Proposed slices`) and its
      folder: `slicing/F<k>.md` per Feature, `context.md`, `pruned.md` — and **no** `slice-<n>.md`
- [ ] `features.md` gained only a `**Appetite:**` line per picked Feature
- [ ] The `bokata-render` script ran without errors (if `story_map`)

Print:
```
## ✓ Appetite Ready — a proposal

**Appetite:** <nn>-<name> — Features: {{FEATURES}} · open
**Location:** <docs>/{{INITIATIVE_SLUG}}/appetites/<nn>-<name>.md (+ the folder <nn>-<name>/)

**Slicing:** {{NUM_STEPS}} Steps · {{NUM_OPTIONS_TOTAL}} options ({{NUM_PRUNED}} pruned) · {{NUM_BITES}} bites ({{NUM_MUST}} must-have · {{NUM_NICE}} nice-to-have · {{NUM_DEFERRED}} deferred)
**Trio notes:** {{N}} (see the appetite)

**Proposed slices:** Slice 1 {{SLICE_1_ONE_LINE}} · Slice 2 {{SLICE_2_ONE_LINE}} · Slice 3 {{SLICE_3_ONE_LINE}} …
Nothing is specified yet. Review the index and edit the proposal by hand if you want: move bites between
slices, add or drop bites, reorder the rows.

**Next step:** `bokata-spec` — specifies the first proposed slice (Slice 1, the Walking Skeleton):
its rules, its concrete ACs and your approval. Then `bokata-plan`.
```

---

## Adopt (`--from <nn>`): continue what a done appetite left

A `done` appetite means *enough*, not *complete*: it usually leaves bites untaken. To go on, do **not**
reopen it: make a **new appetite that adopts the leftover**. The built Slices stay as history; the new
appetite has its own sentence, its own cut line and its own Slice numbers, starting at 1.

**The leftover** of a `done` appetite is the bites of its `## Backlog` with no `→ Slice n` (`must-have`,
`~nice-to-have` and `deferred`), the options of those bites in `slicing/F<k>.md`, and its `pruned.md`.

`bokata-slice "<appetite>" --from <nn>` runs it. With no argument and no `--from`, if a done appetite
has leftover, offer *"Continue <nn>-<name>: <k> bites left (<m> must-have): <first titles>"* among the
example appetites of Step 1. Refuse an appetite that is still `open` (use `bokata-spec` on it, or
`--done` first) and a Feature that has another open appetite.

1. **Show the leftover**, grouped by Feature and User Task, `must-have` first, deferred last, with what
   the done appetite built (its Slices' outcomes) and what it learned (the `## Learned` entries of its `slice-<n>.md`, with the leftover bites they affect). Get the appetite sentence as in Step 1, now
   *from the leftover*: "what do you want to have **now**?", with the cut line drawn over the bites.
   Recommend the bites that serve the sentence; the user picks. **The bites not picked stay in the
   source appetite's Backlog**, still adoptable later. A `deferred` bite: ask whether its reason
   still holds, as `bokata-spec` does.
2. **Number and name the new appetite** (as Step 1), `mkdir -p appetites/<mm>-wip/work`.
3. **Move, do not copy** (an option or a bite lives in one place):
   - the picked **bite lines** go to the new index's `## Backlog`, same IDs and same lines. A
     `depends on` that named something the source built (`Slice 1`, a taken bite) becomes
     `built (<nn> · Slice <n>)`; one that names a source bite not picked: ask to add it, or flag it;
   - their **options** go to the new `slicing/F<k>.md`: the User Task headings and every Step line
     of the source trace come along (Step, layer, target), but only the picked options. A Step whose
     options were built gets `· note: built in <nn> (F1-2.1 → Slice 1)`. The moved options leave the
     source's `slicing/F<k>.md`;
   - the source's `pruned.md` lines for those Features are **copied** to the new `pruned.md` (the
     pruned options are not live, and the Trio may restore one);
   - `context.md`: a Discovery Context for the new appetite — the sentence, what was built,
     `Adopted from <nn>-<name>` (a link to its index), plus anything the user adds — and a link to the
     source's `context.md` for the layer and constraint decisions, which are not copied;
   - in the **source** appetite's `context.md` `## Notes`: `Leftover adopted by <mm>-<name>: <bite IDs>`.
4. **Review.** There is no slicer wave: the leftover is already sliced and pruned. Run **Wave 2 of Step 3c**
   (the Trio, paths only) with one more line: *"This appetite adopts what <nn> left; what <nn> built is
   in its `slice-<n>.md` files. Do the picked bites still make sense after what was built, and does
   their order serve the `Appetite:` sentence?"* Then Step 3d. The gate of 3b is only mechanical here:
   every picked option is in exactly one bite, every bite has its fields, no dependency cycle. A
   missing option gets the next free ID **across both appetites' traces**.
5. **Roadmap.** Write `### Proposed slices` from the picked bites as in 3e, but **with no skeleton
   row**: the skeleton is already built, so `Slice 1` is simply the first bites to build now, and
   "Why this order" says what it builds on and what it leaves open.
6. Write the index (Step 4) with an `Adopts:` line in its header, set the `**Appetite:**` line of each
   Feature (`→ <mm>-<name> · … · earlier: <nn>-<name> done`), run the `bokata-render` script, and
   print the summary of Step 5 with `Adopts:` and the bites left in the source.

## Done (`--done`)

Only when the user asks — nothing marks an appetite done by itself. First **sweep**: read every
`slice-<n>.md` and `plan.md`'s section for this appetite and **list what is still open** — a Slice whose
`State` is not `done`, unchecked steps in `plan.md`, a `## Pending` item, a proposed slice that
was never specified — and **compare what is built with the `Appetite:` sentence of the index**:
say what the user can do now, what the sentence asks that is still missing, and which `must-have`
bites are still in the backlog (a `must-have` is a bite the appetite is not satisfied without).
*Done* means *enough*: the user may close an appetite with must-haves untaken; then list them in
the closing note. Ask whether to go on. Then set `Status: done` in the index header,
add a closing line to the `## Notes` of `context.md` (what is built, which bites stay in the backlog),
delete this appetite's section from `plan.md` if it still has one, update the `**Appetite:**` lines in
`features.md` with `· done`, and run the `bokata-render` script. The backlog and the proposed
slices stay in the index, as what the appetite left. To build more of these Features later, a **new**
appetite adopts that leftover (`bokata-slice "<appetite>" --from <nn>`); a done appetite is not reopened. A done *appetite* is not
a done *slice*: the `State: done` of a Slice is set by the executor, and a done appetite renders all
its Slices as done.

## Check (`--check`)

Run `node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug> --check`: it parses
`features.md`, the appetites and `plan.md` with the same parser the story map uses and prints every
`file:line: problem` (a Slice naming a bite that has no line, a bite whose option is not in the
Slicing, a Slice with no `slice-<n>.md`, an unknown `State`, a proposed row that names an unknown bite or
a bite a Slice already took, a bite in two rows, …) without writing anything. Report them; fix the
markdown, never the parser. It is what to run after editing the proposed slices by hand.

---

## Quality Checks (Before Writing)

- [ ] Discovery Context present; scope cuts recorded as Deferred, not removed
- [ ] Wave 1 issued in one message, one `feature-slicer` per Feature; no Feature sliced inline
- [ ] Every trace passed the gate (≥3 options before pruning and ≥2 strategies per Step, cheap option,
      full Coverage, pruned with a reason, a target per Step, every live option in exactly one bite)
- [ ] Cross-Feature `depends on: F<n> (…)` references were resolved to bite IDs, with no cycle
- [ ] Wave 2 (trio) saw the full traces and the bites and completed before reconciliation
- [ ] The Backlog lists bites with user-language titles, never loose option IDs
- [ ] `### Proposed slices` exists: Slice 1 (the skeleton bites, one per User Task) first, every must-have bite
      in exactly one row, dependencies respected, a reason per row
- [ ] The skeleton covers every User Task of the picked Features as skeleton bites with no `→ Slice`, or says under `Left out of the skeleton:` which it skips and why
- [ ] **No concrete ACs and no `slice-<n>.md`**: specifying is `bokata-spec`'s job
- [ ] No duration written anywhere
- [ ] `features.md` holds only the summary `**Appetite:**` line per Feature
- [ ] No subagent prompt contains a pasted trace, report or Discovery Context: only paths
- [ ] The `work/` folder is gone and `appetites/<nn>-wip` was renamed
- [ ] The `bokata-render` script ran right after the appetite was final
