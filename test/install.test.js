const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { SKILLS, AGENTS } = require('../src/install');
const { parseAgent } = require('../src/agents');

const BIN = path.join(__dirname, '..', 'bin', 'bokata.js');
const ROOT = path.join(__dirname, '..');

function project(setup = () => {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bokata-'));
  setup(dir);
  return dir;
}

function bokata(cwd, ...args) {
  return execFileSync('node', [BIN, ...args], { cwd, encoding: 'utf8' });
}

function read(dir, ...parts) {
  return fs.readFileSync(path.join(dir, ...parts), 'utf8');
}

test('every listed skill and agent exists in the package', () => {
  for (const skill of SKILLS) {
    assert.ok(fs.existsSync(path.join(ROOT, '.agents', 'skills', skill, 'SKILL.md')), skill);
  }
  for (const agent of AGENTS) {
    const { meta } = parseAgent(read(ROOT, 'agents', `${agent}.md`));
    assert.strictEqual(meta.name, agent);
    assert.ok(['trio', 'executor', 'reviewer'].includes(meta.role), `${agent} role`);
  }
});

test('installs skills once in .agents/skills and links them for Claude Code', () => {
  const dir = project();
  bokata(dir, 'install', '--claude', '--yes');

  for (const skill of SKILLS) {
    assert.ok(fs.existsSync(path.join(dir, '.agents', 'skills', skill, 'SKILL.md')), skill);
    const link = path.join(dir, '.claude', 'skills', skill);
    assert.ok(fs.lstatSync(link).isSymbolicLink(), `${skill} is a symlink`);
    assert.ok(fs.existsSync(path.join(link, 'SKILL.md')), `${skill} link resolves`);
  }
});

test('replaces an old copied skill folder with a link', () => {
  const dir = project((d) => {
    fs.mkdirSync(path.join(d, '.claude', 'skills', 'bokata-feature-slicer'), { recursive: true });
    fs.writeFileSync(path.join(d, '.claude', 'skills', 'bokata-feature-slicer', 'SKILL.md'), 'old');
  });
  bokata(dir, 'install', '--claude', '--yes');

  assert.ok(fs.lstatSync(path.join(dir, '.claude', 'skills', 'bokata-feature-slicer')).isSymbolicLink());
});

test('generates the executor for each harness with the configured code method and model', () => {
  const dir = project((d) => {
    fs.writeFileSync(
      path.join(d, '.bokata.json'),
      JSON.stringify({
        methods: { code: 'my-tdd' },
        models: { opencode: { executor: 'opencode-go/deepseek-v4.1-flash' }, claude: { executor: 'sonnet' } }
      })
    );
  });
  bokata(dir, 'install', '--claude', '--opencode', '--codex', '--cursor', '--yes');

  const claude = read(dir, '.claude', 'agents', 'code-executor.md');
  assert.match(claude, /^model: sonnet$/m);
  assert.match(claude, /^skills:\n {2}- my-tdd$/m);

  const opencode = read(dir, '.opencode', 'agents', 'code-executor.md');
  assert.match(opencode, /^model: opencode-go\/deepseek-v4\.1-flash$/m);
  assert.match(opencode, /^mode: all$/m);
  assert.match(opencode, /"git push\*": deny/);
  assert.match(opencode, /First, load the skill `my-tdd`/);

  const codex = read(dir, '.codex', 'agents', 'code-executor.toml');
  assert.match(codex, /^sandbox_mode = "workspace-write"$/m);

  assert.ok(fs.existsSync(path.join(dir, '.cursor', 'agents', 'code-executor.md')));
  assert.ok(!read(dir, '.claude', 'agents', 'code-executor.md').includes('{{'));
});

test('the design reviewer loads the configured refactor method', () => {
  const dir = project((d) => {
    fs.writeFileSync(path.join(d, '.bokata.json'), JSON.stringify({ methods: { refactor: 'my-refactoring' } }));
  });
  bokata(dir, 'install', '--claude', '--opencode', '--yes');

  assert.match(read(dir, '.claude', 'agents', 'design-reviewer.md'), /^skills:\n {2}- my-refactoring$/m);
  assert.match(read(dir, '.opencode', 'agents', 'design-reviewer.md'), /First, load the skill `my-refactoring`/);
  assert.ok(!read(dir, '.claude', 'agents', 'design-reviewer.md').includes('{{'));
});

test('with no design method the designer and the executor carry no design text', () => {
  const dir = project();
  bokata(dir, 'install', '--claude', '--opencode', '--yes');

  for (const agent of ['bokata-product-designer', 'code-executor']) {
    const claude = read(dir, '.claude', 'agents', `${agent}.md`);
    assert.ok(!claude.includes('{{'), `${agent} has no placeholder left`);
    assert.doesNotMatch(claude, /## Design method/);
    assert.doesNotMatch(claude, /UI skill|user-facing UI/);
    assert.ok(!/\n\n\n/.test(claude), `${agent} has no double blank line`);
  }
  // the designer still reads the optional design context, and its skills list is empty
  assert.doesNotMatch(read(dir, '.claude', 'agents', 'bokata-product-designer.md'), /^skills:/m);
  assert.match(read(dir, '.claude', 'agents', 'bokata-product-designer.md'), /memory\.design/);
  assert.doesNotMatch(read(dir, '.opencode', 'agents', 'bokata-product-designer.md'), /First, load the skill/);
});

test('a configured design method is loaded by the designer and by the executor on UI steps', () => {
  const dir = project((d) => {
    fs.writeFileSync(path.join(d, '.bokata.json'), JSON.stringify({ methods: { design: 'my-design' } }));
  });
  const output = bokata(dir, 'install', '--claude', '--opencode', '--yes');

  const designer = read(dir, '.claude', 'agents', 'bokata-product-designer.md');
  assert.match(designer, /^skills:\n {2}- my-design$/m);
  assert.match(designer, /## Design method/);
  assert.match(designer, /Load the skill `my-design`/);
  assert.match(read(dir, '.opencode', 'agents', 'bokata-product-designer.md'), /First, load the skill `my-design`/);

  const executor = read(dir, '.claude', 'agents', 'code-executor.md');
  assert.match(executor, /^skills:\n {2}- bokata-tdd$/m, 'the design skill is not preloaded for every step');
  assert.match(executor, /also load the skill\s+`my-design`/);

  for (const text of [designer, executor]) assert.ok(!text.includes('{{'));
  assert.match(output, /methods\.design is "my-design" but no skill with that name is installed/);
});

test('warns about a method slot whose skill is not installed', () => {
  const dir = project();
  const output = bokata(dir, 'install', '--claude', '--yes');

  assert.match(output, /methods\.domain is "domain-modeling" but no skill with that name is installed/);
  assert.doesNotMatch(output, /methods\.refactor is/, 'bokata ships its own refactor method');
});

test('read-only agents have no edit tool', () => {
  const dir = project();
  bokata(dir, 'install', '--claude', '--opencode', '--codex', '--yes');

  assert.match(read(dir, '.claude', 'agents', 'design-reviewer.md'), /^tools: Read, Grep, Glob, Bash$/m);
  assert.match(read(dir, '.opencode', 'agents', 'bokata-product-manager.md'), /^ {2}edit: deny$/m);
  assert.match(read(dir, '.codex', 'agents', 'bokata-product-engineer.toml'), /^sandbox_mode = "read-only"$/m);
  assert.match(read(dir, '.codex', 'agents', 'bokata-product-engineer.toml'), /^model = "gpt-5\.6-sol"$/m);
});

test('the feature-slicer may write its own file: a Write tool but no Edit, not read-only', () => {
  const dir = project();
  bokata(dir, 'install', '--claude', '--opencode', '--codex', '--cursor', '--yes');

  assert.match(read(dir, '.claude', 'agents', 'feature-slicer.md'), /^tools: Read, Grep, Glob, Bash, Write$/m);
  assert.doesNotMatch(read(dir, '.opencode', 'agents', 'feature-slicer.md'), /edit: deny/);
  assert.match(read(dir, '.opencode', 'agents', 'feature-slicer.md'), /"git push\*": deny/);
  assert.match(read(dir, '.codex', 'agents', 'feature-slicer.toml'), /^sandbox_mode = "workspace-write"$/m);
  assert.doesNotMatch(read(dir, '.cursor', 'agents', 'feature-slicer.md'), /readonly: true/);
});

test('defaults: planning roles get a planning model, the executor a coding model', () => {
  const dir = project();
  bokata(dir, 'install', '--claude', '--opencode', '--codex', '--cursor', '--yes');

  assert.match(read(dir, '.claude', 'agents', 'bokata-product-manager.md'), /^model: opus$/m);
  assert.match(read(dir, '.claude', 'agents', 'code-executor.md'), /^model: sonnet$/m);
  assert.match(read(dir, '.opencode', 'agents', 'design-reviewer.md'), /^model: opencode-go\/glm-5\.3-flash$/m);
  assert.match(read(dir, '.opencode', 'agents', 'code-executor.md'), /^model: opencode-go\/deepseek-v4\.1-flash$/m);
  assert.match(read(dir, '.codex', 'agents', 'code-executor.toml'), /^model = "gpt-5\.6-luna"$/m);
  assert.match(read(dir, '.cursor', 'agents', 'bokata-product-designer.md'), /^model: glm-flash$/m);
});

test('a role set to null falls back to the harness default model', () => {
  const dir = project((d) => {
    fs.writeFileSync(path.join(d, '.bokata.json'), JSON.stringify({ models: { claude: { executor: null } } }));
  });
  bokata(dir, 'install', '--claude', '--yes');

  assert.doesNotMatch(read(dir, '.claude', 'agents', 'code-executor.md'), /^model:/m);
});

test('writes .bokata.json and keeps the user values on reinstall', () => {
  const dir = project((d) => {
    fs.writeFileSync(path.join(d, '.bokata.json'), JSON.stringify({ docs: 'work', harnesses: ['codex'] }));
  });
  bokata(dir, 'install', '--claude', '--yes');

  const config = JSON.parse(read(dir, '.bokata.json'));
  assert.strictEqual(config.docs, 'work');
  assert.deepStrictEqual(config.harnesses, ['codex', 'claude']);
  assert.strictEqual(config.methods.code, 'bokata-tdd');
});

test('sync regenerates agents from .bokata.json without flags', () => {
  const dir = project();
  bokata(dir, 'install', '--opencode', '--yes');

  const configPath = path.join(dir, '.bokata.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  config.models.opencode = { reviewer: 'opencode-go/glm-5.3-flash' };
  fs.writeFileSync(configPath, JSON.stringify(config));
  bokata(dir, 'sync');

  assert.match(read(dir, '.opencode', 'agents', 'design-reviewer.md'), /^model: opencode-go\/glm-5\.3-flash$/m);
});

test('removes what bokata 2.x installed', () => {
  const dir = project((d) => {
    for (const parts of [
      ['.claude', 'commands', 'bokata'],
      ['.opencode', 'command', 'bokata'],
      ['.opencode', 'skills', 'bokata-feature-mapper'],
      ['.codex', 'resources']
    ]) {
      fs.mkdirSync(path.join(d, ...parts), { recursive: true });
    }
    fs.writeFileSync(path.join(d, '.codex', 'resources', 'html-template.md'), 'x');
    fs.mkdirSync(path.join(d, '.opencode', 'skills', 'my-own-skill'), { recursive: true });
  });
  bokata(dir, 'install', '--claude', '--opencode', '--yes');

  assert.ok(!fs.existsSync(path.join(dir, '.claude', 'commands', 'bokata')));
  assert.ok(!fs.existsSync(path.join(dir, '.opencode', 'command', 'bokata')));
  assert.ok(!fs.existsSync(path.join(dir, '.opencode', 'skills', 'bokata-feature-mapper')));
  assert.ok(!fs.existsSync(path.join(dir, '.codex', 'resources')));
  assert.ok(fs.existsSync(path.join(dir, '.opencode', 'skills', 'my-own-skill')), 'keeps non-bokata skills');
});

test('sync without .bokata.json fails with a hint', () => {
  const dir = project();
  assert.throws(() => execFileSync('node', [BIN, 'sync'], { cwd: dir, stdio: 'pipe' }), /install/);
});

test('removes the skills bokata retired (bokata-inc became bokata-spec), links included', () => {
  const dir = project((d) => {
    fs.mkdirSync(path.join(d, '.claude'));
    for (const parts of [['.agents', 'skills', 'bokata-inc'], ['.claude', 'skills', 'bokata-inc']]) {
      fs.mkdirSync(path.join(d, ...parts), { recursive: true });
      fs.writeFileSync(path.join(d, ...parts, 'SKILL.md'), 'old');
    }
  });
  bokata(dir, 'install', '--yes');
  assert.ok(!fs.existsSync(path.join(dir, '.agents', 'skills', 'bokata-inc')));
  assert.ok(!fs.existsSync(path.join(dir, '.claude', 'skills', 'bokata-inc')));
  assert.ok(fs.existsSync(path.join(dir, '.agents', 'skills', 'bokata-spec', 'SKILL.md')));
});
