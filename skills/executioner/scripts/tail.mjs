#!/usr/bin/env node
// Read-only helper for the /executioner skill: finds another thread's transcript and prints its
// tail, so the executioner reads a milestone thread's report without loading the whole file into
// its own context. It reads files and changes none; its hook alone writes, one line for each
// event that shows it a summary, to ~/.claude/plans/compact-prep/summaries.log, and an empty
// file in the system's temporary folder for each thing it tells a thread once, a summary or a
// size passed. Where a thread under /compact-prep starts its pause's timer, the hook runs the
// usage script beside this one, which makes one small call to read the account's usage, and
// leaves a line in that log. Node 18 or later, no dependencies.
//
//     node tail.mjs --find "<text>" [--exact] [--cwd <dir>] [--not <thread id>]
//         list the transcripts of the project at <dir> (the working directory by default) in which
//         a message a person typed holds <text>, newest first, each marked "first message" where
//         that is the thread's first typed message, as a milestone thread's prompt is (a command
//         run directly in Claude Code before it, such as /rename, does not count, and neither does
//         a /compact-prep typed ahead of the prompt, which opens no work), and "later message"
//         otherwise, then the model and effort its last reply ran at ("no reply yet" where it has
//         made none), and each ending with the name the thread's tab shows: the name a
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
//         the model, effort and time of the last assistant message, and the name the tab shows;
//         and, where the thread's requests ran at more than one setting, each stretch of them in
//         order with how many requests it holds, or the total at each setting where the stretches
//         are more than six, since a window reopened after a restart of Claude Code comes back at
//         the effort the settings hold for its model, and the last reply's setting then says too
//         little of the rest
//     node tail.mjs --size [<thread id>] [--cwd <dir>]
//         print the size of a thread's context, so that a thread can say what clearing its window
//         would save: the tokens the context held at the thread's last reply, how many times that
//         is what its first turn ended with (for the executioner and the guide that turn is the
//         setup or the resume, which reads the plan by its parts; a /compact-prep typed ahead of it
//         is no first turn, and a first turn whose command carried a request after the plan's
//         path took that work up too, so nothing is compared with it), how many tokens more or
//         less than that it is, which is the least a clear
//         would shed, the two sizes at which the harness summarises a thread unasked, its line and
//         the size from which it summarises one that sits idle, the minimum /compact-prep takes
//         for the thread where no size is given, raised where the thread began its present
//         cycle's work on a large context, with the sentence that has the user paste /autocompact
//         where the harness's window is under a million tokens, how often the context has been
//         summarised, and the size its present cycle's work is counted from, where the thread
//         has said one: with --resumed after the command, the measure is the one a thread takes
//         once it has read itself in after a summary, and the hook counts from its size.
//         The thread is the one whose id is given, or whose transcript's path is; with neither,
//         the thread the script runs in, by the id in the environment
//     node tail.mjs --window <model>... [--minimum <size>] [--cwd <dir>]
//         for each model, named by its family as a plan's Model line names it (Fable, Opus) or by
//         its id, print the harness's auto-compact window as the settings have it, which is each
//         model's own setting and each machine's, and, where it is under a million tokens, the
//         sentence that has the user paste /autocompact in a thread on that model (--minimum is
//         the minimum that sentence names, a size as /compact-prep's argument writes one, and
//         the default one where none is given)
//     node tail.mjs --watch [executioner|executioner-guide <skills directory>]
//         a hook, which Claude Code runs with the event as JSON on its input, and which prints
//         nothing where it has nothing to say and never fails a call. As a turn ends it sends
//         back a reply whose fenced block opens with a slash command and holds more than that
//         command's one line, or more than 800 characters, since so long a paste is no command
//         when it reaches a thread; and, for the executioner, a reply that ends on its Next turn
//         line with no Pending line above it, or with one of more than 240 characters, that line
//         being the user's next step and read alone, or with one that names a thread whose report
//         is waited for, or one paused for a compaction, without the model and effort it runs on,
//         the line being where the user reads them after a restart. With nothing after it, the
//         hook of the /compact-prep skill: after a tool call it measures the thread the event
//         names and, where that thread's note holds a rule and its context has passed the rule's
//         minimum, or come within 67,000 tokens of the harness's line short of it, tells the
//         thread so, once at the pass and once more for every 25,000 tokens gained, and after a
//         measure of the thread's own, or its write of the note, it answers either way; from
//         250,000 past the minimum, or 67,000 short of the harness's line where that comes first,
//         it says the pause is due whatever is left; after a summary it tells the thread to read
//         the note, by its first run after a tool call to see the summary, once and at up to five
//         requests after it. The harness runs a skill's hook for neither PreCompact nor
//         SessionStart (Claude Code 2.1.335 and 2.1.336), so the skills declare neither; sent
//         either by a hook the settings declare, it has the summary point to the note, and tells
//         the thread to read it as the thread starts again. A minimum the note records as the
//         default is worked out at every measure from the harness's line as it then is, and any
//         minimum is raised by what the thread's context held past 100,000 tokens when its present
//         cycle's work began. An event from inside a subagent is left alone, the rule being the
//         thread's and not its helpers'. With a role, the hook of the executioner's or the guide's
//         skill, which keep their state in the plan: after a summary it tells the thread to read
//         the skill's file, the plan and its own last message again (a PreCompact event has the
//         summary name them), and after a tool call it speaks only where the context has come
//         within 67,000 tokens of the harness's line, or to answer a measure of the thread's own,
//         by which the thread knows that the hook still runs. Each event that shows the hook a
//         summary is a line in ~/.claude/plans/compact-prep/summaries.log, which names the event

import { readFileSync, readdirSync, statSync, openSync, readSync, closeSync, appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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

// The notice that a task the thread left in the background has ended. The harness writes it as a
// user record and, unlike its other notices, leaves it unmarked as its own: only its origin and
// the tag it opens with tell it from a message a person typed.
const isNotice = (r) => r.origin?.kind === 'task-notification' || /^\s*<task-notification>/.test(textOf(r.message?.content));

// Whether the i-th of a transcript's user records is a message a person typed: not a skill's
// expanded text, a caveat, a summary or tool results; not a task's notice; not a command run
// directly in Claude Code, such as /rename or /clear, which is a user record with a caveat record
// beside it, where a skill's command has none; and not the output such a command prints, as
// /model does, which the harness writes as a user record of its own and leaves unmarked.
const isTyped = (users, i) => {
  const r = users[i];
  if (r.isMeta || r.isSidechain || r.isCompactSummary || isNotice(r)) return false;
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

// The setting a reply ran at, as its record has it: the model, and the effort the harness
// recorded for the turn. A reply inside a subagent is not the thread's own, and a synthetic one,
// which the harness writes itself, ran at none. A thread reopened after a restart of Claude Code
// comes back on its model and at the effort the settings hold for that model, whatever it ran at
// (2026-12-23, over one machine's transcripts: of 28 threads reopened in a new process, 27 came
// back on their model and 19 ran their next reply at another effort), so the setting is printed
// wherever a thread is listed or its tail is read, for the thread that reads it to check.
const ranAt = (r) => {
  const model = r?.message?.model;
  if (r?.type !== 'assistant' || r.isSidechain || !model || model === '<synthetic>') return '';
  return `${model} ${r.effort ?? r.perTurnEffort ?? '?'}`;
};

const count = (v) => v.toLocaleString('en-US');
const readJson = (path) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return undefined; } };

