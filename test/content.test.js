const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { SKILLS, AGENTS } = require('../src/install');
const { parseAgent, ROLE_NAMES } = require('../src/agents');

const ROOT = path.join(__dirname, '..');
const BIN = path.join(ROOT, 'bin', 'bokata.js');

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const markdown = [
  ...walk(path.join(ROOT, '.agents')),
  ...walk(path.join(ROOT, 'agents')),
  path.join(ROOT, 'README.md')
].filter((file) => file.endsWith('.md'));

const rel = (file) => path.relative(ROOT, file);

test('every relative markdown link points at a file that exists', () => {
  const broken = [];
  for (const file of markdown) {
    if (file.endsWith('-template.md')) continue; // templates link to the files they will generate
    const text = fs.readFileSync(file, 'utf8');
    for (const [, target] of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^(https?:|mailto:)/.test(target)) continue;
      const resolved = path.resolve(path.dirname(file), target);
      if (!fs.existsSync(resolved)) broken.push(`${rel(file)} → ${target}`);
    }
  }
  assert.deepStrictEqual(broken, []);
});

test('every resources/ file named in a skill or agent exists', () => {
  const missing = [];
  const skillsDir = path.join(ROOT, '.agents', 'skills');
  for (const file of markdown) {
    const text = fs.readFileSync(file, 'utf8');
    const own = rel(file).startsWith('.agents/skills/') ? rel(file).split('/')[2] : null;
    for (const [, name] of text.matchAll(/resources\/([A-Za-z0-9_.-]+\.md)/g)) {
      const candidates = own ? [own, ...SKILLS] : SKILLS;
      if (!candidates.some((skill) => fs.existsSync(path.join(skillsDir, skill, 'resources', name)))) {
        missing.push(`${rel(file)} → resources/${name}`);
      }
    }
  }
  assert.deepStrictEqual(missing, []);
});

test('every bokata-* name used in the docs is a skill or an agent', () => {
  const known = new Set([...SKILLS, ...AGENTS, 'bokata-story-map']);
  const unknown = [];
  for (const file of markdown) {
    const text = fs.readFileSync(file, 'utf8');
    for (const [name] of text.matchAll(/\bbokata-[a-z]+(?:-[a-z]+)*/g)) {
      if (!known.has(name)) unknown.push(`${rel(file)}: ${name}`);
    }
  }
  assert.deepStrictEqual([...new Set(unknown)], []);
});

test('every agent file has valid frontmatter and its name matches the file', () => {
  for (const agent of AGENTS) {
    const { meta } = parseAgent(fs.readFileSync(path.join(ROOT, 'agents', `${agent}.md`), 'utf8'), agent);
    assert.strictEqual(meta.name, agent);
    assert.ok(ROLE_NAMES.includes(meta.role), `${agent} role`);
    assert.ok(['subagent', 'all'].includes(meta.mode), `${agent} mode`);
    assert.ok(Array.isArray(meta.skills), `${agent} skills`);
    for (const skill of meta.skills) {
      const name = skill.replace(/^\{\{methods\.\w+\??\}\}$/, 'bokata-tdd');
      assert.ok(SKILLS.includes(name), `${agent} loads unknown skill ${skill}`);
    }
  }
});

test('every skill has a name and a description in its frontmatter', () => {
  for (const skill of SKILLS) {
    const text = fs.readFileSync(path.join(ROOT, '.agents', 'skills', skill, 'SKILL.md'), 'utf8');
    const front = text.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(front, `${skill} has frontmatter`);
    assert.match(front[1], new RegExp(`^name: ${skill}$`, 'm'));
    assert.match(front[1], /^description: .{40,}/m);
  }
});

test('the retired story-map-renderer agent is not mentioned by any skill or agent', () => {
  const found = markdown
    .filter((file) => !file.endsWith('README.md'))
    .filter((file) => /story-map-renderer|state-sync|appetite-added/.test(fs.readFileSync(file, 'utf8')))
    .map(rel);
  assert.deepStrictEqual(found, []);
});

