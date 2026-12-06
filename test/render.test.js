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
const SLICE = (dir) => path.join(dir, 'appetites', '01-skeleton.md');

test('one data model: Features with their User Tasks, appetites with Slices and bites', async () => {
  const { render } = await load();
  const d = dataOf(render(FIXTURE, { date: '2026-11-16' }).html);

  assert.strictEqual(d.initiative, 'Clip Coach');
  assert.deepStrictEqual(d.features.map((f) => [f.code, f.tasks.length]), [['F1', 2], ['F2', 1]]);
  assert.deepStrictEqual(d.features[0].systemTasks, ['Expire old clips']);
  const [s] = d.appetites;
  assert.deepStrictEqual(s.slices.map((i) => [i.n, i.state, i.proposed]), [[1, 'done', false], [2, 'building', false], [3, 'proposed', true]]);
  assert.strictEqual(s.bites.length, 5);
});

test('State: done in slice-<n>.md wins; steps of plan.md give planned / building; the Slice keeps its own outcome and bites', async () => {
  const { render } = await load();
  const [s] = dataOf(render(FIXTURE, { date: '2026-11-16' }).html).appetites;
  const [one, two, three] = s.slices;

  assert.strictEqual(one.state, 'done', 'Slice 1 has no section in plan.md any more: State: done is enough');
  assert.strictEqual(one.outcome, 'The coach picks a hardcoded clip and pins one note on it.');
  assert.deepStrictEqual(one.bites, ['1-F1-w1', '1-F1-w2']);
  assert.deepStrictEqual(one.options.map((o) => o.id), ['F1-1.1', 'F1-2.1'], 'an Slice has no Options line: they come from its bites');
  assert.strictEqual(two.state, 'building');
  assert.strictEqual(two.progress, '1/3');
  assert.strictEqual(three.outcome, 'The coach pins several notes');
  assert.deepStrictEqual(three.bites, ['1-F1-b']);
  assert.strictEqual(one.scenarios, 2);
  assert.deepStrictEqual(one.pending, ['Walk through the player on a real phone']);
  assert.match(one.body, /<pre class="gh">[\s\S]*<span class="g-sc"[^>]*>Scenario: Pick the first clip/);
  assert.strictEqual(one.source, 'appetites/01-skeleton/slice-1.md');
});

test('bites: taken by an Slice, proposed, untaken; anchored on the User Task of their first option', async () => {
  const { render } = await load();
  const [s] = dataOf(render(FIXTURE, { date: '2026-11-16' }).html).appetites;
  const by = Object.fromEntries(s.bites.map((b) => [b.id, b]));
  const taskName = (id) => dataOf(render(FIXTURE, { date: 'x' }).html).features.flatMap((f) => f.tasks).find((x) => x.id === id).name;

  assert.deepStrictEqual([by['F1-w1'].taken, by['F1-a'].taken, by['F1-b'].taken, by['F1-d1'].taken], [1, 2, null, null]);
  assert.strictEqual(by['F1-b'].proposedSlice, 3);
  assert.strictEqual(by['F1-d1'].proposedSlice, null);
  assert.strictEqual(by['F1-a'].priority, 'must-have');
  assert.strictEqual(by['F1-w1'].priority, 'skeleton');
  assert.strictEqual(by['F1-d1'].reason, 'needs microphone access');
  assert.strictEqual(by['F1-a'].value, 'the list is the library');
  assert.strictEqual(taskName(by['F1-b'].anchor), 'Mark a moment');
  assert.deepStrictEqual(by['F1-a'].options, [{ id: 'F1-1.2', name: 'Show uploaded clips', task: by['F1-a'].anchor }]);
});

test('a done appetite shows every Slice as done', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '- Status: open', '- Status: done');
  const [s] = dataOf(render(dir, { date: '2026-11-16' }).html).appetites;
  assert.deepStrictEqual(s.slices.filter((i) => !i.proposed).map((i) => i.state), ['done', 'done']);
});

test('without plan.md an Slice takes its own State (sliced when unknown) and the next step is empty', async () => {
  const { render } = await load();
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  const d = dataOf(render(dir, { date: '2026-11-16' }).html);
  assert.deepStrictEqual(d.appetites[0].slices.map((i) => i.state), ['done', 'planned', 'proposed']);
  assert.strictEqual(d.next, null);
});

