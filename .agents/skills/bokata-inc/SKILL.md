---
name: bokata-inc
description: Specify one increment of a slice — pick its bites (the next proposed increment, a numbered one, or any bites you name), have the Product Trio contribute rules, write concrete Acceptance Criteria (Gherkin) only for it, and re-prune what it makes obsolete. The Walking Skeleton (Inc 1) and every later increment go through it, after bokata-slice and before bokata-plan. Use it when the user wants to take the next increment, spec Inc 3, or build an increment out of named bites.
---

Turn a **proposed** increment into a **specified** one. `bokata-slice` left the bites and a
roadmap of proposed increments in the slice; this skill commits to one of them: it fixes which bites
the increment takes, writes its concrete ACs, and lets the owner approve them before anything is
planned. You are the neutral coordinator; the PM, Designer and Engineer contribute rules from their
lenses.

```
bokata-slice    →  bites + proposed increments (Inc 1 = the Walking Skeleton), no specs
(you)           →  review the index: move bites, add or drop, reorder the rows
bokata-inc      →  take an increment → trio rules → concrete ACs → you approve   (this skill)
bokata-plan     →  checklist (refuses an Inc that is not specified)
code-executor   →  build → State: done
```

An increment goes **proposed → specified → planned → done**. It is *proposed* while it is only a row
of `### Proposed increments`; it is *specified* once its `inc-<n>.md` exists with approved ACs
(`State: specified`); `bokata-plan` sets *planned*; the executor sets *done*.

## Calls

| Call | Does |
|------|------|
| `bokata-inc` | The **next** increment: the first row of `### Proposed increments` |
| `bokata-inc <n>` | **Inc n**, the proposed row labelled `Inc n` as it stands in the table (with your hand edits) |
| `bokata-inc F1-b F2-c` | A **new** increment made of exactly those bites; it takes the highest number in use plus one, and the bites leave the row they were in |
| `bokata-inc … --slice <nn>` | Choose the slice when more than one is open |

- **Resolve the initiative** the way the other skills do: the one the user names, else the only
  initiative under `<docs>` with a slice; ask if there are several.
- **Resolve the slice**: the open slice with proposed increments. If several qualify and `--slice`
  is not given, ask which one, with your recommendation.
- An `<n>` that is already specified (`inc-<n>.md` exists) is not re-run: say so and point at the
  file — it is edited by hand. An `<n>` that is in no row and in no Inc: say so and list the rows.
- With no rows left, say what the Backlog still holds (`Later`, deferred) and offer
  `bokata-inc <bite IDs>` or `bokata-slice <nn> --done`.

## Configuration

Read `.bokata.json` at the project root if it exists. Defaults:

```json
{ "docs": "docs/initiatives",
  "memory": { "constitution": "CONSTITUTION.md", "glossary": "GLOSSARY.md", "adrs": "docs/adrs" },
  "methods": { "domain": "domain-modeling" },
  "story_map": true }
```

`<docs>` is the `docs` value. The story map is drawn by the `bokata-render` script; this skill only
runs it.

---

## Step 1: Read

Read the slice **index** (`## Increments`, `## Backlog` — the bite lines and `### Proposed
increments`), `context.md`, `pruned.md`, and the `slicing/F<k>.md` of the Features whose bites
you may take; read an `inc-<n>.md` only for an Inc you must reason about (its `Pending` and
decisions). Also the functional ACs of the touched Features from `features.md`, the glossary and
the constitution. **Do not read the Gherkin of the Incs already built.**

## Step 2: Choose the bites (Interactive)

1. **Resolve the call** to a set of bites: the first row of the table, the row `Inc <n>`, or the
   bites the user named. Show it as one line of what the user can do, its bite IDs and titles, and
   the option each takes. Then check, and say what fails:
   - every bite has a line in `## Backlog` and no Inc has taken it;
   - `depends on` is satisfied: a bite ID taken by an Inc or in this one, `Inc 1` (already
     specified or part of this one), `none`, or `F<n> (…)` for another Feature that is done or in the
     set. Offer to add the missing bite, or to continue and flag it in `Unknowns`;
   - a `deferred` bite cannot be taken as it is: ask whether its reason still holds; if not,
     reclassify it (and split it if it is big) before taking it.
2. **Inc 1 is the Walking Skeleton.** Its bites are the skeleton bites (`F<n>-w<k>`, `(skeleton)`).
   It must cover **every User Task of the slice's Features**: if the table or your edits left one
   out, say so. Every part must be functional on its own: an option with no visible effect alone
   travels with the option that makes it visible.
