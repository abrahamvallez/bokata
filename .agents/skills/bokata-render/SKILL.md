---
name: bokata-render
description: Render the initiative's story-map.html dashboard (Patton board with statuses, next step, counters and the untaken bites) by running a script over features.md, slices/*.md and plan.md. Run by bokata-feature-map, bokata-slice, bokata-plan, bokata-status and code-executor whenever the markdown changes; no model is involved, so it is instant and always agrees with the markdown. Use it when the user asks to refresh or rebuild the story map.
---

# bokata-render

`story-map.html` is a **derived file**: the markdown is the truth, a script draws the board. Same
markdown, same HTML. Nothing to edit by hand, nothing to keep in sync.

## Run it

```bash
node .agents/skills/bokata-render/scripts/render.mjs <docs>/<initiative-slug>
# or, from a project with bokata installed:  npx bokata render <docs>/<initiative-slug>
```

`<docs>` is `docs` in `.bokata.json` (default `docs/initiatives`). It writes
`<docs>/<slug>/story-map.html` and prints one line:
`story-map.html updated (<done>/<total> increments, <done>/<total> steps, <n> bites left)`.
With `"story_map": false` in `.bokata.json` it renders nothing and says so. Options:
`--lang <code>` (the page's `lang`, default `en`), `--date YYYY-MM-DD`, `--out <file>`.

Run it in the foreground, after the markdown is final (a render takes milliseconds). If it exits
with an error, **show the user the `file:line: problem` it printed** and stop: the markdown broke
the contract below, fix the markdown, never the HTML.

## What it reads

| File | Used for |
|---|---|
| `features.md` | `#### Feature: <name>` (+ `<!-- ID: … -->`) → header; `##### User Task: <name>` (+ `<!-- Task ID: … -->`) → one column each; `##### System Task …` → a note under its Feature |
| `slices/<nn>-<name>.md` | `- Status: open \| done`; `## Slicing` (`### User Task: <name>` and option lines `- F1-1.1 <name> — …`) to place options; `### Inc <n> — <name> **[User Task]**` with `Options:`, `Bites:` and its `Scenario:` lines → cards; `## Backlog` bite lines → bite cards |
| `plan.md` | `## Slice <nn>` → `### Inc <n>` and their `- [ ]` / `- [x]` boxes → card state (done / building / planned), step badges, counters and the "Next" banner |

A bite line is exactly the canonical one of `bokata-feature-slicer`
(`- **F1-a · <title>** (must-have) — F1-1.2 · depends on: … · value: … · check: …`); a bite is
**taken**, and drawn on no card of its own, when its line carries `→ Inc <n>`. The tests in
`test/render.test.js` (and `test/fixtures/initiative/`) are the format specification.

The page is `assets/story-map.html` with the board filled in; it is self-contained (no external
CSS, JS, fonts or images).