test('the banner points at the first unchecked step of an open appetite', async () => {
  const { render } = await load();
  assert.match(dataOf(render(FIXTURE, { date: '2026-11-16' }).html).next.text, /^Repository: listClips reads the uploads/);
});

test('counters and summary agree with the markdown', async () => {
  const { render } = await load();
  const { summary } = render(FIXTURE, { date: '2026-11-16' });
  assert.strictEqual(summary, 'story-map.html updated (1/2 slices, 1/3 steps, 2 bites left)');
});

test('an Slice with Options and no Bites is drawn with loose options (older appetites)', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '- Bites: F1-a\n', '- Options: F1-1.2\n');
  const [s] = dataOf(render(dir, { date: '2026-11-16' }).html).appetites;
  assert.deepStrictEqual(s.slices[1].bites, []);
  assert.deepStrictEqual(s.slices[1].options.map((o) => o.id), ['F1-1.2']);
});

test('the same markdown gives the same HTML; --lang sets the page language', async () => {
  const { render } = await load();
  assert.strictEqual(render(FIXTURE, { date: '2026-11-16' }).html, render(FIXTURE, { date: '2026-11-16' }).html);
  assert.match(render(FIXTURE, { lang: 'es', date: '2026-11-16' }).html, /<html lang="es">/);
});

test('the trace of a appetite: its Steps in order, each with its options (what, strategy, target) and the ones pruned from it', async () => {
  const { render } = await load();
  const [s] = dataOf(render(FIXTURE, { date: '2026-11-16' }).html).appetites;

  assert.deepStrictEqual(s.trace.map((x) => [x.f, x.n, x.name, x.kind]), [['F1', 1, 'Show Library', 'UI'], ['F1', 2, 'Pin Note', 'UI']]);
  const [lib, pin] = s.trace;
  assert.deepStrictEqual(lib.options.map((o) => [o.id, o.state]), [['F1-1.0', 'pruned'], ['F1-1.1', 'live'], ['F1-1.2', 'live']], 'pruned options come back into their Step, in ID order');
  assert.deepStrictEqual(lib.options[0], { id: 'F1-1.0', name: 'Show nothing', cat: 'obsolete', reason: 'below F1-1.1', state: 'pruned' });
  assert.deepStrictEqual(lib.options[1], { id: 'F1-1.1', name: 'Show hardcoded list', desc: 'three fixed clips', strategy: 'Dummy to Dynamic', target: false, state: 'live' });
  assert.strictEqual(lib.options[2].target, true, '"→ target" marks the option the appetite should reach in that Step');
  assert.strictEqual(pin.options[0].strategy, 'Zero/One/Many', 'arrows glued to the strategy are not part of it');
  assert.strictEqual(lib.task, s.bites.find((b) => b.id === 'F1-w1').anchor, 'each Step knows its User Task');
});

test('an option line reads the same in the older wording (no " — ", "paquete F6-e → objetivo", covers, deferred)', async () => {
  const { optionTail } = await load();
  const t = (l) => optionTail(l, l.trim().match(/F\d+-\d+\.\d+/)[0]);
  assert.deepStrictEqual(t('  - F6-21.3 Mostrar al jugador · Start with the Outputs · paquete F6-e → objetivo → Slice 6'), { name: 'Mostrar al jugador', desc: '', strategy: 'Start with the Outputs', target: true });
  assert.deepStrictEqual(t('  - F1-1.2 Show it — the real library · Dummy to Dynamic · covers R1 total · F1-a → Slice 2 → target'), { name: 'Show it', desc: 'the real library', strategy: 'Dummy to Dynamic', target: true });
  assert.deepStrictEqual(t('  - F1-1.4 Voice — the coach speaks · Data Variation · deferred (needs mic) · F1-x'), { name: 'Voice', desc: 'the coach speaks', strategy: 'Data Variation', target: false });
  assert.deepStrictEqual(t('  - F1-3.1 Pick — a · b, and c · Business Rule Progression · → Slice 1 → target'), { name: 'Pick', desc: 'a · b, and c', strategy: 'Business Rule Progression', target: true }, 'a " · " inside the description stays in it');
});