// A size as a setting writes it: 600000, "600k", "1m", or a bare 600 for 600,000.
const tokensOf = (v) => {
  const m = /^\s*([\d.,_]+)\s*([km]?)\s*$/i.exec(String(v ?? ''));
  if (!m) return undefined;
  let n = Number(m[1].replace(/[,_]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const unit = m[2].toLowerCase();
  if (unit === 'k' || (!unit && n < 1000)) n *= 1e3; else if (unit === 'm') n *= 1e6;
  return Math.round(n);
};

// The size at which the harness summarises a thread unasked, its line: about 33,000 tokens under
// its auto-compact window, 367,000 on the default window and 967,000 on one of a million (Claude
// Code's documentation, 2026-12-04; 368,332 measured that day on Fable and 369,185 the day before
// on Opus). The window is read as the harness reads it, as far as files show: the
// CLAUDE_CODE_AUTO_COMPACT_WINDOW variable first, then the first settings file, from the project's
// local one to the user's, that sets autoCompactWindow, for the thread's model under modelSettings
// or at the top level, which is where /autocompact saves it. Where none does it is "auto", 400,000
// on a model whose own window is a million tokens, as the newest of every family is (Fable 5.2,
// Opus 5.5, Sonnet 5.5 and Haiku 5.5, by the API's table of models, 2026-12-04); an older model
// with a smaller window, as Haiku 4.5 with its 200,000, is summarised under its own, which no file
// here tells and the script does not work out. What the harness decides server-side, an
// experiment or an organisation's settings, is not seen either.
//
// The harness also summarises a thread that sits idle: once one of 200,000 tokens or more has sat
// for nine tenths of its prompt cache's hour, 54 minutes, it writes a summary while the cache
// still reads cheaply, and the next turn opens from it where the cache has gone by then (the
// installed binary, 2.1.336, read 2026-12-04; of 45 summaries one machine's transcripts record
// the harness making unasked, 42 were of this kind and 3 came at the line). The size is
// CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS where that is set, never under 100,000, and
// "idleCompaction": false in a settings file turns it off. Under the same setting the harness
// compacts a thread before its first message where it is reopened after its cache has gone, with
// the notice "Resumed from a summary to save usage" (the same binary): a third way a summary comes
// unasked, and one that finds the thread in a new process, where no skill's hook runs.
const AUTO_WINDOW = 400_000, LINE_UNDER_WINDOW = 33_000, WINDOW_MAX = 1_000_000;
const IDLE_FROM = 200_000, IDLE_FLOOR = 100_000, IDLE_MINUTES = 54;
// ROOM is what one step may add to a context before the next measure: the largest measured was
// 68,231 tokens (2026-12-04). A thread is warned that far short of the harness's line.
const ROOM = 67_000;
// A size as /compact-prep's argument writes one, which is how --minimum takes it: tokens written
// out, a whole number of 1,000 or more; thousands, a number with k; or millions, a number with a
// decimal point or with m. Anything else is no size, a bare 400 among it, and neither is a
// million tokens or more, which no window holds.
const sizeOf = (v) => {
  const m = /^\s*(\d[\d,_]*(?:\.\d+)?|\.\d+)\s*([km]?)\s*$/i.exec(String(v ?? ''));
  if (!m) return undefined;
  const digits = m[1].replace(/[,_]/g, ''), unit = m[2].toLowerCase(), n = Number(digits);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const tokens = Math.round(unit === 'k' ? n * 1e3 : unit === 'm' || digits.includes('.') ? n * 1e6 : n);
  return tokens >= 1000 && tokens < WINDOW_MAX ? tokens : undefined;
};
const harness = (cwd, model) => {
  const isSet = (v) => v !== undefined && !/^(|0|false|no|off)$/i.test(String(v).trim());
  const settings = [
    [join(cwd, '.claude', 'settings.local.json'), "the project's local settings"],
    [join(cwd, '.claude', 'settings.json'), "the project's settings"],
    [join(configDir, 'settings.json'), 'the user settings'],
  ].map(([path, name]) => [readJson(path), name]).filter(([s]) => s && typeof s === 'object');
  if (isSet(process.env.DISABLE_COMPACT) || isSet(process.env.DISABLE_AUTO_COMPACT)) return { off: 'by an environment variable' };
  const enabled = [...settings, [readJson(join(homedir(), '.claude.json')), "Claude Code's own configuration"]].find(([s]) => typeof s?.autoCompactEnabled === 'boolean');
  if (enabled && !enabled[0].autoCompactEnabled) return { off: `in ${enabled[1]}` };
  const idleOff = [...settings, [readJson(join(homedir(), '.claude.json')), '']].find(([s]) => typeof s?.idleCompaction === 'boolean')?.[0].idleCompaction === false;
  const idleGiven = Number(process.env.CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS); // tokens, as the harness reads it
  const idle = idleOff ? 0 : Math.max(IDLE_FLOOR, idleGiven > 0 ? idleGiven : IDLE_FROM);
  const line = (window, source) => ({ window: Math.min(window, WINDOW_MAX), line: Math.min(window, WINDOW_MAX) - LINE_UNDER_WINDOW, source, idle });
  const fromEnv = tokensOf(process.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW);
  if (fromEnv >= 100_000) return line(fromEnv, 'set by CLAUDE_CODE_AUTO_COMPACT_WINDOW');
  const name = String(model ?? '').replace(/\[1m\]$/i, '');
  for (const [s, where] of settings) {
    // The model's own entry: its name, or its name with a date after it, and never the entry of
    // a shorter name that begins it, as claude-fable-5 begins claude-fable-5-2.
    const own = name && s.modelSettings && typeof s.modelSettings === 'object'
      ? Object.entries(s.modelSettings).find(([key]) => name === key || (name.startsWith(`${key}-`) && /^\d{8}$/.test(name.slice(key.length + 1))))?.[1]?.autoCompactWindow
      : undefined;
    const value = own ?? s.autoCompactWindow;
    if (value === undefined) continue;
    const window = value === 'auto' ? undefined : tokensOf(value);
    if (window >= 100_000) return line(window, `set in ${where}`);
    break; // "auto", or a value the harness would refuse
  }
  return line(AUTO_WINDOW, 'the default');
};
// What /compact-prep takes as a thread's minimum where no size is given: 400,000 tokens on any
// model. It is chosen for the work and not for the price: what a context holds past the work in
// hand is read again at every request and crowds that work, so a thread goes on from its state on
// file and a small context sooner than it fills a large one; and a thread that resumes at some
// 100,000 has 300,000 of work ahead of it before its minimum, where the 300,000 the harness's
// default window allowed left 200,000 and cost a long thread reset after reset (compact-prep's
// README, Choosing the size, which also says what the size costs; until 2026-12-04 the default
// went by the model's price, 500,000 on Fable and 400,000 on Opus). The harness's line holds a
// minimum down: a thread is taken as past its minimum from ROOM short of that line, or from three
// fifths of the line on a window too small for that, whatever minimum it was given, since the
// harness would otherwise summarise it first.
const MINIMUM = 400_000;
const held = (h, minimum) => (h.off ? minimum : Math.min(minimum, Math.max(h.line - ROOM, Math.round(h.line * 0.6))));
// A minimum counts on a thread that begins its cycle's work lean, at about 100,000 tokens, and so
// has the rest of the minimum to work in. A thread that had to read more than that back in after
// its last summary has its minimum raised by the excess, to the next 5,000: a large resume then
// does not bring the next pause early, and a thread is not paused again and again with little done
// between, which is what a fixed size did (on the harness's default window a thread that resumed
// at 150,000 met the line again within the hour). The raise stops at CEILING, ROOM short of the
// furthest line the harness has, so a thread whose resume keeps growing ends on a full window only
// where nothing else is left. The first lever stays a smaller resume, a note that names less to
// read, and the hook says so wherever it raises a minimum.
const LEAN = 100_000, CEILING = WINDOW_MAX - LINE_UNDER_WINDOW - ROOM;
const raised = (minimum, began) => Math.min(Math.max(minimum, CEILING), minimum + Math.ceil(Math.max(0, began - LEAN) / 5_000) * 5_000);
const IN_PLACE = /\bopen\([^)\n]*["'][wa]["']\s*\)|\.write_text\(|\bwriteFile(?:Sync)?\(|\bsed\s+-i\b|\bperl\s+-pi\b|\bgit\s+apply\b/;
// The thread's note brought current by a shell command, a script that patches it where it stands,
// a redirect into it or a file copied or moved onto it, is the note's write as much as one by
// Write or Edit, and is answered as one: a long note is patched so. The command names the note by
// its path, or by its file name alone from inside its folder; a longer name that ends with it, as
// a backup's may, names another file.
const writesNote = (command, id) => {
  const c = String(command ?? '');
  const note = `(?<![\\w.-])${id}\\.md`;
  if (!id || !c.includes('compact-prep') || !new RegExp(note).test(c)) return false;
  return IN_PLACE.test(c) || new RegExp(`>>?\\s*["']?[^\\s"'&|;<>]*${note}|\\b(?:cp|mv)\\s[^\\n;&|]*${note}["']?\\s*(?:$|[;&|\\n])`).test(c);
};
// OVER is how far past its minimum a thread may work on, to the end of the piece of work in hand
// or because little of its work is left. Past that the pause is due at the nearest whole point,
// whatever is left but the closing report: with the harness's line a million tokens off, nothing
// else would keep a thread that goes on judging its end near from filling the window. It is
// about the most a piece of work has taken from its start to a whole point, and from a minimum
// of 400,000 it leaves some 300,000 before the harness's line on a window of a million. The
// pause is due so from ROOM short of that line too, where that comes first, as on a smaller
// window: a piece of work may add more than ROOM, which is sized for a step, and the harness's
// summary would fall inside it. Under its minimum a thread asks for no compaction, whatever its
// turn ends on: the next piece of work carries it past the minimum and on to that piece's own
// end, where the pause falls.
const OVER = 250_000;
// The size a thread's context held when its present cycle's work began, as the thread itself
// says it: by a measure it marks with --resumed, which the hook's line after a summary asks for
// once the reading is done and before the first step of work. Only a marked measure counts: a
// thread measures at other times too, before it ends a turn, and the first plain measure after a
// summary, tried as the mark, raised a minimum by 115,000 on a measure taken an hour into the
// work. What tool a call used says too little to tell reading in from work, a thread reading as
// much by cat and grep as by Read (two milestone threads, 2026-12-04, one reading some 60,000
// tokens in after a summary and the other 130,000 at its start), and a guess from the calls ran
// some 75,000 and 90,000 high on the two threads it could be checked on; so the thread says it.
// A thread never summarised, or one that has marked no measure since, says nothing, and its
// minimum stands as it is; a marked measure taken late counts for READ_IN past the cycle's first
// request at the most. The records are the transcript's from the last summary on, in order.
const READ_IN = 150_000;
// A measure is the thread's own where the command opens with it, as the skill gives it, or with
// a cd to a folder ahead of it, and --size, wherever among its options, is given no thread, or
// the thread's id, the start of it or its transcript: a thread that measures others, as an
// executioner does, or whose command only holds the words, says nothing by it.
const WORD = '(?:"[^"]*"|\'[^\']*\'|[^\\s;&|<>]+)';
const MEASURE = new RegExp(`^\\s*(?:cd\\s+${WORD}\\s*(?:&&|;)\\s*)?node\\s+(?:"[^"]*tail\\.mjs"|'[^']*tail\\.mjs'|[^\\s;&|<>]*tail\\.mjs)((?:\\s+${WORD})*)`);
const measuresOwn = (command, id) => {
  const m = MEASURE.exec(String(command ?? ''));
  if (!m) return false;
  const words = m[1].match(new RegExp(WORD, 'g')) ?? [];
  const at = words.indexOf('--size');
  if (at < 0) return false;
  const given = (words[at + 1] ?? '').replace(/^["']|["']$/g, '');
  if (!given || given.startsWith('--')) return true;
  const name = given.split('/').pop().replace(/\.jsonl$/, '');
  return Boolean(name) && Boolean(id) && id.startsWith(name);
};
const beganAt = (recs, id) => {
  let first = 0;
  for (const r of recs) {
    if (r.type !== 'assistant' || r.isSidechain) continue;
    const size = contextOf(r);
    if (!size) continue;
    if (!first) first = size;
    if (Array.isArray(r.message?.content) && r.message.content.some((b) => b?.name === 'Bash' && /\s--resumed\b/.test(String(b.input?.command ?? '')) && measuresOwn(b.input?.command, id))) return Math.min(size, first + READ_IN);
  }
  return 0;
};
// A transcript's present cycle: where its last summary lies in the text, -1 where it has none,
// which names the cycle for as long as it lasts, a transcript being added to and never rewritten;
// and the assistant records from that summary on, read one at a time so that the reader may stop
// early, none where it has no summary.
const SUMMARY = '"isCompactSummary":true';
const lastCycle = (path) => {
  const text = readFileSync(path, 'utf8');
  const at = text.lastIndexOf(SUMMARY);
  return {
    at,
    * records() {
      for (let i = at; i >= 0 && i < text.length;) {
        let j = text.indexOf('\n', i);
        if (j < 0) j = text.length;
        const line = text.slice(i, j);
        i = j + 1;
        if (!line.includes('"type":"assistant"')) continue;
        try { yield JSON.parse(line); } catch { /* the summary's own line, entered part-way, or a partial last line */ }
      }
    },
  };
};
const raisedBy = (base, wanted) => ` (${count(base)}, and the ${count(wanted - base)} by which its context was past ${count(LEAN)} when this cycle's work began)`;
// The window wanted is the largest the harness takes, a million tokens, whatever the minimum. The
// harness's own summary deteriorates a thread's state, and the whole rule is there so that a
// thread never meets it: the minimum, and the pause it brings with the state on file, is what
// keeps a context to a moderate size, and the harness's line is kept as far off as it will go, so
// that a thread that works on past its minimum, to finish the piece of work in hand or its last
// steps, ends or pauses well short of it. The harness's default window, 400,000, puts that line at
// 367,000, under a minimum of 400,000. Where the window is under a million, windowAsk is the
// sentence that has the user paste the /autocompact that sets it: the setting is each model's own
// and each machine's, so it is checked wherever a thread is measured and never taken for granted.
// The command has a size after its name, so it is no part of the sentence: a reply gives it under
// the sentence, alone in a fenced block, where it is copied with its button (WITH_BLOCK says so
// wherever the sentence is printed).
// A thread under no rule, as an executioner or a guide measuring its own window, is given the
// sentence without a minimum, which it has none of.
const WITH_BLOCK = 'with `/autocompact 1m` alone in a fenced block under it';
const windowAsk = (h, minimum, where = 'in this window') => {
  if (h.off || h.window >= WINDOW_MAX) return '';
  return `Paste the command below ${where}: the harness summarises a thread on this model unasked at about ${count(h.line)}, `
    + (!minimum ? 'wherever in a turn that falls, and its summary is lossy'
      : `${h.line - ROOM < minimum ? `which leaves a minimum of ${count(minimum)} no room` : `${count(h.line - minimum)} above a minimum of ${count(minimum)}`}, and its summary is what the rule keeps a thread from`)
    + `; once it has run, that comes only at about ${count(WINDOW_MAX - LINE_UNDER_WINDOW)}.`;
};
const defaultText = (h, began = 0, ruled = true) => {
  const wanted = raised(MINIMUM, began), minimum = held(h, wanted), ask = windowAsk(h, ruled ? wanted : 0);
  return `/compact-prep's default minimum for this thread: ${count(minimum)}`
    + (minimum < wanted ? `, held ${count(h.line - minimum)} under that line` : wanted > MINIMUM ? raisedBy(MINIMUM, wanted) : '')
    + (ask ? `; to say with it, word for word, ${WITH_BLOCK}: "${ask}"` : '');
};
const harnessText = (h, now) => (h.off
  ? `the harness summarises no thread unasked (auto-compact is off ${h.off}), so a thread stops at its model's window`
  : `the harness summarises a thread unasked at about ${count(h.line)} (auto-compact window ${count(h.window)}, ${h.source}), ${h.line > now ? `${count(h.line - now)} above this` : 'which this is past'}`
    + (h.idle ? `, and one of ${count(h.idle)} or more once it has sat idle for about ${IDLE_MINUTES} minutes` : ', and none for sitting idle (idleCompaction is off)'));

// The windows of the account's usage that stand in warning, as "Fable's week at 84%", read by
// the usage script beside this one on the thread's own family, since a model's own week is
// reported only by a call on that model. The call is given six seconds, well inside a hook's
// ten; where it fails or says nothing readable, nothing was read and nothing is in warning.
function usageWarning(model) {
  try {
    const family = /fable|opus|sonnet|haiku/.exec(String(model ?? '').toLowerCase())?.[0];
    const script = process.env.TAIL_USAGE_SCRIPT || join(dirname(fileURLToPath(import.meta.url)), 'usage.mjs');
    const run = spawnSync(process.execPath, [script, ...(family ? ['--model', family] : []), '--json'], { encoding: 'utf8', timeout: 6000 });
    const { windows } = JSON.parse(run.stdout);
    const names = { five_hour: 'the 5-hour window', seven_day: 'the week', seven_day_overage_included: family ? `${family[0].toUpperCase()}${family.slice(1)}'s week` : "the model's week" };
    const warned = Object.entries(windows ?? {})
      .filter(([, w]) => w && w.status && w.status !== 'allowed')
      .map(([name, w]) => `${names[name] ?? name}${typeof w.utilization === 'number' ? ` at ${Math.round(w.utilization * 100)}%` : ''}`)
      .join(', ');
    return { read: true, warned };
  } catch { return { read: false, warned: '' }; }
}

// The sizes of a thread's last two requests and its model, read from the end of its transcript,
// which is long; and its last summary, where no more than LATE requests have followed it: a key
// to know it by, how many requests have followed, and what the harness's boundary record says
// of it, the size it summarised and who asked for it. Where none has followed, the request the
// hook's call belongs to is not on file yet, and the two sizes are those from before the summary.
const LATE = 5;
const lastRequests = (path) => {
  const total = statSync(path).size;
  for (let span = 1 << 18; ; span *= 4) {
    const start = Math.max(0, total - span);
    const buffer = Buffer.alloc(total - start);
    const fd = openSync(path, 'r');
    try { readSync(fd, buffer, 0, buffer.length, start); } finally { closeSync(fd); }
    const lines = buffer.toString('utf8').split('\n');
    if (start > 0) lines.shift(); // a partial first line
    const sizes = []; let seen = '', model = '', summary = null, far = false;
    for (let i = lines.length - 1; i >= 0 && !far; i--) {
      const line = lines[i], marked = line.includes(SUMMARY);
      // A transcript's longest lines are no record of a request: only what can matter is parsed.
      if (!marked && !line.includes('"type":"assistant"') && !line.includes('"compact_boundary"')) continue;
      let r; try { r = JSON.parse(line); } catch { continue; }
      if (marked && r.isCompactSummary === true) {
        if (!summary && sizes.length <= LATE) summary = { key: String(r.uuid ?? r.timestamp ?? line.length), since: sizes.length, held: 0, trigger: '' };
        continue;
      }
      if (r.type === 'system' && r.subtype === 'compact_boundary') {
        if (summary && !summary.trigger) { summary.held = Number(r.compactMetadata?.preTokens) || 0; summary.trigger = String(r.compactMetadata?.trigger ?? '?'); }
        continue;
      }
      if (r.type !== 'assistant' || r.isSidechain) continue;
      const size = contextOf(r), request = r.message?.id ?? r.uuid;
      if (!size || request === seen) continue;
      seen = request; sizes.push(size);
      if (!model) model = r.message?.model ?? '';
      // Far enough back: two requests, and the one before the summary, or more than LATE.
      far = sizes.length >= 2 && sizes.length > (summary ? summary.since : LATE);
    }
    if (far || start === 0) return { now: sizes[0] ?? 0, before: sizes[1] ?? 0, model, summary };
  }
};

// What the hook says once, it claims first: an empty file made exclusively in the system's
// temporary folder, so that two calls of one reply do not both speak, and a run that sees a
// request late does not say again what an earlier run said. True where the claim is this run's,
// false where it was made before, and undefined where none can be made.
const once = (name) => {
  try { closeSync(openSync(join(tmpdir(), `compact-prep-${name.replace(/[^\w.-]/g, '_')}`), 'wx')); return true; }
  catch (e) { return e?.code === 'EEXIST' ? false : undefined; }
};
// A summary is told to its thread once, by the first run of the hook to see it, however late
// that run is: the harness at times runs the hook before the request its call belongs to is on
// file, so that the run sees the transcript one request behind (2026-12-04: three of a milestone
// thread's five lines gave the size of the request before, and the first two calls after a
// summary went without the line). Where no claim can be made, the summary is told to the request
// that follows it.
const claim = (summary, who) => once(`${who}-${summary.key}`) ?? summary.since === 1;
// A size passed is told once too, for the same reason: told by comparing the last two requests,
// a pass was missed wherever the run at the passing request saw one request behind and the next
// run did not, and was said by every call of a reply that made several. The claim is for the
// thread, its cycle, the size it is held to and each 25,000 tokens past it; where none can be
// made, the last two requests are compared as before.
const crossed = (name, now, before, from, step) => {
  const band = (n) => Math.floor((n - from) / step);
  return once(`${name}-${from}-${band(now)}`) ?? (before < from || band(now) > band(before));
};

// A block a reply gives to be pasted as a command must be that command's one line. The VS Code
// extension marks a paste of more than PASTE_CHARS characters, or of more than PASTE_BREAKS line
// breaks, as pasted text; Claude Code wraps it in <pasted_content> tags, and a command at its
// head is then not run (the extension's webview/index.js, the same in 2.1.335 to 2.1.337, read
// 2026-12-05; a /compact given to paste with a line after it ran with 504 and with 579
// characters and not with about 1,000, and of 67 wrapped pastes on one machine none was within
// both bounds). So a fenced block whose first line is a slash command is at fault where it holds
// a second line, or runs past the bound. A path is no command: its first word holds a second
// slash, or names a folder at the root of a file system that no command is likely to be named
// as. Returns what is wrong with the first such block of a reply, or nothing.
const PASTE_CHARS = 800, PASTE_BREAKS = 2;
const COMMAND_LINE = /^\/[A-Za-z0-9_][A-Za-z0-9:_-]*(?=\s|$)/;
const ROOT_FOLDERS = new Set(['Applications', 'Library', 'System', 'Users', 'Volumes', 'bin', 'etc', 'mnt', 'opt', 'private', 'proc', 'sbin', 'srv', 'tmp', 'usr', 'var']);
const commandBlockFault = (reply) => {
  for (const m of String(reply ?? '').matchAll(/^[ \t]*(`{3,}|~{3,})[^\n]*\n([\s\S]*?)\n[ \t]*\1[ \t]*$/gm)) {
    const lines = m[2].split('\n').map((l) => l.trim()).filter(Boolean);
    const name = COMMAND_LINE.exec(lines[0] ?? '')?.[0];
    if (!name || ROOT_FOLDERS.has(name.slice(1))) continue;
    if (lines.length > 1) return `the block that opens with ${name} holds ${lines.length} lines`;
    if (lines[0].length > PASTE_CHARS) return `the block that opens with ${name} is ${count(lines[0].length)} characters long`;
  }
};

// An executioner's message closes on two lines: Pending, the user's next step in one short
// sentence, and under it Next turn. The end of the last message is where the user looks first
// on coming back to the window, so the step is read there alone (2026-12-08: a resume's message
// whose whole step was a "Done" once a release was made closed on a context's size, the windows
// and an effort, and the step was a section away). The line is short or it is not read at a
// glance, and a thread that copies the plan's own Pending line, which records what a later turn
// checks, writes several hundred characters. So a reply that ends on its Next turn line is at
// fault where the line above is no Pending line, or one of more than PENDING_CHARS characters.
// It is at fault too where that line names a thread at work, one whose report is waited for or
// one paused for a compaction, without the model and effort the thread runs on: the line is
// where the user reads what a window is to be set to after a restart of Claude Code, which
// brings it back at the settings' effort, and the setting was once given only while the
// thread's block waited to be pasted (2026-12-23). A title is left out of the search, its
// words being the harness's. A reply that ends otherwise is not judged: the message that
// closes a plan carries no Next turn line. Returns what is wrong, or nothing.
const PENDING_CHARS = 240;
const AT_EFFORT = /\bat (?:low|medium|high|xhigh|max)\b/;
const pendingLineFault = (reply) => {
  const lines = String(reply ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  const opens = (line, label) => new RegExp(`^[*_\`]*${label}:`).test(line ?? '');
  if (!opens(lines.at(-1), 'Next turn')) return;
  const line = lines.at(-2) ?? '';
  if (!opens(line, 'Pending')) return 'the line above Next turn is no Pending line';
  if (line.length > PENDING_CHARS) return `the Pending line is ${count(line.length)} characters long`;
  const step = line.replace(/^[*_`]*Pending:[*_`]*\s*/, '');
  const atWork = /^nothing from you until "/.test(step) || (/^in "/.test(step) && step.includes('/compact'));
  if (atWork && !AT_EFFORT.test(step.replace(/"[^"]*"/g, '""'))) return 'the Pending line names a thread at work without the model and effort it runs on';
};

if (args.includes('--watch')) {
  // A hook must never stand in a thread's way: whatever fails here, the call it follows goes on.
  try {
    const event = JSON.parse(readFileSync(0, 'utf8'));
    // An event from inside a subagent carries its agent_id. Its tool calls and its own summaries
    // are no business of the rule: a line would reach the subagent and not the thread, and a
    // subagent's summary told to read the thread's note would take itself for the thread.
    if (event.agent_id) process.exit(0);
    const id = String(event.session_id ?? '');
    const role = option('--watch'); // executioner or executioner-guide; nothing for /compact-prep
    // The project's settings are the project's, wherever a cd has taken the thread's shell since.
    const cwd = process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd();
    const STEP = 25_000;
    const tell = (text) => console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: text } }));
    // One line for each event that shows a summary, naming the event. Around a summary the
    // harness runs a skill's hook for a tool call alone: for neither PreCompact nor SessionStart
    // at a typed /compact or at its summary of an idle thread (Claude Code 2.1.335), or at one
    // made at its line (2.1.336), so the other two lines come only from a hook in the settings. A
    // tool call's line says who asked for the summary, the size it summarised, the size since,
    // and how many requests had followed it when the hook first saw it.
    const afterSummary = (s, now) => `PostToolUse after-summary ${s.trigger || '?'} ${s.held || '?'}>${s.since ? now : '?'} +${s.since}`;
    const log = (what) => {
      try {
        const dir = join(homedir(), '.claude', 'plans', 'compact-prep');
        mkdirSync(dir, { recursive: true });
        appendFileSync(join(dir, 'summaries.log'), `${new Date().toISOString()} ${what} ${role ?? 'compact-prep'} ${id}\n`);
      } catch { /* the log is a convenience */ }
    };
    if (event.hook_event_name === 'PreCompact') log(`PreCompact ${event.trigger ?? ''}`);
    if (event.hook_event_name === 'SessionStart') log(`SessionStart ${event.source ?? ''}`);
    // As a turn ends, the reply's own blocks are checked (commandBlockFault), and an
    // executioner's closing lines (pendingLineFault): a reply at fault is sent back to the
    // thread, which gives the block again in a form that runs, or ends on the two lines as they
    // should stand. A turn the hook has already sent back is let end, so that no fault can hold a
    // thread; a harness that gives no text of the reply is checked for nothing. The first such
    // event of a thread leaves a line in the log: the harness runs a skill's hook for it (Claude
    // Code 2.1.336), and a thread that started the skill before the hook was declared leaves none.
    if (event.hook_event_name === 'Stop') {
      if (once(`stop-${id}`)) log('Stop first');
      const reply = event.stop_hook_active ? undefined : event.last_assistant_message;
      const fault = commandBlockFault(reply);
      const pending = role === 'executioner' ? pendingLineFault(reply) : undefined;
      const say = [];
      if (fault) {
        log(`Stop fault: ${fault}`);
        say.push(`in the reply just given, ${fault}. A paste of more than ${count(PASTE_CHARS)} characters, or of more than ${PASTE_BREAKS} line breaks, reaches a thread as pasted text, and a command at its head is not run; so a block that is a command holds that command's one line and nothing else. Say in one line that the block above is not to be pasted as it stands, then give it again: the command alone in a block, or inline, as code, in the sentence that says where to type it, where nothing follows its name, and what followed it in a block of its own, to be sent as the message after it, a prompt opening with words for its thread and never with a command. Where that block is no command for the user to paste, say so in one line and leave it as it is.`);
      }
      if (pending) {
        log(`Stop fault: ${pending}`);
        // The rule's text, for a thread that started the skill before the rule was written.
        const skills = args[args.indexOf('--watch') + 2];
        const rule = skills ? `${skills}/${role}/SKILL.md` : `the SKILL.md of /${role}`;
        say.push(`${fault ? 'And in that reply' : 'in the reply just given'}, ${pending}. Every message of this thread closes on the Clear line, the Windows line, then \`Pending: <what the user does next, and where>.\` and \`Next turn\`: the user's next step as one short sentence, read and acted on alone at the end of the message, ${PENDING_CHARS} characters at the most, with no reason and no account of the turn, and never the plan's own Pending line copied. It holds whatever in the step is not as its kind has gone before: a branch that changes, a command pasted first, named by its block, a thread already at work on it. A thread at work that it names, one whose report is waited for or one paused for a compaction, it names with the model and effort that thread runs on, after its title, as \`on Fable at xhigh\`: the model the thread took and the effort its Model line gives that model, since a window reopened after a restart of Claude Code comes back at the settings' effort and is set by this line. The rule is in ${rule}, under "Rules that hold throughout": read it there where this thread's context does not hold it. Then end the turn on those two lines, the Pending line and the Next turn line as it stood, with nothing after them.`);
      }
      if (say.length) console.log(JSON.stringify({ decision: 'block', reason: `${role ?? 'compact-prep'}: ${say.join(' ')}` }));
      process.exit(0);
    }
    if (role === 'executioner' || role === 'executioner-guide') {
      // These threads keep their state in the plan, and no note: the hook names what a summary
      // must send the thread back to, and warns only short of the harness's line.
      const skills = args[args.indexOf('--watch') + 2];
      const skillFile = skills ? `${skills}/${role}/SKILL.md` : `the SKILL.md of /${role}`;
      // The script's path as each skill's own frontmatter allows it, so the command asks nothing.
      const script = skills ? (role === 'executioner' ? `${skills}/executioner/scripts/tail.mjs` : `${skills}/executioner-guide/../executioner/scripts/tail.mjs`) : process.argv[1];
      const quoted = (p) => (/\s/.test(p) ? `"${p}"` : p); // a path with a space in it
      const lastMessage = event.transcript_path ? `node ${quoted(script)} ${quoted(event.transcript_path)} --last 3` : `the tail script, on this thread's own transcript, with --last 3`;
      // The plan is what the thread's command was given: the last one typed in it.
      const planOf = (path) => {
        let plan = '';
        for (const line of readFileSync(path, 'utf8').split('\n')) {
          if (!line.includes(`<command-name>/${role}</command-name>`)) continue;
          let r; try { r = JSON.parse(line); } catch { continue; }
          const given = /<command-args>([^<]*)<\/command-args>/.exec(textOf(r.message?.content))?.[1] ?? '';
          const path = /^\s*(\S.*?\.md)(?=\s|$)/.exec(given)?.[1];
          if (path) plan = path;
        }
        return plan;
      };
      const who = role === 'executioner' ? 'executioner' : 'guide';
      // What each reads of the plan again: the executioner its contract, the guide the table.
      const ofPlan = (plan) => (role === 'executioner' ? `§0 of the plan${plan ? `, ${plan}` : ''}, whole, and the milestone in progress` : `the progress table of the plan's §0${plan ? `, ${plan}` : ''}, and the milestone in progress`);
      // What the thread is told after a summary: as it starts again where the harness runs the
      // hook then, and by the first run of the hook to see the summary in any case. Where the
      // harness made the summary the thread says so, since the user sees only the harness's notice.
      const after = (plan, s) => `${role}: this thread's context has just been summarised, and a summary is lossy. Before anything else read again ${skillFile}, whole, since the harness brings back no more than its first 60,000 characters, and as it stood when the skill was started; then ${ofPlan(plan)}; then this thread's own last message before the summary, with: ${lastMessage}. The files stand wherever the summary differs, and what that last message left out is still out.`
        + (s?.trigger === 'auto' ? ` The harness made this summary, not the user${s.held ? `, from ${count(s.held)} tokens` : ''}: open the next message with one line that says so, with that size, and that the thread has read its files again.` : '');
      if (event.hook_event_name === 'PreCompact') {
        let plan = ''; try { plan = planOf(event.transcript_path); } catch { /* named by the summary instead */ }
        console.log(`This thread is the ${who} of a running execution plan, and the plan file is its state. Open the summary by telling the thread to read again, before anything else: ${skillFile}, whole; then ${ofPlan(plan)}; then its own last message before this summary, with \`${lastMessage}\`; and to take a file over the summary wherever the two differ. Keep word for word the plan's path and the closing lines of the thread's last message, and say what is still out: a step handed over and not reported done, a question asked and not answered, a message held or not yet acted on, a prompt written and not yet pasted.`);
      } else if (event.hook_event_name === 'SessionStart') {
        if (event.source === 'compact') {
          let plan = ''; try { plan = planOf(event.transcript_path); } catch { /* the summary names it */ }
          console.log(after(plan));
        }
      } else if (event.hook_event_name === 'PostToolUse' && event.transcript_path) {
        const { now, before, model, summary } = lastRequests(event.transcript_path);
        const summarised = Boolean(summary) && claim(summary, role);
        const h = harness(cwd, model);
        const near = h.off ? Infinity : h.line - ROOM;
        const say = [];
        if (summarised) {
          let plan = ''; try { plan = planOf(event.transcript_path); } catch { /* the summary names it */ }
          log(afterSummary(summary, now));
          say.push(after(plan, summary));
        }
        // With no request on file since the summary, the sizes are those from before it.
        if (summary?.since !== 0 && now >= near && (crossed(`near-${role}-${id}-${lastCycle(event.transcript_path).at}`, now, before, near, STEP) || summarised)) {
          say.push(`${role}: this thread's context holds ${count(now)} tokens, within ${count(ROOM)} of the ${count(h.line)} at which the harness summarises it unasked. `
            + (role === 'executioner' ? 'Write into the plan file now what this turn has settled and the file does not hold, in the milestone\'s row, and go on: after a summary the thread reads its files again.' : 'Finish the reply in hand, or put what this turn has found and not yet said into a file in the scratchpad and name it in the reply: after a summary the thread reads its files again.'));
        }
        // A measure of the thread's own is answered whatever its size: these threads measure for
        // their Clear line, and the answer is how they know that the hook still runs, which it
        // does not once the thread's process has been restarted.
        if (!say.length && event.tool_name === 'Bash' && measuresOwn(event.tool_input?.command, id)) say.push(`${role}: the hook is watching this thread.`);
        if (say.length) tell(say.join(' '));
      }
      process.exit(0);
    }
    const notePath = join(homedir(), '.claude', 'plans', 'compact-prep', `${id}.md`);
    const note = id ? readFileSync(notePath, 'utf8') : '';
    // The number may be missing where no size was given: a thread has written the line as
    // `minimum tokens, the default.` and was then watched by nothing (2026-12-04). Such a line
    // is the default's, which is worked out here whatever number the line holds.
    const rule = /^Rule: \/compact-prep, minimum (?:([\d,]+) )?tokens(, the default)?/m.exec(note);
    if (!rule) process.exit(0); // no rule stands for this thread
    const byDefault = Boolean(rule[2]) || !rule[1]; // no size was given: the number is the default as it stood when written
    const noted = rule[1] ? Number(rule[1].replace(/,/g, '')) : MINIMUM;
    const skillText = /Its text is (\S+\.md)/.exec(note)?.[1];
    if (event.hook_event_name === 'PreCompact') {
      // What a PreCompact hook prints becomes instructions for the summary, the harness's own or
      // one the user called, beside any words the user gave it. Where the note is bare or old,
      // the summary is all that holds the work since, and is told what to keep.
      // The rule's line is no state, and neither is the paragraph a thread's prompt had it keep
      // under it, the effort its work is set at, which an executioner's handoff gives in these words.
      const state = note.split('\n').filter((l) => !l.startsWith('Rule: /compact-prep') && !l.startsWith("This thread's work is set at ")).join('\n').trim();
      const minutes = Math.round((Date.now() - statSync(notePath).mtimeMs) / 60_000);
      const unfiled = state.length < 200 ? 'That note holds no state yet, so what the thread has written to no file'
        : minutes >= 15 ? `That note was last written ${minutes} minutes ago, so what the thread has done since and written to no file` : '';
      console.log(`This thread keeps its state on file under the rule of the /compact-prep skill. Open the summary by telling the thread to read ${notePath} before anything else, then the files that note names, in its order, and to take a file over the summary wherever the two differ.`
        + (unfiled ? ` ${unfiled} stands in this summary alone: state exactly and in full the step in hand, with what is done of it and what is left; every path, command, id, commit and number it rests on; what is in flight and where its result lands; and the user's instructions in their own words.` : ''));
    } else if (event.hook_event_name === 'SessionStart') {
      // What a SessionStart hook prints is added to the thread's context.
      if (event.source === 'compact') console.log(`compact-prep: this thread is under the rule of /compact-prep, minimum ${count(noted)} tokens${byDefault ? ', the default' : ''}. Read ${notePath} before anything else, then the files it names, in its order${skillText ? `; where the rule's text is no longer in context, read ${skillText} too` : ''}. Then, the reading done and before the first step of work, measure once with --resumed added to the measure's command: this cycle's span of work is counted from that size.`);
    } else if (event.hook_event_name === 'PostToolUse' && event.transcript_path) {
      const { now, before, model, summary } = lastRequests(event.transcript_path);
      const summarised = Boolean(summary) && claim(summary, 'rule');
      const h = harness(cwd, model);
      const base = byDefault ? MINIMUM : noted;
      // The thread asks whether the hook runs by measuring, and its write of the note is answered too.
      const isMeasure = (event.tool_name === 'Bash' && (measuresOwn(event.tool_input?.command, id) || writesNote(event.tool_input?.command, id)))
        || (/^(Write|Edit)$/.test(event.tool_name ?? '') && event.tool_input?.file_path === notePath);
      const say = [];
      if (summarised) {
        // The first run of the hook to see a summary: the line a SessionStart hook would have
        // said, from the one event the harness is known to run a skill's hook for across one.
        log(afterSummary(summary, now));
        const noteRead = event.tool_name === 'Read' && event.tool_input?.file_path === notePath;
        const was = summary.held || (summary.since === 1 ? before : 0);
        say.push(`compact-prep: this thread's context has just been summarised${was ? `, from ${count(was)} tokens` : ''}${summary.since ? `, and holds ${count(now)} now` : ''}; a summary is lossy. `
          + (noteRead ? 'Its note is read: read now the files it names, in its order, and no more of each than the work left needs' : `Read ${notePath} before anything else, then the files it names, in its order`)
          + `; a file stands wherever the summary differs. With the reading done, and before the first step of work, measure once with --resumed added to the measure's command: this cycle's span of work is counted from that size, and the minimum is raised by what it holds past ${count(LEAN)}. The thread is still under the rule of /compact-prep${skillText ? `, whose text the harness brings back as it stood when the skill was started, up to its first 60,000 characters, and which is ${skillText}` : ''}.`
          // A summary the harness made unasked is said to the user, who sees only its banner and
          // cannot tell from it that the thread went back to its files (2026-12-05: a thread of
          // 222,484 tokens, summarised after three idle hours with its note current, went on from
          // the note, and the user came to report the summary).
          + (summary.trigger === 'auto' ? ' The harness made this summary, not the user: open the next reply with one line that says so, with the size it summarised, and that the thread has gone on from its note.' : ''));
      }
      // The start of the pause's timer is answered where a window of the account's usage stands
      // in warning. The harness then makes no summary of an idle thread, so the timer's notice
      // would find none, and the turn it starts would write the whole context to the cache again
      // to say only that the pause stands. Each start leaves a line in the log.
      if (event.tool_name === 'Bash' && /^\s*sleep\s+3900\s*$/.test(String(event.tool_input?.command ?? ''))) {
        const usage = usageWarning(model);
        log(`PostToolUse timer ${usage.read ? (usage.warned ? 'warning' : 'clear') : 'unread'}`);
        if (usage.warned) say.push(`compact-prep: the account's usage has a window in warning (${usage.warned}), and the harness makes no summary of an idle thread while one is: this timer's notice would find none and start a turn that writes the whole context again to say only that the pause stands. Stop the timer now; the report then leaves out its line that the thread goes on by itself, and the pause stands until the user's /compact.`);
      }
      // With no request on file since the summary, the sizes are those from before it, and
      // nothing is said of them.
      if (summary?.since === 0) { if (say.length) tell(say.join(' ')); process.exit(0); }
      // The minimum wanted: the rule's, raised where this cycle's work began on a large context.
      // The transcript is read for that only where the answer can turn on it.
      const cycle = now >= held(h, base) || isMeasure || summarised ? lastCycle(event.transcript_path) : null;
      const began = cycle ? beganAt(cycle.records(), id) : 0;
      const wanted = raised(base, began);
      // The size the thread is taken as past its minimum from: the minimum, or sooner where the
      // harness's line leaves it no room, as when the size given is more than the window allows
      // or the thread has moved to a model on a smaller window.
      const from = held(h, wanted);
      const ask = windowAsk(h, wanted);
      // A default is the size the measure prints for the thread as it now runs, so a thread that
      // changes model, or whose window is moved, is held to the new one; a given size is kept.
      const minimum = byDefault ? from : wanted;
      const why = minimum !== wanted || wanted === base ? '' : raisedBy(base, wanted);
      // The pause is due at the nearest whole point from OVER past the minimum, or from ROOM short
      // of the harness's line where that comes first.
      const due = h.off ? minimum + OVER : Math.min(minimum + OVER, h.line - ROOM);
      // Past that size the thread is told once at the pass and once for each STEP gained, and at
      // every measure of its own; the sentence for the user goes with the pass, which a request
      // may make by more than a STEP at once, and with the measures.
      const told = now >= from && crossed(`past-${id}-${cycle?.at ?? -1}`, now, before, from, STEP);
      const atPass = isMeasure || summarised || (told && (before < from || now < from + STEP));
      if (now >= from && (atPass || told)) {
        const near = !h.off && now >= h.line - ROOM;
        say.push(`compact-prep: this thread's context holds ${count(now)} tokens, `
          + (now >= minimum ? `past its minimum of ${count(minimum)}${why}` : `under its minimum of ${count(minimum)} but within ${count(h.line - from)} of the ${count(h.line)} at which the harness summarises it unasked, which counts as past it`)
          + (now < due
            ? `. Bring its state on file current now; then work on to the end of the piece of work in hand and pause there, its result reported and on file, or work on to the end where little of the work is left, as the rule has it. From ${count(due)} the pause is due at the nearest whole point, whatever is left.`
            : (!near ? `, and by ${count(now - minimum)}, which is further than a thread works on`
              : now >= minimum ? `, and within ${count(h.line - now)} of the ${count(h.line)} at which the harness summarises it unasked, too near that line to finish the piece of work in hand`
                : ', and too near that line to finish the piece of work in hand')
              + '. Bring its state on file current and pause now, at the nearest whole point, whatever of the work is left but its closing report.')
          // Said on either branch: this line may be the last thing a thread reads before it
          // closes its work, and the closing turn asks for nothing.
          + " A turn that closes the thread's work ends on its report and asks for no compaction."
          + (ask && atPass ? ` To say to the user in this turn's reply, word for word, ${WITH_BLOCK}: "${ask}"` : ''));
      } else if (now && now < from && isMeasure) {
        say.push(`compact-prep: the hook is watching this thread, at ${count(now)} tokens under a minimum of ${count(minimum)}${why}`
          + (from < minimum ? `, taken as ${count(from)} since the harness summarises it unasked at about ${count(h.line)}` : '')
          + ', and speaks once that is passed; while it runs, no measure between steps is needed.'
          + ' No compaction is asked for under the minimum, whatever this turn ends.'
          + (wanted > base ? ' A smaller resume serves a thread better than a larger context: at the next pause, have the note name no more to read than the work left needs.' : '')
          + (ask ? ` To say to the user in this turn's reply, word for word, ${WITH_BLOCK}: "${ask}"` : ''));
      }
      if (say.length) tell(say.join(' '));
    }
  } catch { /* an event that cannot be read, or a thread with no note: nothing to say */ }
  process.exit(0);
}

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
    let title = '', custom = '', mode = '', ran = '', hit = false, first = true, firstHit = false;
    const users = [];
    for (const r of records(path)) {
      if (r.type === 'ai-title' && r.aiTitle) title = r.aiTitle;
      if (r.type === 'custom-title' && r.customTitle) custom = r.customTitle; // what /rename set
      if (r.type === 'user') users.push(r);
      ran = ranAt(r) || ran; // the setting its last reply ran at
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
    found.push({ path, mtime: statSync(path).mtime, size: body.length, name: tabName(custom, title), mode, ran, firstHit });
  }
  found.sort((a, b) => b.mtime - a.mtime);
  if (found.length === 0) console.log(`no transcript under ${dir} holds "${text}" in a typed message`);
  for (const f of found) console.log(`${f.mtime.toISOString()}  ${String(f.size).padStart(9)}  ${f.mode.padEnd(6)}  ${f.firstHit ? 'first message' : 'later message'}  ${f.ran || 'no reply yet'}  ${f.path}  ${f.name}`);
  process.exit(0);
}

if (args.includes('--window')) {
  const cwd = option('--cwd') ?? process.cwd();
  const minimum = option('--minimum') === undefined ? MINIMUM : sizeOf(option('--minimum'));
  if (!minimum) { console.error(`not a size: --minimum ${option('--minimum')}. A size is tokens (300,000), thousands (300k) or millions (0.3).`); process.exit(2); }
  const names = [];
  for (let i = args.indexOf('--window') + 1; i < args.length && !args[i].startsWith('--'); i++) names.push(args[i]);
  if (!names.length) { console.error('usage: tail.mjs --window <model>... [--minimum <size>] [--cwd <dir>]'); process.exit(2); }
  // A family, as a plan's Model line names it, is read as the newest of its ids the settings hold
  // an entry for, which is where /autocompact saves a model's window.
  const ids = [...new Set([join(cwd, '.claude', 'settings.local.json'), join(cwd, '.claude', 'settings.json'), join(configDir, 'settings.json')]
    .flatMap((path) => Object.keys(readJson(path)?.modelSettings ?? {})))];
  const version = (id) => (id.match(/\d+/g) ?? []).map(Number);
  const newer = (a, b) => {
    const x = version(a), y = version(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0);
    return 0;
  };
  for (const name of names) {
    const model = /^claude-/i.test(name) ? name : (ids.filter((id) => id.toLowerCase().includes(name.toLowerCase())).sort(newer)[0] ?? name);
    const h = harness(cwd, model);
    const ask = windowAsk(h, minimum, `in a thread on ${name}`);
    console.log(`${name}${model === name ? '' : ` (${model})`}: `
      + (h.off ? `auto-compact is off ${h.off}` : `the harness summarises its threads unasked at about ${count(h.line)} (auto-compact window ${count(h.window)}, ${h.source})`)
      + (ask ? `; to say, ${WITH_BLOCK}: "${ask}"` : h.off ? '' : ', the furthest it goes, as the rule wants it'));
  }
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
  // carries words: the next turn may be begun by another thread's message or by a notice, which
  // no person typed, and an executioner's turns mostly are. Tool
  // results carry no words, and a skill's expanded text comes before any reply of its turn.
  // A first turn whose command carried a request after the plan's path, as the command of a
  // guide's carry-over does, took that work up with the setup and ended on more than a setup
  // reads: nothing is compared with it. And a thread that runs as an executioner or a guide and
  // is under no rule of /compact-prep's is given the /autocompact sentence without a minimum.
  const ROLE = /<command-name>\/(?:executioner|executioner-guide)<\/command-name>/;
  let begun = false, over = false, turnEnded = false, summaries = 0, first = 0, now = 0, at = '', model = '', carried = false, role = false;
  for (const r of recs) {
    if (r.isSidechain) continue;
    if (r.type === 'user') {
      if (r.isCompactSummary) summaries += 1;
      const t = textOf(r.message?.content);
      const words = Boolean(t.trim()) && !/^\[?tool_result/.test(t);
      if (typed.has(r) && ROLE.test(t)) {
        role = true;
        if (!begun) carried = /^\s*\S.*?\.md\s+\S/.test(/<command-args>([^<]*)<\/command-args>/.exec(t)?.[1] ?? '');
      }
      if (!begun) begun = typed.has(r);
      else if (typed.has(r) || (turnEnded && words)) over = true;
    } else if (r.type === 'assistant') {
      if (begun && r.message?.stop_reason === 'end_turn') turnEnded = true;
      const size = contextOf(r);
      if (!size) continue;
      now = size; at = r.timestamp ?? ''; model = r.message?.model ?? model;
      if (!over) first = size;
    }
  }
  if (!now) { console.log(`no reply with a usage record in ${path}`); process.exit(0); }
  const cycle = recs.slice(recs.reduce((at, r, i) => (r.isCompactSummary ? i : at), -1) + 1);
  const began = summaries ? beganAt(cycle, path.split('/').pop().replace(/\.jsonl$/, '')) : 0;
  // Where no reply of the first turn carries a usage record, as when it failed, there is nothing
  // to compare with, and the tokens stand alone.
  const times = carried ? 'its first turn took up a request with its setup, so no setup is compared'
    : first ? `${(now / first).toFixed(1)} times the ${count(first)} its first turn ended with, ${count(Math.abs(now - first))} ${now < first ? 'less' : 'more'}` : 'no reply of its first turn carries a usage record';
  const h = harness(option('--cwd') ?? process.cwd(), model);
  const ruled = /^Rule: \/compact-prep, minimum /m.test((() => { try { return readFileSync(join(homedir(), '.claude', 'plans', 'compact-prep', `${path.split('/').pop().replace(/\.jsonl$/, '')}.md`), 'utf8'); } catch { return ''; } })());
  console.log(`context: ${count(now)} tokens at its last reply, ${at}; ${times}; ${harnessText(h, now)}; ${defaultText(h, began, ruled || !role)}; summaries of its context: ${summaries}${began ? `; its present cycle's work is counted from ${count(began)}, the measure it marked --resumed` : ''}; ${path}`);
  process.exit(0);
}

if (!file) { console.error('usage: tail.mjs --find "<text>" [--exact] [--cwd <dir>] [--not <id>]  |  tail.mjs <transcript.jsonl> [--last <n>]  |  tail.mjs --size [<thread id>] [--cwd <dir>]  |  tail.mjs --window <model>... [--minimum <size>] [--cwd <dir>]  |  tail.mjs --watch [executioner|executioner-guide <skills directory>] (a hook, with its event on the input)'); process.exit(2); }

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
    // replaces a compacted context isCompactSummary: no person typed them, nor a task's notice.
    if (r.isMeta || r.isCompactSummary || isNotice(r)) continue;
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
// Every setting the thread's requests ran at, where there is more than one, as stretches in
// order: the last reply's setting says too little of a thread that came back from a restart at
// another effort and was set right later, or never (2026-12-18: a milestone's thread ran the 144
// requests it had left, of 453, at high where its plan asked xhigh, and its review counted them
// by hand). A reply's blocks are separate records of one request. Past MANY stretches, as in a
// thread whose effort follows its flow, the totals at each setting say more than the order.
const MANY = 6;
const minute = (t) => (t ? `${String(t).slice(0, 16)}Z` : '?');
const stretches = [];
let lastRequest = '';
for (const r of all) {
  const key = ranAt(r);
  if (!key) continue;
  const request = r.message?.id ?? r.uuid;
  if (request === lastRequest) continue;
  lastRequest = request;
  const top = stretches[stretches.length - 1];
  if (top && top.key === key) { top.n += 1; top.to = r.timestamp ?? top.to; }
  else stretches.push({ key, n: 1, from: r.timestamp ?? '', to: r.timestamp ?? '' });
}
if (stretches.length > 1) {
  const span = (s, i) => (i === 0 ? `${count(s.n)} requests to ${minute(s.to)}`
    : i === stretches.length - 1 ? `${count(s.n)} from ${minute(s.from)}`
      : minute(s.from) === minute(s.to) ? `${count(s.n)} at ${minute(s.from)}` : `${count(s.n)} from ${minute(s.from)} to ${minute(s.to)}`);
  if (stretches.length <= MANY) console.log(`its requests ran at more than one setting: ${stretches.map((s, i) => `${s.key}, ${span(s, i)}`).join('; then ')}`);
  else {
    const totals = new Map();
    for (const s of stretches) totals.set(s.key, (totals.get(s.key) ?? 0) + s.n);
    console.log(`its requests ran at more than one setting, changing ${count(stretches.length - 1)} times: ${[...totals].map(([key, n]) => `${key}, ${count(n)} requests in all`).join('; ')}`);
  }
}
const lastRecord = all[all.length - 1];
if (lastRecord?.type === 'user') console.log('the transcript ends on a user message: the thread may still be running, or was interrupted');
