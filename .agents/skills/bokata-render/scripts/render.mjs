#!/usr/bin/env node
// Renders <docs>/<initiative>/story-map.html from features.md, appetites/<nn>-<name>.md (+ its folder) and plan.md.
// Deterministic and stateless: the same markdown always gives the same HTML (apart from the date).
// No dependencies, Node >= 18. Usage:
//   node render.mjs <initiative-dir> [--lang en|es] [--date YYYY-MM-DD] [--out file] [--check]
// Exit code 1 (message on stderr, "file:line: problem") when the markdown breaks the contract.
// --check parses everything with the same parser, prints every problem and writes nothing.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.join(HERE, '..', 'assets', 'story-map.html');

export class RenderError extends Error {
  constructor(file, line, message) {
    super(`${file}${line ? `:${line}` : ''}: ${message}`);
    this.name = 'RenderError';
    this.file = file;
    this.line = line;
    this.reason = message;
  }
}

// Appetites written by hand (or in Spanish) say the same things with other words.
const FIELD_ALIASES = { 'depende de': 'depends on', valor: 'value', comprobación: 'check' };
const OPTION_ID = /F\d+-\d+\.\d+/g;
// Bite IDs: letters per Feature (F1-a, F1-ab), d<n> for deferred, w<n> for the skeleton bites of Slice 1.
const BITE_ID = /\bF\d+-(?:[a-z]+|[dw]\d+)\b/g;
const PRIORITIES = ['skeleton', 'must-have', 'nice-to-have', 'deferred'];
// What a slice's optional `## Learned` entries may be tagged with, and the IDs their `Affects:` line may name.
const LEARNED_KINDS = ['technical', 'user', 'business', 'uncertainty'];
const BITE_ID_OR_OPTION = /\bF\d+-(?:[a-z]+|[dw]\d+|\d+\.\d+)\b/g;
// An slice is proposed (a row of `### Proposed slices`, no file) until bokata-spec specifies it:
// then its slice-<n>.md says specified, bokata-plan sets planned, the executor sets done. (Older appetites say
// `sliced` for what is now `specified`.)
const SLICE_STATES = ['specified', 'planned', 'done'];
const LEGACY_STATES = { sliced: 'specified' };

const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const plain = (s) => s.replace(/\*\*/g, '').replace(/`/g, '').trim();

// ——— a small markdown → HTML for the slice pages (the subset the appetites use) ———

const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');

export function markdown(lines) {
  const out = [];
  let i = 0;
  let ul = false;
  const closeUl = () => {
    if (ul) {
      out.push('</ul>');
      ul = false;
    }
  };
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      closeUl();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(
        '<pre class="gh">' +
          buf
            .map((b) => {
              const t = b.trim();
              const pad = `style="padding-left:${b.match(/^\s*/)[0].length * 0.5}ch"`;
              if (/^(Scenario Outline|Scenario|Background|Examples|Feature):/.test(t)) return `<span class="g-sc" ${pad}>${esc(t)}</span>`;
              const k = t.match(/^(Given|When|Then|And|But)\b/);
              if (k) return `<span class="g-st" ${pad}><i>${k[1]}</i>${esc(t.slice(k[1].length))}</span>`;
              if (t.startsWith('#')) return `<span class="g-cm" ${pad}>${esc(t)}</span>`;
              return `<span ${pad}>${esc(b)}</span>`;
            })
            .join('\n') +
          '</pre>'
      );
      continue;
    }
    if (/^\s*<!--.*-->\s*$/.test(l) || l.trim() === '') {
      closeUl();
      i++;
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) {
      closeUl();
      const n = Math.min(6, m[1].length + 1);
      out.push(`<h${n}>${inline(m[2])}</h${n}>`);
      i++;
      continue;
    }
    if (/^\s*\|/.test(l)) {
      closeUl();
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const body = rows.filter((r) => !/^\s*\|[\s:|-]+\|\s*$/.test(r));
      out.push('<table>' + body.map((r, k) => `<tr>${cells(r).map((c) => `<${k ? 'td' : 'th'}>${inline(c)}</${k ? 'td' : 'th'}>`).join('')}</tr>`).join('') + '</table>');
      continue;
    }
    if ((m = l.match(/^(\s*)[-*]\s+(.*)$/))) {
      if (!ul) {
        ul = true;
        out.push('<ul>');
      }
      let t = m[2];
      i++;
      while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*[-*]\s/.test(lines[i])) t += ' ' + lines[i++].trim();
      out.push(`<li class="n${Math.min(2, Math.floor(m[1].length / 2))}">${inline(t)}</li>`);
      continue;
    }
    closeUl();
    let t = l;
    i++;
    while (i < lines.length && lines[i].trim() !== '' && !/^(```|#|\s*[-*]\s|\s*\|)/.test(lines[i])) t += ' ' + lines[i++].trim();
    out.push(/^\*\*Rule:/.test(t) ? `<p class="rule">${inline(t)}</p>` : `<p>${inline(t)}</p>`);
  }
  closeUl();
  return out.join('\n');
}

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