3. **Ask once, with a recommendation** (worded so "yes" accepts it): "Take these bites as Inc <n> —
   <name>?" The user can swap, add or drop bites, rename the increment or write their own. **The
   user decides.** If you were called with bite IDs, or the row is untouched, this is the only
   question.
4. **A request no bite has**: add it as a new option to its Step in `slicing/F<k>.md` (next free
   ID, with its strategy) **and to a bite** (new or existing) before using it — the Slicing stays
   the source of truth.
5. **Options the user moves into the increment leave their bite**: if that empties a bite, remove
   it; if it breaks another bite's `depends on`, repoint it to this Inc. The bites that are left
   stay the backlog.

## Step 3: Re-prune

The increment just chosen raises the floor for its Steps: any live option, in any bite, that now
sits below what the increment builds is `obsolete`. Delete it from its `slicing/F<k>.md` and list it
in `pruned.md` with its reason. **Never prune an option an Inc has taken** (`→ Inc n`): the story map
resolves each Inc's options through the Slicing, so those stay. Bites left with no options go away;
a bite whose value shrank is reworded or merged. A removal that would take value away from a bite
goes to the user as one decision point, with your recommended default.

## Step 4: Concrete Acceptance Criteria — this increment only

Never write concrete ACs for options still in the backlog. **Subagents get paths, not pasted
content**: give them the paths of `slicing/F<k>.md` and `context.md`; the increments already in the
slice are the `## Increments` of the index.

### 4a. Trio contributes Rules (Subagents, Parallel)

One message, three foreground calls, wait for all three:

**Task 1: PM Contribution**
```
subagent_type: bokata-product-manager
prompt: "Contribute business-rule Rules for increment [Inc n] of slice [nn], from the viability/value lens. You have:
- The increment: [its outcome, its bites (ID and title) and their option IDs — what each option means is in the trace files: <paths>]
- Increments already in the slice (for context): the `## Increments` of <index path>
- Backbone + functional ACs of the touched User Tasks: <docs>/<slug>/features.md — [the User Task names to read]
- Discovery Context: [path of context.md]
Do NOT ask the user questions. Give launch-blocking rules for this increment and the value it
unlocks. Respect its shortcuts: an option marked fake/hardcoded/manual gets rules for what the user
sees, not for the real thing. Format per your agent file (Contributed Rules — PM Lens)."
```

**Task 2: Designer Contribution**
```
subagent_type: bokata-product-designer
prompt: "Contribute UX/UI Rules for increment [Inc n] of slice [nn], from the usability/craft lens. You have:
- The increment: [its outcome, its bites (ID and title) and their option IDs — what each option means is in the trace files: <paths>]
- Increments already in the slice: the `## Increments` of <index path>
- Backbone + functional ACs of the touched User Tasks: <docs>/<slug>/features.md — [the User Task names to read]
- Discovery Context: [path of context.md]
Do NOT ask the user questions. Give the UI states, component reuse and interaction patterns this
increment needs — no more than its options promise. Format per your agent file (Contributed Rules — Designer Lens)."
```

**Task 3: Engineer Contribution**
```
subagent_type: bokata-product-engineer
prompt: "Contribute technical Rules for increment [Inc n] of slice [nn], from the feasibility/sustainability lens. You have:
- The increment: [its outcome, its bites (ID and title) and their option IDs — what each option means is in the trace files: <paths>]
- Increments already in the slice: the `## Increments` of <index path>
- Backbone + functional ACs of the touched User Tasks: <docs>/<slug>/features.md — [the User Task names to read]
- Discovery Context: [path of context.md]
Do NOT ask the user questions. Give data shape, contracts, guards and boundary rules for this
increment, and whether it builds on earlier increments or reshapes them. Format per your agent
file (Contributed Rules — Engineer Lens)."
```

### 4b. Consolidate & Invoke the AC Skill

Merge the three contributions into one enrichment block (de-duplicated). Then:
```
bokata-acceptance-criteria --concrete
Input: [the increment: outcome, bites (ID and title), option IDs; the trace files hold what each option means: <paths>]
Enrichment: [consolidated Rules]
Discovery Context: [path of context.md]
Instruction: "Skip your own Phase 0 discovery — it has been resolved upstream. Proceed directly to
Phase 1 (Input Analysis) through Phase 3 (Generate Output), using --concrete depth. Write
scenarios only for this increment, with concrete example data. Return the ## Acceptance Criteria
(Concrete) section."
```

### 4c. Domain Pass (Interactive)

Load the skill named in `methods.domain` (default `domain-modeling`; skip if `null` or not
installed) and run it over the concrete ACs against the glossary at `memory.glossary`:
- A term the glossary lists under _Avoid_ → replace it with the canonical term.
- Two words for one concept, or one word for two → ask the user, then use the answer everywhere.
- A new concept → settle its name with the user and add it to the glossary (terms only).
- An ADR only at `memory.adrs`, and only when hard to reverse, surprising without context, and the
  result of a real trade-off.

Ask every naming question in one round, numbered, each with your recommended answer. The paths
and formats in `.bokata.json` win over the domain skill's own.

---

## Step 5: Review gate — the owner approves the ACs (Interactive)

The ACs are what `bokata-plan` will turn into a checklist, so this is the last point where a wrong
scenario is cheap.

1. Write the draft to `slices/<nn>-<name>/inc-<n>.md` from [inc-template.md](resources/inc-template.md)
   with **`State: draft`**, `Unknowns:` (from the reviews and anything you could not settle), an empty
   `Parallel-safe:` and the concrete ACs exactly as returned. A leftover draft of an earlier run is
   replaced. The index does not list the Inc yet, so the story map ignores the draft.
2. Show the user, in the conversation: the Inc line (name, outcome, bites), the **Rules**, the
   scenario titles per User Task, what was pruned, the `Unknowns`, and the path of the draft.
   Say that they can read the full Gherkin there.
3. Ask for approval, with the options *approve*, *change* (what to change) and *cancel*
   (delete the draft; nothing else was touched). Apply the changes to the draft and ask again. **Do
   not go on until the owner approves.** Whatever the answer, the proposed rows are untouched until
   then.

## Step 6: Write the increment

Once approved:

1. **`inc-<n>.md`**: set `State: specified`.
2. **The index** `slices/<nn>-<name>.md`:
   - add `### Inc <n> — <short name>` to `## Increments`, in number order, with `Outcome:` (one
     sentence, user language), `Bites:` and `Detail:` (link to `inc-<n>.md`);
   - in `## Backlog`, append `→ Inc <n>` to the bites it took, after the priority tag (the skeleton
     bites of Inc 1 included: `(skeleton) → Inc 1`);
   - **redo `### Proposed increments`** with [proposed-increments.md](../bokata-slice/resources/proposed-increments.md):
     drop the row of this Inc, take its bites out of any other row, and reorder what is left if the
     pruning or what was built changed it.