test('no leftovers of the 2.x flow or of renamed terms', () => {
  const forbidden = [
    /Increments Backlog/,
    /phase-3-baby-steps/,
    /\bbackbone\.md\b/,
    /feature-backbone-specialist/,
    /(Criteria|Feature) Research Summary/,
    /## Context Analysis/,
    /single-agent/,
    /--close\b/,
    /Current increment:/, // the state of a Slice lives in its own slice-<n>.md now
    /Plan: → \.\.\/plan\.md/,
    /\bpackages?\b.*\bbites?\b|\bbites?\b.*\bpackages?\b/i,
    /bokata-slice(?: <nn>)? --next/, // the next slice is `bokata-spec` now
    /State: sliced|sliced \| planned|\bsliced\b.*\bplanned\b.*\bdone\b/, // a Slice is proposed → specified → planned → done
    // the vocabulary before Appetite / Slice / Bite: the container was "slice", the band was "increment"
    /bokata-inc\b/,
    /\binc-(?:<n>|\d)/,
    /Proposed increments/,
    /\bslices\/(?:<nn>|\d)/,
    /\bInc [0-9n<]/
  ];
  const found = [];
  for (const file of markdown) {
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of forbidden) {
      if (pattern.test(text)) found.push(`${rel(file)}: ${pattern}`);
    }
  }
  assert.deepStrictEqual(found, []);
});

test('subagent prompts pass paths, never pasted traces, reports or Discovery Contexts', () => {
  const skill = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'bokata-slice', 'SKILL.md'), 'utf8');
  assert.doesNotMatch(skill, /\[paste/);
  assert.doesNotMatch(skill, /Discovery Context: \[from Step 2\]/);
  const slicer = fs.readFileSync(path.join(ROOT, 'agents', 'feature-slicer.md'), 'utf8');
  assert.match(slicer, /^access: write-own$/m);
  assert.match(slicer, /Reply in at most 8 lines/);
});

// One canonical bite line, copied unchanged by the slicer, the appetite file and the story map.
const BITE_LINE = /^\s*- ~?\*\*F\d+-(?:[a-z]+|[dw]\d+) · .+\*\* \((?:skeleton|must-have|nice-to-have|deferred(?:: [^)]+)?)\)(?: → Slice \d+)? — /;

test('every example bite line has the canonical shape', () => {
  const bad = [];
  let seen = 0;
  for (const file of markdown) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!/\((?:skeleton|must-have|nice-to-have|deferred)/.test(line) || !/F\d+-[a-z]/.test(line) || !/^\s*- /.test(line)) return;
      seen += 1;
      if (!BITE_LINE.test(line)) bad.push(`${rel(file)}:${i + 1}: ${line.trim().slice(0, 80)}`);
    });
  }
  assert.ok(seen >= 8, `found only ${seen} example bite lines`);
  assert.deepStrictEqual(bad, []);
});

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'bokata-content-'));
}

test('--help prints the help and installs nothing, also after "install"', () => {
  for (const args of [['--help'], ['install', '--help'], ['-h'], ['install', '--claude', '-h']]) {
    const dir = tmp();
    const out = execFileSync('node', [BIN, ...args], { cwd: dir, encoding: 'utf8' });
    assert.match(out, /Usage:/);
    assert.deepStrictEqual(fs.readdirSync(dir), [], args.join(' '));
  }
});

test('an unknown option fails with exit code 1 and installs nothing', () => {
  const dir = tmp();
  const result = spawnSync('node', [BIN, 'install', '--claud', '--yes'], { cwd: dir, encoding: 'utf8' });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /unknown option "--claud"/);
  assert.deepStrictEqual(fs.readdirSync(dir), []);
});

test('sync takes no options', () => {
  const dir = tmp();
  const result = spawnSync('node', [BIN, 'sync', '--claude'], { cwd: dir, encoding: 'utf8' });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /sync takes no options/);
});

