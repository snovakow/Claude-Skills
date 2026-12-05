# compact-prep

A `/compact-prep` skill for Claude Code. It puts the thread it runs in under a standing rule: a hook
the skill carries measures the thread's context after every tool call and, once that has passed a
minimum size, the thread pauses for a compaction at an opportune moment, with everything it needs
written to a file, the real state checked, and the one prompt to send once `/compact` has run. It is
typed once in a thread, or started by the thread itself where the user or its prompt asks for it, as
an executioner's handoff has every milestone's thread do; the rule then stands across every
compaction the thread pauses for. It never compacts, commits or stops anything: `/compact` is the
user's to type.

It is the generic form of what one long run's thread did, on its user's request, before each of
its last compactions by hand: it brought its ledger current, recorded what was in flight, checked
the real state against what it remembered, and handed over what to type and what to send after.
The earlier compactions of that thread had been a bare `/compact`, carried only by a rule in the
run's prompt to read its files again after every summary. This skill carries both, and adds the
measure that starts the pause without being asked.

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
   pauses for a compaction once its context passes 400,000 tokens. It holds 131,000 now.`, and works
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

The size is a minimum: the thread never pauses under it, and past it pauses at its first
opportune moment, which may be well past. A form it cannot read, such as a bare `300`, sets
nothing and is answered with the forms above.

A thread may also start the skill itself, with the Skill tool, where the user or its prompt asks for
it by name, as the first line of an executioner's handoff does and `/execution-runbook` does for its
own thread, or where the user asks in their own words that the thread be made ready for a
compaction, which is `now`. It is the same run: the thread's id and the skill's folder are filled
in, the measure is pre-approved, and the harness attaches the text again after a summary (tested
2026-12-03 on Claude Code 2.1.334). A thread never starts it on its own judgment, whatever its
context holds. Run again with no size, typed or started, it keeps a minimum that was given, and
works out the default again where none was.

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

With no size given the minimum is 400,000 tokens, on any model. A thread that resumes lean, at some
100,000, then has 300,000 tokens of work ahead of it before the next pause, which would have carried
the milestone replayed below, 434,000 tokens of growth, to its end with one pause or, its end being
near, none. A second milestone's thread, the first to run under this default (2026-12-04, Fable
5.2), bore that out: 38,600 tokens at its start and some 170,000 a minute later, its plan and the
code read in, it passed 400,000 after 35 minutes, worked on, its last steps being near, and closed
at 472,793 fourteen minutes later, never summarised. The measure prints the minimum, worked out from
the harness's settings as they stand, so the skill's text holds no arithmetic.

The harness's own limit is set as far off as it goes, and the skills say what to type. The harness
summarises a thread without asking at its line, some 33,000 tokens under its auto-compact window,
wherever the thread then is: in the middle of a step, with nothing put on file for it. That summary
is what the rule keeps a thread from, since it loses state and comes at no moment the thread chose,
so the window wanted is the largest, a million tokens, whatever the minimum: `/autocompact 1m`,
typed once in a window on the model, which is saved for that model in the user's settings and puts
the line at about 967,000. It is the pause that keeps a context to a moderate size, and not the
window: the state is put on file on purpose, the thread pauses at a moment that suits the work, it
is compacted, and it goes on from the file. Wherever a skill measures a thread whose window is under
a million, it gives that command to type: `/compact-prep` with its first line and again where the
minimum is passed, the executioner and the guide above their Clear line, and the executioner in a
milestone's handoff, for the model the fresh thread runs on (a step may add 67,000 tokens before the
next measure, the largest measured being 68,231, which is the room the hook keeps under any line).
The setting is each model's own and each machine's, so it is checked every time and never assumed: a
window raised in a thread on Fable leaves Opus where it was, and a machine left on the default has
400,000, which Claude Code sets, and recommends, for a model whose own window is a million tokens,
as Fable's and Opus's are.

That default did not serve a long thread. Its line is about 367,000 (Claude Code's documentation,
2026-12-04; 368,332 measured that day on Fable and 369,185 the day before on Opus), which holds a
minimum to 300,000 and leaves a resumed thread 200,000 tokens of work or less before the next reset,
and the milestone's thread it caught unprepared (2026-12-04) was back at 130,000 once it had read
its files in again, 170,000 short of that minimum. A window between the two, as 600,000, only moves
the same harm to where a thread that works on past its minimum meets it. With the line a million
tokens off, what keeps a thread from filling the window is the rule itself: past its minimum a
thread works on only where little of its work is left, and from 100,000 past it the hook says that
the pause is due whatever is left but the closing report. Under a window that leaves a minimum no
room, the thread is taken as past its minimum from 67,000 short of the line. `autoCompactWindow` in
a project's settings sets the window for one project. The harness's own compaction is not turned
off: with auto-compact off, a thread that reaches its model's window stops there on `Context limit
reached`, mid-step, until `/compact` or `/clear` is typed.

What the size costs is known, and is not what decides it. A context is read again at every round, at
the cached rate while the cache is warm: $0.20 a million tokens on Fable 5.2 and on Opus 5.5 alike,
which is 0.025 and 0.05 of their input prices, and 0.1 of it as a rule (Anthropic's price list,
2026-12-04). A pause costs a summary, then what the summary leaves and the files read back in, both
written to the cache anew at twice the input price on the one-hour cache a subscription's main
thread uses, $16 a million on Fable and $8 on Opus. One milestone's thread, replayed (2026-12-04:
Fable 5.2, 63 requests and 434,000 tokens of growth, summarised once by the harness at 368,332 and
back at 130,000 once it had read 62,000 tokens of files in again), in input-token equivalents, with
the output left out as the same in every row:

| The thread pauses | Pauses | Cached read at 0.025 | at 0.05 | at 0.1 |
|---|---|---|---|---|
| never, and ends at 473,000 | 0 | 100% | 100% | 100% |
| past 250,000 | 2 | 119% | 104% | 88% |
| past 300,000 | 1 | 106% | 97% | 87% |
| past 350,000 | 1 | 104% | 93% | 82% |
| past 400,000 | 1 | 105% | 95% | 85% |
| past 450,000 | 1 | 115% | 110% | 105% |

By price alone that thread was cheapest never summarised at Fable's rate, and with one pause near
350,000 at Opus's; a pause near its end was the worst of them, as the last row shows, since nothing
is left to earn the reset back, which is why a thread with little left works on. In general a thread
that pauses at P, resumes at R and grows g tokens a request costs least where P less R is the square
root of 2g(R + K/r), K being what a reset writes and r the price of a cached read: with a resume of
90,000 and 7,000 tokens a request, about 440,000 on Fable and 340,000 on Opus. A minimum of 400,000
costs within two hundredths of either, so the one size is held on both models: they differ in what a
reset costs, and in nothing the rule turns on. What a resume reads decides more than the size does:
each token of it is written to the cache anew and carried to the thread's end, so the note names no
more than the work left needs (the replayed thread read back everything its prompt had first had it
read, 62,000 tokens, and resumed at 130,000 where the summary alone left 68,000). And all of it
holds only while the cache stays warm: a thread that waits past the cache's hour holding 500,000
tokens writes them all again at its next round, which is why a wait is prepared for and the
harness's idle compaction left on.

A larger or a smaller minimum is the user's to give, as `/compact-prep 500k`; the window wanted
stays a million.

A minimum also follows the resume. It counts on a thread that begins its cycle's work lean, at about
100,000 tokens, and so has the rest of the minimum to work in. A thread that had to read more than
that back in has its minimum raised by the excess, so that the span of work between two pauses stays
what the minimum meant, and a thread whose resume has grown is not paused again and again with
little done between. The thread says where its work begins: after a summary it reads its note and
the files that names, then measures once before its first step, with `--resumed` on the measure's
command, and the hook counts from that size. Only a measure so marked counts, since a thread
measures at other times too. A guess from the tool calls was tried and dropped, since a thread reads
as much by `cat` and `grep` as by Read, and the guess ran some 75,000 and 90,000 tokens high on the
two threads whose reading in could be told from their work. A marked measure taken late counts for
150,000 past the cycle's first request at most, and a thread that marks none keeps its minimum as it
is. The raise stops at 900,000, 67,000 short of the furthest line, so a thread ends on a full window
only where its resume leaves nothing else. The first lever stays the resume itself: wherever the
hook raises a minimum it says so, and the next pause's note names less to read.

A minimum follows the first file too. It counts on a thread that begins to write early enough to
reach a whole point by it, and a thread that reads and designs long does not. Of five milestone
threads (2026-12-04) four wrote their first source file at 213,000 to 318,000 tokens and reached a
whole point 118,000 to 260,000 on, one of them paused at 428,000 with its build done and its tests
passing; the fifth wrote its first at 347,000 and was paused at 404,000, part-built and with no test
written. So a minimum is raised to 150,000 past the size at which the thread wrote its cycle's first
file, to the next 5,000, where that is more: the four keep what they had, and the fifth would have
had until 500,000. The hook reads that file from the transcript, which asks nothing of the thread:
the first written by Write, Edit or NotebookEdit, or by a shell command that sends a here-document
to a file or rewrites one in place, that is neither under `~/.claude` nor in a temporary folder, a
note and a scratch script being no part of the work. A shell command is read by its words, so the
mark may fall early and the raise be the smaller. A thread already past its minimum when it writes
its first file keeps the minimum it was told, a design on file being a whole point too, so the raise
is never more than 150,000.

The line 33,000 under the window, the one-hour cache and the idle summary are the same on Fable and
on Opus, as measured: one machine's transcripts show the idle summary 22 times on Opus and 20 on
Fable (*The limits*). The hook reads the model from the thread's last request at every measure, so a
thread that changes model is held to the new one's line at once. What it cannot help is a thread
already past the line that a new model, or a window just lowered, gives it, which the harness
summarises at its next request: `/compact-prep now` comes first there, and a window is lowered while
no thread on that model is past its new line. A change of model also writes the whole context to the
cache again, whatever the window, a cache being one model's own (measured 2026-12-04: a thread moved
from Fable to Opus at 317,877 tokens wrote 298,068 of them for one reply), so a thread is moved at
its start, or just after a compaction or a clear.

The earlier default of 300,000 was measured on the run this skill comes from (2026-12-03), under the
harness's line of 367,000: a thread that held between 109,000 and 200,000 tokens once it had
resumed, whose context grew by a median of 11,000 tokens from one whole point to the next and by
more than 100,000 in 8 of 280. At 300,000 it would have worked about 170,000 tokens between a resume
and the next pause, with the harness's line ending 1 stretch of 20 first; the measure reads low
besides, by under 6,000 tokens as a rule and 19,000 at most against the harness's own count. A
minimum at or past the harness's line never brings a pause, since the harness summarises first.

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
  line, and an event from inside a subagent it leaves alone. A rule line with no number, `minimum
  tokens, the default.`, it reads as the default: one thread wrote its line so on 2026-12-04 and was
  watched by nothing until the hook read it. The thread measures once itself after any summary and
  before a turn that ends on a wait, and the hook answers that measure; where no answer comes, the
  hook is not running, and the thread measures at each whole point as it did before there was one.
- Past the minimum it puts its state on file at once, since the harness may summarise it before a
  whole point comes, and pauses at the first point where its own step is whole, nothing in flight
  needs it before it ends, and no exchange lives in the context alone. Where only its last steps and
  its report are left it does not pause, and works on with its state kept current. Before a wait for
  the user or another thread, from 200,000 tokens up, it brings the state current, since the harness
  summarises a thread of that size once it has sat idle for about 54 minutes.
- Where a turn ends with a piece of the thread's work finished and on file, and the context within
  100,000 tokens of the minimum, it ends on the request for a compaction before the next task: that
  task would carry it past the minimum part-way, and a pause between two tasks loses nothing in
  hand. A thread with more of its own work to do ends its turn there too, once a piece of it is
  finished and its state current, unless little is left (2026-12-04: a milestone's thread told so at
  334,000 tokens, its rules built and tested, paused between its two halves and resumed at 82,000;
  at its next such point, 25,000 under the minimum, it had patched its note by a script, which the
  hook did not then take for the note's write, was told nothing, and was paused 44,000 tokens on
  with its measurements part done). Further under the minimum it asks for none, since a reset there
  about pays for itself in tokens and no more (measured 2026-12-04: one made at 226,214 tokens spent
  some $1.30 and saved some $1.10 over the 37 requests that followed) while it costs the user a step
  and the thread a lossy summary each time; the hook's answer to the thread's measure says which
  holds. The prompt goes with the request, to send alone or with the next task under it, since the
  hook brings the thread back to its note only with its first tool call after the summary.
- Before any summary, the harness's or one the user typed without a pause, the hook is set to have
  the summary point to the note and, where the note holds no state yet or was last written a quarter
  of an hour ago or more, state in full what the thread has put in no file, though the harness has
  not been seen to run it then (*The limits*); after any summary it tells the thread to read the
  note, with the first tool call that follows, so that the rule comes back where this skill's text
  does not. Asked
  while it is mid-step, it says what it finishes first and about how long, writes its state at once,
  and pauses at the step's end.
- At a pause it writes down what only its context holds, records what is in flight with how to read
  each result from disk, and checks the real state with read-only commands. A thread that keeps its
  state in a file of its own, a plan, a ledger or a handoff, brings that file current, and its note
  names the files to read and their order; a thread with none keeps its state in the note, under the
  paths of what its prompt had it read first, a plan's sections or a handoff's files, which a resume
  reads again. A state file kept in a scratchpad or another temporary folder is moved beside the
  note first, once, where a reboot does not reach it.
- It writes no line for `/compact` to carry: everything such a line would hold is in the files,
  the report is the last thing the summary reads, and the prompt sends the thread to the files
  whatever the summary says. A line of the user's own after `/compact` still steers the summary,
  within the editor's limit on a paste. The VS Code extension marks a paste of more than 800
  characters, or of more than two line breaks, as pasted text (`u_e` in its `webview/index.js`, the
  same in 2.1.335, 2.1.336 and 2.1.337, read 2026-12-05); Claude Code wraps what is so marked in
  `<pasted_content>` tags, and a command at the head of it is not run. An earlier form of this skill
  gave the user a line to paste with the command: `/compact` ran with 504 and with 579 characters
  after it, both on file, and at about 1,000 it reached the thread as a message (the user,
  2026-12-05: "It worked to just over 500 characters, but not 1000"). That machine's transcripts
  agree: of 67 wrapped pastes none is within both bounds, the shortest of those with at most two
  line breaks being 1,498 characters, and of 332 commands that ran none carried a line break or more
  than 579 characters. What a command typed by hand does with a long paste after it is not
  established, and nothing rests on it. So the skill gives nothing to paste with `/compact`, a
  thread under the rule answers a `/compact` that arrives as text in one line and acts on nothing in
  it, and the executioner's skills give every command as one line in its own block: a block to be
  pasted as a command is one short line, 77 characters at the longest in this project's transcripts,
  and a long prompt opens with a sentence that has the thread start the skill by its name. The hook
  checks it as each turn ends: a reply whose fenced block opens with a slash command and holds a
  second line, or runs past 800 characters, is sent back to its thread to be given again, the
  command alone in one block and the rest in a second. That rests on the harness running a skill's
  hook for `Stop`, which has not yet been seen: the first such run of a thread leaves `Stop first`
  in `summaries.log`.
- The report goes to the user and to no other thread: a message about a pause would start a turn in
  the thread that got it, with nothing for it to do. A thread that reports to another when its work
  is done, as a plan's milestone thread does, sends that report as its prompt says.
- While paused it builds on nothing that arrives: a task's notice or another thread's message is
  recorded, what frees something another thread waits on is done, and the last lines are given
  again. Its own prompt arriving before any compaction is no word to carry on: it is answered in
  one line, and the thread stays paused.
- After any summary, the user's or the harness's, the thread reads its note first, and takes a
  file over the summary where the two disagree. Where the harness compacted before a pause the
  thread had announced, it says in one line that no `/compact` is due; and a `now` that finds
  the thread just compacted prepares nothing and says so.

## The limits

- **The hook lasts as long as the thread's process.** The harness runs a skill's hooks from the
  skill's start until the thread is left, by an exit, `/clear` or `/resume` (its documentation,
  2026-12-04), so a restart of the process, as when the editor is reloaded, ends the measuring. The
  thread finds out at its next measure, which no hook then answers, measures for itself from there,
  and says that `/compact-prep`, typed again, brings the hook back. A thread reopened after a
  restart may meet a summary first: where its cache has gone, the harness compacts it before its
  first message, under `Resumed from a summary to save usage` (Claude Code 2.1.336, read
  2026-12-04), in a process where no hook runs and this skill's text does not come back. So in a
  thread reopened after a restart, type `/compact-prep` before anything else: it starts the hook
  again and has the thread read its note. The hook is there because the
  rule did not hold while it rested on the thread remembering to measure: on 2026-12-04 a
  milestone's thread under the rule measured once in 37 minutes, passed 300,000 unnoticed, and was
  summarised by the harness at 368,332 with nothing on file but the rule. The hook's script is
  tested on that thread's transcript, where it speaks at the first request past the minimum, seven
  minutes before the harness's summary, and it was seen live the same day: started in a running
  thread, it answered that thread's next measure, and still did after a `/compact`, the process
  being one throughout. Around a summary only its tool-call hook has been seen at work: the first
  typed `/compact` watched under the rule (2026-12-04, Claude Code 2.1.335, a thread of 459,517
  tokens summarised to 25,750 in 94 seconds) left no trace in the transcript of the hook's
  `PreCompact` or `SessionStart` run, and no line of theirs reached the thread, while the hook
  answered the first tool call after it. A second typed `/compact` the same day (279,807 tokens to
  65,934) left no line in the hook's log at all: the hook said nothing after the two tool calls of
  the first reply that followed and answered the next call, six seconds later, though its script,
  run on the transcript as it stood at those two calls, says the line. The cause showed in a
  milestone's thread the same day: the harness at times runs the hook before the request its call
  belongs to is written to the transcript, so that the run sees the thread one request behind (three
  of that thread's five lines gave the size of the request before). So the line that sends a thread
  back to its note is said by the first run of the tool-call hook to see a summary, once, at up to
  five requests after it, and with only the size it summarised where the request the call belongs
  to is not on file yet; a third typed `/compact` (246,551 tokens to 68,090) had it from the first
  tool call after, the read of the note. Each event that shows the hook a summary is one line,
  naming the event, in `~/.claude/plans/compact-prep/summaries.log`: after that third compaction it
  held the tool call's line alone, so at a typed `/compact` the harness runs neither of the other
  two for a skill, and nothing in the skill rests on them (whether it runs them at a summary of its
  own is still to be seen there); `/hooks` lists all three once the skill has started.
  The harness brings a skill's text back after a summary as it stood when the skill was started, and
  not as the file then is: a thread takes a changed text up only when the skill is started again,
  and the sizes it is held to are the script's, read at every call. A hooks block the harness cannot
  read costs the skill its `allowed-tools` with its hooks (Claude Code 2.1.335), and the measure is
  then asked about in a permission mode that asks.
- **After a compaction the rule rests on what comes back.** That is this skill's text, which the
  harness attaches again after a summary (the most recent run of each skill, to its first 20,000
  characters, under a line that says it was cut short; `SKILL.md` puts what a run of the command
  does once, the argument and the turn, last, and the cut, which falls inside those two, takes
  nothing the standing rule needs), and on the note. The text does not
  always come back: on two projects it was missing after 5 of 21 compactions. The likely cause is a
  restart of the thread's process between the skill's run and the compaction, as when the editor is
  reloaded: tested 2026-12-03, the text came back where the run and `/compact` were in one process,
  typed or started by the thread, and did not where the thread was resumed in a new process between
  them; four of the five misses show signs of such a restart in that stretch, and the fifth is the
  next compaction of a thread that had already lost the text. After the user's `/compact` the prompt
  then brings it back by way of the note, which gives its path; after a compaction of the harness's
  own the hook's line does, where the hook still runs, and where it does not the rule has lapsed
  until `/compact-prep` is typed again, which sets it at any time, keeps a minimum that was given,
  and is worth doing after a restart.
- **The hook can be a request late at the pass.** It speaks after a tool call, and where the first
  request past the minimum is a turn's last reply, which makes none, it says nothing then: the
  thread hears with the next tool call it makes. So does a thread whose passing request the hook
  ran ahead of (above). What the hook has said it claims, with an empty file in the system's
  temporary folder for the thread, its cycle, its minimum and each 25,000 tokens past it: the line
  comes once however many tool calls a round makes, and a pass is not lost between two runs that
  see different requests, as it could be while the hook compared a thread's last two requests.
- **Each measure is a command.** It is pre-approved for the turn the skill opens. In a thread
  whose permission mode asks about each command, later measures are asked about too; the thread
  then says once which command the rule needs allowed.
- **In a permission mode that asks, a start by the thread and the note's write are asked about.**
  The start, because the skill names tools of its own: `Skill(compact-prep)` in the settings' allow
  list lets it go unasked, and so does the same entry in the `allowed-tools` of a skill that starts
  it, as `/execution-runbook` has it; a start with a size, as a run's minimum gives a milestone's
  thread, takes `Skill(compact-prep *)`, Claude Code's form for a skill started with arguments. The
  write, because the note is under `~/.claude`, a protected folder that no rule pre-approves a write
  in. Auto mode asked about neither (tested 2026-12-03). In plan mode nothing is set, since a thread
  there may write its plan file alone.
- **A compaction the harness makes under the minimum finds nothing prepared,** as it does for a
  thread left idle: once a thread of 200,000 tokens or more has sat for nine tenths of its cache's
  hour, 54 minutes, the harness writes a summary while the cache still reads cheaply, and the next
  turn opens from it, on `Compacted using a summary written while you were away`, where the cache
  has gone by then (Claude Code 2.1.336, read 2026-12-04). Most of the harness's own summaries come
  this way: of the 45 that one machine's transcripts record up to that day, 42 were of this kind, 22
  on Opus and 20 on Fable, of contexts from 204,000 to 516,000 tokens, and 3 came at the line. It is
  not to be counted on either: on two projects it came in 13 of 44 waits of fifty minutes or more
  between 200,000 and 300,000 tokens and in none of 93 under that size (2026-12-03), and it does not
  come where the machine slept through the 54th minute or the account is near a usage limit. So a
  thread past that size brings its state current before it waits, which is all it can count on: the
  hook is set to have such a summary state what the note does not hold, and has not been seen to run
  for one. The thread then says in its next reply that the harness summarised it, as the hook's line
  after such a summary tells it to: one of 222,484 tokens, summarised after three idle hours with
  its note current, went on from the note at 60,756, and the user, who saw only the harness's
  banner, came to report the summary (2026-12-05). `"idleCompaction": false` in Claude Code's
  settings stops the idle summary, at the price of a whole context written to the cache again after
  a long wait, and `CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS` moves its size, never under 100,000.
- **A step longer than the room under the harness's line overruns it,** as one stretch in 20 of the
  first measured run would have at 300,000, and one request of the replayed thread grew its context
  by 68,000 tokens. The harness then compacts first, its summary told by the hook to state in full
  what no file holds, and the thread resumes from the files as they stood when it passed the
  minimum, or at its last whole point since.
- **The thread reads the size's form itself,** there being no script of the skill's own; the
  `Watching:` line gives the size back in full, so a misreading shows at once.

## With the other skills

- `/executioner` puts every milestone's thread under the rule: each milestone's block opens with one
  line, the same at every handoff, that has the thread start this skill before its first read where
  the project has it, and work on without it where it has not. The thread pauses in its own window,
  and nothing is owed in the executioner's, where a "Continue" on a paused thread is answered with
  what to type there and no review. A project without this skill runs as before, and a run goes
  without it on the user's word to the executioner, installed or not, as suits a run left
  unattended, where a paused thread would wait. The reason is a measurement: on two projects 13 of
  14 milestone threads passed 300,000 tokens and 8 were compacted, 17 times in all, 6 of them by the
  harness unasked (2026-12-03). It also checks the harness's auto-compact window for each model a
  milestone runs on, and has the `/autocompact` that sets it typed in the fresh thread before the
  prompt is pasted.
- `/executioner-guide` puts the same line above a milestone it has run out of order.
- `/execution-runbook` writes that line into the plan's §0, says in its report whether this skill is
  installed, and starts it for its own thread before its survey, outside plan mode: its three
  measured runs ended at about 370,000 to 580,000 tokens, each at or past the harness's line.
- The executioner's and the guide's own threads are not put under it. They keep their Clear line,
  which says at every message whether their window may be cleared and what its context holds, read
  with the same script: a clear suits those two, since the plan file is their whole state, and a
  pause asked for there names the clear as the better route. What they share with this skill is the
  harness's idle summary, which reaches them more than any thread, and for it each carries the same
  script as a hook of its own (`tail.mjs --watch executioner` and `--watch executioner-guide`): it
  has a summary point to the skill's file, the plan and the thread's own last message, and tells the
  thread to read them again after it. This skill is for a thread that works long between replies, or
  holds what a clear would lose. It shares the executioner's `tail.mjs`, which leaves a typed
  `/compact-prep` out of what it takes for a thread's first message.
- `/commit` is never run under it: it is the first thing in a fresh thread and ends with its
  release, and none of 92 such threads on two projects was compacted, 6 of them having passed
  300,000 tokens (2026-12-03). A pause in any other thread commits nothing, and an uncommitted
  change is recorded by its paths for the resume.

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