3. **`slicing/F<k>.md`**: append `→ Inc <n>` to every option the Inc took (replacing the slicer's
   `skeleton` marker). A `skeleton` marker on an option no Inc took stays: it is only the slicer's
   proposal.
4. **`features.md`**: update the `**Slice:**` line of each touched Feature
   (`→ <nn>-<name> · <taken>/<total> options · next: <bite ID> <bite title>`, where the next bite is
   the first of the first proposed row).
5. **Refresh the story map** (if `story_map`) and validate, in the foreground:
   ```bash
   node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug>
   node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug> --check
   ```
   If either prints a `file:line: problem`, fix the markdown and run it again.

## Step 7: Verify & Summarize

- [ ] The bites exist, are not taken by another Inc, and their dependencies are met or flagged
- [ ] Inc 1 covers every User Task of the slice's Features, as skeleton bites
- [ ] The re-prune deleted only options no Inc took, each listed in `pruned.md` with its reason
- [ ] Concrete ACs exist only for this increment, in full Gherkin with concrete data, and the owner approved them
- [ ] `inc-<n>.md` says `State: specified`; the index lists the Inc, its bites say `→ Inc <n>`, and no
      proposed row names them
- [ ] No subagent prompt contains a pasted trace, report or Discovery Context: only paths
- [ ] No duration written anywhere
- [ ] The `bokata-render` script ran and `--check` is clean

Print:
```
## ✓ Increment Specified

**Slice:** <nn>-<name> · **Inc <n> — <name>** (State: specified)
**Outcome:** {{ONE_LINE}}
**Bites:** {{IDS_AND_TITLES}} · {{NUM_OPTIONS}} options · {{NUM_GHERKIN_BLOCKS}} scenarios
**Pruned now:** {{N}} · **Bites left:** {{N}} ({{NUM_MUST}} must-have) · **Unknowns:** {{N}}

**Next step:** `bokata-plan <docs>/{{INITIATIVE_SLUG}}/slices/<nn>-<name>.md` — inside your harness's plan mode.
Then `code-executor`, and `bokata-inc` again for the next increment (next proposed: Inc <m> — <name>).
```
