#!/usr/bin/env node
// Read-only helper for the /answer skill: lists a project's threads with where each stands, and
// prints what one thread last put to its user, a question panel with every option whole or the
// reply its turn ended on, so that a decision posed in one thread is reviewed from another
// without that thread's transcript being loaded. It reads files and changes none. Node 18 or
// later, no dependencies.
//
//     node decision.mjs --threads [--all] [--cwd <dir>] [--days <n>] [--not <thread id>]
//         list the threads of the project at <dir> (the project's directory by default) that were
//         written to in the last <n> days (7 by default), newest first, each with the name its
//         tab shows, where it stands, when it was last written to, the message that opened it and
//         its transcript. With --all, the threads of every project on the machine, 2 days by
//         default, each with its working directory. The thread named by --not (the id in the
//         environment when --not is omitted) is left out. A thread stands at one of:
//             panel open               a question panel waits on its user
//             panel closed unanswered  its last panel was closed, or cut off, with no answer, and
//                                      the thread has ended no turn and been typed in since
//             turn ended, asks         its last reply ended the turn and holds a question near
//                                      its end; a hint, the reply itself being what is read
//             turn ended               its last reply ended the turn
//             turn stopped             its user stopped the turn
//             mid-turn                 a turn is running, or was cut off: the transcript does not
//                                      tell which, and ListAgents does, by busy or idle
//     node decision.mjs <thread> [--last <n>] [--all] [--cwd <dir>]
//         print what the thread last put to its user: its last <n> replies of that kind (default
//         2), a reply that ended a turn or held a panel, each panel in full, every question with
//         its options' labels, descriptions and previews, and what became of it (open, answered
//         and with what, closed with no answer); the messages a person typed among and after
//         them; the last lines of a turn still running; then where the thread stands, its
//         working directory, and the model and effort its own last reply ran on. What a turn
//         said on its way, between tool calls, is counted and left out. <thread> is a transcript's path,
//         or a thread's id or the start of one, looked up in the project at <dir>, or with --all
//         in every project; the word self is the thread the script runs in, by the id in the
//         environment.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const HEAD = 6_000, TAIL = 14_000; // characters printed of a long reply: its start, and its end, where a question lies
const PREVIEW_MAX = 4_000; // and of one option's preview
const ASKS_WITHIN = 1_500; // how near a reply's end a question mark counts as its closing question
const RUNNING = 5; // how many of a running turn's last lines are printed

const args = process.argv.slice(2);
const VALUED = new Set(['--cwd', '--days', '--not', '--last']);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const given = args.find((a, i) => !a.startsWith('--') && !VALUED.has(args[i - 1]));
const USAGE = 'usage: decision.mjs --threads [--all] [--cwd <dir>] [--days <n>] [--not <thread id>]  |  decision.mjs <transcript.jsonl | thread id | self> [--last <n>] [--all] [--cwd <dir>]';

// The transcripts of a project live under ~/.claude/projects/<folder> (or under CLAUDE_CONFIG_DIR),
// where <folder> is the project's directory with every character that is not a letter or a digit
// replaced by '-'. The record shape inside a transcript is internal to Claude Code and may change;
// only text blocks, the questions of a panel, their results and a few labelled fields are read.
const configDir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
const projectsDir = join(configDir, 'projects');
const projectFolder = (cwd) => join(projectsDir, cwd.replace(/[^A-Za-z0-9]/g, '-'));
const ownId = process.env.CLAUDE_CODE_SESSION_ID || process.env.CLAUDE_SESSION_ID || '';

// A transcript's longest lines are no record of a message: only the lines that can matter are
// parsed, the thread's messages and the two records that name its tab. Where that finds nothing
// in a file that holds lines, the records are written some other way than was known here, and
// every line is parsed.
const WANTED = ['"type":"user"', '"type":"assistant"', '"type":"ai-title"', '"type":"custom-title"'];
const records = (path) => {
  const lines = readFileSync(path, 'utf8').split('\n').filter(Boolean);
  const parse = (some) => {
    const out = [];
    for (const line of some) { try { out.push(JSON.parse(line)); } catch { /* a partial last line while the thread writes */ } }
    return out;
  };
  const out = parse(lines.filter((line) => WANTED.some((w) => line.includes(w))));
  return out.length || !lines.length ? out : parse(lines);
};

