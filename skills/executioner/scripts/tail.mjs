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
//         setup or the resume, which reads the plan by its parts; a /compact-prep typed ahead of it
//         is no first turn), how many tokens more or less than that it is, which is what a clear
//         would shed, the two sizes at which the harness summarises a thread unasked, its line and
//         the size from which it summarises one that sits idle, the minimum /compact-prep takes
//         for the thread where no size is given, and how often the context has been summarised.
//         The thread is the one whose id is given, or whose transcript's path is; with neither,
//         the thread the script runs in, by the id in the environment
//     node tail.mjs --watch [executioner|executioner-guide <skills directory>]
//         a hook, which Claude Code runs with the event as JSON on its input, and which prints
//         nothing where it has nothing to say and never fails a call. With nothing after it, the
//         hook of the /compact-prep skill: after a tool call it measures the thread the event
//         names and, where that thread's note holds a rule and its context has passed the rule's
//         minimum, or come within 67,000 tokens of the harness's line short of it, tells the
//         thread so, at the pass and once more for every 25,000 tokens gained, and after a measure
//         of the thread's own, or its write of the note, it answers either way; before a summary
//         it has the summary point to the note, and after one it tells the thread to read the
//         note. With a role, the hook of the executioner's or the guide's skill, which keep their
//         state in the plan: before a summary it has the summary point to the skill's file, the
//         plan and the thread's own last message, after one it tells the thread to read them, and
//         after a tool call it speaks only where the context has come within 67,000 tokens of
//         the harness's line

import { readFileSync, readdirSync, statSync, openSync, readSync, closeSync } from 'node:fs';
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
// on a model whose own window is a million tokens, as Fable's and Opus's are; a model with a
// smaller window is summarised under its own, which no file here tells. What the harness decides
// server-side, an experiment or an organisation's settings, is not seen either.
//
// The harness also summarises a thread that sits idle: once one of 200,000 tokens or more has sat
// for nine tenths of its prompt cache's hour, 54 minutes, it writes a summary while the cache
// still reads cheaply, and the next turn opens from it where the cache has gone by then (the
// installed binary, 2.1.336, read 2026-12-04; of 45 summaries one machine's transcripts record
// the harness making unasked, 42 were of this kind and 3 came at the line). The size is
// CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS where that is set, never under 100,000, and
// "idleCompaction": false in a settings file turns it off.
const AUTO_WINDOW = 400_000, LINE_UNDER_WINDOW = 33_000, WINDOW_MAX = 1_000_000;
const IDLE_FROM = 200_000, IDLE_FLOOR = 100_000, IDLE_MINUTES = 54;
// ROOM is what one step may add to a context before the next measure: the largest measured was
// 68,231 tokens (2026-12-04). A thread is warned that far short of the harness's line.
const ROOM = 67_000;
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
// What /compact-prep takes as a thread's minimum where no size is given: the size past which a
// summary and the reading after it cost less than carrying the context on, which is lower the more
// the thread's model charges to read its cache again: 500,000 on Fable, which reads it at 0.025 of
// the price of fresh input, 400,000 on Opus and Sonnet, at 0.05, and 300,000 on any other, at 0.1
// (compact-prep's README, Choosing the size). The harness's line holds it down: a thread is taken
// as past its minimum from ROOM short of that line, or from three fifths of the line on a window
// too small for that, whatever minimum it was given, since the harness would otherwise summarise
// it first; that makes 300,000 on the default window.
const ownMinimum = (model) => (/fable/i.test(model ?? '') ? 500_000 : /opus|sonnet/i.test(model ?? '') ? 400_000 : 300_000);
const held = (h, minimum) => (h.off ? minimum : Math.min(minimum, Math.max(h.line - ROOM, Math.round(h.line * 0.6))));
const defaultText = (h, model) => {
  const own = ownMinimum(model), minimum = held(h, own);
  if (minimum === own) return `/compact-prep's default minimum for this thread: ${count(minimum)}`;
  const window = Math.ceil((own + ROOM + LINE_UNDER_WINDOW + 100_000) / 100_000) * 100_000;
  return `/compact-prep's default minimum for this thread: ${count(minimum)}, held ${count(h.line - minimum)} under that line, where its model's own would be ${count(own)}`
    + (own - minimum >= 150_000 ? ` (/autocompact ${window / 1000}k, typed in a window on this model, moves the line to about ${count(window - LINE_UNDER_WINDOW)})` : '');
};
const harnessText = (h, now) => (h.off
  ? `the harness summarises no thread unasked (auto-compact is off ${h.off}), so a thread stops at its model's window`
  : `the harness summarises a thread unasked at about ${count(h.line)} (auto-compact window ${count(h.window)}, ${h.source}), ${h.line > now ? `${count(h.line - now)} above this` : 'which this is past'}`
    + (h.idle ? `, and one of ${count(h.idle)} or more once it has sat idle for about ${IDLE_MINUTES} minutes` : ', and none for sitting idle (idleCompaction is off)'));

