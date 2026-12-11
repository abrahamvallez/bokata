// Turns a neutral agent file (agents/*.md) into each harness's agent format.
//
// Neutral frontmatter keys:
//   name, description
//   role    trio | executor | reviewer → picks the model from config.models[harness][role]
//   mode    subagent | all               → opencode mode (all = usable as primary and subagent)
//   access  read | write-own | write
//                                read = no edit tool; the agent keeps a shell to run read commands,
//                                and its own instructions say never to write files
//                                write-own = may create ONE file, the one its prompt names (a Write tool, no
//                                Edit); its instructions say to touch nothing else — no harness can scope a path
//                                write = the executor: full editing, git history commands forbidden
//   skills  JSON array (optional, default [])
// Anywhere in the file, "{{methods.<slot>}}" is replaced with config.methods.<slot> (an error if the
// slot is null). For a slot that may be null: "{{methods.<slot>?}}" becomes '' when unset (an empty
// entry in `skills` is dropped), and "{{#methods.<slot>}}…{{/methods.<slot>}}" keeps its content only
// when the slot is set.

const READ_TOOLS = 'Read, Grep, Glob, Bash';
const WRITE_OWN_TOOLS = 'Read, Grep, Glob, Bash, Write';
const ACCESS_NAMES = ['read', 'write-own', 'write'];
const FORBIDDEN_GIT = ['git push*', 'git merge*', 'git rebase*', 'git stash*', 'git commit --amend*'];

const ROLE_NAMES = ['trio', 'executor', 'reviewer'];
const REQUIRED_KEYS = ['name', 'description', 'role', 'access'];

function parseAgent(source, file = 'agent file') {
  const match = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n+/);
  if (!match) throw new Error(`${file}: no frontmatter`);
  const meta = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, value] = kv;
    if (key === 'skills') {
      try {
        meta.skills = JSON.parse(value);
      } catch {
        throw new Error(`${file}: "skills" must be a JSON array, got ${value}`);
      }
    } else {
      meta[key] = value;
    }
  }
  meta.skills = meta.skills || [];
  for (const key of REQUIRED_KEYS) {
    if (!meta[key]) throw new Error(`${file}: frontmatter lacks "${key}"`);
  }
  if (!ROLE_NAMES.includes(meta.role)) throw new Error(`${file}: unknown role "${meta.role}"`);
  if (!ACCESS_NAMES.includes(meta.access)) throw new Error(`${file}: access must be read, write-own or write`);
  return { meta, body: source.replace(/\r\n/g, '\n').slice(match[0].length) };
}

function resolveAgent(source, config, file) {
  // Optional slots (null in .bokata.json): a block {{#methods.x}}…{{/methods.x}} is dropped when
  // the slot is unset, and {{methods.x?}} becomes '' (an empty skill name is filtered out below).
  const withBlocks = source.replace(
    /\{\{#methods\.(\w+)\}\}\n?([\s\S]*?)\{\{\/methods\.\1\}\}\n?/g,
    (_, slot, inner) => (config.methods[slot] ? inner : '')
  );
  const filled = withBlocks.replace(/\{\{methods\.(\w+)(\?)?\}\}/g, (_, slot, optional) => {
    const skill = config.methods[slot];
    if (skill) return skill;
    if (optional) return '';
    throw new Error(`methods.${slot} is not set in .bokata.json`);
  });
  const agent = parseAgent(filled, file);
  agent.meta.skills = agent.meta.skills.filter(Boolean);
  return agent;
}

function modelFor(config, harness, role) {
  const models = (config.models && config.models[harness]) || {};
  return models[role] || null;
}

function renderClaude({ meta, body }, config) {
  const lines = ['---', `name: ${meta.name}`, `description: ${JSON.stringify(meta.description)}`];
  const model = modelFor(config, 'claude', meta.role);
  if (model) lines.push(`model: ${model}`);
  if (meta.access === 'read') lines.push(`tools: ${READ_TOOLS}`);
  if (meta.access === 'write-own') lines.push(`tools: ${WRITE_OWN_TOOLS}`);
  if (meta.skills.length > 0) {
    lines.push('skills:');
    for (const skill of meta.skills) lines.push(`  - ${skill}`);
  }
  lines.push('---', '');
  return lines.join('\n') + body;
}

function renderCursor({ meta, body }, config) {
  const lines = ['---', `name: ${meta.name}`, `description: ${JSON.stringify(meta.description)}`];
  const model = modelFor(config, 'cursor', meta.role);
  if (model) lines.push(`model: ${model}`);
  if (meta.access === 'read') lines.push('readonly: true');
  lines.push('---', '');
  return lines.join('\n') + loadSkillsPreamble(meta) + body;
}

function renderOpenCode({ meta, body }, config) {
  const lines = ['---', `description: ${JSON.stringify(meta.description)}`, `mode: ${meta.mode || 'subagent'}`];
  const model = modelFor(config, 'opencode', meta.role);
  if (model) lines.push(`model: ${model}`);
  lines.push('permission:');
  if (meta.access === 'read') {
    lines.push('  edit: deny');
  } else {
    lines.push('  bash:');
    for (const pattern of FORBIDDEN_GIT) lines.push(`    "${pattern}": deny`);
    lines.push('    "*": allow');
  }
  lines.push('---', '');
  return lines.join('\n') + loadSkillsPreamble(meta) + body;
}

function renderCodex({ meta, body }, config) {
  const model = modelFor(config, 'codex', meta.role);
  const lines = [
    `name = "${meta.name}"`,
    `description = ${JSON.stringify(meta.description)}`,
    `developer_instructions = ${tomlMultiline(loadSkillsPreamble(meta) + body)}`
  ];
  if (model) {
    lines.push(`model = "${model}"`);
    lines.push('model_reasoning_effort = "high"');
  }
  lines.push(`sandbox_mode = "${meta.access === 'read' ? 'read-only' : 'workspace-write'}"`);
  return lines.join('\n') + '\n';
}

// Literal multi-line strings keep backslashes as written; fall back to an escaped basic string.
function tomlMultiline(text) {
  if (!text.includes("'''")) return `'''\n${text}'''`;
  return `"""\n${text.replace(/\\/g, '\\\\').replace(/"""/g, '\\"\\"\\"')}"""`;
}

// Harnesses without skill preloading are told to load the skills first.
function loadSkillsPreamble(meta) {
  if (meta.skills.length === 0) return '';
  const names = meta.skills.map((s) => `\`${s}\``).join(', ');
  return `First, load the skill ${names} with your skill tool and follow it.\n\n`;
}

const RENDERERS = {
  claude: { dir: ['.claude', 'agents'], ext: '.md', render: renderClaude },
  cursor: { dir: ['.cursor', 'agents'], ext: '.md', render: renderCursor },
  opencode: { dir: ['.opencode', 'agents'], ext: '.md', render: renderOpenCode },
  codex: { dir: ['.codex', 'agents'], ext: '.toml', render: renderCodex }
};

module.exports = { parseAgent, resolveAgent, modelFor, RENDERERS, ROLE_NAMES };