test('parseAgent reads CRLF files, defaults skills and names the file in errors', () => {
  const crlf = '---\r\nname: x\r\ndescription: d\r\nrole: trio\r\naccess: read\r\n---\r\nBody\r\n';
  const { meta, body } = parseAgent(crlf, 'x.md');
  assert.deepStrictEqual(meta.skills, []);
  assert.strictEqual(body, 'Body\n');
  assert.throws(() => parseAgent('no frontmatter', 'a.md'), /a\.md: no frontmatter/);
  assert.throws(
    () => parseAgent('---\nname: x\ndescription: d\nrole: boss\naccess: read\n---\n', 'b.md'),
    /b\.md: unknown role "boss"/
  );
  assert.throws(
    () => parseAgent('---\nname: x\ndescription: d\nrole: trio\n---\n', 'c.md'),
    /c\.md: frontmatter lacks "access"/
  );
  assert.throws(
    () => parseAgent('---\nname: x\ndescription: d\nrole: trio\naccess: read\nskills: [oops\n---\n', 'd.md'),
    /d\.md: "skills" must be a JSON array/
  );
});

test('install removes the retired story-map-renderer agent and the render model', () => {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, '.claude', 'agents'), { recursive: true });
  fs.mkdirSync(path.join(dir, '.codex', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude', 'agents', 'story-map-renderer.md'), 'old');
  fs.writeFileSync(path.join(dir, '.codex', 'agents', 'story-map-renderer.toml'), 'old');
  fs.writeFileSync(path.join(dir, '.bokata.json'), JSON.stringify({ models: { claude: { render: 'haiku', executor: 'sonnet' } } }));
  execFileSync('node', [BIN, 'install', '--claude', '--codex', '--yes'], { cwd: dir, encoding: 'utf8' });

  assert.ok(!fs.existsSync(path.join(dir, '.claude', 'agents', 'story-map-renderer.md')));
  assert.ok(!fs.existsSync(path.join(dir, '.codex', 'agents', 'story-map-renderer.toml')));
  assert.ok(fs.existsSync(path.join(dir, '.claude', 'agents', 'code-executor.md')));
  const config = JSON.parse(fs.readFileSync(path.join(dir, '.bokata.json'), 'utf8'));
  assert.strictEqual(config.models.claude.render, undefined);
  assert.strictEqual(config.models.claude.executor, 'sonnet');
});

