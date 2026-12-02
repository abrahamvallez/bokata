const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, '.agents', 'skills', 'bokata-render', 'scripts', 'render.mjs');
const FIXTURE = path.join(__dirname, 'fixtures', 'initiative');

const load = () => import(pathToFileURL(SCRIPT).href);
const dataOf = (html) => JSON.parse(html.match(/window\.DATA=(.*?);<\/script>/s)[1]);

function copyFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bokata-render-'));
  fs.cpSync(FIXTURE, dir, { recursive: true });
  return dir;
}
const edit = (file, from, to) => {
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(from), `${file} lacks ${from}`);
  fs.writeFileSync(file, text.replace(from, to));
};
const SLICE = (dir) => path.join(dir, 'slices', '01-skeleton.md');

test('one data model: Features with their User Tasks, slices with Incs and bites', async () => {
  const { render } = await load();
  const d = dataOf(render(FIXTURE, { date: '2026-11-16' }).html);

  assert.strictEqual(d.initiative, 'Clip Coach');
  assert.deepStrictEqual(d.features.map((f) => [f.code, f.tasks.length]), [['F1', 2], ['F2', 1]]);
  assert.deepStrictEqual(d.features[0].systemTasks, ['Expire old clips']);
  const [s] = d.slices;
  assert.deepStrictEqual(s.incs.map((i) => [i.n, i.state, i.proposed]), [[1, 'done', false], [2, 'building', false], [3, 'proposed', true]]);
  assert.strictEqual(s.bites.length, 5);
});

test('State: done in inc-<n>.md wins; steps of plan.md give planned / building; the Inc keeps its own outcome and bites', async () => {
  const { render } = await load();
  const [s] = dataOf(render(FIXTURE, { date: '2026-11-16' }).html).slices;
  const [one, two, three] = s.incs;

  assert.strictEqual(one.state, 'done', 'Inc 1 has no section in plan.md any more: State: done is enough');
  assert.strictEqual(one.outcome, 'The coach picks a hardcoded clip and pins one note on it.');
  assert.deepStrictEqual(one.bites, ['1-F1-w1', '1-F1-w2']);
  assert.deepStrictEqual(one.options.map((o) => o.id), ['F1-1.1', 'F1-2.1'], 'an Inc has no Options line: they come from its bites');
  assert.strictEqual(two.state, 'building');
  assert.strictEqual(two.progress, '1/3');
  assert.strictEqual(three.outcome, 'The coach pins several notes');
  assert.deepStrictEqual(three.bites, ['1-F1-b']);
  assert.strictEqual(one.scenarios, 2);
  assert.deepStrictEqual(one.pending, ['Walk through the player on a real phone']);
  assert.match(one.body, /<pre class="gh">[\s\S]*<span class="g-sc"[^>]*>Scenario: Pick the first clip/);
  assert.strictEqual(one.source, 'slices/01-skeleton/inc-1.md');
});

test('bites: taken by an Inc, proposed, untaken; anchored on the User Task of their first option', async () => {
  const { render } = await load();
  const [s] = dataOf(render(FIXTURE, { date: '2026-11-16' }).html).slices;
  const by = Object.fromEntries(s.bites.map((b) => [b.id, b]));
  const taskName = (id) => dataOf(render(FIXTURE, { date: 'x' }).html).features.flatMap((f) => f.tasks).find((x) => x.id === id).name;

  assert.deepStrictEqual([by['F1-w1'].taken, by['F1-a'].taken, by['F1-b'].taken, by['F1-d1'].taken], [1, 2, null, null]);
  assert.strictEqual(by['F1-b'].proposedInc, 3);
  assert.strictEqual(by['F1-d1'].proposedInc, null);
  assert.strictEqual(by['F1-a'].priority, 'must-have');
  assert.strictEqual(by['F1-w1'].priority, 'skeleton');
  assert.strictEqual(by['F1-d1'].reason, 'needs microphone access');
  assert.strictEqual(by['F1-a'].value, 'the list is the library');
  assert.strictEqual(taskName(by['F1-b'].anchor), 'Mark a moment');
  assert.deepStrictEqual(by['F1-a'].options, [{ id: 'F1-1.2', name: 'Show uploaded clips', task: by['F1-a'].anchor }]);
});

