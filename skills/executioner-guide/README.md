# executioner-guide

An `/executioner-guide` skill for Claude Code. It makes the thread it runs in the companion of an
executioner: the thread the user thinks in while `/executioner` runs an execution plan written by
`/execution-runbook`. It answers the user's questions about the plan, the code and the libraries
the work builds on, from the tree and their sources; on the user's word it expands or changes the
plan, writing each addition in the plan's own shape with every cross-reference carried, and tells
the executioner what changed; and where the user asks, it audits the code, a milestone thread's
report or the run so far, reporting without fixing. It changes nothing but the plan file and its
archive, where the finished milestones' records are kept out of every thread's context, marks
no milestone's state and restates no step; the milestones' prompts are the executioner's to hand
over, and the guide writes a prompt only where a change cannot wait for the plan's order: a
redirect for the executioner, mid-flow or at its next turn, or the first message of a fresh
thread.

It is the generic form of a thread that stayed open beside the executioner running one of the two
plans this workflow comes from: the thread that had guided the plan's setup. Over that run it
answered design questions from the tree and the installed libraries, audited the code's
architecture when asked, surveyed what else the renderer could draw, and wrote nine milestones
into the plan on the user's word, each with its decision, its seams, its acceptance and its prompt,
renumbering the release each time, while the executioner ran the earlier ones; it told the
executioner what it changed, left the milestone in progress alone, and never touched the tree.
This skill carries that practice.

## Install

Link the folder into the project, or copy it there where the project adds rules of its own, and run
`/executioner-guide` in Claude Code from the project's directory: in the thread that laid out the
source plan or wrote the execution plan, with nothing after the command, or as the first message of
a fresh thread, with the plan's path after it. The executioner skill goes beside it, as a link or a
copy of the same kind, since the guide reads other threads' transcripts with the executioner's
script. A link runs the skill as this repository has it, with no copy to keep current, and is kept
out of the project's history.

Run these from the root of this repository, the Claude-Skills clone, not from the project.
`/path/to/project` is the root of the project that gets the skill:

```bash
mkdir -p /path/to/project/.claude/skills
ln -sn "$PWD/skills/executioner-guide" /path/to/project/.claude/skills/executioner-guide
echo .claude/skills/executioner-guide >> /path/to/project/.git/info/exclude
```

With `/link-skill`, the three lines are one command: `/link-skill executioner-guide
/path/to/project` from the clone, or `/link-skill executioner-guide` from the project; both
skills go in one run as `/link-skill executioner executioner-guide /path/to/project`.

A copy, for a project's own version, also from the root of the Claude-Skills clone:

```bash
mkdir -p /path/to/project/.claude/skills
cp -R skills/executioner-guide /path/to/project/.claude/skills/executioner-guide
```

A link or copy at `~/.claude/skills/executioner-guide` works in every project but is not
recommended: it runs in place of any project's own `executioner-guide`, which would then need a
name of its own; the repository's [Install](../../README.md#install) says when it suits.

## The thread's name

The guide and the executioner reach each other by their threads' names, so each skill names its
thread: the executioner `executioner`, the guide `executioner-guide`. A thread's name is set by the
user, with `/rename <name>` typed in the thread or `claude --name <name>` when it is started, and
the setup message of each skill opens with the `/rename` to it, in a block of its own to copy and
paste, where the thread's name is anything else. Two runs on one machine take different names, and
the executioner settles them: it records
the run's two names in the plan's §0 at its setup, the guide goes by them, and the guide's setup
asks for the `/rename` to its own only once they are recorded, so that a guide set up ahead of the
executioner is renamed once. Until a window is renamed its thread stands in the listing under the
title the harness gave it, so a listing without a name shows that no thread bears it, and never
that the other thread is not open: each setup message says what is listed and no more. A ref, the
mark the listing shows beside each name, is never written into the plan, a prompt or a message,
since a restart of Claude Code gives every thread a new one and a name is kept. A message the guide
cannot deliver goes into its reply as a fenced block for the user to paste into the executioner
thread, and the executioner re-reads the plan's progress table at the start of every turn, so the
file carries a change whether or not the message arrives. A message between threads in different
permission modes is held in the receiving thread for its user's approval, and one left unapproved
expires, so the guide reports a message as sent, never as read; in the same mode nothing is held,
and a redirect is acted on as it arrives.

