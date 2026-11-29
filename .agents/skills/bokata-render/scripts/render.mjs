#!/usr/bin/env node
// Renders <docs>/<initiative>/story-map.html from features.md, slices/*.md and plan.md.
// Deterministic and stateless: the same markdown always gives the same HTML (apart from the date).
// No dependencies, Node >= 18. Usage:
//   node render.mjs <initiative-dir> [--lang en] [--date YYYY-MM-DD] [--out file]
// Exit code 1 (message on stderr, "file:line: problem") when the markdown breaks the contract.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.join(HERE, '..', 'assets', 'story-map.html');

export class RenderError extends Error {
  constructor(file, line, message) {
    super(`${file}${line ? `:${line}` : ''}: ${message}`);
    this.name = 'RenderError';
  }
}

// Slices written by hand (or in Spanish) say the same things with other words.
const FIELD_ALIASES = { 'depende de': 'depends on', valor: 'value', comprobación: 'check' };
const OPTION_ID = /F\d+-\d+\.\d+/g;
const BITE_ID = /\bF\d+-(?:[a-z]+|d\d+)\b/g;

const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const plain = (s) => s.replace(/\*\*/g, '').replace(/`/g, '').trim();
const pad2 = (n) => String(n).padStart(2, '0');

// ——— features.md ———

export function parseFeatures(file) {
  const lines = read(file).split('\n');
  const features = [];
  let initiative = null;
  let feature = null;
  let task = null;
  let collecting = null;
  let fence = false;

  lines.forEach((raw, i) => {
    const n = i + 1;
    if (/^```/.test(raw)) fence = !fence;
    if (fence) return;
    let m;
    if (!initiative && (m = raw.match(/^<!--\s*Initiative:\s*([^|]+?)\s*(?:\||-->)/))) initiative = m[1];
    if (!initiative && (m = raw.match(/^# (.+?)(?: — Features)?\s*$/))) initiative = m[1];

    if ((m = raw.match(/^#{2,6}\s+Feature(?:\s+\d+)?:\s*(.+?)\s*$/))) {
      feature = { name: plain(m[1]), id: null, line: n, tasks: [], systemTasks: [] };
      features.push(feature);
      task = null;
      collecting = 'feature';
      return;
    }
    if ((m = raw.match(/^#{2,6}\s+User Task(?:\s+[\d.]+)?:\s*(.+?)\s*$/))) {
      if (!feature) throw new RenderError(file, n, 'User Task before any "Feature:" heading');
      task = { name: plain(m[1]), id: null, line: n, description: '' };
      feature.tasks.push(task);
      collecting = 'task';
      return;
    }
    if ((m = raw.match(/^#{2,6}\s+System Task[^:]*:\s*(.+?)\s*$/))) {
      if (feature) feature.systemTasks.push(plain(m[1]));
      task = null;
      collecting = null;
      return;
    }
    if (/^#{1,6}\s/.test(raw)) {
      collecting = null;
      return;
    }
    if (collecting === 'feature' && feature && (m = raw.match(/<!--\s*ID:\s*(\S+?)\s*(?:\|[^>]*)?-->/))) feature.id = m[1];
    if (collecting === 'task' && task) {
      if ((m = raw.match(/<!--\s*Task ID:\s*(\S+?)\s*(?:\|[^>]*)?-->/))) task.id = m[1];
      else if (!task.description && raw.trim() && !raw.trim().startsWith('<!--')) task.description = plain(raw);
    }
  });

  if (features.length === 0) throw new RenderError(file, 0, 'no "Feature:" heading found');
  features.forEach((f, idx) => {
    f.code = `F${idx + 1}`;
    f.id = f.id || `FEAT-${idx + 1}`;
    if (f.tasks.length === 0) throw new RenderError(file, f.line, `Feature "${f.name}" has no User Task`);
    f.tasks.forEach((t, k) => {
      t.id = t.id || `${f.code}-T${k + 1}`;
      t.feature = f;
    });
  });
  return { initiative, features };
}

// ——— slices/<nn>-<name>.md ———

export function parseSlice(file) {
  const base = path.basename(file, '.md');
  const fm = base.match(/^(\d+)-(.+)$/);
  if (!fm) throw new RenderError(file, 0, 'slice files are named <nn>-<name>.md');
  const slice = {
    file,
    base,
    nn: parseInt(fm[1], 10),
    status: 'open',
    options: new Map(),
    increments: [],
    bites: []
  };
  const lines = read(file).split('\n');
  let section = 'header';
  let currentUT = null;
  let inc = null;
  let fence = false;

  lines.forEach((raw, i) => {
    const n = i + 1;
    let m;
    if ((m = raw.match(/^##\s+(.+?)\s*$/)) && !fence) {
      section = m[1].split(/[\s—:]/)[0].toLowerCase();
      inc = null;
      return;
    }
    if (/^```/.test(raw)) fence = !fence;

    if (section === 'header' && (m = raw.match(/^-\s*Status:\s*(\w+)/))) slice.status = m[1].toLowerCase() === 'closed' ? 'done' : m[1].toLowerCase(); // bokata ≤ 3.0.0-beta.2 said "closed"

    if (section === 'slicing') {
      if ((m = raw.match(/^#{2,5}\s+User Task(?:\s+[\d.]+)?:\s*(.+?)\s*$/))) currentUT = plain(m[1]);
      else if ((m = raw.match(/^\s*-\s+(F\d+-\d+\.\d+)\s+(.+?)(?:\s+—\s|$)/))) {
        if (!currentUT) throw new RenderError(file, n, `option ${m[1]} is not under a "### User Task:" heading`);
        slice.options.set(m[1], { id: m[1], name: plain(m[2]), ut: currentUT, line: n });
      }
    }

    if (section === 'increments') {
      if ((m = raw.match(/^###\s+Inc\s+(\d+)\s*(?:[—–:-]\s*)?(.*)$/))) {
        const tags = [...m[2].matchAll(/\*\*\[([^\]]+)\]\*\*/g)].map((t) => t[1].trim());
        const name = plain(m[2].replace(/\*\*\[[^\]]+\]\*\*/g, '')).replace(/\s+/g, ' ');
        inc = { n: parseInt(m[1], 10), name, tags, options: [], bites: [], scenarios: [], line: n };
        if (slice.increments.some((x) => x.n === inc.n)) throw new RenderError(file, n, `Inc ${inc.n} appears twice`);
        slice.increments.push(inc);
        return;
      }
      if (/^###\s/.test(raw)) {
        inc = null;
        return;
      }
      if (inc && !fence) {
        const clean = raw.replace(/<!--.*?-->/g, '');
        if ((m = clean.match(/^-\s*Options:\s*(.*)$/))) inc.options = clean.match(OPTION_ID) || [];
        else if ((m = clean.match(/^-\s*Bites:\s*(.*)$/))) inc.bites = m[1].match(BITE_ID) || [];
      }
      if (inc && (m = raw.match(/^\s*Scenario(?: Outline)?:\s*(.+?)\s*$/))) inc.scenarios.push(m[1]);
    }

    // A bite line starts with its ID and a dot; older backlogs (flat option lists) have none and draw nothing.
    if (section === 'backlog' && /^\s*-\s+~?(?:\*\*)?F\d+-(?:[a-z]+|d\d+)\s+·/.test(raw)) {
      const b = raw.match(
        /^\s*-\s+(~)?(?:\*\*)?(F\d+-(?:[a-z]+|d\d+))\s+·\s+(.+?)(?:\*\*)?\s+\((must-have|nice-to-have|deferred)(?::\s*([^)]*))?\)([^—]*?)\s+—\s+(.*)$/
      );
      if (!b) throw new RenderError(file, n, `not a bite line (expected "- **F1-a · title** (must-have) — options · depends on: … · value: … · check: …"): ${raw.trim().slice(0, 70)}`);
      const [, , id, title, priority, reason, tail, rest] = b;
      const taken = tail.match(/Inc\s*(\d+)/)?.[1]; // canonical "→ Inc n"; hand-edited slices vary
      const parts = rest.split(' · ');
      const fields = {};
      for (const part of parts.slice(1)) {
        const kv = part.match(/^(depends on|depende de|value|valor|check|comprobación):\s*(.*)$/);
        if (kv) fields[FIELD_ALIASES[kv[1]] || kv[1]] = kv[2].trim();
      }
      slice.bites.push({
        id,
        title: plain(title),
        priority,
        reason: reason || '',
        taken: taken ? parseInt(taken, 10) : null,
        options: parts[0].match(OPTION_ID) || [],
        dependsOn: fields['depends on'] || '',
        value: fields.value || '',
        check: fields.check || '',
        line: n
      });
    }
  });
  return slice;
}

// ——— plan.md ———

export function parsePlan(file) {
  const plan = { slices: new Map() };
  if (!fs.existsSync(file)) return plan;
  let slice = null;
  let inc = null;
  read(file).split('\n').forEach((raw) => {
    let m;
    if ((m = raw.match(/^##\s+Slice\s+(\d+)/))) {
      slice = parseInt(m[1], 10);
      if (!plan.slices.has(slice)) plan.slices.set(slice, new Map());
      inc = null;
    } else if ((m = raw.match(/^###\s+Inc\s+(\d+)/))) {
      inc = parseInt(m[1], 10);
      if (slice !== null) plan.slices.get(slice).set(inc, plan.slices.get(slice).get(inc) || []);
    } else if (/^##\s/.test(raw)) {
      slice = null;
      inc = null;
    } else if (slice !== null && inc !== null && (m = raw.match(/^\s*-\s+\[( |x|X)\]\s+(.*)$/))) {
      plan.slices.get(slice).get(inc).push({ done: m[1] !== ' ', text: m[2].trim() });
    }
  });
  return plan;
}

// ——— model ———

function buildModel(dir) {
  const featuresFile = path.join(dir, 'features.md');
  if (!fs.existsSync(featuresFile)) {
    throw new RenderError(featuresFile, 0, 'not found — pass the initiative folder (<docs>/<slug>)');
  }
  const { initiative, features } = parseFeatures(featuresFile);
  const tasks = features.flatMap((f) => f.tasks);
  tasks.forEach((t, i) => {
    t.col = i + 1;
  });

  const slicesDir = path.join(dir, 'slices');
  const sliceFiles = fs.existsSync(slicesDir)
    ? fs.readdirSync(slicesDir).filter((f) => f.endsWith('.md')).sort()
    : [];
  const slices = sliceFiles.map((f) => parseSlice(path.join(slicesDir, f))).sort((a, b) => a.nn - b.nn);
  const plan = parsePlan(path.join(dir, 'plan.md'));

  const taskOf = (slice, ut, featureCode) => {
    const pool = featureCode ? features.find((f) => f.code === featureCode)?.tasks || [] : tasks;
    return pool.find((t) => norm(t.name) === norm(ut)) || null;
  };

  for (const slice of slices) {
    for (const opt of slice.options.values()) {
      opt.feature = opt.id.match(/^(F\d+)-/)[1];
      opt.task = taskOf(slice, opt.ut, opt.feature);
      if (!opt.task) {
        throw new RenderError(slice.file, opt.line, `User Task "${opt.ut}" is not a User Task of ${opt.feature} in features.md`);
      }
    }
    for (const bite of slice.bites) {
      const first = slice.options.get(bite.options[0]);
      if (!first) {
        throw new RenderError(slice.file, bite.line, `bite ${bite.id}: its first option ${bite.options[0] || '(none)'} is not in ## Slicing`);
      }
      bite.task = first.task;
    }
    for (const inc of slice.increments) {
      const uts = inc.tags.length > 0 ? inc.tags : [...new Set(inc.options.map((id) => slice.options.get(id)?.ut).filter(Boolean))];
      if (uts.length === 0) throw new RenderError(slice.file, inc.line, `Inc ${inc.n} has no **[User Task]** tag and no known options`);
      inc.cards = uts.map((ut) => {
        const own = inc.options.filter((id) => slice.options.get(id) && norm(slice.options.get(id).ut) === norm(ut));
        const task = own.length > 0 ? slice.options.get(own[0]).task : taskOf(slice, ut, null);
        if (!task) throw new RenderError(slice.file, inc.line, `Inc ${inc.n}: User Task "${ut}" is not in features.md`);
        return { ut, task, options: own };
      });
    }
  }
  return { initiative, features, tasks, slices, plan };
}

const stepsOf = (plan, nn, n) => plan.slices.get(nn)?.get(n) || null;

function stateOf(steps) {
  if (!steps || steps.length === 0) return { state: 'planned', done: 0, total: 0 };
  const done = steps.filter((s) => s.done).length;
  return { state: done === steps.length ? 'done' : done > 0 ? 'building' : 'planned', done, total: steps.length };
}

// ——— HTML ———

function renderBody(model) {
  const { features, tasks, slices, plan } = model;
  const out = [];
  const columns = new Map(tasks.map((t) => [t.id, []]));
  let incTotal = 0;
  let incDone = 0;
  let stepTotal = 0;
  let stepDone = 0;
  let bitesLeft = 0;
  const sliced = new Set();

  for (const slice of slices) {
    const nn = pad2(slice.nn);
    for (const inc of slice.increments) {
      const steps = stepsOf(plan, slice.nn, inc.n);
      const st = stateOf(steps);
      incTotal += 1;
      if (st.state === 'done') incDone += 1;
      stepTotal += st.total;
      stepDone += st.done;
      for (const card of inc.cards) {
        columns.get(card.task.id).push({ kind: 'inc', slice, nn, inc, card, st, hasPlan: !!steps && steps.length > 0, order: [slice.nn, 0, inc.n] });
        sliced.add(card.task.feature.id);
      }
    }
    const rank = { 'must-have': 0, 'nice-to-have': 1, deferred: 2 };
    for (const bite of slice.bites) {
      if (bite.taken !== null) continue;
      bitesLeft += 1;
      columns.get(bite.task.id).push({ kind: 'bite', slice, nn, bite, order: [rank[bite.priority], slice.nn, 0] });
    }
  }

  // Row 1: Feature headers · Row 2: Steps · Row 3+: cards, then bites
  features.forEach((f) => {
    const first = f.tasks[0].col;
    out.push(
      `<div class="feature-header" data-feature-id="${esc(f.id)}" style="grid-row: 1; grid-column: ${first} / span ${f.tasks.length};">` +
        `<span class="feature-title">Feature ${f.code.slice(1)}: ${esc(f.name)}</span><span class="fid">${esc(f.id)}</span></div>`
    );
  });
  for (const t of tasks) {
    const tip = t.description ? ` title="${esc(t.description)}"` : '';
    out.push(
      `<div class="step-card" data-task-id="${esc(t.id)}" data-feature-id="${esc(t.feature.id)}"${tip} style="grid-row: 2; grid-column: ${t.col};">${esc(t.name)}</div>`
    );
  }

  let depth = 1;
  for (const t of tasks) {
    const items = columns.get(t.id);
    const incs = items.filter((x) => x.kind === 'inc').sort((a, b) => a.order[0] - b.order[0] || a.order[2] - b.order[2]);
    const bites = items.filter((x) => x.kind === 'bite').sort((a, b) => a.order[0] - b.order[0] || a.order[1] - b.order[1] || a.bite.line - b.bite.line);
    let row = 3;
    if (incs.length === 0) {
      const label = bites.length > 0 ? 'Nothing built yet' : 'Not yet sliced';
      out.push(`<div class="release-cell" data-task-id="${esc(t.id)}" style="grid-row: 3; grid-column: ${t.col};">${label}</div>`);
      row = 4;
    }
    for (const it of incs) out.push(incCard(model, t, it, row++));
    for (const it of bites) out.push(biteCard(t, it, row++));
    depth = Math.max(depth, row - 3);
  }

  for (const f of features) {
    if (f.systemTasks.length === 0) continue;
    out.push(
      `<div class="system-tasks-note" data-feature-id="${esc(f.id)}" style="grid-row: ${3 + depth}; grid-column: ${f.tasks[0].col} / span ${f.tasks.length};">` +
        `<strong>System Tasks</strong> — ${f.systemTasks.map(esc).join(' · ')}</div>`
    );
  }

  return { body: out.join('\n'), incTotal, incDone, stepTotal, stepDone, bitesLeft, sliced: sliced.size };
}

function incCard(model, task, it, row) {
  const { slice, nn, inc, card, st, hasPlan } = it;
  const skeleton = inc.n === 1;
  const cls = skeleton ? 'skeleton-item-card' : 'increment-card';
  const badge = hasPlan ? `<span class="steps-badge" data-done="${st.done}" data-total="${st.total}"></span>` : '';
  const title = `Inc ${inc.n}${inc.name ? ` — ${inc.name}` : ''}`;
  const options = card.options.map((id) => `${id} ${slice.options.get(id).name}`).join(' · ');
  const bites = inc.bites
    .map((id) => slice.bites.find((b) => b.id === id))
    .filter((b) => b && b.task.id === task.id)
    .map((b) => `${b.id} ${b.title}`)
    .join(' · ');
  const scenarios = inc.scenarios.map((s) => `<li>Scenario: ${esc(s)}</li>`).join('');
  const link = `slices/${slice.base}.md`;
  return (
    `<div class="${cls} state-${st.state}" data-task-id="${esc(task.id)}" data-feature-id="${esc(task.feature.id)}" ` +
    `data-increment-id="${nn}-Inc${inc.n}" data-slice="${esc(slice.base)}" data-state="${st.state}" style="grid-row: ${row}; grid-column: ${task.col};">` +
    `<div class="card-title"><strong>${esc(title)}</strong>${badge}</div>` +
    `<div class="increment-description">${esc(options)}</div>` +
    (bites ? `<div class="increment-description">Bites: ${esc(bites)}</div>` : '') +
    `<div class="card-details" hidden>${scenarios ? `<ul>${scenarios}</ul>` : ''}<a href="${esc(link)}">${esc(link)}</a></div>` +
    `<span class="scope-badge">S${nn} · Inc ${inc.n}</span></div>`
  );
}

function biteCard(task, it, row) {
  const { slice, nn, bite } = it;
  const kind = bite.priority === 'must-have' ? '' : bite.priority === 'nice-to-have' ? ' bite-nice' : ' bite-deferred';
  const data = bite.priority === 'must-have' ? 'must' : bite.priority === 'nice-to-have' ? 'nice' : 'deferred';
  const tag = bite.priority === 'deferred' && bite.reason ? `deferred: ${bite.reason}` : bite.priority;
  const link = `slices/${slice.base}.md`;
  const details = [
    bite.options.length ? `<li>Options: ${esc(bite.options.join(', '))}</li>` : '',
    bite.value ? `<li>Value: ${esc(bite.value)}</li>` : '',
    bite.check ? `<li>Check: ${esc(bite.check)}</li>` : ''
  ].join('');
  return (
    `<div class="bite-card${kind}" data-bite-id="${esc(bite.id)}" data-task-id="${esc(task.id)}" data-feature-id="${esc(task.feature.id)}" ` +
    `data-slice="${esc(slice.base)}" data-priority="${data}" style="grid-row: ${row}; grid-column: ${task.col};">` +
    `<div class="bite-head"><span class="bite-id">${esc(bite.id)}</span><span class="bite-tag">${esc(tag)}</span></div>` +
    `<div class="bite-title">${esc(bite.title)}</div>` +
    (bite.dependsOn ? `<div class="bite-deps">depends on: ${esc(bite.dependsOn)}</div>` : '') +
    `<div class="card-details" hidden><ul>${details}</ul><a href="${esc(link)}">${esc(link)}</a></div>` +
    `<span class="scope-badge">S${nn} · Backlog</span></div>`
  );
}

function nextStep(model) {
  for (const slice of model.slices) {
    if (slice.status !== 'open') continue;
    const sections = model.plan.slices.get(slice.nn);
    if (!sections) continue;
    for (const steps of sections.values()) {
      const open = steps.find((s) => !s.done);
      if (open) return { text: `${open.text.replace(/`/g, '')} — ${slice.base}`, link: 'plan.md' };
    }
  }
  return null;
}

export function render(dir, { lang = 'en', date = new Date().toISOString().slice(0, 10) } = {}) {
  const model = buildModel(dir);
  const b = renderBody(model);
  const next = nextStep(model);
  const title = `${model.initiative || path.basename(path.resolve(dir))} — Story Mapping`;
  const doneSlices = model.slices.filter((s) => s.status === 'done').length;
  const footer =
    `${title} | Generated ${date} | ${model.features.length} Features | ${model.tasks.length} Steps | ` +
    `Sliced: ${b.sliced}/${model.features.length} | Slices: ${model.slices.length} | Bites left: ${b.bitesLeft}`;
  const values = {
    LANG: esc(lang),
    TITLE: esc(title),
    SUBTITLE: 'Backbone (Features) → Steps (User Tasks) → Releases (Slices)',
    DONE_INCREMENTS: b.incDone,
    TOTAL_INCREMENTS: b.incTotal,
    DONE_STEPS: b.stepDone,
    TOTAL_STEPS: b.stepTotal,
    DONE_SLICES: doneSlices,
    TOTAL_SLICES: model.slices.length,
    BITES_LEFT: b.bitesLeft,
    NEXT_HIDDEN: next ? '' : ' hidden',
    NEXT_TEXT: next ? esc(next.text) : '',
    NEXT_LINK: next ? esc(next.link) : '',
    TOTAL_STEP_COUNT: model.tasks.length,
    BODY: b.body,
    FOOTER_META: esc(footer)
  };
  const html = fs.readFileSync(TEMPLATE, 'utf8').replace(/\{\{(\w+)\}\}/g, (_, key) => String(values[key] ?? ''));
  return {
    html,
    summary: `story-map.html updated (${b.incDone}/${b.incTotal} increments, ${b.stepDone}/${b.stepTotal} steps, ${b.bitesLeft} bites left)`
  };
}

function storyMapEnabled(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    const config = path.join(d, '.bokata.json');
    if (fs.existsSync(config)) {
      try {
        return JSON.parse(fs.readFileSync(config, 'utf8')).story_map !== false;
      } catch {
        return true;
      }
    }
    if (path.dirname(d) === d) return true;
  }
}

export function main(argv) {
  const args = { dir: null, lang: 'en', date: undefined, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lang') args.lang = argv[++i];
    else if (a === '--date') args.date = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '-h' || a === '--help') {
      console.log('Usage: render.mjs <initiative-dir> [--lang en] [--date YYYY-MM-DD] [--out file]');
      return 0;
    } else if (a.startsWith('-')) {
      console.error(`unknown option "${a}"`);
      return 1;
    } else args.dir = a;
  }
  if (!args.dir) {
    console.error('Usage: render.mjs <initiative-dir> [--lang en] [--date YYYY-MM-DD] [--out file]');
    return 1;
  }
  if (!storyMapEnabled(args.dir)) {
    console.log('story map disabled (.bokata.json: "story_map": false) — nothing rendered');
    return 0;
  }
  try {
    const { html, summary } = render(args.dir, { lang: args.lang, ...(args.date ? { date: args.date } : {}) });
    fs.writeFileSync(args.out || path.join(args.dir, 'story-map.html'), html);
    console.log(summary);
    return 0;
  } catch (err) {
    if (!(err instanceof RenderError)) throw err;
    console.error(`✖ ${err.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