// The sizes of a thread's last two requests and its model, read from the end of its transcript,
// which is long.
const lastRequests = (path) => {
  const total = statSync(path).size;
  for (let span = 1 << 18; ; span *= 4) {
    const start = Math.max(0, total - span);
    const buffer = Buffer.alloc(total - start);
    const fd = openSync(path, 'r');
    try { readSync(fd, buffer, 0, buffer.length, start); } finally { closeSync(fd); }
    const lines = buffer.toString('utf8').split('\n');
    if (start > 0) lines.shift(); // a partial first line
    const sizes = []; let seen = '', model = '';
    for (let i = lines.length - 1; i >= 0 && sizes.length < 2; i--) {
      if (!lines[i]) continue;
      let r; try { r = JSON.parse(lines[i]); } catch { continue; }
      if (r.type !== 'assistant' || r.isSidechain) continue;
      const size = contextOf(r), request = r.message?.id ?? r.uuid;
      if (!size || request === seen) continue;
      seen = request; sizes.push(size);
      if (!model) model = r.message?.model ?? '';
    }
    if (sizes.length === 2 || start === 0) return { now: sizes[0] ?? 0, before: sizes[1] ?? 0, model };
  }
};

if (args.includes('--watch')) {
  // A hook must never stand in a thread's way: whatever fails here, the call it follows goes on.
  try {
    const event = JSON.parse(readFileSync(0, 'utf8'));
    const id = String(event.session_id ?? '');
    const role = option('--watch'); // executioner or executioner-guide; nothing for /compact-prep
    const cwd = event.cwd ?? process.cwd();
    const STEP = 25_000;
    const tell = (text) => console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: text } }));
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
      if (event.hook_event_name === 'PreCompact') {
        let plan = ''; try { plan = planOf(event.transcript_path); } catch { /* named by the summary instead */ }
        console.log(`This thread is the ${who} of a running execution plan, and the plan file is its state. Open the summary by telling the thread to read again, before anything else: ${skillFile}, whole; then ${ofPlan(plan)}; then its own last message before this summary, with \`${lastMessage}\`; and to take a file over the summary wherever the two differ. Keep word for word the plan's path and the closing lines of the thread's last message, and say what is still out: a step handed over and not reported done, a question asked and not answered, a message held or not yet acted on, a prompt written and not yet pasted.`);
      } else if (event.hook_event_name === 'SessionStart') {
        if (event.source === 'compact') {
          let plan = ''; try { plan = planOf(event.transcript_path); } catch { /* the summary names it */ }
          console.log(`${role}: this thread's context has just been summarised, and a summary is lossy. Before anything else read again ${skillFile}, whole, since the harness brings back only its opening; then ${ofPlan(plan)}; then this thread's own last message before the summary, with: ${lastMessage}. The files stand wherever the summary differs, and what that last message left out is still out.`);
        }
      } else if (event.hook_event_name === 'PostToolUse' && event.transcript_path) {
        const { now, before, model } = lastRequests(event.transcript_path);
        const h = harness(cwd, model);
        const near = h.off ? Infinity : h.line - ROOM;
        const band = (n) => Math.floor((n - near) / STEP);
        if (now >= near && (before < near || band(now) > band(before))) {
          tell(`${role}: this thread's context holds ${count(now)} tokens, within ${count(ROOM)} of the ${count(h.line)} at which the harness summarises it unasked. `
            + (role === 'executioner' ? 'Write into the plan file now what this turn has settled and the file does not hold, in the milestone\'s row, and go on: after a summary the thread reads its files again.' : 'Finish the reply in hand, or put what this turn has found and not yet said into a file in the scratchpad and name it in the reply: after a summary the thread reads its files again.'));
        }
      }
      process.exit(0);
    }
    const notePath = join(homedir(), '.claude', 'plans', 'compact-prep', `${id}.md`);
    const note = id ? readFileSync(notePath, 'utf8') : '';
    const rule = /^Rule: \/compact-prep, minimum ([\d,]+) tokens/m.exec(note);
    if (!rule) process.exit(0); // no rule stands for this thread
    const minimum = Number(rule[1].replace(/,/g, ''));
    const skillText = /Its text is (\S+\.md)/.exec(note)?.[1];
    if (event.hook_event_name === 'PreCompact') {
      // What a PreCompact hook prints becomes instructions for the summary, the harness's own or
      // one the user called, beside any words the user gave it. Where the note is bare or old,
      // the summary is all that holds the work since, and is told what to keep.
      const state = note.split('\n').filter((l) => !l.startsWith('Rule: /compact-prep')).join('\n').trim();
      const minutes = Math.round((Date.now() - statSync(notePath).mtimeMs) / 60_000);
      const unfiled = state.length < 200 ? 'That note holds no state yet, so what the thread has written to no file'
        : minutes >= 15 ? `That note was last written ${minutes} minutes ago, so what the thread has done since and written to no file` : '';
      console.log(`This thread keeps its state on file under the rule of the /compact-prep skill. Open the summary by telling the thread to read ${notePath} before anything else, then the files that note names, in its order, and to take a file over the summary wherever the two differ.`
        + (unfiled ? ` ${unfiled} stands in this summary alone: state exactly and in full the step in hand, with what is done of it and what is left; every path, command, id, commit and number it rests on; what is in flight and where its result lands; and the user's instructions in their own words.` : ''));
    } else if (event.hook_event_name === 'SessionStart') {
      // What a SessionStart hook prints is added to the thread's context.
      if (event.source === 'compact') console.log(`compact-prep: this thread is under the rule of /compact-prep, minimum ${count(minimum)} tokens. Read ${notePath} before anything else, then the files it names, in its order${skillText ? `; where the rule's text is no longer in context, read ${skillText} too` : ''}. Then measure once, as the rule has it.`);
    } else if (event.hook_event_name === 'PostToolUse' && event.transcript_path) {
      const { now, before, model } = lastRequests(event.transcript_path);
      const h = harness(cwd, model);
      // The size the thread is taken as past its minimum from: the minimum, or sooner where the
      // harness's line leaves it no room, as when the size given is more than the window allows
      // or the thread has moved to a model on a smaller window.
      const from = held(h, minimum);
      const band = (n) => Math.floor((n - from) / STEP);
      // The thread asks whether the hook runs by measuring, and its write of the note is answered too.
      const isMeasure = (event.tool_name === 'Bash' && /tail\.mjs\S*\s+--size/.test(String(event.tool_input?.command ?? '')))
        || (/^(Write|Edit)$/.test(event.tool_name ?? '') && event.tool_input?.file_path === notePath);
      if (now >= from && (isMeasure || before < from || band(now) > band(before))) {
        tell(`compact-prep: this thread's context holds ${count(now)} tokens, `
          + (now >= minimum ? `past its minimum of ${count(minimum)}` : `under its minimum of ${count(minimum)} but within ${count(h.line - from)} of the ${count(h.line)} at which the harness summarises it unasked, which counts as past it`)
          + '. Bring its state on file current now; then pause at the first opportune moment, or work on to the end where little of the work is left, as the rule has it.'
          + (now >= minimum && !h.off && now >= h.line - ROOM ? ` The harness summarises it unasked at about ${count(h.line)}.` : ''));
      } else if (now && now < from && isMeasure) {
        tell(`compact-prep: the hook is watching this thread, at ${count(now)} tokens under a minimum of ${count(minimum)}`
          + (from < minimum ? `, taken as ${count(from)} since the harness summarises it unasked at about ${count(h.line)}` : '')
          + ', and speaks once that is passed; while it runs, no measure between steps is needed.');
      }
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
  let begun = false, over = false, turnEnded = false, summaries = 0, first = 0, now = 0, at = '', model = '';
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
      now = size; at = r.timestamp ?? ''; model = r.message?.model ?? model;
      if (!over) first = size;
    }
  }
  if (!now) { console.log(`no reply with a usage record in ${path}`); process.exit(0); }
  // Where no reply of the first turn carries a usage record, as when it failed, there is nothing
  // to compare with, and the tokens stand alone.
  const times = first ? `${(now / first).toFixed(1)} times the ${count(first)} its first turn ended with, ${count(Math.abs(now - first))} ${now < first ? 'less' : 'more'}` : 'no reply of its first turn carries a usage record';
  const h = harness(option('--cwd') ?? process.cwd(), model);
  console.log(`context: ${count(now)} tokens at its last reply, ${at}; ${times}; ${harnessText(h, now)}; ${defaultText(h, model)}; summaries of its context: ${summaries}; ${path}`);
  process.exit(0);
}

if (!file) { console.error('usage: tail.mjs --find "<text>" [--exact] [--cwd <dir>] [--not <id>]  |  tail.mjs <transcript.jsonl> [--last <n>]  |  tail.mjs --size [<thread id>] [--cwd <dir>]  |  tail.mjs --watch [executioner|executioner-guide <skills directory>] (a hook, with its event on the input)'); process.exit(2); }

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