test('check: a pruned option whose Step is not in the slicing is a problem', async () => {
  const { check } = await load();
  const dir = copyFixture();
  edit(path.join(dir, 'appetites', '01-skeleton', 'pruned.md'), 'F1-1.0 Show nothing', 'F1-9.0 Show nothing');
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
  edit(path.join(dir, 'appetites', '01-skeleton', 'slicing', 'F1.md'), '### User Task: Mark a moment', '### User Task: Mark a goal');
  assert.throws(() => render(dir), /slicing[\\/]F1\.md:\d+: User Task "Mark a goal" is not a User Task of F1/);
});

test('an Slice that names a bite with no line, or has no bites at all, fails with file:line', async () => {
  const { render } = await load();
  const a = copyFixture();
  edit(SLICE(a), '- Bites: F1-a\n', '- Bites: F1-zz\n');
  assert.throws(() => render(a), /01-skeleton\.md:\d+: Slice 2: bite F1-zz has no line in ## Backlog/);
  const b = copyFixture();
  edit(SLICE(b), '- Bites: F1-a\n', '');
  assert.throws(() => render(b), /01-skeleton\.md:\d+: Slice 2 has no Bites: line/);
});

test('the oldest appetites name only User Tasks as tags: an Slice with just tags is drawn on those columns', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '### Slice 2 — Real clips\n- Outcome: The coach sees the clips that were uploaded.\n- Bites: F1-a\n', '### Slice 2 — Real clips  **[Pick a clip]**\n- Outcome: The coach sees the clips that were uploaded.\n');
  const d = dataOf(render(dir, { date: '2026-11-16' }).html);
  const two = d.appetites[0].slices[1];
  assert.deepStrictEqual(two.bites, []);
  assert.deepStrictEqual(two.options, []);
  assert.strictEqual(two.tasks.length, 1);
  edit(SLICE(dir), '**[Pick a clip]**', '**[Pick a clop]**');
  assert.throws(() => render(dir), /01-skeleton\.md:\d+: Slice 2: User Task "Pick a clop" is not in features\.md/);
});

test('a bite whose first option is not in the slicing fails with file:line', async () => {
  const { render } = await load();
  const dir = copyFixture();
  edit(SLICE(dir), '(must-have) → Slice 2 — F1-1.2', '(must-have) → Slice 2 — F1-9.9');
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
  assert.match(check(FIXTURE).summary, /^ok — 2 Features, 1 appetites, 2 slices, 5 bites$/);

  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'appetites', '01-skeleton', 'slice-2.md'));
  edit(path.join(dir, 'appetites', '01-skeleton', 'slice-1.md'), '- State: done', '- State: finished');
  edit(SLICE(dir), '(skeleton) → Slice 1 — F1-2.1', '(skeleton) → Slice 2 — F1-2.1');
  const text = check(dir).problems.map((p) => `${path.basename(p.file)}:${p.line}: ${p.text}`).join('\n');
  assert.match(text, /01-skeleton\.md:\d+: Slice 2 has no 01-skeleton\/slice-2\.md/);
  assert.match(text, /slice-1\.md:3: unknown State "finished"/);
  assert.match(text, /01-skeleton\.md:\d+: bite F1-w2 says → Slice 2 but Slice 1 lists it/);
});

test('check: a done Slice must not keep its section in plan.md, and a fully checked one must say done', async () => {
  const { check } = await load();
  const dir = copyFixture();
  edit(path.join(dir, 'appetites', '01-skeleton', 'slice-2.md'), '- State: planned', '- State: done');
  assert.match(check(dir).problems.map((p) => p.text).join('\n'), /Appetite 1 · Slice 2 is done but still has a section in plan\.md — delete it/);

  const all = copyFixture();
  fs.writeFileSync(path.join(all, 'plan.md'), '# Plan\n\n## Appetite 01 — Skeleton\n\n### Slice 2 — Real clips\n\nPlan:\n- [x] one\n- [x] two\n');
  assert.match(check(all).problems.map((p) => p.text).join('\n'), /every step of Slice 2 is checked: set "- State: done"/);
});