## How it runs

The skill runs by hand only, on the model and effort the user sets, and its setup message says what
its work calls for: the strongest model the account has, Fable at high where available and otherwise
Opus at xhigh. What reaches the guide is what the run's other threads did not settle: the issues a
run exposes, a decision the executioner has put to the user, a question from the executioner or from
a thread the guide prompted. The stronger model costs little here because the guide's replies are
few: much of what its thread costs is the context written again by a reply that comes after an idle
hour, which is what the Clear line keeps small. The effort is judged by the request: on Fable, xhigh
for one that designs a pipeline milestone or audits a whole tree, and high otherwise. A request that
calls for xhigh at a lower effort is not begun: the reply names the setting and waits for the user's
`continue`, or for their word to go on as set, a change of effort writing nothing to the cache
again. A thread keeps one model from its first message to its clear, since the first reply after a
change of model writes the whole context to the cache again: the model is set before the command, in
a fresh window and in a cleared one, the Clear line naming it, and where the setup finds the thread
on a weaker one it says to change it then, while the context is at its smallest. A model is never
changed for one request and changed back. A family's name means its newest release, never a version,
and a thread that finds itself on an older one says so in its setup message, since a picker that
lists two releases can leave a window on the older. Max is never dictated. It ends no message with a
`Pending` or a `Next turn` line and never adds a "Current step" section: the executioner restates
the user's steps, in the `Pending` line each of its messages closes on, and a step restated here
drifts from the one the executioner holds. Every reply ends with one line on the thread's standing:
what is still out and whom it waits on, or, word for word, that nothing is pending and the thread
has wrapped up and waits for the user's next word. Where the reply holds something that is the
user's to weigh or to act on, a choice the guide has made in it that they may overturn, a question
it poses or something it asks them to do in the window, the line first opens `Read above:` and says
in a sentence what the reply is and what in it is theirs, and the standing follows. The end of a
reply is where the user looks first on coming back to the window, and under such a reply a line that
says only that nothing is pending is read as a reply with nothing in it. A reply that leaves nothing
to them, a setup's, a plain answer or a review that changes nothing, ends on the standing alone, as
a reply of a single line does: a line that sends the user back to a reply that asks nothing of them
takes attention it does not need, and takes from the words that say the thread is done. A trial's
thread that is still out is named in the standing with the model and effort it runs on, since a
window reopened after a restart of Claude Code comes back at the effort the settings hold for its
model, and that line is then what it is set by. Above it, a line opening `Clear:` says whether the
thread's window may be cleared, and where it may, a fenced block under the line holds the command
that brings the guide back. A prompt it writes for a fresh thread goes out as the executioner hands
a milestone's over, the model and effort on the line above the block, as a milestone's Model line
gives them, and a milestone run out of order under the lines the executioner opens a milestone's
block with: the one that has its thread start `/compact-prep`, in the words the plan's §0 gives, and
the paragraph that gives the effort its work is set at and has it check its own wherever the user,
or Claude Code after a restart, starts a turn in it; a prompt for the executioner names none.