test('a done slice shows every Inc as done', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '- Status: open', '- Status: done');
  const [s] = dataOf(render(dir, { date: '2026-11-16' }).html).slices;
  assert.deepStrictEqual(s.incs.filter((i) => !i.proposed).map((i) => i.state), ['done', 'done']);
});

test('without plan.md an Inc takes its own State (sliced when unknown) and the next step is empty', async () => {
  const { render } = await load();
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  const d = dataOf(render(dir, { date: '2026-11-16' }).html);
  assert.deepStrictEqual(d.slices[0].incs.map((i) => i.state), ['done', 'planned', 'proposed']);
  assert.strictEqual(d.next, null);
});

test('the banner points at the first unchecked step of an open slice', async () => {
  const { render } = await load();
  assert.match(dataOf(render(FIXTURE, { date: '2026-11-16' }).html).next.text, /^Repository: listClips reads the uploads/);
});

test('counters and summary agree with the markdown', async () => {
  const { render } = await load();
  const { summary } = render(FIXTURE, { date: '2026-11-16' });
  assert.strictEqual(summary, 'story-map.html updated (1/2 increments, 1/3 steps, 2 bites left)');
});

test('an Inc with Options and no Bites is drawn with loose options (older slices)', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '- Bites: F1-a\n', '- Options: F1-1.2\n');
  const [s] = dataOf(render(dir, { date: '2026-11-16' }).html).slices;
  assert.deepStrictEqual(s.incs[1].bites, []);
  assert.deepStrictEqual(s.incs[1].options.map((o) => o.id), ['F1-1.2']);
});

test('the same markdown gives the same HTML; --lang sets the page language', async () => {
  const { render } = await load();
  assert.strictEqual(render(FIXTURE, { date: '2026-11-16' }).html, render(FIXTURE, { date: '2026-11-16' }).html);
  assert.match(render(FIXTURE, { lang: 'es', date: '2026-11-16' }).html, /<html lang="es">/);
});

test('the trace of a slice: its Steps in order, each with its options (what, strategy, target) and the ones pruned from it', async () => {
  const { render } = await load();
  const [s] = dataOf(render(FIXTURE, { date: '2026-11-16' }).html).slices;

  assert.deepStrictEqual(s.trace.map((x) => [x.f, x.n, x.name, x.kind]), [['F1', 1, 'Show Library', 'UI'], ['F1', 2, 'Pin Note', 'UI']]);
  const [lib, pin] = s.trace;
  assert.deepStrictEqual(lib.options.map((o) => [o.id, o.state]), [['F1-1.0', 'pruned'], ['F1-1.1', 'live'], ['F1-1.2', 'live']], 'pruned options come back into their Step, in ID order');
  assert.deepStrictEqual(lib.options[0], { id: 'F1-1.0', name: 'Show nothing', cat: 'obsolete', reason: 'below F1-1.1', state: 'pruned' });
  assert.deepStrictEqual(lib.options[1], { id: 'F1-1.1', name: 'Show hardcoded list', desc: 'three fixed clips', strategy: 'Dummy to Dynamic', target: false, state: 'live' });
  assert.strictEqual(lib.options[2].target, true, '"→ target" marks the option the slice should reach in that Step');
  assert.strictEqual(pin.options[0].strategy, 'Zero/One/Many', 'arrows glued to the strategy are not part of it');
  assert.strictEqual(lib.task, s.bites.find((b) => b.id === 'F1-w1').anchor, 'each Step knows its User Task');
});

