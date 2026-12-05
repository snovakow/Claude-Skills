# compact-prep

A `/compact-prep` skill for Claude Code. It puts the thread it runs in under a standing rule: a hook
the skill carries measures the thread's context after every tool call and, once that has passed a
minimum size, the thread pauses for a compaction at an opportune moment, with everything it needs
written to a file, the real state checked, and the one prompt to send once `/compact` has run. It is
typed once in a thread, or started by the thread itself where the user or its prompt asks for it, as
an executioner's handoff has every milestone's thread do; the rule then stands across every
compaction the thread pauses for. It never compacts, commits or stops anything: `/compact` is the
user's to type.

## Install

Link the folder into the project and run `/compact-prep` in the thread to be compacted. The
executioner skill goes beside it, as a link or a copy of the same kind, since the context is
measured with the executioner's `tail.mjs`. A link runs the skill as this repository has it, with
no copy to keep current, and is kept out of the project's history.

Run these from the root of this repository, the Claude-Skills clone, not from the project.
`/path/to/project` is the root of the project that gets the skill:

```bash
mkdir -p /path/to/project/.claude/skills
ln -sn "$PWD/skills/compact-prep" /path/to/project/.claude/skills/compact-prep
echo .claude/skills/compact-prep >> /path/to/project/.git/info/exclude
```

With `/link-skill`, the three lines are one command: `/link-skill compact-prep /path/to/project`
from the clone, or `/link-skill compact-prep` from the project; both skills go in one run as
`/link-skill executioner compact-prep /path/to/project`, and a bare `/link-skill` in the project
links them with the rest.

A copy, for a project's own version, also from the root of the Claude-Skills clone:

```bash
mkdir -p /path/to/project/.claude/skills
cp -R skills/compact-prep /path/to/project/.claude/skills/compact-prep
```

A link or copy at `~/.claude/skills/compact-prep` works in every project where the executioner
is at the user level beside it; the repository's [Install](../../README.md#install) says when the
user level suits.

## Usage

```
/compact-prep            pause for a compaction once the context passes the default minimum,
                         400,000 tokens, or 300,000 while the harness's window is at its default
/compact-prep 0.4        a minimum of 400,000, in millions of tokens
/compact-prep 400k       the same, in thousands
/compact-prep 400,000    the same, written out; 400000 too
/compact-prep now        pause at the nearest whole point, whatever the size
/compact-prep off        lift the rule
```

A cycle, from the user's side:

1. `/compact-prep`, once. Under the minimum the thread answers with one line, `Watching: this thread
   pauses for a compaction once its context passes <minimum> tokens. It holds <n> now.`, and works
   on; where the harness's auto-compact window is under a million tokens, a second sentence has the
   user type the `/autocompact` that sets it. Typed before a fresh thread's first prompt, it has the
   rule standing from the first read: a thread handed a long prompt can pass the minimum within its
   first turn. The executioner's script does not take the command for the thread's first message, so
   a milestone's prompt pasted after it is still found by its opening words.
2. Past the minimum the thread reaches a whole point, prepares and stops. Its message opens
   `Paused for a compaction` and ends on `Type /compact, then send this:` with one fenced block.
   It asks nothing else of you in that window, and a message sent there before the compaction is
   answered in one line and kept for after it, so that `/compact` never lands on a thread at work.
3. Type `/compact` alone and send it, then paste the block as the next message. The thread reads its
   files back in and carries on, still under the rule, until the next pause.

The size is a minimum: the thread never pauses under it, and past it pauses at its first opportune
moment, which may be well past.

A size is written as tokens in full, a whole number of 1,000 or more; in thousands, a number with
`k`; or in millions, a number with a decimal point or with `m`. Anything else sets nothing and is
answered with the forms above: a whole number under 1,000 with no letter, a zero, or a million
tokens or more, which no window holds.

A thread may also start the skill itself, with the Skill tool, where the user or its prompt asks for
it by name, as the first line of an executioner's handoff does and `/execution-runbook` does for its
own thread, or where the user asks in their own words that the thread be made ready for a
compaction, which is `now`. It is the same run: the thread's id and the skill's folder are filled
in, the measure is pre-approved, and the harness attaches the text again after a summary. A thread
never starts it on its own judgment, whatever its context holds. Run again with no size, typed or
started, it keeps a minimum that was given, and works out the default again where none was.