const textOf = (content) => {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.filter((b) => b && typeof b === 'object' && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n');
};
const cut = (s) => (s.length > HEAD + TAIL ? `${s.slice(0, HEAD)}\n[... ${s.length - HEAD - TAIL} characters left out ...]\n${s.slice(-TAIL)}` : s);
const oneLine = (s, max) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > max ? `${t.slice(0, max - 1)}…` : t; };
const indent = (s, by) => String(s ?? '').split('\n').map((l) => `${by}${l}`).join('\n');

// The user records that no person typed and no turn begins with: the caveat the harness writes
// beside a command run directly in Claude Code, such as /rename or /model, that command's own
// record, which has the caveat beside it where a skill's command has none, and what it printed.
const isCaveat = (r) => Boolean(r?.isMeta) && /^\s*<local-command-caveat>/.test(textOf(r.message?.content));
const isLocal = (users, i) => {
  const r = users[i], t = textOf(r.message?.content);
  return isCaveat(r) || /^\s*<local-command-std(out|err)>/.test(t) || (/^\s*<command-name>/.test(t) && (isCaveat(users[i - 1]) || isCaveat(users[i + 1])));
};
// The line the harness writes where the user stops a turn or closes a panel.
const isStop = (r) => /^\s*\[Request interrupted by user[^\]]*\]\s*$/.test(textOf(r.message?.content));
// The notice that a task the thread left in the background has ended. The harness writes it as a
// user record and, unlike its other notices, leaves it unmarked as its own: only its origin and
// the tag it opens with tell it from a message a person typed.
const isNotice = (r) => r.origin?.kind === 'task-notification' || /^\s*<task-notification>/.test(textOf(r.message?.content));
// Whether the i-th of a transcript's user records is a message a person typed: not a skill's
// expanded text, a summary or tool results, and none of the records above.
const isTyped = (users, i) => {
  const r = users[i];
  if (r.isMeta || r.isSidechain || r.isCompactSummary || isLocal(users, i) || isStop(r) || isNotice(r)) return false;
  const t = textOf(r.message?.content);
  return Boolean(t.trim()) && !/^\[?tool_result/.test(t);
};
// A typed message as it was typed: a skill's command with what followed it, or the message
// without what the editor adds to one, the file open in it or the lines selected, and a paste
// without its tags.
const asTyped = (text) => {
  const t = text.replace(/<(ide_opened_file|ide_selection|system-reminder)>[\s\S]*?<\/\1>/g, '').replace(/<\/?pasted_content[^>]*>/g, '').trim();
  const name = /<command-name>([^<]*)<\/command-name>/.exec(t)?.[1];
  if (!name) return t;
  return `${name} ${/<command-args>([\s\S]*?)<\/command-args>/.exec(t)?.[1] ?? ''}`.trim();
};
// /compact-prep puts a thread under a rule and opens no work: typed ahead of a thread's prompt,
// it is not the message that opened the thread.
const setsARule = (t) => /^\/compact-prep(\s|$)/.test(t);

// How long ago, and when by this machine's clock.
const ago = (ms) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60_000));
  return m < 1 ? 'just now' : m < 90 ? `${m}m ago` : m < 48 * 60 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};
const two = (n) => String(n).padStart(2, '0');
const local = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };

// What became of a panel. An answer comes back with the questions and what was chosen for each,
// an option's label or the text entered under Other. A panel the user closes comes back to its
// thread as a rejected tool call, and one that was up when the thread's process ended as an
// interrupted one. Any other error is a call that failed before a panel was shown, which put
// nothing to the user.
const outcomeOf = (result) => {
  if (!result) return { kind: 'none' };
  const b = result.block, text = typeof b.content === 'string' ? b.content : textOf(b.content);
  if (!b.is_error) {
    const answers = result.record.toolUseResult?.answers;
    return { kind: 'answered', text, answers: answers && typeof answers === 'object' ? answers : undefined };
  }
  const told = `${text} ${typeof result.record.toolUseResult === 'string' ? result.record.toolUseResult : ''}`;
  return { kind: /interrupted/i.test(told) ? 'cut off' : /reject|doesn't want to proceed/i.test(told) ? 'closed' : 'failed', text };
};
// An assistant record that ends its turn: the reply stopped, and not for a tool's call.
const endsTurn = (r) => r.type === 'assistant' && Boolean(r.message?.stop_reason) && r.message.stop_reason !== 'tool_use';

// One thread, read from its transcript: its tab's name, the message that opened it, its replies
// with their panels, the messages typed in it, and where it stands.
const read = (path) => {
  let title = '', custom = '', cwd = '', mode = '';
  const chain = []; // the thread's own user and assistant records, in order
  for (const r of records(path)) {
    if (r.type === 'ai-title') { if (r.aiTitle) title = r.aiTitle; continue; }
    if (r.type === 'custom-title') { if (r.customTitle) custom = r.customTitle; continue; } // what /rename set
    if (r.isSidechain || (r.type !== 'user' && r.type !== 'assistant')) continue;
    chain.push(r);
    if (r.cwd) cwd = r.cwd;
    if (r.type === 'user' && r.permissionMode) mode = r.permissionMode;
  }
  const users = chain.filter((r) => r.type === 'user');
  const typed = new Set(users.filter((r, i) => isTyped(users, i)));
  const beside = new Set(users.filter((r, i) => isLocal(users, i))); // beside every turn
  const results = new Map(); // a tool call's id, to the record that answers it
  chain.forEach((r, at) => {
    if (r.type !== 'user' || !Array.isArray(r.message?.content)) return;
    for (const b of r.message.content) if (b?.type === 'tool_result') results.set(b.tool_use_id, { block: b, record: r, at });
  });
  // A reply is the assistant's consecutive records, which the harness writes one for each block;
  // any user record ends it, a tool's result among them. It is put to the user where it ends a
  // turn with words, or holds a panel; any other is what a turn says on its way.
  const parts = []; let open = null, opening = '';
  chain.forEach((r, at) => {
    if (r.type === 'assistant') {
      if (!open) { open = { kind: 'reply', text: [], panels: [], record: r, at, posed: false }; parts.push(open); }
      open.record = r; open.at = at;
      for (const b of Array.isArray(r.message?.content) ? r.message.content : []) {
        if (b?.type === 'text' && typeof b.text === 'string' && b.text.trim()) open.text.push(b.text.trim());
        else if (b?.type === 'tool_use' && b.name === 'AskUserQuestion') {
          const result = results.get(b.id), outcome = outcomeOf(result);
          if (outcome.kind !== 'failed') open.panels.push({ questions: Array.isArray(b.input?.questions) ? b.input.questions.filter(Boolean) : [], at, result, outcome });
        }
      }
      open.posed = open.panels.length > 0 || (endsTurn(r) && open.text.length > 0);
      return;
    }
    open = null;
    if (!typed.has(r)) return;
    const t = asTyped(textOf(r.message?.content));
    if (!opening && !setsARule(t)) opening = oneLine(t, 110);
    parts.push({ kind: 'typed', text: [t], panels: [], record: r, at, posed: false });
  });
  const posed = parts.filter((p) => p.posed);
  const lastPanel = posed.flatMap((p) => p.panels).at(-1);
  // What settles a panel that got no answer: a message typed after it, or a turn the thread has
  // ended since. A result that lands after it from a call made beside it settles nothing.
  const settledAfter = (at) => chain.slice(at + 1).some((r) => typed.has(r) || endsTurn(r));
  const inTurns = chain.filter((r) => !beside.has(r));
  const lastRecord = inTurns.at(-1);
  let stands = 'mid-turn';
  if (!lastRecord) stands = 'nothing on record';
  else if (lastPanel && !lastPanel.result && !settledAfter(lastPanel.at)) { stands = 'panel open'; lastPanel.outcome = { kind: 'open' }; }
  else if (lastPanel?.result && lastPanel.outcome.kind !== 'answered' && !settledAfter(lastPanel.result.at)) stands = 'panel closed unanswered';
  else if (endsTurn(lastRecord)) {
    const end = (posed.at(-1)?.text.join('\n') ?? '').replace(/(`{3,}|~{3,})[\s\S]*?\1/g, '').slice(-ASKS_WITHIN);
    stands = end.includes('?') ? 'turn ended, asks' : 'turn ended';
  } else if (lastRecord.type === 'user' && isStop(lastRecord)) stands = 'turn stopped';
  const lastAssistant = [...chain].reverse().find((r) => r.type === 'assistant');
  return { path, title, custom, name: custom || title, cwd, mode, opening, parts, posed, stands, lastAssistant };
};

// The transcripts written to in the last <days> days, of one project's folder or of every one's.
// A thread's subagents keep their transcripts in a folder of its own, which is not looked into.
const transcripts = (days, all, cwd) => {
  const since = Date.now() - days * 86_400_000, found = [];
  let folders = [projectFolder(cwd)];
  if (all) { try { folders = readdirSync(projectsDir).map((n) => join(projectsDir, n)); } catch { folders = []; } }
  for (const dir of folders) {
    let names = []; try { names = readdirSync(dir).filter((n) => n.endsWith('.jsonl')); } catch { continue; }
    for (const n of names) {
      const path = join(dir, n);
      let mtime; try { mtime = statSync(path).mtimeMs; } catch { continue; }
      if (mtime >= since) found.push({ path, mtime, id: n.replace(/\.jsonl$/, '') });
    }
  }
  return found.sort((a, b) => b.mtime - a.mtime);
};

const all = args.includes('--all');
// The project is the project's, wherever a cd has taken the thread's shell since: the directory
// CLAUDE_PROJECT_DIR names, which a thread's shell was found to lack (2026-12-19), or else the
// nearest at or above the shell's own that has a folder of transcripts, or the shell's own.
const nearest = (dir) => (existsSync(projectFolder(dir)) ? dir : dirname(dir) === dir ? undefined : nearest(dirname(dir)));
const cwd = option('--cwd') ?? process.env.CLAUDE_PROJECT_DIR ?? nearest(process.cwd()) ?? process.cwd();

if (args.includes('--threads')) {
  const days = Number(option('--days') ?? (all ? 2 : 7));
  if (!(days > 0)) { console.error(`not a number of days: --days ${option('--days')}`); process.exit(2); }
  const self = option('--not') ?? ownId;
  const where = all ? `any project under ${projectsDir}` : `the project at ${cwd}`;
  const found = transcripts(days, all, cwd).filter((f) => !(self && f.id.startsWith(self)));
  let n = 0;
  for (const f of found) {
    let t; try { t = read(f.path); } catch (e) { console.log(`-  (could not be read: ${e.message})\n   ${f.path}`); continue; }
    if (t.stands === 'nothing on record') continue; // a window opened and never written in
    n += 1;
    console.log(`${n}. ${t.name || '(no name yet)'}${t.custom && t.title ? `  [${t.title}]` : ''}`);
    console.log(`   ${t.stands} · last written ${local(f.mtime)}, ${ago(f.mtime)}${all ? ` · in ${t.cwd || '?'}` : ''} · opened by: ${t.opening || '(nothing typed)'}`);
    console.log(`   ${f.path}`);
  }
  const left = self ? ', this one left out' : '';
  if (!n) console.log(`no ${self ? 'other ' : ''}thread of ${where} was written to in the last ${days} days`);
  else console.log(`\n${n} thread${n === 1 ? '' : 's'} of ${where}, written to in the last ${days} days${left}. A name in square brackets is the harness's title under a name /rename set. Where a thread stands is read from its transcript: whether it is open now, and busy or idle, is what ListAgents shows.`);
  process.exit(0);
}

if (!given) { console.error(USAGE); process.exit(2); }

let path = given;
if (!given.endsWith('.jsonl')) {
  const id = given === 'self' ? ownId : given;
  if (!id) { console.error('no thread id: self was given and the environment holds none; give the id itself'); process.exit(2); }
  // A thread's transcript is looked up by its id whatever its age.
  const matches = transcripts(36_500, all, cwd).filter((f) => f.id.startsWith(id));
  if (matches.length !== 1) {
    console.log(matches.length ? `${matches.length} transcripts begin with "${id}": give more of the id` : `no transcript for thread "${id}" under ${all ? projectsDir : projectFolder(cwd)}${all ? '' : '; --all looks in every project'}`);
    process.exit(0);
  }
  path = matches[0].path;
}

const last = Number(option('--last') ?? 2);
if (!Number.isInteger(last) || last < 1) { console.error(`not a number of replies: --last ${option('--last')}`); process.exit(2); }
let t;
try { t = read(path); } catch (e) { console.error(`cannot read ${path}: ${e.message}`); process.exit(2); }

const OUTCOME = {
  open: 'open: the thread waits on it',
  answered: 'answered',
  closed: 'closed by the user with no answer',
  'cut off': "cut off with no answer: the thread's process ended while it was up",
  none: 'no answer on record',
};
// Whether an answer is made of the options' own labels, one or several joined by a comma, a
// label that holds a comma among them; any other is text that was entered under Other.
const ofLabels = (answer, labels) => labels.some((l) => answer === l || (answer.startsWith(`${l}, `) && ofLabels(answer.slice(l.length + 2), labels)));
const printPanel = (panel) => {
  console.log(`\n[panel, ${OUTCOME[panel.outcome.kind]}${panel.result?.record.timestamp ? `, ${panel.result.record.timestamp}` : ''}]`);
  panel.questions.forEach((q, i) => {
    const options = (Array.isArray(q.options) ? q.options : []).filter(Boolean);
    console.log(`question ${i + 1} of ${panel.questions.length}${q.header ? ` · ${q.header}` : ''} · ${q.multiSelect ? 'several options may be chosen' : 'one option is chosen'}`);
    console.log(indent(String(q.question ?? '').trim(), '  '));
    options.forEach((o, j) => {
      console.log(`  ${j + 1}. ${o.label}`);
      if (o.description) console.log(indent(String(o.description).trim(), '     '));
      if (o.preview) { const p = String(o.preview).trim(); console.log(`     preview:\n${indent(p.length > PREVIEW_MAX ? `${p.slice(0, PREVIEW_MAX)}\n[... ${p.length - PREVIEW_MAX} more characters]` : p, '     | ')}`); }
    });
    const answer = panel.outcome.answers?.[q.question];
    if (answer !== undefined) console.log(`  answered: ${answer}${ofLabels(String(answer), options.map((o) => String(o.label))) ? '' : '  (text entered under Other)'}`);
  });
  if (panel.outcome.kind === 'answered' && !panel.outcome.answers) console.log(`  result: ${oneLine(panel.outcome.text, 600)}`);
  if (panel.outcome.kind === 'open') console.log('The options take no text and no note. Other, which every panel has without listing it, is the one entry that takes text.');
};

// From the last <n> replies put to the user, on to the end. What a turn said on its way is left
// out, but for the last lines of the turn that follows the last such reply, which is running or
// was cut off.
const firstShown = t.posed.length ? t.parts.indexOf(t.posed[Math.max(0, t.posed.length - last)]) : 0;
const lastPosed = t.posed.length ? t.parts.indexOf(t.posed.at(-1)) : -1;
const said = (p) => p.kind === 'reply' && !p.posed && p.text.length > 0;
const running = t.parts.filter((p, i) => i > lastPosed && said(p)).slice(-RUNNING);
const leftOut = t.parts.filter((p, i) => i >= firstShown && said(p) && !running.includes(p)).length;
console.log(`thread: ${t.name || '(no name yet)'}${t.custom && t.title ? `  [${t.title}]` : ''}`);
console.log(`transcript: ${path}`);
if (!t.posed.length) console.log('nothing put to the user is on record: no reply that ended a turn, and no panel');
for (const p of t.parts.slice(firstShown)) {
  if (p.kind === 'typed') { console.log(`\n#### TYPED BY THE USER ${p.record.timestamp ?? ''}\n${cut(p.text[0])}`); continue; }
  if (!p.posed && !running.includes(p)) continue;
  console.log(`\n#### ${p.posed ? 'REPLY' : 'SAID MID-TURN'} ${p.record.timestamp ?? ''}`);
  if (p.text.length) console.log(cut(p.text.join('\n')));
  p.panels.forEach(printPanel);
}
if (leftOut) console.log(`\n[${leftOut} line${leftOut === 1 ? '' : 's'} said mid-turn, between tool calls, left out]`);
const m = t.lastAssistant;
let written = 0; try { written = statSync(path).mtimeMs; } catch { /* the line goes without it */ }
console.log(`\n---\nstands: ${t.stands}${written ? ` · last written ${local(written)}, ${ago(written)}` : ''}`);
console.log(`working directory: ${t.cwd || '?'}`);
// The model and effort are the thread's that posed the decision, as its last reply ran: the
// thread that reviews it runs on its own.
if (m) console.log(`that thread's own last reply: ${m.timestamp ?? ''}  model ${m.message?.model ?? '?'}  effort ${m.effort ?? m.perTurnEffort ?? '?'}${t.mode ? `  permission mode ${t.mode}` : ''}`);