A clear, `/clear` in the guide's window followed by `/executioner-guide <plan path>`, starts the
guide fresh from the plan in the same window, which keeps its name and the ref the listing shows
beside it; the thread gets a new transcript and scratchpad, and loses its recall and its
scratchpad's tools, which is why a clear waits until nothing is out. The Clear line gives that
command with the plan's path written out, to copy before `/clear` empties the view, so that the path
never has to be remembered or looked up, and, where the reply holds something that is the user's to
weigh or to act on, says to read the reply above it first, which a clear takes off the screen
too. It gives the size of the thread's context as well, in tokens, with how
many of them a clear would shed, which is what the context holds above what its setup read. A clear
spends one setup, written to the prompt cache at twice the price of fresh input; what it sheds is
saved at every request after, and in full at every reply that comes after the cache's hour has
lapsed. So a clear is worth making once it would shed 100,000 tokens or more, about what a setup
reads, which the line then says, with the command. Under that it gives neither, since a line that
allows a clear and gives its command reads at a glance as an instruction; a clear there still serves
before work that shares nothing with what the thread holds, and the command is the user's to ask
for, but it is not offered after every topic, since the readings a topic has built up are what its
next answer stands on. A summary is no reason for one: the harness summarises a thread of 200,000
tokens or more once it has sat idle for 54 minutes, as this one sits between questions, and a hook
the skill carries, the executioner's `tail.mjs --watch executioner-guide`, then has the thread read
its skill's file, the plan's table and its own last reply again, which makes it exact for a fraction
of what a clear would write; from that size up the line says that the harness would do so. A summary
the harness made unasked the thread says to the user in the first line of its next reply, with the
size it summarised, since the user sees only the harness's notice. A restart
of Claude Code is a reason for one: the hook lasts as long as the thread's process, and a thread
reopened after a restart may be compacted before its first message with nothing to send it back to
its files. The hook answers each measure the thread takes for its Clear line, so a measure that goes
unanswered shows the restart, and the line then says that a clear is worth making, since `/clear`
with the command brings the skill and its hook back. The setup itself reads the plan by its parts
and never whole, leaving a milestone's section until a request touches it, those sections being most
of a long plan. Where a clear would shed under 100,000 tokens, or the context holds less than its
setup read, as after a summary, the line says instead that there is nothing to gain yet and gives no
command, as in the reply that ends a setup. Work the user wants carried across a clear does not hold
it back: it is written to a file in the scratchpad, and the command names it after the plan's path,
so that one paste brings the guide back and hands it the work, whatever the context's size; the line
stays one line, far under the 800 characters past which a paste reaches a thread as pasted text and
its command is not run. The executioner's own Clear line says when its window may be cleared. Where
the auto-compact window for the thread's model is under a million tokens, the size script also gives
the sentence that has the user paste `/autocompact 1m`, which the reply puts above the Clear line
with its command in a block of its own, pasted once in this window, unless the run goes without
`/compact-prep`: the setting is the model's, for every thread on the machine, and a milestone thread
with no rule to pause it would then run on to a full window.

Its `allowed-tools` pre-approve, for the invoking turn, read-only git, the listing of and messages
to other threads, and the executioner's scripts; the later turns run under the thread's permission
mode. The default or auto mode suits it, since its backups, edit scripts and trials run in the
scratchpad directory the harness names; plan mode suits a thread that only answers questions: it
holds the thread to reads, and asked there for anything that calls for a write, a change to the
plan among them, the guide says that plan mode is on and begins nothing. The plan's folder,
`~/.claude/plans`, is a protected one that no rule pre-approves a write in: an edit there is judged
by auto mode's classifier and asked about in a mode that asks. The skill never asks for anything
that changes the repository: a milestone thread or a `/commit` thread may be working in the tree at
any moment, and the tree is theirs.

Without a path, the skill guides the execution plan the thread holds: the one `/execution-runbook`
wrote in it, or the one written from the source plan the thread laid out. A thread that holds
neither is asked for the path, with the execution plans under `~/.claude/plans` listed newest
first. The thread that laid out the plan is the best guide while it still holds the design's
reasons, until its context is summarised or cleared; a fresh one reads them from the plan.

## What a turn does

1. **Setup**, the first turn. The plan is read by its parts and never whole, its archive left
   unread, a milestone's section being read when a request touches it; the thread's name is read and
   the `/rename` given, in a block, where it differs from the one the plan's §0 records; the tree's
   tip is confirmed against the plan's progress table with read-only git; the message says what the
   thread does and does not do, then answers what was asked or sits.
2. **A question** gets an assessment from the tree and the sources, with the files and functions
   named, and no change: a change waits for the user's word.