test('"bokata render" draws the board and ships with the package', () => {
  const dir = tmp();
  const initiative = path.join(dir, 'init');
  fs.cpSync(path.join(__dirname, 'fixtures', 'initiative'), initiative, { recursive: true });
  const out = execFileSync('node', [BIN, 'render', initiative, '--date', '2026-11-16'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /story-map\.html updated/);
  assert.ok(fs.existsSync(path.join(initiative, 'story-map.html')));
  assert.ok(fs.existsSync(path.join(ROOT, '.agents', 'skills', 'bokata-render', 'assets', 'story-map.html')));
});

const skillText = (name) => fs.readFileSync(path.join(ROOT, '.agents', 'skills', name, 'SKILL.md'), 'utf8');
const agentText = (name) => fs.readFileSync(path.join(ROOT, 'agents', `${name}.md`), 'utf8');

test('bokata-slice only proposes: the specs, the review gate and the Slice file belong to bokata-spec', () => {
  const appetite = skillText('bokata-slice');
  assert.doesNotMatch(appetite, /bokata-acceptance-criteria --concrete/, 'bokata-slice writes no concrete ACs');
  assert.doesNotMatch(appetite, /subagent_type: bokata-product-(manager|designer|engineer)\nprompt: "Contribute/, 'no trio Rules contribution in bokata-slice');
  assert.match(appetite, /no `slice-<n>\.md`/i);
  assert.match(appetite, /### Proposed slices/);
  assert.match(appetite, /`bokata-spec`/);
  assert.match(appetite, /--done/);
  assert.match(appetite, /--check/);

  const slice = skillText('bokata-spec');
  assert.match(slice, /bokata-acceptance-criteria --concrete/);
  assert.match(slice, /State: draft/);
  assert.match(slice, /Contribute business-rule Rules/);
  for (const call of ['`bokata-spec`', '`bokata-spec <n>`', '`bokata-spec F1-b F2-c`', '--appetite <nn>']) assert.ok(slice.includes(call), call);
  assert.ok(fs.existsSync(path.join(ROOT, '.agents', 'skills', 'bokata-spec', 'resources', 'slice-template.md')));
  assert.ok(!fs.existsSync(path.join(ROOT, '.agents', 'skills', 'bokata-slice', 'resources', 'slice-template.md')), 'one slice-template, in bokata-spec');
});

test('the downstream skills and agents name bokata-spec where they used to name the old --next', () => {
  assert.match(skillText('bokata-plan'), /bokata-spec/);
  assert.match(skillText('bokata-plan'), /State: specified/);
  assert.match(skillText('bokata-status'), /bokata-spec/);
  assert.match(skillText('bokata-status'), /proposed/);
  assert.match(agentText('code-executor'), /bokata-spec/);
  for (const trio of ['bokata-product-manager', 'bokata-product-designer', 'bokata-product-engineer']) {
    const text = agentText(trio);
    assert.match(text, /### In `bokata-slice` \(Slicing review\)/, trio);
    assert.match(text, /### In `bokata-spec` \(Concrete ACs for one slice\)/, trio);
  }
});

test('an appetite is a sentence; 1–4 Features and full Slice 1 coverage are suggestions; seams and uncertainty are declared', () => {
  const slice = skillText('bokata-slice');
  assert.match(slice, /"<appetite>"/, 'the appetite is an argument of bokata-slice');
  assert.match(slice, /2–3 example appetites/, 'with no argument it proposes some');
  assert.match(slice, /cut line/i);
  assert.match(slice, /suggestion, not a limit/);
  assert.doesNotMatch(slice, /pick \*\*1–4 free Features/, '1–4 is no longer an order');
  assert.match(slice, /compare what is built with the `Appetite:` sentence/);
  assert.match(slice, /Left out of the skeleton:/);
  assert.match(slice, /conditioning factor, not\s+a rule/);

  const template = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'bokata-slice', 'resources', 'appetite-template.md'), 'utf8');
  assert.match(template, /^- Appetite: /m);
  const proposed = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'bokata-slice', 'resources', 'proposed-slices.md'), 'utf8');
  assert.match(proposed, /leaves open/);
  assert.match(proposed, /real: .*faked:/);

  assert.match(skillText('bokata-spec'), /strong suggestion/);
  const slicer = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'bokata-feature-slicer', 'resources', 'phase-3-skeleton.md'), 'utf8');
  assert.match(slicer, /strong suggestion/);
  assert.match(slicer, /Seams:/);
  const bites = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'bokata-feature-slicer', 'resources', 'phase-4-bites.md'), 'utf8');
  assert.match(bites, /not satisfied without it/);
});

test('a done appetite is not reopened: a new appetite adopts its leftover (--from), and a Feature has at most one open appetite', () => {
  const slice = skillText('bokata-slice');
  assert.match(slice, /--from <nn>/);
  assert.match(slice, /## Adopt/);
  assert.match(slice, /Move, do not copy/);
  assert.match(slice, /at most one open appetite/);
  assert.doesNotMatch(slice, /exactly one appetite/);
  assert.doesNotMatch(slice, /never a new appetite for the same Feature/);
  for (const f of ['README.md', 'docs/skills.md']) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.doesNotMatch(text, /Never open a second appetite for the same Feature|belongs to exactly one appetite/, f);
    assert.match(text, /--from <nn>/, f);
  }
  assert.match(skillText('bokata-spec'), /`Adopts:` line/);
  const template = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'bokata-slice', 'resources', 'appetite-template.md'), 'utf8');
  assert.match(template, /Adopts:/);
});

test('a slice may carry a ## Learned note; the executor writes it, bokata-spec reads it and never changes a bite silently', () => {
  const template = fs.readFileSync(path.join(ROOT, '.agents', 'skills', 'bokata-spec', 'resources', 'slice-template.md'), 'utf8');
  assert.match(template, /## Learned/);
  assert.match(template, /technical \| user \| business \| uncertainty/);
  assert.match(template, /Affects:/);
  const spec = skillText('bokata-spec');
  assert.match(spec, /## Learned/);
  assert.match(spec, /never change a bite because of a note without asking/);
  assert.match(agentText('code-executor'), /## Learned/);
  assert.doesNotMatch(template + spec, /\bQA lens\b/i, 'the QA lens is postponed');
});