test('an option line reads the same in the older wording (no " — ", "paquete F6-e → objetivo", covers, deferred)', async () => {
  const { optionTail } = await load();
  const t = (l) => optionTail(l, l.trim().match(/F\d+-\d+\.\d+/)[0]);
  assert.deepStrictEqual(t('  - F6-21.3 Mostrar al jugador · Start with the Outputs · paquete F6-e → objetivo → Inc 6'), { name: 'Mostrar al jugador', desc: '', strategy: 'Start with the Outputs', target: true });
  assert.deepStrictEqual(t('  - F1-1.2 Show it — the real library · Dummy to Dynamic · covers R1 total · F1-a → Inc 2 → target'), { name: 'Show it', desc: 'the real library', strategy: 'Dummy to Dynamic', target: true });
  assert.deepStrictEqual(t('  - F1-1.4 Voice — the coach speaks · Data Variation · deferred (needs mic) · F1-x'), { name: 'Voice', desc: 'the coach speaks', strategy: 'Data Variation', target: false });
  assert.deepStrictEqual(t('  - F1-3.1 Pick — a · b, and c · Business Rule Progression · → Inc 1 → target'), { name: 'Pick', desc: 'a · b, and c', strategy: 'Business Rule Progression', target: true }, 'a " · " inside the description stays in it');
});

test('check: a pruned option whose Step is not in the slicing is a problem', async () => {
  const { check } = await load();
  const dir = copyFixture();
  edit(path.join(dir, 'slices', '01-skeleton', 'pruned.md'), 'F1-1.0 Show nothing', 'F1-9.0 Show nothing');
  const { problems } = check(dir);
  assert.ok(problems.some((p) => /pruned\.md$/.test(p.file) && /pruned option F1-9\.0 has no Step/.test(p.text)), JSON.stringify(problems));
});

test('the page is one self-contained file: no external resources, no leftover placeholders', async () => {
  const { render } = await load();
  const { html } = render(FIXTURE, { date: '2026-11-16' });
  assert.doesNotMatch(html, /(src|href)="https?:/);
  assert.doesNotMatch(html, /\{\{[A-Z]+\}\}/);
});

test('the page script is valid JavaScript (it has no build step to catch a typo)', async () => {
  const { render } = await load();
  const { html } = render(FIXTURE, { date: '2026-11-16' });
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length >= 2);
  for (const code of scripts) assert.doesNotThrow(() => new Function(code));
});

test('a bite line that breaks the contract fails with file:line', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), 'Ana pins several notes on one clip** (nice-to-have) — F1-2.2', 'Ana pins several notes on one clip** (nice-to-have) F1-2.2');
  assert.throws(() => render(dir), /01-skeleton\.md:\d+: not a bite line/);
});

test('an option under a User Task that features.md does not have fails with file:line', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(path.join(dir, 'slices', '01-skeleton', 'slicing', 'F1.md'), '### User Task: Mark a moment', '### User Task: Mark a goal');
  assert.throws(() => render(dir), /slicing[\\/]F1\.md:\d+: User Task "Mark a goal" is not a User Task of F1/);
});

test('an Inc that names a bite with no line, or has no bites at all, fails with file:line', async () => {
  const { render } = await load();
  const a = copyFixture();
  edit(SLICE(a), '- Bites: F1-a\n', '- Bites: F1-zz\n');
  assert.throws(() => render(a), /01-skeleton\.md:\d+: Inc 2: bite F1-zz has no line in ## Backlog/);
  const b = copyFixture();
  edit(SLICE(b), '- Bites: F1-a\n', '');
  assert.throws(() => render(b), /01-skeleton\.md:\d+: Inc 2 has no Bites: line/);
});

test('the oldest slices name only User Tasks as tags: an Inc with just tags is drawn on those columns', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '### Inc 2 — Real clips\n- Outcome: The coach sees the clips that were uploaded.\n- Bites: F1-a\n', '### Inc 2 — Real clips  **[Pick a clip]**\n- Outcome: The coach sees the clips that were uploaded.\n');
  const d = dataOf(render(dir, { date: '2026-11-16' }).html);
  const two = d.slices[0].incs[1];
  assert.deepStrictEqual(two.bites, []);
  assert.deepStrictEqual(two.options, []);
  assert.strictEqual(two.tasks.length, 1);
  edit(SLICE(dir), '**[Pick a clip]**', '**[Pick a clop]**');
  assert.throws(() => render(dir), /01-skeleton\.md:\d+: Inc 2: User Task "Pick a clop" is not in features\.md/);
});

