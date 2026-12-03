#!/usr/bin/env node
// Read-only helper for the /executioner skill: finds another thread's transcript and prints its
// tail, so the executioner reads a milestone thread's report without loading the whole file into
// its own context. It reads files and changes nothing. Node 18 or later, no dependencies.
//
//     node tail.mjs --find "<text>" [--exact] [--cwd <dir>] [--not <thread id>]
//         list the transcripts of the project at <dir> (the working directory by default) in which
//         a message a person typed holds <text>, newest first, each marked "first message" where
//         that is the thread's first typed message, as a milestone thread's prompt is (a command
//         run directly in Claude Code before it, such as /rename, does not count, and neither does
//         a /compact-prep typed ahead of the prompt, which opens no work), and "later message"
//         otherwise, and each ending with the name the thread's tab shows: the name a
//         /rename set, with the harness's title after it in brackets, or that title alone; a
//         transcript that holds the words only in replies, tool output or a skill's text, such as
//         the executioner's own handoffs, is not listed. The thread named by --not (this thread's
//         own id; the id in the environment when --not is omitted) is left out. With --exact, a
//         typed message counts only where it is <text> alone, as a forked command the user typed
//         is, so that a message that merely mentions the words does not match
//     node tail.mjs <transcript.jsonl> [--last <n>]
//         print the text of the last <n> replies (default 2): the assistant's prose, any question
//         it posed with AskUserQuestion, and the output of a command run directly in the thread,
//         such as a forked skill the user typed; with the messages a person typed after them; then
//         the model, effort and time of the last assistant message, and the name the tab shows
//     node tail.mjs --size [<thread id>] [--cwd <dir>]
//         print the size of a thread's context, so that a thread can say what clearing its window
//         would save: the tokens the context held at the thread's last reply, how many times that
//         is what its first turn ended with (for the executioner and the guide that turn is the
//         setup, which reads the plan whole; a /compact-prep typed ahead of it is no first turn),
//         and how often the context has been summarised. The thread is the one whose id is given,
//         or whose transcript's path is; with neither, the thread the script runs in, by the id in
//         the environment

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const BLOCK_MAX = 20_000; // characters printed per text block before it is cut

const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const file = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')));

// The transcripts of a project live under ~/.claude/projects/<folder> (or under CLAUDE_CONFIG_DIR),
// where <folder> is the working directory with every character that is not a letter or a digit
// replaced by '-'. The record shape inside a transcript is internal to Claude Code and may change;
// only text blocks, questions posed, command output and a few labelled fields are read here.
const configDir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
const projectFolder = (cwd) => join(configDir, 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'));

const records = (path) => {
  const out = [];
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (!line) continue;
    try { out.push(JSON.parse(line)); } catch { /* a partial last line while the thread writes */ }
  }
  return out;
};

const textOf = (content) => {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    if (block.type === 'text') parts.push(block.text);
    else if (block.type === 'tool_use' && block.name === 'AskUserQuestion') {
      for (const q of block.input?.questions ?? []) {
        parts.push(`[question posed] ${q.question}`);
        for (const o of q.options ?? []) parts.push(`  - ${o.label}: ${o.description ?? ''}`);
      }
    }
  }
  return parts.join('\n');
};

const cut = (s) => (s.length > BLOCK_MAX ? `${s.slice(0, BLOCK_MAX)}\n[... ${s.length - BLOCK_MAX} more characters]` : s);

// The name a thread's tab shows: the name /rename set, with the harness's title after it, or that
// title alone. A caveat record is what the harness writes beside a command run directly in it.
const tabName = (custom, title) => (custom ? (title ? `${custom}  [${title}]` : custom) : title);
const isCaveat = (r) => Boolean(r?.isMeta) && /^\s*<local-command-caveat>/.test(textOf(r.message?.content));