3. **"Add to the plan"**, a change or a brief: the state is re-read from the file; the change is
   designed on readings of the tree and the libraries' sources, with trials in the scratchpad
   where a claim can be tried; every open choice is settled and named as the thread's, for the user
   to overturn; the change is written in the plan's own shape, a dated decision, the design
   paragraph, the milestone with its seams, acceptance, model, fenced prompt, commit and
   executioner line, and the additions to the verification, the left-out list and the risks; the
   release milestone and every cross-reference are renumbered; the file is checked by grep, with
   the milestone in progress diffed against a backup to show only the forced cross-reference; the
   tree is confirmed untouched; the executioner is told.
4. **An audit**, where asked: the code's architecture, a milestone thread's report read from its
   transcript's tail with the executioner's script, or the run so far against the tree; findings
   with their evidence, fixes none, the verdict the executioner's.
5. **A prompt**, where the plan's order would carry a change out too late or the user asks for
   one: a redirect sent to the executioner by message mid-flow, which reaches it even while it
   works; or a fenced block in the reply for the user to paste, into the executioner thread as
   its next move or into a fresh thread as its first message, for a trial or a milestone run out
   of order, a fix becoming a milestone first, with the executioner told; never the next
   milestone handed over in the executioner's place.
6. **A message from another thread**, or the user's `answer executioner's message`: answered by
   message, recommending what the user has agreed to or would, and reported in the reply.
7. **The end**: when the plan's progress table records the plan closed, the guide's work is done,
   and the executioner's closing message closes this window with its own.

## With the other skills

- `/executioner` runs the plan this thread guides. The two threads reach each other by name; the
  executioner reads the guide's changes from the file at its next turn and names them in its
  message, and judges every milestone, the guide's additions included, by the plan's acceptance
  checks. A redirect the guide sends the executioner by message, or writes for the user to paste
  at its next turn, opens `From executioner-guide:` and is read there as the user's word,
  released by their approval where the harness holds it; a fresh thread the guide prompts
  reports in the plan's shape, and the executioner holds its next handover until that report.
  The guide reads other threads' transcripts with the executioner's `tail.mjs`. A question the
  plan and the branch answer, where the run stands, what a step asks, which model runs it, the
  executioner answers in its own window; what needs the code read, a measurement, a change to
  the plan or an audit comes here, which keeps the executioner's context for the flow.
- `/execution-runbook` writes the plan in the shape the guide's additions follow: a milestone the
  guide adds carries every paragraph the runbook gives one, and the plan's §0 names the guide
  thread.
- `/commit` releases each milestone. The guide never runs it and never edits the tree while it
  runs.
- `/compact-prep` is started by every milestone's thread on the first line of its block, and a
  milestone the guide has run out of order goes out under the same line, in the words the plan's §0
  gives, unless §0 records that the run goes without it, so that it too pauses for a compaction at a
  whole point with its state on file. The paragraph that follows that line in a milestone's block,
  the effort the thread's work is set at with the check of it, goes into such a block too, and
  under `/compact-prep` the thread keeps it in its note, where it outlasts a compaction. The
  guide's own thread is not put under it: its Clear line,
  and the carry-over of work across a clear, serve a thread whose state is the plan file, and it
  carries the executioner's script as a hook of its own for the harness's summaries.

## Keeping a copy current

This repository is the baseline; a project that links the skill runs the baseline itself and needs
none of this. The frontmatter's `metadata.baseline` is the date of the baseline a copy was adapted
from. A copy has nothing of its own but the rules a project adds, so compare the file whole, from
the root of the Claude-Skills clone, with `/path/to/project` as the root of the project that holds
the copy:

```bash
COPY=/path/to/project/.claude/skills/executioner-guide
grep -n '^  baseline:' skills/executioner-guide/SKILL.md "$COPY/SKILL.md"
diff skills/executioner-guide/SKILL.md "$COPY/SKILL.md"
```

Differences that are the project's own additions stay; the rest is drift to carry over, after
which the copy's `metadata.baseline` is set to this file's.