test('a bite whose first option is not in the slicing fails with file:line', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '(must-have) → Inc 2 — F1-1.2', '(must-have) → Inc 2 — F1-9.9');
  assert.throws(() => render(dir), /01-skeleton\.md:\d+: bite F1-a: its first option F1-9\.9 is not in 01-skeleton\/slicing\//);
});

test('a folder without features.md fails clearly', async () => {
  const { render } = await load();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bokata-render-empty-'));
  assert.throws(() => render(dir), /features\.md: not found/);
});

test('check: a clean initiative passes; every soft problem is listed with file:line', async () => {
  const { check } = await load();
  assert.deepStrictEqual(check(FIXTURE).problems, []);
  assert.match(check(FIXTURE).summary, /^ok — 2 Features, 1 slices, 2 increments, 5 bites$/);

  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'slices', '01-skeleton', 'inc-2.md'));
  edit(path.join(dir, 'slices', '01-skeleton', 'inc-1.md'), '- State: done', '- State: finished');
  edit(SLICE(dir), '(skeleton) → Inc 1 — F1-2.1', '(skeleton) → Inc 2 — F1-2.1');
  const text = check(dir).problems.map((p) => `${path.basename(p.file)}:${p.line}: ${p.text}`).join('\n');
  assert.match(text, /01-skeleton\.md:\d+: Inc 2 has no 01-skeleton\/inc-2\.md/);
  assert.match(text, /inc-1\.md:3: unknown State "finished"/);
  assert.match(text, /01-skeleton\.md:\d+: bite F1-w2 says → Inc 2 but Inc 1 lists it/);
});

test('check: a done Inc must not keep its section in plan.md, and a fully checked one must say done', async () => {
  const { check } = await load();
  const dir = copyFixture();
  edit(path.join(dir, 'slices', '01-skeleton', 'inc-2.md'), '- State: planned', '- State: done');
  assert.match(check(dir).problems.map((p) => p.text).join('\n'), /Slice 1 · Inc 2 is done but still has a section in plan\.md — delete it/);

  const all = copyFixture();
  fs.writeFileSync(path.join(all, 'plan.md'), '# Plan\n\n## Slice 01 — Skeleton\n\n### Inc 2 — Real clips\n\nPlan:\n- [x] one\n- [x] two\n');
  assert.match(check(all).problems.map((p) => p.text).join('\n'), /every step of Inc 2 is checked: set "- State: done"/);
});

