---
name: bokata-spec
description: Specify one slice of an appetite — pick its bites (the next proposed slice, a numbered one, or any bites you name), have the Product Trio contribute rules, write concrete Acceptance Criteria (Gherkin) only for it, and re-prune what it makes obsolete. The Walking Skeleton (Slice 1) and every later slice go through it, after bokata-slice and before bokata-plan. Use it when the user wants to take the next slice, spec Slice 3, or build a slice out of named bites.
---

Turn a **proposed** slice into a **specified** one. `bokata-slice` left the bites and a
roadmap of proposed slices in the appetite; this skill commits to one of them: it fixes which bites
the slice takes, writes its concrete ACs, and lets the owner approve them before anything is
planned. You are the neutral coordinator; the PM, Designer and Engineer contribute rules from their
lenses.

```
bokata-slice    →  bites + proposed slices (Slice 1 = the Walking Skeleton), no specs
(you)           →  review the index: move bites, add or drop, reorder the rows
bokata-spec      →  take a slice → trio rules → concrete ACs → you approve   (this skill)
bokata-plan     →  checklist (refuses a Slice that is not specified)
code-executor   →  build → State: done
```

A slice goes **proposed → specified → planned → done**. It is *proposed* while it is only a row
of `### Proposed slices`; it is *specified* once its `slice-<n>.md` exists with approved ACs
(`State: specified`); `bokata-plan` sets *planned*; the executor sets *done*.

## Calls

| Call | Does |
|------|------|
| `bokata-spec` | The **next** slice: the first row of `### Proposed slices` |
| `bokata-spec <n>` | **Slice n**, the proposed row labelled `Slice n` as it stands in the table (with your hand edits) |
| `bokata-spec F1-b F2-c` | A **new** slice made of exactly those bites; it takes the highest number in use plus one, and the bites leave the row they were in |
| `bokata-spec … --appetite <nn>` | Choose the appetite when more than one is open |

- **Resolve the initiative** the way the other skills do: the one the user names, else the only
  initiative under `<docs>` with an appetite; ask if there are several.
- **Resolve the appetite**: the open appetite with proposed slices. If several qualify and `--appetite`
  is not given, ask which one, with your recommendation.
- An `<n>` that is already specified (`slice-<n>.md` exists) is not re-run: say so and point at the
  file — it is edited by hand. An `<n>` that is in no row and in no Slice: say so and list the rows.
- With no rows left, say what the Backlog still holds (`Later`, deferred) and offer
  `bokata-spec <bite IDs>` or `bokata-slice <nn> --done`.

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

Read the appetite **index** (`## Slices`, `## Backlog` — the bite lines and `### Proposed
slices`), `context.md`, `pruned.md`, and the `slicing/F<k>.md` of the Features whose bites
you may take; read an `slice-<n>.md` only for a Slice you must reason about (its `Pending` and
decisions). Also the functional ACs of the touched Features from `features.md`, the glossary and
the constitution. **Do not read the Gherkin of the Slices already built**, but do read their `## Learned` entries
(optional notes tagged `technical | user | business | uncertainty`, each with an `Affects:` line of
bite or option IDs): they are what the built slices taught about whether the path is right.

## Step 2: Choose the bites (Interactive)

1. **Resolve the call** to a set of bites: the first row of the table, the row `Slice <n>`, or the
   bites the user named. Show it as one line of what the user can do, its bite IDs and titles, and
   the option each takes. Then check, and say what fails:
   - every bite has a line in `## Backlog` and no Slice has taken it;
   - `depends on` is satisfied: a bite ID taken by a Slice or in this one, `Slice 1` (already
     specified or part of this one), `none`, or `F<n> (…)` for another Feature that is done or in the
     set. Offer to add the missing bite, or to continue and flag it in `Unknowns`;
   - a `deferred` bite cannot be taken as it is: ask whether its reason still holds; if not,
     reclassify it (and split it if it is big) before taking it.
2. **Slice 1 is the Walking Skeleton**, unless the index has an `Adopts:` line: an appetite that
   continues another has its skeleton already built, so its Slice 1 is just the next bites, and
   `built (<nn> · …)` in a `depends on` counts as met. Its bites are the skeleton bites (`F<n>-w<k>`, `(skeleton)`).
   It should cover **every User Task of the appetite's Features** (a strong suggestion): if the table
   or your edits left one out, say so and check it is listed under `Left out of the skeleton:` with a
   reason; if it is not, ask for one. Every part must be functional on its own: an option with no visible effect alone
   travels with the option that makes it visible.
   **Learned notes.** For every `## Learned` entry of a built Slice (of this appetite, or of the
   source appetite when this one has an `Adopts:` line) whose `Affects:` names a live bite or option,
   say it in one line next to that bite ("F1-b: technical — the decoder drops frames above 30 s") and
   offer the adjustment: reword it, reorder it, add an option, split it, or move it to `Later`. The
   user decides; **never change a bite because of a note without asking**. A note that affects
   nothing live is just context.