// Whether the i-th of a transcript's user records is a message a person typed: not a skill's
// expanded text, a caveat, a summary or tool results; not a command run directly in Claude Code,
// such as /rename or /clear, which is a user record with a caveat record beside it, where a
// skill's command has none; and not the output such a command prints, as /model does, which the
// harness writes as a user record of its own and leaves unmarked.
const isTyped = (users, i) => {
  const r = users[i];
  if (r.isMeta || r.isSidechain || r.isCompactSummary) return false;
  const t = textOf(r.message?.content);
  if (!t.trim() || /^\[?tool_result/.test(t) || /^\s*<local-command-std(out|err)>/.test(t)) return false;
  return !(/^\s*<command-name>/.test(t) && (isCaveat(users[i - 1]) || isCaveat(users[i + 1])));
};

// Whether a typed message is the /compact-prep command. That skill puts a thread under a rule and
// opens no work, so one typed ahead of a prompt is not the thread's first message, nor its turn
// the thread's first: the prompt after it still is. Started by the thread itself, as a handoff's
// first line has it do, the skill leaves no typed message at all.
const setsARule = (r) => /<command-name>\/compact-prep<\/command-name>/.test(textOf(r.message?.content));

// What a reply was produced from is what its request read: fresh input, input written to the
// prompt cache and input read from it. A reply's blocks are separate records that share one
// usage, and a synthetic or failed reply carries none.
const contextOf = (r) => {
  const u = r.message?.usage;
  return u ? (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) : 0;
};

if (option('--find') !== undefined) {
  const text = option('--find');
  const exact = args.includes('--exact'); // the whole typed message is the text, as a forked command's record is
  const dir = projectFolder(option('--cwd') ?? process.cwd());
  const self = option('--not') ?? process.env.CLAUDE_CODE_SESSION_ID ?? process.env.CLAUDE_SESSION_ID ?? '';
  let names;
  try { names = readdirSync(dir).filter((n) => n.endsWith('.jsonl')); } catch { console.log(`no transcripts at ${dir}`); process.exit(0); }
  const found = [];
  for (const name of names) {
    if (self && name.startsWith(self)) continue;
    const path = join(dir, name);
    const body = readFileSync(path, 'utf8');
    if (!body.includes(text)) continue; // a cheap reject before the records are parsed
    // Only a message a person typed counts: a milestone thread's prompt is pasted as its first
    // message, while a reply, a tool's output or a skill's expanded text may quote it anywhere.
    let title = '', custom = '', mode = '', hit = false, first = true, firstHit = false;
    const users = [];
    for (const r of records(path)) {
      if (r.type === 'ai-title' && r.aiTitle) title = r.aiTitle;
      if (r.type === 'custom-title' && r.customTitle) custom = r.customTitle; // what /rename set
      if (r.type === 'user') users.push(r);
    }
    for (let i = 0; i < users.length; i++) {
      const r = users[i];
      if (r.permissionMode) mode = r.permissionMode;
      if (!isTyped(users, i) || setsARule(r)) continue;
      const t = textOf(r.message?.content);
      const holds = exact ? t.trim() === text : t.includes(text);
      if (first) { firstHit = holds; first = false; }
      if (holds) hit = true;
    }
    if (!hit) continue;
    found.push({ path, mtime: statSync(path).mtime, size: body.length, name: tabName(custom, title), mode, firstHit });
  }
  found.sort((a, b) => b.mtime - a.mtime);
  if (found.length === 0) console.log(`no transcript under ${dir} holds "${text}" in a typed message`);
  for (const f of found) console.log(`${f.mtime.toISOString()}  ${String(f.size).padStart(9)}  ${f.mode.padEnd(6)}  ${f.firstHit ? 'first message' : 'later message'}  ${f.path}  ${f.name}`);
  process.exit(0);
}

if (args.includes('--size')) {
  const given = option('--size');
  const id = given && !given.startsWith('--') ? given : (process.env.CLAUDE_CODE_SESSION_ID ?? process.env.CLAUDE_SESSION_ID ?? '');
  if (!id) { console.error('usage: tail.mjs --size [<thread id>] [--cwd <dir>]  (no thread id was given and the environment holds none)'); process.exit(2); }
  let path = id;
  if (!id.endsWith('.jsonl')) {
    const dir = projectFolder(option('--cwd') ?? process.cwd());
    let names = [];
    try { names = readdirSync(dir).filter((n) => n.endsWith('.jsonl') && n.startsWith(id)); } catch { /* no transcripts for this directory */ }
    if (names.length !== 1) { console.log(names.length ? `${names.length} transcripts under ${dir} begin with "${id}": give more of the id` : `no transcript for thread "${id}" under ${dir}`); process.exit(0); }
    path = join(dir, names[0]);
  }
  const recs = records(path);
  const users = recs.filter((r) => r.type === 'user');
  const typed = new Set(users.filter((r, i) => isTyped(users, i) && !setsARule(r)));
  // The first turn begins at the first message a person typed, and what its last reply held is
  // what a fresh thread on the same plan would start from. It is over at the next message a
  // person types, or sooner, once a reply has ended the turn, at the next user record that
  // carries words: the next turn may be begun by another thread's message or a task's notice,
  // which the harness records as meta records, and an executioner's turns mostly are. Tool
  // results carry no words, and a skill's expanded text comes before any reply of its turn.
  let begun = false, over = false, turnEnded = false, summaries = 0, first = 0, now = 0, at = '';
  for (const r of recs) {
    if (r.isSidechain) continue;
    if (r.type === 'user') {
      if (r.isCompactSummary) summaries += 1;
      const t = textOf(r.message?.content);
      const words = Boolean(t.trim()) && !/^\[?tool_result/.test(t);
      if (!begun) begun = typed.has(r);
      else if (typed.has(r) || (turnEnded && words)) over = true;
    } else if (r.type === 'assistant') {
      if (begun && r.message?.stop_reason === 'end_turn') turnEnded = true;
      const size = contextOf(r);
      if (!size) continue;
      now = size; at = r.timestamp ?? '';
      if (!over) first = size;
    }
  }
  if (!now) { console.log(`no reply with a usage record in ${path}`); process.exit(0); }
  const count = (v) => v.toLocaleString('en-US');
  // Where no reply of the first turn carries a usage record, as when it failed, there is nothing
  // to compare with, and the tokens stand alone.
  const times = first ? `${(now / first).toFixed(1)} times the ${count(first)} its first turn ended with` : 'no reply of its first turn carries a usage record';
  console.log(`context: ${count(now)} tokens at its last reply, ${at}; ${times}; summaries of its context: ${summaries}; ${path}`);
  process.exit(0);
}

if (!file) { console.error('usage: tail.mjs --find "<text>" [--exact] [--cwd <dir>] [--not <id>]  |  tail.mjs <transcript.jsonl> [--last <n>]  |  tail.mjs --size [<thread id>] [--cwd <dir>]'); process.exit(2); }

const last = Number(option('--last') ?? 2);
// A command run directly in the thread, such as a forked skill the user typed, leaves no assistant
// message: its output is a system record of subtype local_command.
const isCommandOutput = (r) => r.type === 'system' && r.subtype === 'local_command';
const everything = records(file);
let tabTitle = '', tabCustom = '';
for (const r of everything) {
  if (r.type === 'ai-title' && r.aiTitle) tabTitle = r.aiTitle;
  if (r.type === 'custom-title' && r.customTitle) tabCustom = r.customTitle;
}
const all = everything.filter((r) => (r.type === 'user' || r.type === 'assistant' || isCommandOutput(r)) && !r.isSidechain);
// Group the assistant's consecutive records into messages; a user record or a command's output
// ends a message.
const messages = [];
for (const r of all) {
  if (isCommandOutput(r)) {
    const top = messages[messages.length - 1];
    if (top && top.role === 'assistant') top.closed = true;
    const output = String(r.content ?? '').replace(/<\/?local-command-std(out|err)>/g, '');
    messages.push({ role: 'command output', text: output, record: r });
    continue;
  }
  const text = textOf(r.message?.content);
  if (r.type === 'assistant') {
    const top = messages[messages.length - 1];
    if (top && top.role === 'assistant' && !top.closed) { top.text += (text ? `\n${text}` : ''); top.record = r; }
    else messages.push({ role: 'assistant', text, record: r });
  } else {
    const top = messages[messages.length - 1];
    if (top && top.role === 'assistant') top.closed = true;
    // A skill's expanded text and the harness's caveats are marked isMeta, and the summary that
    // replaces a compacted context isCompactSummary: no person typed them.
    if (r.isMeta || r.isCompactSummary) continue;
    // A user record that is only tool results carries no prose; keep the ones a person typed.
    if (text.trim() && !/^\[?tool_result/.test(text)) messages.push({ role: 'user', text, record: r });
  }
}
const replyIdx = messages.map((m, i) => (m.role !== 'user' && m.text.trim() ? i : -1)).filter((i) => i >= 0);
let from = replyIdx[Math.max(0, replyIdx.length - last)] ?? messages.length;
// A command's output is printed with the command typed before it.
if (messages[from]?.role === 'command output' && messages[from - 1]?.role === 'user') from -= 1;
for (const m of messages.slice(from)) {
  if (!m.text.trim()) continue; // tool calls alone, with no prose to print
  console.log(`\n#### ${m.role.toUpperCase()} ${m.record.timestamp ?? ''}\n${cut(m.text.trim())}`);
}
const lastAssistant = [...all].reverse().find((r) => r.type === 'assistant');
if (lastAssistant) {
  const m = lastAssistant.message ?? {};
  console.log(`\n---\nlast assistant record: ${lastAssistant.timestamp ?? ''}  model ${m.model ?? '?'}  effort ${lastAssistant.effort ?? lastAssistant.perTurnEffort ?? '?'}  cwd ${lastAssistant.cwd ?? '?'}  tab ${tabName(tabCustom, tabTitle) || '?'}`);
}
const lastRecord = all[all.length - 1];
if (lastRecord?.type === 'user') console.log('the transcript ends on a user message: the thread may still be running, or was interrupted');