It sets no model and no effort: the thread prepares its own pause on the ones it works at. A
`model` field would hold for the one turn the command opens, not for the pauses that follow, and
a change of model reads the whole context again with no cache, where the context is largest.

## Choosing the size

The size is chosen for the work and not for the price. A context is read again whole at every
request, and what it holds past the work in hand crowds that work: a thread that runs task after
task on one context, or one long task on a context left to fill, pays for the filling at every
request, works less well inside it, and has the most to lose when the harness cuts in. So a thread
works up to a moderate size, puts its state on file, is summarised, and goes on from a small
context. A model that can hold a million tokens is not thereby best worked at a million.

### The default minimum

With no size given the minimum is 400,000 tokens, on any model: a thread that resumes at about
100,000 then has some 300,000 tokens of work ahead of it before the next pause. The measure prints
the minimum, worked out from the harness's settings as they stand, so the skill's text holds no
arithmetic. A larger or a smaller minimum is the user's to give, as the command's argument; the
window wanted stays a million.

### The harness's window

The harness summarises a thread without asking at its line, 33,000 tokens under its auto-compact
window, wherever the thread then is: in the middle of a step, with nothing put on file for it. That
summary is what the rule keeps a thread from, since it loses state and comes at no moment the thread
chose. So the window wanted is the largest, a million tokens, whatever the minimum: `/autocompact
1m`, typed once in a window on the model, is saved for that model in the user's settings and puts
the line at about 967,000. It is the pause that keeps a context to a moderate size, and not the
window: the state is put on file on purpose, the thread pauses at a moment that suits the work, it
is compacted, and it goes on from the file.

- **The command is given wherever a window is found short.** Wherever a skill measures a thread
  whose window is under a million, it gives `/autocompact 1m` to type: `/compact-prep` with its
  first line and again where the minimum is passed, the executioner and the guide above their Clear
  line, and the executioner in a milestone's handoff, for the model the fresh thread runs on.
- **The setting is each model's own and each machine's,** so it is read at every measure and never
  assumed: a window raised in a thread on one model leaves another model's where it was. The script
  reads the `CLAUDE_CODE_AUTO_COMPACT_WINDOW` variable first, then the first settings file that sets
  `autoCompactWindow`, for the thread's model or at the top level: the project's local settings, the
  project's, then the user's. Where none sets it, the window is Claude Code's default, 400,000
  tokens for a model whose own window is a million, which puts the line at about 367,000.
- **The hook keeps 67,000 tokens of room under the line,** which is what one step may add to a
  context before the next measure. Under a window that leaves a minimum less room than that, the
  thread is taken as past its minimum from 67,000 short of the line, or from three fifths of the
  line where the window is too small for that. On the default window that is 300,000.
- **A window between the default and a million** only moves the harness's summary to where a thread
  that works on past its minimum meets it.
- **With the line a million tokens off, the rule itself keeps a thread from filling the window:**
  past its minimum a thread works on only where little of its work is left, and from 100,000 past it
  the hook says that the pause is due whatever is left but the closing report.
- **The harness's own compaction is not turned off.** With auto-compact off, a thread that reaches
  its model's window stops there on `Context limit reached`, mid-step, until `/compact` or `/clear`
  is typed.

### What a pause costs

The size is not chosen for its cost, which follows from how the prompt cache works:

- A context is read again at every request, at the cached rate while the cache is warm.
- A pause costs a summary, then a write to the cache of what the summary leaves and of the files
  read back in.
- A pause near the end of a thread's work is not earned back, which is why a thread with little left
  works on.
- What a resume reads decides more than the size does: each token of it is written to the cache anew
  and carried to the thread's end, so the note names no more than the work left needs.
- All of it holds only while the cache stays warm. A thread that waits past the cache's hour writes
  its whole context again at its next request, which is why a wait is prepared for and the harness's
  idle compaction is left on.

The default is one size on every model: models differ in what a reset costs, and in nothing the rule
turns on.

### The raise after a large resume

A minimum counts on a thread that begins its cycle's work lean, at about 100,000 tokens, and so has
the rest of the minimum to work in. A thread that had to read more than that back in has its minimum
raised by the excess, to the next 5,000, so that the span of work between two pauses stays what the
minimum meant, and a thread whose resume has grown is not paused again and again with little done
between.