test('the CLI writes story-map.html, exits 1 on a contract error, honours story_map: false and --check', () => {
  const dir = copyFixture();
  const ok = spawnSync('node', [SCRIPT, dir, '--date', '2026-11-16'], { encoding: 'utf8' });
  assert.strictEqual(ok.status, 0);
  assert.match(ok.stdout, /story-map\.html updated \(1\/2 increments/);
  assert.ok(fs.existsSync(path.join(dir, 'story-map.html')));

  const checked = spawnSync('node', [SCRIPT, dir, '--check'], { encoding: 'utf8' });
  assert.strictEqual(checked.status, 0);
  assert.match(checked.stdout, /^ok — /);

  fs.rmSync(path.join(dir, 'slices', '01-skeleton', 'inc-2.md'));
  const soft = spawnSync('node', [SCRIPT, dir, '--check'], { encoding: 'utf8' });
  assert.strictEqual(soft.status, 1);
  assert.match(soft.stderr, /✖ .*01-skeleton\.md:\d+: Inc 2 has no/);

  fs.writeFileSync(path.join(dir, 'features.md'), '# Nothing here\n');
  const bad = spawnSync('node', [SCRIPT, dir], { encoding: 'utf8' });
  assert.strictEqual(bad.status, 1);
  assert.match(bad.stderr, /features\.md.*no "Feature:" heading/);

  const off = fs.mkdtempSync(path.join(os.tmpdir(), 'bokata-render-off-'));
  fs.writeFileSync(path.join(off, '.bokata.json'), JSON.stringify({ story_map: false }));
  fs.mkdirSync(path.join(off, 'docs'));
  const skipped = spawnSync('node', [SCRIPT, path.join(off, 'docs')], { encoding: 'utf8' });
  assert.strictEqual(skipped.status, 0);
  assert.match(skipped.stdout, /story map disabled/);
  assert.ok(!fs.existsSync(path.join(off, 'docs', 'story-map.html')));
});

// ——— a slice that bokata-slice just wrote: a proposal, no specified increment yet ———

const PROPOSAL = `# Slice 01 — Skeleton

- Initiative: [Clip Coach](../pitch.md) · Features: F1 Coach reviews a clip
- When it is done, the user can: pick a clip and review it with notes
- Status: open

## Increments

<!-- EMPTY when the slice is created: bokata-inc adds one entry per specified increment. -->

## Backlog

### Proposed increments

| Inc | Bites | What the user gains | Why this order |
|---|---|---|---|
| Inc 1 — Walking skeleton | F1-w1 · F1-w2 | The coach picks a hardcoded clip and pins a note | the thinnest path that runs end to end |
| Inc 2 — Real clips | F1-a | The coach sees the uploaded clips | needs Inc 1 only |
| Later | ~F1-b · deferred F1-d1 | Several notes, voice notes | — |

### F1 — Coach reviews a clip

- **[Pick a clip]**
  - **F1-w1 · Coach picks a hardcoded clip** (skeleton) — F1-1.1
  - **F1-a · Ana sees the real clip list** (must-have) — F1-1.2 · depends on: Inc 1 · value: the list is the library · check: two uploaded clips are listed
- **[Mark a moment]**
  - **F1-w2 · Coach pins one note** (skeleton) — F1-2.1
  - ~**F1-b · Ana pins several notes on one clip** (nice-to-have) — F1-2.2 · depends on: Inc 1 · value: the review is complete · check: three notes show on the timeline
- **[Deferred]**
  - **F1-d1 · Ana speaks a note** (deferred: needs microphone access) — F1-2.3 · prune and split when recovered

## Files

- Slicing: [F1](01-skeleton/slicing/F1.md)
`;

function proposalFixture() {
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  fs.rmSync(path.join(dir, 'slices', '01-skeleton', 'inc-1.md'));
  fs.rmSync(path.join(dir, 'slices', '01-skeleton', 'inc-2.md'));
  fs.writeFileSync(SLICE(dir), PROPOSAL);
  return dir;
}

test('a new slice is a proposal: no specified Inc, every increment drawn as proposed, Inc 1 first, and the banner says bokata-inc', async () => {
  const { render, check } = await load();
  const dir = proposalFixture();
  assert.deepStrictEqual(check(dir).problems, []);
  const { html, summary } = render(dir, { date: '2026-11-16' });
  const d = dataOf(html);
  const [s] = d.slices;
  assert.deepStrictEqual(s.incs.map((i) => [i.n, i.state, i.proposed]), [[1, 'proposed', true], [2, 'proposed', true]]);
  assert.deepStrictEqual(s.incs[0].bites, ['1-F1-w1', '1-F1-w2'], 'the skeleton bites are the bites of the first proposed row');
  const by = Object.fromEntries(s.bites.map((b) => [b.id, b]));
  assert.deepStrictEqual([by['F1-w1'].taken, by['F1-w1'].proposedInc, by['F1-w1'].priority], [null, 1, 'skeleton']);
  assert.strictEqual(by['F1-b'].proposedInc, null, 'a bite of the Later row is in no numbered row');
  assert.match(d.next.text, /^bokata-inc — Inc 1 Walking skeleton \(01-skeleton\)$/);
  assert.strictEqual(summary, 'story-map.html updated (0/0 increments, 0/0 steps, 5 bites left)');
});

test('once Inc 1 is specified the banner asks for bokata-plan; with the plan written it follows the plan', async () => {
  const { render } = await load();
  const dir = proposalFixture();
  fs.writeFileSync(
    SLICE(dir),
    PROPOSAL.replace('## Increments\n', '## Increments\n\n### Inc 1 — Walking skeleton\n- Outcome: The coach picks a hardcoded clip and pins one note on it.\n- Bites: F1-w1, F1-w2\n- Detail: [inc-1.md](01-skeleton/inc-1.md)\n')
      .replace('| Inc 1 — Walking skeleton | F1-w1 · F1-w2 | The coach picks a hardcoded clip and pins a note | the thinnest path that runs end to end |\n', '')
      .replace('(skeleton) — F1-1.1', '(skeleton) → Inc 1 — F1-1.1')
      .replace('(skeleton) — F1-2.1', '(skeleton) → Inc 1 — F1-2.1')
  );
  fs.writeFileSync(path.join(dir, 'slices', '01-skeleton', 'inc-1.md'), '# Inc 1 — Walking skeleton\n\n- State: specified\n- Unknowns: none\n\nScenario: Pick the first clip\n');
  const d = dataOf(render(dir, { date: '2026-11-16' }).html);
  assert.deepStrictEqual(d.slices[0].incs.map((i) => [i.n, i.state]), [[1, 'specified'], [2, 'proposed']]);
  assert.match(d.next.text, /^bokata-plan — Inc 1 Walking skeleton \(01-skeleton\)$/);

  fs.writeFileSync(path.join(dir, 'plan.md'), '# Plan\n\n## Slice 01 — Skeleton\n\n### Inc 1 — Walking skeleton\n\nPlan:\n- [ ] Acceptance: "pick a clip"\n');
  const planned = dataOf(render(dir, { date: '2026-11-16' }).html);
  assert.strictEqual(planned.slices[0].incs[0].state, 'planned');
  assert.match(planned.next.text, /^Acceptance: "pick a clip"/);
});

test('an old State: sliced reads as specified', async () => {
  const { render, check } = await load();
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  edit(path.join(dir, 'slices', '01-skeleton', 'inc-2.md'), '- State: planned', '- State: sliced');
  assert.deepStrictEqual(check(dir).problems, []);
  assert.deepStrictEqual(dataOf(render(dir, { date: '2026-11-16' }).html).slices[0].incs.map((i) => i.state), ['done', 'specified', 'proposed']);
});

test('check: an Inc listed in the index whose file is still a draft (ACs never approved) is a problem', async () => {
  const { check } = await load();
  const dir = copyFixture();
  edit(path.join(dir, 'slices', '01-skeleton', 'inc-2.md'), '- State: planned', '- State: draft');
  assert.match(check(dir).problems.map((p) => p.text).join('\n'), /Inc 2 is listed in the index but its file is still a draft/);
});

test('check: what a hand edit of the proposed increments can break is reported with file:line', async () => {
  const { check } = await load();
  const text = (dir) => check(dir).problems.map((p) => `${path.basename(p.file)}:${p.line}: ${p.text}`).join('\n');

  const unknown = proposalFixture();
  edit(SLICE(unknown), '| Inc 2 — Real clips | F1-a |', '| Inc 2 — Real clips | F1-zz |');
  assert.match(text(unknown), /01-skeleton\.md:\d+: proposed Inc 2: bite F1-zz has no line in ## Backlog/);

  const twice = proposalFixture();
  edit(SLICE(twice), '| Inc 2 — Real clips | F1-a |', '| Inc 2 — Real clips | F1-a · F1-w2 |');
  assert.match(text(twice), /bite F1-w2 is in two proposed increments \(Inc 1 and Inc 2\)/);

  const taken = copyFixture();
  edit(SLICE(taken), '| Inc 3 — Many notes | F1-b |', '| Inc 3 — Many notes | F1-b · F1-a |');
  assert.match(text(taken), /proposed Inc 3: bite F1-a is already taken by Inc 2/);

  const dup = copyFixture();
  edit(SLICE(dup), '| Inc 3 — Many notes |', '| Inc 2 — Many notes |');
  assert.match(text(dup), /proposed Inc 2 is already in ## Increments — drop its row/);

  const same = proposalFixture();
  edit(SLICE(same), '| Inc 2 — Real clips |', '| Inc 1 — Real clips |');
  assert.match(text(same), /Inc 1 appears twice in ### Proposed increments/);
});
