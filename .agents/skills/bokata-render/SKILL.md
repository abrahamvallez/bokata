---
name: bokata-render
description: Render the initiative's story-map.html — one self-contained page with the map (Features and User Tasks as columns, one band of bite cards per slice, a Backlog band of untaken bites), a minimap, and a page per slice, bite, User Task and Feature — by running a script over features.md, appetites/ and plan.md. Also validates that markdown (--check). Run by bokata-feature-map, bokata-slice, bokata-spec, bokata-plan, bokata-status and code-executor whenever the markdown changes; no model is involved, so it is instant and always agrees with the markdown. Use it when the user asks to refresh, rebuild or validate the story map.
---

# bokata-render

`story-map.html` is a **derived file**: the markdown is the truth, a script draws the site. Same
markdown, same HTML. Nothing to edit by hand, nothing to keep in sync, and not worth committing
(add it to `.gitignore`).

## Run it

```bash
node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug>
# or, from a project with bokata installed:  npx bokata render <docs>/<initiative-slug>
```

`<docs>` is `docs` in `.bokata.json` (default `docs/initiatives`). It writes
`<docs>/<slug>/story-map.html` and prints one line:
`story-map.html updated (<done>/<total> slices, <done>/<total> steps, <n> bites left)`.
With `"story_map": false` in `.bokata.json` it renders nothing and says so. Options:
`--lang en|es` (the page's language, default `en`), `--date YYYY-MM-DD`, `--out <file>`.

**`--check`** parses everything with the same parser, prints every problem as `file:line: problem`
and writes nothing (exit 1 if there is any). `bokata-slice <nn> --check` runs it (run it after editing the proposed slices by hand).

Run it in the foreground, after the markdown is final (a render takes milliseconds). If it exits
with an error, **show the user the `file:line: problem` it printed** and stop: the markdown broke
the contract below, fix the markdown, never the HTML.

## What the page shows

One file, no server: open it in a browser. Routes are in the URL hash.

- **Map** — a column per User Task under its Feature (zoom XS · S · M · L, fold a Feature into one
  column, hide empty columns, minimap, filters by state and priority). Each appetite is a stack of
  **bands**, one per slice, holding the **bite cards** it took; a dashed band per proposed slice (the roadmap of `### Proposed slices`, the Walking Skeleton of a new appetite included);
  a **Backlog** band with the untaken bites by priority. Card colour = state (done, building, planned,
  proposed, untaken).
- **Slice** (`#/slice/<appetite>-<n>`) — "when it is done" (the outcome), what becomes possible, bites,
  what is pending, the unknowns and, folded, the full detail of its `slice-<n>.md` (rules, Gherkin).
- **Bite** (`#/bite/<appetite>-<id>`) — a bite is eaten across layers: each **Step it touches is a row**
  (titled with its layer: Logic, UI, Integration, Data) and **every option of that Step is a card**, aligned
  in columns by option number. Cards say which bite took the option (★ this bite; any other bite or slice
  keeps its state colour and links to it), which were **pruned** (hatched, with the reason and its category),
  and which is the Step's target (◎). Between two slices of bread: what the user gets and its dependencies
  above, how it is checked below. Zoom L · M · S · XS sets the card width; "Hide pruned" hides the cut ones.
  An appetite cut before Steps were written down falls back to the plain list of options.
- **User Task** (`#/ut/<id>`) — where it is covered in every appetite, and **all the options of each of its
  Steps together**, coloured by the bite that takes them (the place where bites will be chosen).
- **Feature** (`#/feature/<code>`).

## What it reads

| File | Used for |
|---|---|
| `features.md` | `#### Feature: <name>` (+ `<!-- ID: … -->`) → header; `##### User Task: <name>` (+ `<!-- Task ID: … -->`) → one column each; `##### System Task …` → listed on the Feature page |
| `appetites/<nn>-<name>.md` | the index: `- Status: open \| done`; `### Slice <n> — <name>` with `Outcome:` and `Bites:` (only the specified slices; a new appetite has none); `## Backlog`: the bite lines and the `### Proposed slices` table (the proposed slices) |
| `appetites/<nn>-<name>/slicing/F<k>.md` | `### User Task: <name>`, Step lines `- **S1 <name>** · UI — …` and option lines `- F1-1.1 <name> — <what changes> · <strategy> · … [→ Slice n] [→ target]` → which User Task and Step each option (and so each bite) belongs to, and what it says |
| `appetites/<nn>-<name>/pruned.md` | `- F1-1.0 <name> — \`obsolete\`: <reason>` → the cut options, drawn in their Step on the bite page |
| `appetites/<nn>-<name>/slice-<n>.md` | `- State: specified \| planned \| done` (an old `sliced` reads as `specified`), `Unknowns:`, the `Scenario:` lines, the `## Pending` list and the whole body for the Slice page |
| `plan.md` | `## Appetite <nn>` → `### Slice <n>` and their `- [ ]` / `- [x]` boxes → *planned / building*, progress and the "Next" banner |

**State of a slice**: `State: done` in its `slice-<n>.md` (or an appetite with `Status: done`) wins;
otherwise the steps in `plan.md` say planned / building / done; with no steps, its own `State` (specified
by default). A slice with no `slice-<n>.md` is **proposed**: a row of `### Proposed slices`, drawn dashed. `plan.md` is temporary: when a Slice is done its section is deleted and nothing is lost.

A bite line is exactly the canonical one of `bokata-feature-slicer`
(`- **F1-a · <title>** (must-have) — F1-1.2 · depends on: … · value: … · check: …`; the skeleton
bites of Slice 1 are `F1-w1 … (skeleton) — F1-1.1`, and `→ Slice 1` once `bokata-spec` specifies it). A bite is **taken** when a Slice lists it in
`Bites:` (its line then carries `→ Slice <n>`); a Slice with `Options:` and no `Bites:` (older appetites) is
drawn as loose option cards. The tests in `test/render.test.js` (and `test/fixtures/initiative/`)
are the format specification.

The page is `assets/story-map.html` with the data of the initiative embedded; it is self-contained
(no external CSS, JS, fonts or images).