- The thread says where its work begins: after a summary it reads its note and the files that names,
  then measures once before its first step, with `--resumed` on the measure's command, and the hook
  counts from that size.
- Only a measure so marked counts, since a thread measures at other times too. A thread that marks
  none keeps its minimum as it is.
- A marked measure taken late counts for 150,000 past the cycle's first request at most.
- The raise stops at 900,000, 67,000 short of the furthest line, so a thread ends on a full window
  only where its resume leaves nothing else.
- The first lever stays the resume itself: wherever the hook raises a minimum it says so, and the
  next pause's note names less to read.

### The raise after a late first file

A minimum also counts on a thread that begins to write early enough to reach a whole point by it,
and a thread that reads and designs long does not. So a minimum is raised to 150,000 past the size
at which the thread wrote its cycle's first file, to the next 5,000, where that is more, and no
further than 900,000.

- The hook reads that file from the transcript, which asks nothing of the thread. It is the first
  file written by Write, Edit or NotebookEdit, or by a shell command that sends a here-document to a
  file or rewrites one in place (a script's open for writing, `sed -i`, `perl -pi`, `git apply`),
  that is neither under `~/.claude` nor in a temporary folder: a note and a scratch script are no
  part of the work.
- A shell command is read by its words, so the mark may fall early, and the raise is then the
  smaller.
- A thread already past its minimum when it writes its first file keeps the minimum it was told, a
  design on file being a whole point too. The raise is therefore never more than 150,000.

### A change of model

The 33,000 tokens between a window and its line, the cache's hour and the idle summary are the same
from one model to the next. The hook reads the model from the thread's last request at every
measure, so a thread that changes model is held to the new one's line at once.

- A thread already past the line that a new model, or a window just lowered, gives it is summarised
  by the harness at its next request. `/compact-prep now` comes first there, and a window is lowered
  only while no thread on that model is past its new line.
- A change of model writes the whole context to the cache again, whatever the window, a cache being
  one model's own. So a thread is moved at its start, or just after a compaction or a clear.

### The sizes

Every size is a constant of the executioner's `tail.mjs`, which the measure and the hook both run.
Where this table and the script differ, the script stands.

| Size | Tokens | What it sets |
|---|---|---|
| Default minimum | 400,000 | The minimum where no size is given |
| Harness's line | window less 33,000 | Where the harness summarises a thread unasked: 367,000 on its default window, 967,000 on a million |
| Room under the line | 67,000 | A thread is taken as past its minimum from this far short of the line |
| Repeat | 25,000 | Past the minimum, the hook speaks again for each this much gained |
| Working on | 100,000 | How far past its minimum a thread with little left may work |
| Near the minimum | 100,000 | How far under its minimum the end of a piece of work is a place to compact |
| Lean resume | 100,000 | What a resume may hold before the minimum is raised by the excess |
| Late marked measure | 150,000 | The most a marked measure counts for past the cycle's first request |
| First file | 150,000 | The work a thread is left past the cycle's first file written |
| Ceiling | 900,000 | Where either raise stops |
| Idle summary | 200,000 | The size from which the harness summarises a thread idle for 54 minutes |

## What a run does

- Measures the thread's context from its transcript, with the executioner's `tail.mjs --size`,
  and sets nothing where that prints no size.
- Writes the rule into the thread's note, `~/.claude/plans/compact-prep/<thread id>.md`, the one
  place a resume starts from, with the path of this skill's text, which the thread reads again
  after a summary that has not brought it back.
- From then on the skill's hook measures after every tool call, by the executioner's `tail.mjs
  --watch`, and says nothing while the thread is under the minimum; past it, it tells the thread so,
  at the pass and again for every 25,000 tokens gained. It counts the thread as past its minimum
  from 67,000 short of the harness's line too, where a size was given that the window does not allow
  or the thread has moved to a model on a smaller window. A minimum the note records as the default
  it works out again at every measure, from the model the thread then runs on and the harness's
  line; a rule line with no number, `minimum tokens, the default.`, it reads as the default. An
  event from inside a subagent it leaves alone.
- The hook answers every measure of the thread's own and every write of its note, by Write or Edit
  or by a shell command that patches the note in place, redirects into it, or copies or moves a file
  onto it. The thread measures once itself after any summary and before a turn that ends on a wait.
  Where no answer comes, the hook is not running, and the thread measures at each whole point
  itself.
- Past the minimum it puts its state on file at once, since the harness may summarise it before a
  whole point comes, and pauses at the first point where its own step is whole, nothing in flight
  needs it before it ends, and no exchange lives in the context alone. Where only its last steps and
  its report are left it does not pause, and works on with its state kept current, no further than
  100,000 tokens past the minimum. Before a wait for the user or another thread, from 200,000 tokens
  up, it brings the state current, since the harness summarises a thread of that size once it has
  sat idle for about 54 minutes.
- Where a turn ends with a piece of the thread's work finished and on file, and the context within
  100,000 tokens of the minimum, it ends on the request for a compaction before the next task: that
  task would carry it past the minimum part-way, and a pause between two tasks loses nothing in
  hand. A thread with more of its own work to do ends its turn there too, once a piece of it is
  finished and its state current, unless little is left. Further under the minimum it asks for none,
  since a reset there about pays for itself in tokens and no more, while it costs the user a step
  and the thread a lossy summary each time; the hook's answer to the thread's measure says which
  holds. The prompt goes with the request, to send alone or with the next task under it, since the
  hook brings the thread back to its note only with its first tool call after the summary.
- After any summary, the harness's or one the user typed without a pause, the hook tells the thread
  to read the note, with the first tool call that follows, so that the rule comes back where this
  skill's text does not. No hook of the skill's runs before a summary, or as the thread starts again
  after one (*The limits*), so a summary is counted on to keep nothing.
- Asked for a pause while it is mid-step, the thread says what it finishes first and about how long,
  writes its state at once, and pauses at the step's end.
- At a pause it writes down what only its context holds, records what is in flight with how to read
  each result from disk, and checks the real state with read-only commands. A thread that keeps its
  state in a file of its own, a plan, a ledger or a handoff, brings that file current, and its note
  names the files to read and their order; a thread with none keeps its state in the note, under the
  paths of what its prompt had it read first, a plan's sections or a handoff's files, which a resume
  reads again. A state file kept in a scratchpad or another temporary folder is moved beside the
  note first, once, where a reboot does not reach it.
- It writes no line for `/compact` to carry, and gives none to paste with it: everything such a line
  would hold is in the files, the report is the last thing the summary reads, and the prompt sends
  the thread to the files whatever the summary says. A line of the user's own after `/compact` still
  steers the summary, within the limit on a paste (*Commands and pasted text*).
- The report goes to the user and to no other thread: a message about a pause would start a turn in
  the thread that got it, with nothing for it to do. A thread that reports to another when its work
  is done, as a plan's milestone thread does, sends that report as its prompt says.
- While paused it builds on nothing that arrives: a task's notice or another thread's message is
  recorded, what frees something another thread waits on is done, and the last lines are given
  again. Its own prompt arriving before any compaction is no word to carry on: it is answered in
  one line, and the thread stays paused.
- After any summary, the user's or the harness's, the thread reads its note first, and takes a file
  over the summary where the two disagree. A summary the harness made unasked it says to the user in
  the first line of its next reply, since the user sees only the harness's banner; where that
  summary came before a pause the thread had announced, the line says that no `/compact` is due. A
  `now` that finds the thread just compacted prepares nothing and says so.

## Commands and pasted text

The VS Code extension marks a paste of more than 800 characters, or of more than two line breaks, as
pasted text. Claude Code wraps what is so marked in `<pasted_content>` tags, and a command at the
head of it is not run. Both bounds are the extension's own, as its code reads at version 2.1.337.
What a command typed by hand does with a long paste after it is not established, and nothing here
rests on it.

The skills follow from that:

- `/compact` is sent alone, and the prompt as the next message. The skill gives nothing to paste
  with `/compact`.
- A thread under the rule that receives `/compact` as text, bare or inside `<pasted_content>` tags,
  acts on nothing in it, and answers in one line that the command was not run and is to be typed
  alone.
- A block given to be pasted as a command holds that command's one line and nothing else. A prompt's
  block opens with words for its thread and never with a command: a prompt that has its thread start
  this skill names the skill in its first sentence. The executioner's skills hold to the same.
- The hook checks each reply as its turn ends. A reply whose fenced block opens with a slash command
  and holds a second line, or runs past 800 characters, is sent back to its thread to be given
  again, the command alone in one block and the rest in a second. A first line whose first word
  holds a second slash, or names a folder at the root of a file system such as `/tmp`, is a path and
  no command. A turn the hook has sent back once is let end, and a thread sent back for a block that
  is no command to paste says so in one line and leaves it.
- The check is the skill's `Stop` hook, which the harness runs as each turn ends (2.1.336). The
  first such run in a thread leaves the line `Stop first` in
  `~/.claude/plans/compact-prep/summaries.log`, and each reply sent back the line `Stop fault` with
  what was wrong.

## The limits

Where a limit is the harness's own behaviour and the version of Claude Code it was read or seen on
is known, that version is given in brackets; a later version may differ.

- **The hook lasts as long as the thread's process.** The harness runs a skill's hooks from the
  skill's start until the thread is left, by an exit, `/clear` or `/resume`, so a restart of the
  process, as when the editor is reloaded, ends the measuring. The thread finds out at its next
  measure, which no hook then answers, measures for itself from there, and says that
  `/compact-prep`, typed again, brings the hook back. A thread reopened after a restart may meet a
  summary first: where its cache has gone, the harness compacts it before its first message, under
  `Resumed from a summary to save usage` (2.1.336), in a process where no hook runs and this skill's
  text does not come back. So in a thread reopened after a restart, type `/compact-prep` before
  anything else: it starts the hook again and has the thread read its note.
- **Around a summary only the tool-call hook runs.** The harness runs neither a `PreCompact` nor a
  `SessionStart` hook that a skill declares: not at a typed `/compact`, not at its summary of a
  thread left idle (2.1.335), and not at a summary it makes at its line (2.1.336). So the skill
  declares neither, and says nothing to a summary before it is written. The harness may also run the
  tool-call hook before the request its call belongs to is written to the transcript, so that the
  run sees the thread one request behind. So the line that sends a thread back to its note is said
  by the first run of the tool-call hook to see a summary, once, at up to five requests after it,
  and with only the size it summarised where the request the call belongs to is not on file yet.
  Each event that shows the hook a summary is one line, naming the event, in
  `~/.claude/plans/compact-prep/summaries.log`.
- **The skill's text is the one the thread started with.** The harness brings a skill's text back
  after a summary as it stood when the skill was started, and not as the file then is: a thread
  takes a changed text up only when the skill is started again, while the sizes it is held to are
  the script's, read at every call. Its hooks are the ones the skill declared then too: a thread
  that started the skill before a hook was added runs without that hook until the skill is started
  again. A hooks block the harness cannot read costs the skill its `allowed-tools` with its hooks
  (2.1.335), and the measure is then asked about in a permission mode that asks.
- **After a compaction the rule rests on what comes back.** That is the note, and this skill's text,
  which the harness attaches again after a summary: the most recent run of each skill, to its first
  20,000 characters, under a line that says it was cut short. `SKILL.md` puts what a run of the
  command does once, the argument and the turn, last, and the cut, which falls inside those two,
  takes nothing the standing rule needs. The text does not come back where the thread's process was
  restarted between the skill's run and the compaction. After the user's `/compact` the prompt then
  brings it back by way of the note, which gives its path; after a compaction of the harness's own
  the hook's line does, where the hook still runs, and where it does not the rule has lapsed until
  `/compact-prep` is typed again, which sets it at any time, keeps a minimum that was given, and is
  worth doing after a restart.
- **The hook can be a request late at the pass.** It speaks after a tool call, and where the first
  request past the minimum is a turn's last reply, which makes none, it says nothing then: the
  thread hears with the next tool call it makes. So does a thread whose passing request the hook ran
  ahead of. What the hook has said it claims, with an empty file in the system's temporary folder
  for the thread, its cycle, its minimum and each 25,000 tokens past it: the line comes once however
  many tool calls a round makes, and a pass is not lost between two runs that see different
  requests.
- **Each measure is a command.** It is pre-approved for the turn the skill opens. In a thread
  whose permission mode asks about each command, later measures are asked about too; the thread
  then says once which command the rule needs allowed.
- **In a permission mode that asks, a start by the thread and the note's write are asked about.**
  The start, because the skill names tools of its own: `Skill(compact-prep)` in the settings' allow
  list lets it go unasked, and so does the same entry in the `allowed-tools` of a skill that starts
  it, as `/execution-runbook` has it; a start with a size, as a run's minimum gives a milestone's
  thread, takes `Skill(compact-prep *)`, Claude Code's form for a skill started with arguments. The
  write, because the note is under `~/.claude`, a protected folder that no rule pre-approves a write
  in. Auto mode asks about neither. In plan mode nothing is set, since a thread there may write its
  plan file alone.
- **A compaction the harness makes under the minimum finds nothing prepared,** as it does for a
  thread left idle: once a thread of 200,000 tokens or more has sat for nine tenths of its cache's
  hour, 54 minutes, the harness writes a summary while the cache still reads cheaply, and the next
  turn opens from it, on `Compacted using a summary written while you were away`, where the cache
  has gone by then (2.1.336). It is not to be counted on: it does not come where the machine slept
  through the 54th minute or the account is near a usage limit. So a thread past that size brings
  its state current before it waits, which is all it can count on. The thread then says in its next
  reply that the harness summarised it, as the hook's line after such a summary tells it to.
  `"idleCompaction": false` in Claude Code's settings stops the idle summary, at the price of a
  whole context written to the cache again after a long wait, and
  `CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS` moves its size, never under 100,000.
- **A step longer than the room under the harness's line overruns it.** The harness then compacts
  first, and the thread resumes from the files as they stood when it passed the minimum, or at its
  last whole point since.
- **The window is read from files.** A window the harness decides elsewhere, by an experiment or an
  organisation's settings, is not seen, and neither is the smaller window of a model whose own is
  under a million tokens: the script takes the default for it.
- **The thread reads the size's form itself,** there being no script of the skill's own; the
  `Watching:` line gives the size back in full, so a misreading shows at once.

## With the other skills

- `/executioner` puts every milestone's thread under the rule: each milestone's block opens with one
  line, the same at every handoff, that has the thread start this skill before its first read where
  the project has it, and work on without it where it has not. The thread pauses in its own window,
  and nothing is owed in the executioner's, where a "Continue" on a paused thread is answered with
  what to type there and no review. A project without this skill runs as before, and a run goes
  without it on the user's word to the executioner, installed or not, as suits a run left
  unattended, where a paused thread would wait. It also checks the harness's auto-compact window for
  each model a milestone runs on, and has the `/autocompact` that sets it typed in the fresh thread
  before the prompt is pasted.
- `/executioner-guide` puts the same line above a milestone it has run out of order.
- `/execution-runbook` writes that line into the plan's §0, says in its report whether this skill is
  installed, and starts it for its own thread before its survey, outside plan mode.
- The executioner's and the guide's own threads are not put under it. They keep their Clear line,
  which says at every message whether their window may be cleared and what its context holds, read
  with the same script: a clear suits those two, since the plan file is their whole state, and a
  pause asked for there names the clear as the better route. What they share with this skill is the
  harness's idle summary, and for it each carries the same script as a hook of its own (`tail.mjs
  --watch executioner` and `--watch executioner-guide`): after a summary it tells the thread to read
  the skill's file, the plan and its own last message again, and it checks each reply's command
  blocks as this skill's hook does. This skill is for a thread that works long between replies, or
  holds what a clear would lose. It shares the executioner's `tail.mjs`, which leaves a typed
  `/compact-prep` out of what it takes for a thread's first message.
- `/commit` is never run under it: it is the first thing in a fresh thread and ends with its
  release. A pause in any other thread commits nothing, and an uncommitted change is recorded by its
  paths for the resume.

## Keeping a copy current

This repository is the baseline; a project that links the skill runs the baseline itself and needs
none of this. The frontmatter's `metadata.baseline` is the date of the baseline a copy was adapted
from. A copy has nothing of its own but the rules a project adds, so compare the file whole, from
the root of the Claude-Skills clone, with `/path/to/project` as the root of the project that holds
the copy:

```bash
COPY=/path/to/project/.claude/skills/compact-prep
grep -n '^  baseline:' skills/compact-prep/SKILL.md "$COPY/SKILL.md"
diff skills/compact-prep/SKILL.md "$COPY/SKILL.md"
```

Differences that are the project's own additions stay; the rest is drift to carry over, after
which the copy's `metadata.baseline` is set to this file's.