3. **Ask once, with a recommendation** (worded so "yes" accepts it): "Take these bites as Slice <n> —
   <name>?" The user can swap, add or drop bites, rename the slice or write their own. **The
   user decides.** If you were called with bite IDs, or the row is untouched, this is the only
   question.
4. **A request no bite has**: add it as a new option to its Step in `slicing/F<k>.md` (next free
   ID, with its strategy) **and to a bite** (new or existing) before using it — the Slicing stays
   the source of truth.
5. **Options the user moves into the slice leave their bite**: if that empties a bite, remove
   it; if it breaks another bite's `depends on`, repoint it to this Slice. The bites that are left
   stay the backlog.

## Step 3: Re-prune

The slice just chosen raises the floor for its Steps: any live option, in any bite, that now
sits below what the slice builds is `obsolete`. Delete it from its `slicing/F<k>.md` and list it
in `pruned.md` with its reason. **Never prune an option a Slice has taken** (`→ Slice n`): the story map
resolves each Slice's options through the Slicing, so those stay. Bites left with no options go away;
a bite whose value shrank is reworded or merged. A removal that would take value away from a bite
goes to the user as one decision point, with your recommended default.

## Step 4: Concrete Acceptance Criteria — this slice only

Never write concrete ACs for options still in the backlog. **Subagents get paths, not pasted
content**: give them the paths of `slicing/F<k>.md` and `context.md`; the slices already in the
appetite are the `## Slices` of the index.

### 4a. Trio contributes Rules (Subagents, Parallel)

One message, three foreground calls, wait for all three:

**Task 1: PM Contribution**
```
subagent_type: bokata-product-manager
prompt: "Contribute business-rule Rules for slice [Slice n] of appetite [nn], from the viability/value lens. You have:
- The slice: [its outcome, its bites (ID and title) and their option IDs — what each option means is in the trace files: <paths>]
- Slices already in the appetite (for context): the `## Slices` of <index path>
- Backbone + functional ACs of the touched User Tasks: <docs>/<slug>/features.md — [the User Task names to read]
- Discovery Context: [path of context.md]
Do NOT ask the user questions. Give launch-blocking rules for this slice and the value it
unlocks. Respect its shortcuts: an option marked fake/hardcoded/manual gets rules for what the user
sees, not for the real thing. Format per your agent file (Contributed Rules — PM Lens)."
```

**Task 2: Designer Contribution**
```
subagent_type: bokata-product-designer
prompt: "Contribute UX/UI Rules for slice [Slice n] of appetite [nn], from the usability/craft lens. You have:
- The slice: [its outcome, its bites (ID and title) and their option IDs — what each option means is in the trace files: <paths>]
- Slices already in the appetite: the `## Slices` of <index path>
- Backbone + functional ACs of the touched User Tasks: <docs>/<slug>/features.md — [the User Task names to read]
- Discovery Context: [path of context.md]
Do NOT ask the user questions. Give the UI states, component reuse and interaction patterns this
slice needs — no more than its options promise. Format per your agent file (Contributed Rules — Designer Lens)."
```

**Task 3: Engineer Contribution**
```
subagent_type: bokata-product-engineer
prompt: "Contribute technical Rules for slice [Slice n] of appetite [nn], from the feasibility/sustainability lens. You have:
- The slice: [its outcome, its bites (ID and title) and their option IDs — what each option means is in the trace files: <paths>]
- Slices already in the appetite: the `## Slices` of <index path>
- Backbone + functional ACs of the touched User Tasks: <docs>/<slug>/features.md — [the User Task names to read]
- Discovery Context: [path of context.md]
Do NOT ask the user questions. Give data shape, contracts, guards and boundary rules for this
slice, and whether it builds on earlier slices or reshapes them. Format per your agent
file (Contributed Rules — Engineer Lens)."
```

### 4b. Consolidate & Invoke the AC Skill

Merge the three contributions into one enrichment block (de-duplicated). Then:
```
bokata-acceptance-criteria --concrete
Input: [the slice: outcome, bites (ID and title), option IDs; the trace files hold what each option means: <paths>]
Enrichment: [consolidated Rules]
Discovery Context: [path of context.md]
Instruction: "Skip your own Phase 0 discovery — it has been resolved upstream. Proceed directly to
Phase 1 (Input Analysis) through Phase 3 (Generate Output), using --concrete depth. Write
scenarios only for this slice, with concrete example data. Return the ## Acceptance Criteria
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