// ——— appetites/<nn>-<name>.md ———

// ——— appetites/<nn>-<name>.md (the index) + appetites/<nn>-<name>/ (slices, slicing, notes) ———

const sectionName = (heading) => heading.split(/[\s—:]/)[0].toLowerCase();

// An option line of slicing/F<k>.md:
//   - F1-1.2 <name> — <what changes> · <strategy> · [covers R1 …] · [skeleton | deferred (…) · F1-a] [→ Slice n] [→ target]
// Read from the end: the trailing "meta" pieces first, then the strategy, and what is left is the description.
// (Older appetites wrote "paquete F6-e → objetivo" for "F6-e → target": both are accepted.)
const META = /^(?:covers\b.*|cubre\b.*|skeleton|esqueleto|deferred\b.*|(?:(?:paquete|package|bite)\s+)?(?:F\d+-(?:[a-z]+|[dw]\d+))?(?:\s*→\s*(?:Slice\s*\d+|target|objetivo))*)$/;
export function optionTail(raw, id) {
  const text = raw.replace(/^\s*-\s+/, '').slice(id.length).trim();
  const dash = text.indexOf(' — ');
  // with no " — " the line is just the name and its trailing pieces
  const parts = (dash < 0 ? text : text.slice(dash + 3)).split(' · ').map((s) => s.trim());
  const name = dash < 0 ? parts.shift() : text.slice(0, dash);
  const keep = dash < 0 ? 0 : 1; // the description is never a strategy or a meta piece
  let target = false;
  // "<strategy> → Slice 1": the arrows may be glued to the last piece with no " · " before them
  const glued = parts.length > keep && !META.test(parts[parts.length - 1]) && parts[parts.length - 1].match(/(?:\s*→\s*(?:Slice\s*\d+|target|objetivo))+\s*$/);
  if (glued) {
    if (/target|objetivo/.test(glued[0])) target = true;
    parts[parts.length - 1] = parts[parts.length - 1].slice(0, glued.index);
  }
  while (parts.length > keep && META.test(parts[parts.length - 1])) {
    if (/→\s*(?:target|objetivo)/.test(parts[parts.length - 1])) target = true;
    parts.pop();
  }
  const strategy = parts.length > keep ? parts.pop() : '';
  return { name: plain(name), desc: plain(parts.join(' · ')), strategy: plain(strategy), target };
}

