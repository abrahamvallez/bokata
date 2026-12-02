# Bokata

**Shape, slice and build in small steps.** A small, configurable set of agent skills for
Claude Code, OpenCode, Codex and Cursor, built on Teresa Torres' Product Trio.

Big features fail in a predictable way: you specify everything up front, build layer by layer,
and learn that something was wrong only when the last layer lands. Bokata does the opposite. It
cuts the work into **thin vertical slices that run end to end**, grows them **one increment at a
time**, and writes the detailed spec **only for the increment you are about to build**.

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

A feature belongs to one slice only. Nothing is built, and no detailed AC written, until you pick
an increment.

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

| Skill | What it does | Writes |
|---|---|---|
| `bokata-shape` | Interview and shape the idea: narrow the problem, compare 2–3 approaches, set rabbit holes and no-gos | `pitch.md` |
| `bokata-feature-map` | Break the initiative into Features, User Tasks and functional ACs (L only) | `features.md` |
| `bokata-slice` | Cut 1–4 features into bites and **propose** a roadmap of increments. No specs yet: you review it and edit it by hand | `slices/<nn>-<name>.md` |
| `bokata-inc` | **Specify one increment** (the next, `bokata-inc 3`, or `bokata-inc F1-b F2-c`): concrete ACs that you approve | `inc-<n>.md` |
| `bokata-plan` | Turn a specified increment into a checklist that starts with its acceptance test | `plan.md` |
| `bokata-tdd` / `code-executor` | Build the plan in strict small-step TDD, commit by commit | commits |
| `bokata-status` | Read-only: where you are and what is next | — |
| `bokata-render` | Draw `story-map.html`, the visual board of the initiative (a script, no model) | `story-map.html` |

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

## Going deeper

- [docs/reference.md](docs/reference.md): every skill in detail, agents, the files of an
  initiative, increment states, how to run each harness and orchestrator.
- [docs/configuration.md](docs/configuration.md): `.bokata.json`, swapping methods, default models.

## Development

```bash
npm test      # installer tests (node:test, no dependencies)
```

## License

MIT