test('the CLI writes story-map.html, exits 1 on a contract error, honours story_map: false and --check', () => {
  const dir = copyFixture();
  const ok = spawnSync('node', [SCRIPT, dir, '--date', '2026-11-16'], { encoding: 'utf8' });
  assert.strictEqual(ok.status, 0);
  assert.match(ok.stdout, /story-map\.html updated \(1\/2 slices/);
  assert.ok(fs.existsSync(path.join(dir, 'story-map.html')));

  const checked = spawnSync('node', [SCRIPT, dir, '--check'], { encoding: 'utf8' });
  assert.strictEqual(checked.status, 0);
  assert.match(checked.stdout, /^ok — /);

  fs.rmSync(path.join(dir, 'appetites', '01-skeleton', 'slice-2.md'));
  const soft = spawnSync('node', [SCRIPT, dir, '--check'], { encoding: 'utf8' });
  assert.strictEqual(soft.status, 1);
  assert.match(soft.stderr, /✖ .*01-skeleton\.md:\d+: Slice 2 has no/);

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

// ——— a appetite that bokata-slice just wrote: a proposal, no specified slice yet ———

const PROPOSAL = `# Appetite 01 — Skeleton

- Initiative: [Clip Coach](../pitch.md) · Features: F1 Coach reviews a clip
- Appetite: pick a clip and review it with notes
- Status: open

## Slices

<!-- EMPTY when the appetite is created: bokata-spec adds one entry per specified slice. -->

## Backlog

### Proposed slices

| Slice | Bites | What the user gains | Why this order |
|---|---|---|---|
| Slice 1 — Walking skeleton | F1-w1 · F1-w2 | The coach picks a hardcoded clip and pins a note | the thinnest path that runs end to end |
| Slice 2 — Real clips | F1-a | The coach sees the uploaded clips | needs Slice 1 only |
| Later | ~F1-b · deferred F1-d1 | Several notes, voice notes | — |

### F1 — Coach reviews a clip

- **[Pick a clip]**
  - **F1-w1 · Coach picks a hardcoded clip** (skeleton) — F1-1.1
  - **F1-a · Ana sees the real clip list** (must-have) — F1-1.2 · depends on: Slice 1 · value: the list is the library · check: two uploaded clips are listed
- **[Mark a moment]**
  - **F1-w2 · Coach pins one note** (skeleton) — F1-2.1
  - ~**F1-b · Ana pins several notes on one clip** (nice-to-have) — F1-2.2 · depends on: Slice 1 · value: the review is complete · check: three notes show on the timeline
- **[Deferred]**
  - **F1-d1 · Ana speaks a note** (deferred: needs microphone access) — F1-2.3 · prune and split when recovered

## Files

- Slicing: [F1](01-skeleton/slicing/F1.md)
`;

function proposalFixture() {
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  fs.rmSync(path.join(dir, 'appetites', '01-skeleton', 'slice-1.md'));
  fs.rmSync(path.join(dir, 'appetites', '01-skeleton', 'slice-2.md'));
  fs.writeFileSync(SLICE(dir), PROPOSAL);
  return dir;
}

test('a new appetite is a proposal: no specified Slice, every slice drawn as proposed, Slice 1 first, and the banner says bokata-spec', async () => {
  const { render, check } = await load();
  const dir = proposalFixture();
  assert.deepStrictEqual(check(dir).problems, []);
  const { html, summary } = render(dir, { date: '2026-11-16' });
  const d = dataOf(html);
  const [s] = d.appetites;
  assert.deepStrictEqual(s.slices.map((i) => [i.n, i.state, i.proposed]), [[1, 'proposed', true], [2, 'proposed', true]]);
  assert.deepStrictEqual(s.slices[0].bites, ['1-F1-w1', '1-F1-w2'], 'the skeleton bites are the bites of the first proposed row');
  const by = Object.fromEntries(s.bites.map((b) => [b.id, b]));
  assert.deepStrictEqual([by['F1-w1'].taken, by['F1-w1'].proposedSlice, by['F1-w1'].priority], [null, 1, 'skeleton']);
  assert.strictEqual(by['F1-b'].proposedSlice, null, 'a bite of the Later row is in no numbered row');
  assert.match(d.next.text, /^bokata-spec — Slice 1 Walking skeleton \(01-skeleton\)$/);
  assert.strictEqual(summary, 'story-map.html updated (0/0 slices, 0/0 steps, 5 bites left)');
});

test('once Slice 1 is specified the banner asks for bokata-plan; with the plan written it follows the plan', async () => {
  const { render } = await load();
  const dir = proposalFixture();
  fs.writeFileSync(
    SLICE(dir),
    PROPOSAL.replace('## Slices\n', '## Slices\n\n### Slice 1 — Walking skeleton\n- Outcome: The coach picks a hardcoded clip and pins one note on it.\n- Bites: F1-w1, F1-w2\n- Detail: [slice-1.md](01-skeleton/slice-1.md)\n')
      .replace('| Slice 1 — Walking skeleton | F1-w1 · F1-w2 | The coach picks a hardcoded clip and pins a note | the thinnest path that runs end to end |\n', '')
      .replace('(skeleton) — F1-1.1', '(skeleton) → Slice 1 — F1-1.1')
      .replace('(skeleton) — F1-2.1', '(skeleton) → Slice 1 — F1-2.1')
  );
  fs.writeFileSync(path.join(dir, 'appetites', '01-skeleton', 'slice-1.md'), '# Slice 1 — Walking skeleton\n\n- State: specified\n- Unknowns: none\n\nScenario: Pick the first clip\n');
  const d = dataOf(render(dir, { date: '2026-11-16' }).html);
  assert.deepStrictEqual(d.appetites[0].slices.map((i) => [i.n, i.state]), [[1, 'specified'], [2, 'proposed']]);
  assert.match(d.next.text, /^bokata-plan — Slice 1 Walking skeleton \(01-skeleton\)$/);

  fs.writeFileSync(path.join(dir, 'plan.md'), '# Plan\n\n## Appetite 01 — Skeleton\n\n### Slice 1 — Walking skeleton\n\nPlan:\n- [ ] Acceptance: "pick a clip"\n');
  const planned = dataOf(render(dir, { date: '2026-11-16' }).html);
  assert.strictEqual(planned.appetites[0].slices[0].state, 'planned');
  assert.match(planned.next.text, /^Acceptance: "pick a clip"/);
});

test('an old State: sliced reads as specified', async () => {
  const { render, check } = await load();
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  edit(path.join(dir, 'appetites', '01-skeleton', 'slice-2.md'), '- State: planned', '- State: sliced');
  assert.deepStrictEqual(check(dir).problems, []);
  assert.deepStrictEqual(dataOf(render(dir, { date: '2026-11-16' }).html).appetites[0].slices.map((i) => i.state), ['done', 'specified', 'proposed']);
});

test('check: an Slice listed in the index whose file is still a draft (ACs never approved) is a problem', async () => {
  const { check } = await load();
  const dir = copyFixture();
  edit(path.join(dir, 'appetites', '01-skeleton', 'slice-2.md'), '- State: planned', '- State: draft');
  assert.match(check(dir).problems.map((p) => p.text).join('\n'), /Slice 2 is listed in the index but its file is still a draft/);
});

test('check: what a hand edit of the proposed slices can break is reported with file:line', async () => {
  const { check } = await load();
  const text = (dir) => check(dir).problems.map((p) => `${path.basename(p.file)}:${p.line}: ${p.text}`).join('\n');

  const unknown = proposalFixture();
  edit(SLICE(unknown), '| Slice 2 — Real clips | F1-a |', '| Slice 2 — Real clips | F1-zz |');
  assert.match(text(unknown), /01-skeleton\.md:\d+: proposed Slice 2: bite F1-zz has no line in ## Backlog/);

  const twice = proposalFixture();
  edit(SLICE(twice), '| Slice 2 — Real clips | F1-a |', '| Slice 2 — Real clips | F1-a · F1-w2 |');
  assert.match(text(twice), /bite F1-w2 is in two proposed slices \(Slice 1 and Slice 2\)/);

  const taken = copyFixture();
  edit(SLICE(taken), '| Slice 3 — Many notes | F1-b |', '| Slice 3 — Many notes | F1-b · F1-a |');
  assert.match(text(taken), /proposed Slice 3: bite F1-a is already taken by Slice 2/);

  const dup = copyFixture();
  edit(SLICE(dup), '| Slice 3 — Many notes |', '| Slice 2 — Many notes |');
  assert.match(text(dup), /proposed Slice 2 is already in ## Slices — drop its row/);

  const same = proposalFixture();
  edit(SLICE(same), '| Slice 2 — Real clips |', '| Slice 1 — Real clips |');
  assert.match(text(same), /Slice 1 appears twice in ### Proposed slices/);
});

// ——— an appetite that adopts what a done one left: bites and options moved, no skeleton ———

test('an appetite that adopts the leftover of a done one renders on its own: its Slice 1 is not a skeleton and `built (…)` dependencies are plain text', async () => {
  const { render, check } = await load();
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  const one = path.join(dir, 'appetites', '01-skeleton.md');
  edit(one, '- Status: open', '- Status: done');
  edit(one, '| Slice 3 — Many notes | F1-b | The coach pins several notes | Only needs Slice 1 |\n', '');
  edit(one, '  - ~**F1-b · Ana pins several notes on one clip** (nice-to-have) — F1-2.2 · depends on: Slice 1 · value: the review is complete · check: three notes show on the timeline\n', '');
  edit(path.join(dir, 'appetites', '01-skeleton', 'slicing', 'F1.md'), '  - F1-2.2 Pin many notes — any number of notes · Zero/One/Many · F1-b\n', '');

  fs.mkdirSync(path.join(dir, 'appetites', '02-more-notes', 'slicing'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'appetites', '02-more-notes.md'), `# Appetite 02 — More notes

- Initiative: [Clip Coach](../pitch.md) · Features: F1 Coach reviews a clip
- Adopts: [01-skeleton](01-skeleton.md)
- Appetite: the coach can pin as many notes as the review needs
- Status: open

## Slices

## Backlog

### Proposed slices

| Slice | Bites | What the user gains | Why this order |
|---|---|---|---|
| Slice 1 — Many notes | F1-b | The coach pins several notes | builds on 01 · leaves open: can the timeline hold 50 notes? |

### F1 — Coach reviews a clip

- **[Mark a moment]**
  - ~**F1-b · Ana pins several notes on one clip** (nice-to-have) — F1-2.2 · depends on: built (01-skeleton · Slice 1) · value: the review is complete · check: three notes show on the timeline

## Files

- Slicing: [F1](02-more-notes/slicing/F1.md)
`);
  fs.writeFileSync(path.join(dir, 'appetites', '02-more-notes', 'slicing', 'F1.md'), `### User Task: Mark a moment
- **S2 Pin Note** · UI — a note on the timeline · note: built in 01-skeleton (F1-2.1 → Slice 1)
  - F1-2.2 Pin many notes — any number of notes · Zero/One/Many · F1-b
  - strategies: Zero/One/Many
`);
  assert.deepStrictEqual(check(dir).problems, []);
  const d = dataOf(render(dir, { date: '2026-12-06' }).html);
  assert.deepStrictEqual(d.appetites.map((s) => [s.nn, s.status]), [[1, 'done'], [2, 'open']]);
  const second = d.appetites[1];
  assert.deepStrictEqual(second.slices.map((i) => [i.n, i.state, i.proposed]), [[1, 'proposed', true]]);
  assert.deepStrictEqual(second.bites.map((b) => b.id), ['F1-b']);
});

// ——— ## Learned: optional notes of a slice, each tagged and saying what it affects ———

test('a slice\'s ## Learned entries are read, and --check reports a bad kind, a missing Affects: and an ID that names nothing', async () => {
  const { render, check } = await load();
  const dir = copyFixture();
  assert.deepStrictEqual(check(dir).problems, []);
  const d = dataOf(render(dir, { date: '2026-12-06' }).html);
  const slice1 = d.appetites[0].slices.find((i) => i.n === 1);
  assert.deepStrictEqual(slice1.learned.map((l) => [l.kind, l.affects]), [['user', ['F1-b', 'F1-2.2']], ['uncertainty', []]]);
  assert.match(slice1.body, /Learned/, 'the slice page shows the section');

  const file = path.join(dir, 'appetites', '01-skeleton', 'slice-1.md');
  const said = () => check(dir).problems.map((p) => `${path.basename(p.file)}:${p.line}: ${p.text}`).join('\n');
  edit(file, '  Affects: F1-b, F1-2.2', '  Affects: F1-b, F9-z');
  assert.match(said(), /slice-1\.md:\d+: Learned: Affects names F9-z/);
  edit(file, '  Affects: F1-b, F9-z', '  Affects: F1-b');
  edit(file, '- user: the coach', '- mood: the coach');
  assert.match(said(), /Learned: "mood" is not one of technical \| user \| business \| uncertainty/);
  edit(file, '- mood: the coach', '- user: the coach');
  edit(file, '  Affects: none\n', '');
  assert.match(said(), /Learned: this entry has no "Affects:" line/);
});