export function parseAppetite(file) {
  const base = path.basename(file, '.md');
  const fm = base.match(/^(\d+)-(.+)$/);
  if (!fm) throw new RenderError(file, 0, 'appetite files are named <nn>-<name>.md');
  const dir = path.join(path.dirname(file), base);
  const appetite = {
    file,
    base,
    dir,
    nn: parseInt(fm[1], 10),
    status: 'open',
    options: new Map(),
    slices: [],
    bites: [],
    proposed: []
  };

  // ---- the index ----
  let section = 'header';
  let slice = null;
  let fence = false;
  read(file)
    .split('\n')
    .forEach((raw, i) => {
      const n = i + 1;
      let m;
      if (/^```/.test(raw)) fence = !fence;
      if (!fence && (m = raw.match(/^##\s+(.+?)\s*$/))) {
        section = sectionName(m[1]);
        slice = null;
        return;
      }
      if (section === 'header' && (m = raw.match(/^-\s*Status:\s*(\w+)/))) appetite.status = m[1].toLowerCase() === 'closed' ? 'done' : m[1].toLowerCase();

      if (section === 'slices') {
        if ((m = raw.match(/^###\s+Slice\s+(\d+)\s*(?:[—–:-]\s*)?(.*)$/))) {
          const tags = [...m[2].matchAll(/\*\*\[([^\]]+)\]\*\*/g)].map((t) => t[1].trim());
          const name = plain(m[2].replace(/\*\*\[[^\]]+\]\*\*/g, '')).replace(/\s+/g, ' ');
          slice = { n: parseInt(m[1], 10), name, tags, outcome: '', bites: [], options: [], line: n };
          if (appetite.slices.some((x) => x.n === slice.n)) throw new RenderError(file, n, `Slice ${slice.n} appears twice`);
          appetite.slices.push(slice);
          return;
        }
        if (/^###\s/.test(raw)) {
          slice = null;
          return;
        }
        if (slice && !fence) {
          const clean = raw.replace(/<!--.*?-->/g, '');
          if ((m = clean.match(/^-\s*Outcome:\s*(.*)$/))) slice.outcome = plain(m[1]);
          else if ((m = clean.match(/^-\s*Bites:\s*(.*)$/))) slice.bites = m[1].match(BITE_ID) || [];
          else if ((m = clean.match(/^-\s*Options:\s*(.*)$/))) slice.options = clean.match(OPTION_ID) || []; // an Slice with no bites: its options are drawn loose
        }
      }

      if (section === 'backlog') {
        // the proposed slices of `### Proposed slices`
        if ((m = raw.match(/^\|\s*Slice\s+(\d+)\s*[—–:-]\s*(.+?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$/))) {
          appetite.proposed.push({ n: parseInt(m[1], 10), name: plain(m[2]), bites: m[3].match(BITE_ID) || [], gains: plain(m[4]), why: m[5], line: n });
        }
        // A bite line starts with its ID and a dot; older backlogs (flat option lists) have none and draw nothing.
        if (/^\s*-\s+~?(?:\*\*)?F\d+-(?:[a-z]+|[dw]\d+)\s+·/.test(raw)) {
          const b = raw.match(
            /^\s*-\s+(~)?(?:\*\*)?(F\d+-(?:[a-z]+|[dw]\d+))\s+·\s+(.+?)(?:\*\*)?\s+\((skeleton|must-have|nice-to-have|deferred)(?::\s*([^)]*))?\)([^—]*?)\s+—\s+(.*)$/
          );
          if (!b) throw new RenderError(file, n, `not a bite line (expected "- **F1-a · <title>** (must-have) — F1-1.2 · depends on: … · value: … · check: …"): ${raw.trim().slice(0, 70)}`);
          const [, , id, title, priority, reason, tail, rest] = b;
          const taken = tail.match(/Slice\s*(\d+)/)?.[1]; // canonical "→ Slice n"; hand-edited appetites vary
          const parts = rest.split(' · ');
          const fields = {};
          for (const part of parts.slice(1)) {
            const kv = part.match(/^(depends on|depende de|value|valor|check|comprobación):\s*(.*)$/);
            if (kv) fields[FIELD_ALIASES[kv[1]] || kv[1]] = kv[2].trim();
          }
          if (appetite.bites.some((x) => x.id === id)) throw new RenderError(file, n, `bite ${id} appears twice`);
          appetite.bites.push({
            id,
            title: plain(title),
            priority,
            reason: reason || '',
            takenLine: taken ? parseInt(taken, 10) : null,
            options: parts[0].match(OPTION_ID) || [],
            dependsOn: fields['depends on'] || '',
            value: fields.value || '',
            check: fields.check || '',
            line: n
          });
        }
      }
    });

  // ---- slicing/F<k>.md: the Steps, the options (with what they say) and the User Task each belongs to ----
  appetite.steps = new Map(); // "F1-3" -> { f, n, name, kind, desc, note, ut }
  const sdir = path.join(dir, 'slicing');
  if (fs.existsSync(sdir)) {
    for (const f of fs.readdirSync(sdir).filter((x) => x.endsWith('.md')).sort()) {
      const sfile = path.join(sdir, f);
      const code = f.match(/^(F\d+)/)?.[1] || null;
      let currentUT = null;
      read(sfile)
        .split('\n')
        .forEach((raw, i) => {
          let m;
          if ((m = raw.match(/^#{2,5}\s+User Task(?:\s+[\d.]+)?:\s*(.+?)\s*$/))) currentUT = plain(m[1]);
          else if (code && (m = raw.match(/^\s*-\s+\*\*S(\d+)\s+(.+?)\*\*(?:\s+·\s+([A-Za-z]+))?(?:\s+—\s+(.*))?$/))) {
            const [desc, note] = (m[4] || '').split(' · note: ');
            appetite.steps.set(`${code}-${m[1]}`, { f: code, n: parseInt(m[1], 10), name: plain(m[2]), kind: m[3] || '', desc: plain(desc), note: plain(note || ''), ut: currentUT });
          } else if ((m = raw.match(/^\s*-\s+(F\d+-\d+\.\d+)\s+(.+?)(?:\s+—\s|$)/))) {
            if (!currentUT) throw new RenderError(sfile, i + 1, `option ${m[1]} is not under a "### User Task:" heading`);
            appetite.options.set(m[1], { id: m[1], ut: currentUT, file: sfile, line: i + 1, ...optionTail(raw, m[1]) });
          }
        });
    }
  }

  // ---- pruned.md: the options cut with a reason (they are gone from slicing/) ----
  appetite.pruned = [];
  const pfile = path.join(dir, 'pruned.md');
  if (fs.existsSync(pfile)) {
    read(pfile)
      .split('\n')
      .forEach((raw, i) => {
        const m = raw.match(/^\s*-\s+(F\d+-\d+\.\d+)\s+(.+?)\s+—\s+`(\w+)`:\s*(.*)$/);
        if (m) appetite.pruned.push({ id: m[1], name: plain(m[2]), cat: m[3], reason: m[4].trim(), file: pfile, line: i + 1 });
      });
  }

  // ---- slice-<n>.md: State, Unknowns, scenarios, Pending and the body of each slice ----
  for (const sliceRec of appetite.slices) {
    const ifile = path.join(dir, `slice-${sliceRec.n}.md`);
    sliceRec.detailFile = fs.existsSync(ifile) ? ifile : null;
    sliceRec.stateRaw = null;
    sliceRec.stateLine = 0;
    sliceRec.scenarios = [];
    sliceRec.pending = [];
    sliceRec.learned = []; // { kind, text, affects: [ids] | null, line, file }
    sliceRec.unknowns = '';
    sliceRec.body = [];
    if (!sliceRec.detailFile) continue;
    const lines = read(ifile).split('\n');
    sliceRec.body = lines.slice(1);
    let sec = '';
    let fenced = false;
    lines.forEach((raw, i) => {
      let m;
      if (/^```/.test(raw)) fenced = !fenced;
      if (!fenced && (m = raw.match(/^##\s+(.+?)\s*$/))) sec = sectionName(m[1]);
      if (i < 12 && (m = raw.match(/^-\s*State:\s*(\S+)/))) {
        sliceRec.stateRaw = LEGACY_STATES[m[1].toLowerCase()] || m[1].toLowerCase();
        sliceRec.stateLine = i + 1;
      }
      if (i < 12 && (m = raw.match(/^-\s*Unknowns:\s*(.*)$/))) sliceRec.unknowns = m[1].trim();
      if ((m = raw.match(/^\s*Scenario(?: Outline)?:\s*(.+?)\s*$/))) sliceRec.scenarios.push(m[1]);
      if (sec === 'pending' && !fenced && (m = raw.match(/^\s*-\s+(.*)$/))) sliceRec.pending.push(plain(m[1]));
      // ## Learned: "- <technical|user|business|uncertainty>: <what>" then "Affects: <bite or option IDs | none>"
      if (sec === 'learned' && !fenced) {
        if ((m = raw.match(/^-\s+([A-Za-z]+)\s*:\s*(.*)$/))) sliceRec.learned.push({ kind: m[1].toLowerCase(), text: plain(m[2]), affects: null, line: i + 1, file: ifile });
        else if ((m = raw.match(/^\s*(?:-\s+)?Affects:\s*(.*)$/i)) && sliceRec.learned.length) {
          const last = sliceRec.learned[sliceRec.learned.length - 1];
          last.affects = /^none\b/i.test(m[1].trim()) ? [] : m[1].match(BITE_ID_OR_OPTION) || [];
          last.affectsLine = i + 1;
        }
      }
    });
  }
  return appetite;
}


// ——— plan.md ———

export function parsePlan(file) {
  const plan = { appetites: new Map() };
  if (!fs.existsSync(file)) return plan;
  let appetite = null;
  let slice = null;
  read(file).split('\n').forEach((raw) => {
    let m;
    if ((m = raw.match(/^##\s+Appetite\s+(\d+)/))) {
      appetite = parseInt(m[1], 10);
      if (!plan.appetites.has(appetite)) plan.appetites.set(appetite, new Map());
      slice = null;
    } else if ((m = raw.match(/^###\s+Slice\s+(\d+)/))) {
      slice = parseInt(m[1], 10);
      if (appetite !== null) plan.appetites.get(appetite).set(slice, plan.appetites.get(appetite).get(slice) || []);
    } else if (/^##\s/.test(raw)) {
      appetite = null;
      slice = null;
    } else if (appetite !== null && slice !== null && (m = raw.match(/^\s*-\s+\[( |x|X)\]\s+(.*)$/))) {
      plan.appetites.get(appetite).get(slice).push({ done: m[1] !== ' ', text: m[2].trim() });
    }
  });
  return plan;
}

// ——— model ———

function stateOf(steps) {
  if (!steps || steps.length === 0) return null;
  const done = steps.filter((s) => s.done).length;
  return { state: done === steps.length ? 'done' : done > 0 ? 'building' : 'planned', done, total: steps.length };
}

// The state of an slice: `State: done` in its slice-<n>.md (or a done appetite) wins; otherwise the checked
// steps of its section in plan.md say planned / building / done; with no steps, its own State (default specified).
function sliceState(appetite, slice, steps) {
  if (appetite.status === 'done' || slice.stateRaw === 'done') return { state: 'done', done: 0, total: 0 };
  const fromPlan = stateOf(steps);
  if (fromPlan) return fromPlan;
  return { state: slice.stateRaw === 'planned' ? 'planned' : 'specified', done: 0, total: 0 };
}

export function buildModel(dir) {
  const featuresFile = path.join(dir, 'features.md');
  if (!fs.existsSync(featuresFile)) {
    throw new RenderError(featuresFile, 0, 'not found — pass the initiative folder (<docs>/<slug>)');
  }
  const { initiative, features } = parseFeatures(featuresFile);
  const tasks = features.flatMap((f) => f.tasks);
  tasks.forEach((t, i) => {
    t.col = i + 1;
  });

  const appetitesDir = path.join(dir, 'appetites');
  const appetiteFiles = fs.existsSync(appetitesDir) ? fs.readdirSync(appetitesDir).filter((f) => /^\d+-.+\.md$/.test(f)).sort() : [];
  const appetites = appetiteFiles.map((f) => parseAppetite(path.join(appetitesDir, f))).sort((a, b) => a.nn - b.nn);
  const planFile = path.join(dir, 'plan.md');
  const plan = parsePlan(planFile);

  const taskOf = (featureCode, ut) => (features.find((f) => f.code === featureCode)?.tasks || []).find((t) => norm(t.name) === norm(ut)) || null;
  const issues = [];

  for (const appetite of appetites) {
    for (const opt of appetite.options.values()) {
      opt.feature = opt.id.match(/^(F\d+)-/)[1];
      opt.task = taskOf(opt.feature, opt.ut);
      if (!opt.task) throw new RenderError(opt.file, opt.line, `User Task "${opt.ut}" is not a User Task of ${opt.feature} in features.md`);
    }
    // the trace of the appetite: its Steps in order, each with its live options and the ones pruned from it
    const stepOf = (id) => id.replace(/\.\d+$/, '');
    const trace = new Map();
    const stepRec = (key, ut) => {
      if (!trace.has(key)) {
        const [f, n] = key.split('-');
        const base = appetite.steps.get(key) || { f, n: parseInt(n, 10), name: `Step ${n}`, kind: '', desc: '', note: '', ut };
        const task = taskOf(f, base.ut);
        if (!task && appetite.steps.has(key)) issues.push({ file: appetite.file, line: 0, text: `${appetite.base}/slicing/${f}.md: Step S${n} is under User Task "${base.ut}", which is not a User Task of ${f} in features.md` });
        trace.set(key, { ...base, task, options: [] });
      }
      return trace.get(key);
    };
    for (const key of appetite.steps.keys()) stepRec(key);
    for (const o of appetite.options.values()) {
      stepRec(stepOf(o.id), o.ut).options.push({ id: o.id, name: o.name, desc: o.desc, strategy: o.strategy, target: o.target, state: 'live' });
    }
    for (const p of appetite.pruned) {
      const st = trace.get(stepOf(p.id));
      if (!st) {
        if (appetite.steps.size) issues.push({ file: p.file, line: p.line, text: `pruned option ${p.id} has no Step in ${appetite.base}/slicing/` });
        continue;
      }
      st.options.push({ id: p.id, name: p.name, cat: p.cat, reason: p.reason, state: 'pruned' });
    }
    const num = (id) => parseInt(id.match(/\.(\d+)$/)[1], 10);
    for (const st of trace.values()) st.options.sort((a, b) => num(a.id) - num(b.id));
    appetite.trace = [...trace.values()].sort((a, b) => a.f.localeCompare(b.f, undefined, { numeric: true }) || a.n - b.n);

    const byId = new Map(appetite.bites.map((b) => [b.id, b]));
    const optionOwner = new Map();
    for (const bite of appetite.bites) {
      const first = appetite.options.get(bite.options[0]);
      if (!first) {
        throw new RenderError(appetite.file, bite.line, `bite ${bite.id}: its first option ${bite.options[0] || '(none)'} is not in ${appetite.base}/slicing/`);
      }
      bite.feature = bite.id.match(/^(F\d+)-/)[1];
      bite.task = first.task;
      bite.resolved = bite.options.map((id) => {
        const o = appetite.options.get(id);
        if (!o) issues.push({ file: appetite.file, line: bite.line, text: `bite ${bite.id}: option ${id} is not in ${appetite.base}/slicing/` });
        if (optionOwner.has(id)) issues.push({ file: appetite.file, line: bite.line, text: `option ${id} is in two bites (${optionOwner.get(id)} and ${bite.id})` });
        optionOwner.set(id, bite.id);
        return { id, name: o ? o.name : '(not in the slicing)', task: o ? o.task : null };
      });
      const others = [...new Set(bite.resolved.map((o) => o.task).filter(Boolean))].filter((t) => t.id !== bite.task.id);
      bite.others = others;
    }
    const taker = new Map();
    for (const slice of appetite.slices) {
      for (const id of slice.bites) {
        if (!byId.has(id)) throw new RenderError(appetite.file, slice.line, `Slice ${slice.n}: bite ${id} has no line in ## Backlog`);
        if (taker.has(id)) issues.push({ file: appetite.file, line: slice.line, text: `bite ${id} is taken by Slice ${taker.get(id)} and Slice ${slice.n}` });
        taker.set(id, slice.n);
      }
      if (slice.bites.length === 0 && slice.options.length === 0 && slice.tags.length === 0) {
        throw new RenderError(appetite.file, slice.line, `Slice ${slice.n} has no Bites: line (every Slice is made of bites; the skeleton ones are F<n>-w<k>)`);
      }
      for (const id of slice.options) {
        if (!appetite.options.has(id)) issues.push({ file: appetite.file, line: slice.line, text: `Slice ${slice.n}: option ${id} is not in ${appetite.base}/slicing/` });
      }
      const steps = plan.appetites.get(appetite.nn)?.get(slice.n) || null;
      slice.steps = steps;
      slice.st = sliceState(appetite, slice, steps);
      if (!slice.detailFile) issues.push({ file: appetite.file, line: slice.line, text: `Slice ${slice.n} has no ${appetite.base}/slice-${slice.n}.md` });
      else if (slice.stateRaw === null) issues.push({ file: slice.detailFile, line: 1, text: 'no "- State:" line in the first lines' });
      else if (slice.stateRaw === 'draft') issues.push({ file: slice.detailFile, line: slice.stateLine, text: `Slice ${slice.n} is listed in the index but its file is still a draft (the ACs were never approved): finish \`bokata-spec\` or take the Slice out of ## Slices` });
      else if (!SLICE_STATES.includes(slice.stateRaw)) issues.push({ file: slice.detailFile, line: slice.stateLine, text: `unknown State "${slice.stateRaw}" (specified | planned | done)` });
      if (steps && steps.length && slice.stateRaw === 'done') issues.push({ file: planFile, line: 0, text: `Appetite ${appetite.nn} · Slice ${slice.n} is done but still has a section in plan.md — delete it` });
      if (steps && steps.length && steps.every((s) => s.done) && slice.stateRaw !== 'done') issues.push({ file: slice.detailFile || appetite.file, line: slice.stateLine || slice.line, text: `every step of Slice ${slice.n} is checked: set "- State: done" and clean its section of plan.md` });
    }
    for (const bite of appetite.bites) {
      bite.takenBy = taker.get(bite.id) ?? bite.takenLine ?? null;
      if (bite.takenLine !== null && taker.has(bite.id) && taker.get(bite.id) !== bite.takenLine) {
        issues.push({ file: appetite.file, line: bite.line, text: `bite ${bite.id} says → Slice ${bite.takenLine} but Slice ${taker.get(bite.id)} lists it` });
      }
      if (bite.takenLine !== null && !appetite.slices.some((i) => i.n === bite.takenLine)) {
        issues.push({ file: appetite.file, line: bite.line, text: `bite ${bite.id} says → Slice ${bite.takenLine}, which is not in ## Slices` });
      }
    }
    // The proposed slices are edited by hand: say what a hand edit may have broken.
    const rowOf = new Map();
    for (const p of appetite.proposed) {
      if (appetite.slices.some((i) => i.n === p.n)) issues.push({ file: appetite.file, line: p.line, text: `proposed Slice ${p.n} is already in ## Slices — drop its row (or renumber it)` });
      if (appetite.proposed.some((q) => q !== p && q.n === p.n && q.line < p.line)) issues.push({ file: appetite.file, line: p.line, text: `Slice ${p.n} appears twice in ### Proposed slices` });
      for (const id of p.bites) {
        const b = byId.get(id);
        if (!b) issues.push({ file: appetite.file, line: p.line, text: `proposed Slice ${p.n}: bite ${id} has no line in ## Backlog` });
        else if (taker.has(id)) issues.push({ file: appetite.file, line: p.line, text: `proposed Slice ${p.n}: bite ${id} is already taken by Slice ${taker.get(id)}` });
        if (rowOf.has(id) && rowOf.get(id) !== p.n) issues.push({ file: appetite.file, line: p.line, text: `bite ${id} is in two proposed slices (Slice ${rowOf.get(id)} and Slice ${p.n})` });
        rowOf.set(id, p.n);
      }
    }
    appetite.proposed = appetite.proposed.filter((p) => !appetite.slices.some((i) => i.n === p.n));
    for (const p of appetite.proposed) {
      for (const id of p.bites) {
        const b = byId.get(id);
        if (b && b.takenBy === null) b.proposedSlice = p.n;
      }
    }
    // the tasks each Slice touches
    for (const slice of appetite.slices) {
      const ofBites = slice.bites.map((id) => byId.get(id));
      slice.biteRecs = ofBites;
      const opts = [];
      const seen = new Set();
      for (const b of ofBites) for (const o of b.resolved) if (!seen.has(o.id)) (seen.add(o.id), opts.push(o));
      for (const id of slice.options) {
        if (seen.has(id)) continue;
        const o = appetite.options.get(id);
        seen.add(id);
        opts.push({ id, name: o ? o.name : '(not in the slicing)', task: o ? o.task : null });
      }
      slice.resolvedOptions = opts;
      const fromTags = [];
      if (ofBites.length === 0 && opts.length === 0) {
        // the oldest appetites only name the User Tasks, as **[User Task]** tags of the Slice heading
        for (const tag of slice.tags) {
          const task = tasks.find((x) => norm(x.name) === norm(tag));
          if (!task) throw new RenderError(appetite.file, slice.line, `Slice ${slice.n}: User Task "${tag}" is not in features.md`);
          fromTags.push(task);
        }
      }
      const ids = new Set([...ofBites.flatMap((b) => [b.task, ...b.others]), ...opts.map((o) => o.task), ...fromTags].filter(Boolean).map((t) => t.id));
      slice.taskIds = [...ids];
    }
  }
  // ---- ## Learned: a known kind, an Affects: line, and Affects IDs that name something of the initiative ----
  const known = new Set();
  for (const a of appetites) {
    for (const b of a.bites) known.add(b.id);
    for (const id of a.options.keys()) known.add(id);
    for (const p of a.pruned) known.add(p.id);
  }
  for (const a of appetites) {
    for (const slice of a.slices) {
      for (const l of slice.learned || []) {
        if (!LEARNED_KINDS.includes(l.kind)) issues.push({ file: l.file, line: l.line, text: `Learned: "${l.kind}" is not one of ${LEARNED_KINDS.join(' | ')}` });
        else if (!l.affects) issues.push({ file: l.file, line: l.line, text: 'Learned: this entry has no "Affects:" line (bite or option IDs, or none)' });
        else for (const id of l.affects) if (!known.has(id)) issues.push({ file: l.file, line: l.affectsLine, text: `Learned: Affects names ${id}, which is no bite or option of this initiative` });
      }
    }
  }
  return { initiative, features, tasks, appetites, plan, issues, planFile };
}

// ——— data for the page ———

const appetiteName = (base) => base.replace(/^\d+-/, '');

function dataOf(model, lang, date) {
  const { features, appetites, plan } = model;
  const out = {
    lang,
    date,
    initiative: model.initiative || '',
    next: nextStep(model),
    features: features.map((f) => ({
      code: f.code,
      id: f.id,
      name: f.name,
      systemTasks: f.systemTasks,
      tasks: f.tasks.map((t) => ({ id: t.id, name: t.name, desc: t.description }))
    })),
    appetites: []
  };
  for (const s of appetites) {
    const k = (id) => `${s.nn}-${id}`;
    const sl = {
      nn: s.nn,
      name: appetiteName(s.base),
      base: s.base,
      status: s.status,
      slices: [],
      bites: [],
      trace: s.trace.map((st) => ({ f: st.f, n: st.n, name: st.name, kind: st.kind, desc: st.desc, note: st.note, task: st.task ? st.task.id : null, options: st.options }))
    };
    for (const b of s.bites) {
      sl.bites.push({
        key: k(b.id),
        id: b.id,
        title: b.title,
        priority: b.priority,
        reason: b.reason,
        taken: b.takenBy,
        proposedSlice: b.proposedSlice || null,
        value: b.value,
        check: b.check,
        dependsOn: b.dependsOn,
        options: b.resolved.map((o) => ({ id: o.id, name: o.name, task: o.task ? o.task.id : null })),
        anchor: b.task.id,
        others: b.others.map((t) => t.id),
        feature: b.feature,
        source: `appetites/${s.base}.md:${b.line}`
      });
    }
    for (const i of s.slices) {
      sl.slices.push({
        key: `${s.nn}-${i.n}`,
        n: i.n,
        name: i.name,
        outcome: i.outcome || i.name,
        state: i.st.state,
        progress: i.st.total ? `${i.st.done}/${i.st.total}` : '',
        scenarios: i.scenarios.length,
        bites: i.bites.map(k),
        options: i.resolvedOptions.map((o) => ({ id: o.id, name: o.name, task: o.task ? o.task.id : null })),
        tasks: i.taskIds,
        unknowns: i.unknowns,
        pending: i.pending,
        learned: i.learned.map((l) => ({ kind: l.kind, text: l.text, affects: l.affects || [] })),
        body: markdown(i.body),
        source: i.detailFile ? `appetites/${s.base}/slice-${i.n}.md` : `appetites/${s.base}.md:${i.line}`,
        proposed: false
      });
    }
    for (const p of s.proposed) {
      sl.slices.push({
        key: `${s.nn}-${p.n}`,
        n: p.n,
        name: p.name,
        outcome: p.gains,
        state: 'proposed',
        progress: '',
        scenarios: 0,
        bites: p.bites.map(k),
        options: [],
        tasks: [],
        unknowns: '',
        pending: [],
        body: p.why ? `<p><b>Why this order:</b> ${inline(p.why)}</p>` : '',
        source: `appetites/${s.base}.md:${p.line} (## Backlog › Proposed slices)`,
        proposed: true
      });
    }
    out.appetites.push(sl);
  }
  return out;
}

// The next thing to do, in the order the flow goes: an unchecked plan step; a specified Slice with no plan
// (bokata-plan); with nothing in flight, the first proposed slice (bokata-spec).
function nextStep(model) {
  for (const appetite of model.appetites) {
    if (appetite.status !== 'open') continue;
    const sections = model.plan.appetites.get(appetite.nn);
    if (!sections) continue;
    for (const steps of sections.values()) {
      const open = steps.find((s) => !s.done);
      if (open) return { text: `${open.text.replace(/`/g, '')} — ${appetite.base}`, link: 'plan.md' };
    }
  }
  for (const appetite of model.appetites) {
    if (appetite.status !== 'open') continue;
    const specified = appetite.slices.find((i) => i.st.state === 'specified');
    if (specified) return { text: `bokata-plan — Slice ${specified.n} ${specified.name} (${appetite.base})`, link: `${appetite.base}/slice-${specified.n}.md` };
    const inFlight = appetite.slices.some((i) => i.st.state !== 'done');
    if (!inFlight && appetite.proposed.length) {
      const p = appetite.proposed[0];
      return { text: `bokata-spec — Slice ${p.n} ${p.name} (${appetite.base})`, link: `${appetite.base}.md` };
    }
  }
  return null;
}

function counts(model) {
  let sliceTotal = 0;
  let sliceDone = 0;
  let stepTotal = 0;
  let stepDone = 0;
  let bitesLeft = 0;
  for (const s of model.appetites) {
    for (const i of s.slices) {
      sliceTotal += 1;
      if (i.st.state === 'done') sliceDone += 1;
      stepTotal += i.st.total;
      stepDone += i.st.done;
    }
    bitesLeft += s.bites.filter((b) => b.takenBy === null).length;
  }
  return { sliceTotal, sliceDone, stepTotal, stepDone, bitesLeft };
}

export function render(dir, { lang = 'en', date = new Date().toISOString().slice(0, 10) } = {}) {
  const model = buildModel(dir);
  const c = counts(model);
  const title = `${model.initiative || path.basename(path.resolve(dir))} — Story Map`;
  const json = JSON.stringify(dataOf(model, lang, date))
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const values = { LANG: esc(lang), TITLE: esc(title), DATA: json };
  const html = fs.readFileSync(TEMPLATE, 'utf8').replace(/\{\{(\w+)\}\}/g, (_, key) => String(values[key] ?? ''));
  return {
    html,
    summary: `story-map.html updated (${c.sliceDone}/${c.sliceTotal} slices, ${c.stepDone}/${c.stepTotal} steps, ${c.bitesLeft} bites left)`
  };
}

// Everything the parser can say about the markdown, without writing anything.
export function check(dir) {
  let model;
  try {
    model = buildModel(dir);
  } catch (err) {
    if (!(err instanceof RenderError)) throw err;
    return { problems: [{ file: err.file, line: err.line, text: err.reason }], summary: '' };
  }
  const bites = model.appetites.reduce((n, s) => n + s.bites.length, 0);
  const slices = model.appetites.reduce((n, s) => n + s.slices.length, 0);
  return {
    problems: model.issues,
    summary: `ok — ${model.features.length} Features, ${model.appetites.length} appetites, ${slices} slices, ${bites} bites`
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

const USAGE = 'Usage: render.mjs <initiative-dir> [--lang en|es] [--date YYYY-MM-DD] [--out file] [--check]';

export function main(argv) {
  const args = { dir: null, lang: 'en', date: undefined, out: null, check: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lang') args.lang = argv[++i];
    else if (a === '--date') args.date = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--check') args.check = true;
    else if (a === '-h' || a === '--help') {
      console.log(USAGE);
      return 0;
    } else if (a.startsWith('-')) {
      console.error(`unknown option "${a}"`);
      return 1;
    } else args.dir = a;
  }
  if (!args.dir) {
    console.error(USAGE);
    return 1;
  }
  if (args.check) {
    const { problems, summary } = check(args.dir);
    for (const p of problems) console.error(`✖ ${p.file}${p.line ? `:${p.line}` : ''}: ${p.text}`);
    if (problems.length) return 1;
    console.log(summary);
    return 0;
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
