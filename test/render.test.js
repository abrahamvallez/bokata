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
const count = (html, pattern) => (html.match(pattern) || []).length;

function copyFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bokata-render-'));
  fs.cpSync(FIXTURE, dir, { recursive: true });
  return dir;
}

test('draws one header per Feature, one column per User Task and the right spans', async () => {
  const { render } = await load();
  const { html } = render(FIXTURE, { date: '2026-11-16' });

  assert.strictEqual(count(html, /class="feature-header"/g), 2);
  assert.strictEqual(count(html, /class="step-card"/g), 3);
  assert.match(html, /data-feature-id="CC-FEAT-001" style="grid-row: 1; grid-column: 1 \/ span 2;"/);
  assert.match(html, /data-feature-id="CC-FEAT-002" style="grid-row: 1; grid-column: 3 \/ span 1;"/);
  assert.match(html, /repeat\(3, minmax\(150px, 1fr\)\)/);
});

test('cards take their state and step badge from plan.md', async () => {
  const { render } = await load();
  const { html } = render(FIXTURE, { date: '2026-11-16' });

  assert.strictEqual(count(html, /class="skeleton-item-card state-done"/g), 2, 'Inc 1 is fully checked on both User Tasks');
  assert.match(html, /class="increment-card state-building"[^>]*data-increment-id="01-Inc2"/);
  assert.match(html, /<span class="steps-badge" data-done="1" data-total="3">/);
  assert.match(html, /<span class="scope-badge">S01 · Inc 2<\/span>/);
});

test('draws only the untaken bites, ordered must-have, nice-to-have, deferred', async () => {
  const { render } = await load();
  const { html } = render(FIXTURE, { date: '2026-11-16' });

  assert.strictEqual(count(html, /class="bite-card/g), 2, 'F1-a is taken by Inc 2');
  assert.doesNotMatch(html, /data-bite-id="F1-a"/);
  const nice = html.indexOf('data-bite-id="F1-b"');
  const deferred = html.indexOf('data-bite-id="F1-d1"');
  assert.ok(nice > 0 && deferred > nice);
  assert.match(html, /<span class="bite-tag">deferred: needs microphone access<\/span>/);
  assert.match(html, /<span class="scope-badge">S01 · Backlog<\/span>/);
  assert.match(html, /grid-row: 4; grid-column: 2;/, 'the bite sits below the skeleton card of its column');
});

test('a User Task nobody sliced keeps its placeholder; System Tasks get a note', async () => {
  const { render } = await load();
  const { html } = render(FIXTURE, { date: '2026-11-16' });

  assert.match(html, /class="release-cell" data-task-id="CC-TASK-003"[^>]*>Not yet sliced</);
  assert.match(html, /class="system-tasks-note"[^>]*>.*Expire old clips/);
});

test('counters, banner and footer agree with the markdown', async () => {
  const { render, } = await load();
  const { html, summary } = render(FIXTURE, { date: '2026-11-16' });

  assert.match(html, /<strong>1<\/strong>\/2 increments/);
  assert.match(html, /<strong>4<\/strong>\/6 steps/);
  assert.match(html, /<strong>0<\/strong>\/1 slices/);
  assert.match(html, /<strong>2<\/strong> bites left/);
  assert.match(html, /<span class="next-text">Repository: listClips reads the uploads/);
  assert.doesNotMatch(html, /id="next-banner" hidden/);
  assert.match(html, /Clip Coach — Story Mapping \| Generated 2026-11-16 \| 2 Features \| 3 Steps \| Sliced: 1\/2/);
  assert.strictEqual(summary, 'story-map.html updated (1/2 increments, 4/6 steps, 2 bites left)');
});

test('the same markdown gives the same HTML', async () => {
  const { render } = await load();
  assert.strictEqual(render(FIXTURE, { date: '2026-11-16' }).html, render(FIXTURE, { date: '2026-11-16' }).html);
});

test('without plan.md every increment is planned, with no badge, and the banner hides', async () => {
  const { render } = await load();
  const dir = copyFixture();
  fs.rmSync(path.join(dir, 'plan.md'));
  const { html } = render(dir, { date: '2026-11-16' });

  assert.strictEqual(count(html, /state-planned/g) >= 3, true);
  assert.doesNotMatch(html, /class="steps-badge"/);
  assert.match(html, /id="next-banner" hidden/);
});

test('a bite line that breaks the contract fails with file:line', async () => {
  const { render } = await load();
  const dir = copyFixture();
  const file = path.join(dir, 'slices', '01-skeleton.md');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('Ana pins several notes on one clip** (nice-to-have) — F1-2.2', 'Ana pins several notes on one clip** (nice-to-have) F1-2.2'));
  assert.throws(() => render(dir), /01-skeleton\.md:\d+: not a bite line/);
});

test('an option under a User Task that features.md does not have fails with file:line', async () => {
  const { render } = await load();
  const dir = copyFixture();
  const file = path.join(dir, 'slices', '01-skeleton.md');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('### User Task: Mark a moment', '### User Task: Mark a goal'));
  assert.throws(() => render(dir), /01-skeleton\.md:\d+: User Task "Mark a goal" is not a User Task of F1/);
});

test('a folder without features.md fails clearly', async () => {
  const { render } = await load();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bokata-render-empty-'));
  assert.throws(() => render(dir), /features\.md: not found/);
});

test('the CLI writes story-map.html, exits 1 on a contract error and honours story_map: false', () => {
  const dir = copyFixture();
  const ok = spawnSync('node', [SCRIPT, dir, '--date', '2026-11-16'], { encoding: 'utf8' });
  assert.strictEqual(ok.status, 0);
  assert.match(ok.stdout, /story-map\.html updated \(1\/2 increments/);
  assert.ok(fs.existsSync(path.join(dir, 'story-map.html')));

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