1. Write the draft to `appetites/<nn>-<name>/slice-<n>.md` from [slice-template.md](resources/slice-template.md)
   with **`State: draft`**, `Unknowns:` (from the reviews and anything you could not settle), an empty
   `Parallel-safe:` and the concrete ACs exactly as returned. A leftover draft of an earlier run is
   replaced. The index does not list the Slice yet, so the story map ignores the draft.
2. Show the user, in the conversation: the Slice line (name, outcome, bites), the **Rules**, the
   scenario titles per User Task, what was pruned, the `Unknowns`, and the path of the draft.
   Say that they can read the full Gherkin there.
3. Ask for approval, with the options *approve*, *change* (what to change) and *cancel*
   (delete the draft; nothing else was touched). Apply the changes to the draft and ask again. **Do
   not go on until the owner approves.** Whatever the answer, the proposed rows are untouched until
   then.

## Step 6: Write the slice

Once approved:

1. **`slice-<n>.md`**: set `State: specified`.
2. **The index** `appetites/<nn>-<name>.md`:
   - add `### Slice <n> — <short name>` to `## Slices`, in number order, with `Outcome:` (one
     sentence, user language), `Bites:` and `Detail:` (link to `slice-<n>.md`);
   - in `## Backlog`, append `→ Slice <n>` to the bites it took, after the priority tag (the skeleton
     bites of Slice 1 included: `(skeleton) → Slice 1`);
   - **redo `### Proposed slices`** with [proposed-slices.md](../bokata-slice/resources/proposed-slices.md):
     drop the row of this Slice, take its bites out of any other row, and reorder what is left if the
     pruning, what was built or what was learned changed it. Keep each row's reasons (what is real or faked, what it
     leaves open) and the `Left out of the skeleton:` line.
3. **`slicing/F<k>.md`**: append `→ Slice <n>` to every option the Slice took (replacing the slicer's
   `skeleton` marker). A `skeleton` marker on an option no Slice took stays: it is only the slicer's
   proposal.
4. **`features.md`**: update the `**Appetite:**` line of each touched Feature
   (`→ <nn>-<name> · <taken>/<total> options · next: <bite ID> <bite title>`, where the next bite is
   the first of the first proposed row).
5. **Refresh the story map** (if `story_map`) and validate, in the foreground:
   ```bash
   node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug>
   node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug> --check
   ```
   If either prints a `file:line: problem`, fix the markdown and run it again.

## Step 7: Verify & Summarize

- [ ] The bites exist, are not taken by another Slice, and their dependencies are met or flagged
- [ ] Slice 1 covers every User Task of the appetite's Features as skeleton bites, or each one left out has its reason (an adopting appetite has no skeleton)
- [ ] The re-prune deleted only options no Slice took, each listed in `pruned.md` with its reason
- [ ] Concrete ACs exist only for this slice, in full Gherkin with concrete data, and the owner approved them
- [ ] `slice-<n>.md` says `State: specified`; the index lists the Slice, its bites say `→ Slice <n>`, and no
      proposed row names them
- [ ] No subagent prompt contains a pasted trace, report or Discovery Context: only paths
- [ ] No duration written anywhere
- [ ] The `bokata-render` script ran and `--check` is clean

Print:
```
## ✓ Slice Specified

**Appetite:** <nn>-<name> · **Slice <n> — <name>** (State: specified)
**Outcome:** {{ONE_LINE}}
**Bites:** {{IDS_AND_TITLES}} · {{NUM_OPTIONS}} options · {{NUM_GHERKIN_BLOCKS}} scenarios
**Pruned now:** {{N}} · **Bites left:** {{N}} ({{NUM_MUST}} must-have) · **Unknowns:** {{N}}

**Next step:** `bokata-plan <docs>/{{INITIATIVE_SLUG}}/appetites/<nn>-<name>.md` — inside your harness's plan mode.
Then `code-executor`, and `bokata-spec` again for the next slice (next proposed: Slice <m> — <name>).
```
