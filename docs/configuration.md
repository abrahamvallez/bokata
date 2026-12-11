# Configuration — `.bokata.json`

See [reference.md](reference.md) for the full skill and agent details.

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
    "adr_template": null,              // null = bokata's light MADR template
    "design": "DESIGN.md",             // optional: visual system the designer and UI steps follow
    "product": "PRODUCT.md"            // optional: users, platform and principles of the product
  },
  "templates": { "pitch": null, "features": null, "appetite": null },  // your own templates
  "methods": {                         // swap a method skill (see Methods)
    "grill": "grill-with-docs",
    "domain": "domain-modeling",
    "code": "bokata-tdd",
    "refactor": "bokata-refactor",
    "design": null                     // off until you name a design skill
  },
  "harnesses": [],                     // filled by install
  "models": { … }                      // per harness: trio | reviewer | executor (see below)
}
```

## Methods

Bokata decides **what** each phase produces and **where** it goes; a method skill decides
**how** one job is done. Each slot names a skill, and you swap one by naming another skill in
`.bokata.json` (then `npx bokata sync` so the agents pick it up).

| Slot | Default | Loaded by | The job |
|---|---|---|---|
| `grill` | `grill-with-docs` | `bokata-shape` | Interview the user until the problem is narrow |
| `domain` | `domain-modeling` | `bokata-shape`, `bokata-feature-map`, `bokata-spec`; `bokata-plan` only for a concept the glossary lacks | Challenge terms against the glossary; write glossary terms and ADRs as they settle |
| `code` | `bokata-tdd` | `code-executor` | Turn plan steps into tested commits |
| `refactor` | `bokata-refactor` | `bokata-tdd`, `design-reviewer` | Change structure without changing behaviour, and name what to change |
| `design` | none (`null`) | `bokata-product-designer`; `code-executor` on steps that touch UI | Say how to judge and build a user interface: flows, states, hierarchy, accessibility |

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

### The design method

`design` is the only slot that is off by default, since not every project has a UI. Name any
skill that knows how to judge or build interfaces (for example a design skill you installed) and
run `npx bokata sync`. Bokata never calls it with a command: it says "load this skill and follow
it", like `grill`, and the skill picks its own guidance.

- **The designer only reviews.** It loads the skill with the rules that it writes no files (not
  even context files the skill offers to create), asks no questions and skips setup steps that
  run binaries or write files.
- **The executor loads it only on steps that touch UI**, never for the whole slice, and the plan
  and the Slice's scenarios still define the scope.
- **Your design context is optional and wins over the skill.** `memory.design` (`DESIGN.md`:
  visual system, tokens, components) and `memory.product` (`PRODUCT.md`: users, platform,
  principles) are read by the designer and by UI steps when the files exist. A missing file is
  skipped, never created. Without a design file the designer judges against the UI already in
  the code and says which style it assumed.
- **A tool the skill ships** (a linter, a detector) is yours to enforce: put it in the
  Definition of Done of your `AGENTS.md`, which the executor already reads. Bokata does not know
  which design skill you use.

## Default models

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
