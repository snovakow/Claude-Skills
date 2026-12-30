# executioner

An `/executioner` skill for Claude Code. It makes the thread it runs in the manager of an
execution plan written by `/execution-runbook`: it hands each milestone's prompt to a fresh
thread, reviews that thread's result against the plan's acceptance checks when the thread reports
by message or the user says "Done", folds the thread's corrections into the plan, hands over what
follows one step at a time, the release before the next prompt, guides what is left at the end
item by item until it closes the plan, and ends every message with the user's next step in one
short line and the effort the next turn
needs. The milestone threads send their questions here by message too, and it answers them from
the plan, bringing the user only what is theirs to decide. It reads everything and writes only
the plan file and its archive. A companion thread, `/executioner-guide`, may stand beside it for
the user's questions and for changes to the plan, which it reads from the file at its next turn,
and, where a change cannot wait for the plan's order, for a redirect sent here by message or
pasted here at the next turn, or a fresh thread started on the guide's word.

It is the generic form of the manager thread that ran one of the two plans this workflow comes
from. That thread wrote its own contract into the plan's §0, and this skill carries the contract
and the practice around it: the file is the state, reviews match evidence to acceptance, effort
switches are dictated by the flow rather than remembered, and the thread never builds.

## Install

Link the folder into the project, or copy it there where the project adds rules of its own, and run
`/executioner` in Claude Code, with plan mode off, from the project's directory: in the thread that
wrote the execution plan, with nothing after the command, or as the first message of a fresh
thread, with the plan's path after it. A link runs the skill as this repository has it, with no
copy to keep current, and is kept out of the project's history.

Run these from the root of this repository, the Claude-Skills clone, not from the project.
`/path/to/project` is the root of the project that gets the skill:

```bash
mkdir -p /path/to/project/.claude/skills
ln -sn "$PWD/skills/executioner" /path/to/project/.claude/skills/executioner
echo .claude/skills/executioner >> /path/to/project/.git/info/exclude
```

With `/link-skill`, the three lines are one command: `/link-skill executioner /path/to/project`
from the clone, or `/link-skill executioner` from the project.

A copy, for a project's own version, also from the root of the Claude-Skills clone:

```bash
mkdir -p /path/to/project/.claude/skills
cp -R skills/executioner /path/to/project/.claude/skills/executioner
```

A link or copy at `~/.claude/skills/executioner` works in every project but is not recommended: it
runs in place of any project's own `executioner`, which would then need a name of its own; the
repository's [Install](../../README.md#install) says when it suits.

The skill runs by hand only, on the model and effort the user sets, and its setup message says what
its work calls for: the strongest model the account has, Fable where available and otherwise Opus,
whatever the milestones run on and to the run's end. A milestone's model is judged for its build,
and the executioner reviews that work, answers its threads' questions as the user's word and
recommends on what it puts to the user, which is judgment whatever model built it; a review turn
that finds the thread it reviews ran on a stronger model than its own stops and says so. A family's
name means its newest release, never a version, and a thread that finds itself on an older one says
so in its setup message, since a picker that lists two releases can leave a window on the older. Its
other turns write little, so the stronger model adds little while its window is cleared as its Clear
line says, and much on a context left to grow, which every turn after a lapsed cache writes again
whole. The effort is high for the setup and from the first handoff, with the few reviews the plan
names at xhigh, and xhigh for a setup that must write §0 or reconcile the plan with the tree. Max is
never dictated: Fable at max is the heaviest setting there is, and the effort is decided from the
plan at run time rather than fixed in the skill. A thread keeps one model from its first message to
its clear: a prompt cache is one model's own, so the first request after a change of model writes
the thread's whole context to the cache again, where a change of effort writes nothing again. So the
model is set before the command that starts or resumes the run, the Clear line naming it, and is
never changed for a setup or a turn and changed back, while the effort follows the flow turn by
turn. Its `allowed-tools` pre-approve, for the invoking turn, read-only git, the scripts below, and
the listing of and messages to other threads; the later turns run under the thread's permission
mode. That mode is never plan mode: plan mode lets a thread write only the plan file the harness
names for it, which the execution plan is not for a thread that takes a run up from a path or
after a clear, and never the archive beside it. So the thread runs with plan mode off, held to its
limits by the skill's own rule, and where it finds plan mode on it says so and writes nothing
until the mode is off. The plan's folder, `~/.claude/plans`, is a protected one that no rule
pre-approves a write in: a write to the plan or its archive is judged by auto mode's classifier,
and asked about in a mode that asks. The skill never asks for anything that changes the
repository. The scripts need Node 18 or later and nothing else.

Without a path, the skill runs the execution plan the thread wrote, whether or not the thread also
made the source plan that one was written from, so one thread can lay out a plan, turn it into an
execution plan with `/execution-runbook`, and run it. A source plan with no execution plan written
from it, held by the thread or given by its path, is not run: the skill says to run
`/execution-runbook` on it first. A thread that holds neither is asked for the path, with the
execution plans under `~/.claude/plans` listed newest first. A thread that holds other work besides
the plan's making, or was continued from a summary, is told to run the executioner fresh with the
path, in a fresh thread or in the same window after `/clear`: the plan file is the state, so the
run loses nothing by moving.

## The thread's name

The thread is named `executioner`: the setup message opens with `/rename executioner` in a block of
its own, to copy and paste, where the thread's name is anything else, since the milestone threads
and the guide thread, `/executioner-guide`, reach this one by that name, and the guide is reached as
`executioner-guide`; `claude --name executioner` names a fresh thread as it starts.

Two runs on one machine take different names. An executioner whose setup or resume finds another
thread named `executioner` listed gives its run names of its own, `executioner-<run>` and
`executioner-guide-<run>`, `<run>` being the name of the plan's repository folder. It records them
in the plan's §0, asks for the two `/rename` commands, each in a block of its own to paste in its
own window, and hands nothing over until the listing shows this thread under its name; every block
whose thread sends messages then names the thread they go to. A run that keeps the plain names has
them recorded in §0 too, at its first setup: the guide asks for the `/rename` of its own window
only once the plan records the run's names. Until its window is renamed, a guide stands in the listing
under the title the harness gave it, so a listing without the guide's name shows that no thread
bears the name and never that no guide is open: the executioner gives the guide's `/rename` with the
names all the same, looks for the guide among the project's threads that `/executioner-guide`
opened, and names its window by the title it finds it under; where it finds none, it says that no
thread is listed under the name, and no more. A ref, the mark the listing shows beside each name, is
never written into a block, the plan or a message: a restart of Claude Code gives every thread a
new one, and a name is kept. A message that names another plan's file is another run's
and is not acted on.

A change the guide thread makes to the plan is read from the file at the next turn, which re-reads
the progress table before anything else, and named in the message as this thread's own changes are.
A message between threads in different permission modes is held in the receiving thread for the
user's approval, here as in the milestone threads and the guide, and one left unapproved expires;
in the same mode nothing is held, and a message is acted on as it arrives.

## How a run goes

1. **Setup**, the first turn. The plan is read by its parts and never whole: the contract, the rules
   and the design, the milestone at hand and the closing sections, a milestone's section being read
   when its turn comes; the thread's name is read and `/rename executioner` is given in a block
   where it differs; §0 is checked for the contract and written in where a plan lacks it, and
   an earlier plan's rule for a milestone's ending is brought up to date, whichever line is old:
   a `CLEAR` line that has the user run the release or start the next milestone is rewritten to
   the one that names neither, and an `ACTION NEEDED` line that ends on its own words is given
   the same close; the tree
   is confirmed against the plan's preamble, and the auto-compact window of each milestone's model
   is checked with `tail.mjs --window` where those threads run under `/compact-prep`; the model and
   effort for the thread are stated; a line says so where `/compact-prep` is not installed for the
   milestone threads; a progress table is
   filled under §0, one row per milestone, and one the plan carries without its Notes column
   gains it; the message ends `Pending: "Start" here, for M1's
   prompt.` and `Next turn: high (setup)`. On a plan
   already running, as in a window cleared for a fresh context, the setup resumes the run instead:
   the tree is confirmed against the progress table and its `Pending` line, the table is kept as it
   stands but for a Notes column it lacks, which it gains, the step out is given again with its
   block where no thread has started on it, and the
   message ends with its own Pending line, which says that the block is still to be pasted or,
   where the step's thread is at work, the word here that its result is waited on with, the model
   and effort that thread runs on in it either way, and
   with the table's own `Next turn`. A release or a change whose commit the branch
   already holds, its thread having reported, is confirmed in that same turn and the next step
   handed over, with no "Done" asked for.
2. **"Start"** hands M1's prompt over: one line saying to paste the block as the first message of a
   fresh thread and naming its model and effort, one fenced block written for that thread alone, and
   the closing lines, the step again in one short `Pending` line and the `Next turn` line under it.
   The block opens with a line that has the thread start `/compact-prep` before anything else, where
   the project has that skill, then a paragraph that gives the model and effort the thread's work is
   set at and has it check its own effort wherever the user, or Claude Code after a restart, starts
   a turn in it, then gives the branch tips and versions as git shows them and the prompt copied
   verbatim from the plan. That opening line is a sentence and no command: a paste of more than 800
   characters, or of more than two line breaks, reaches a thread as pasted text, where no command
   runs, so a block that is a command holds that one line alone, which the skill's hook checks in
   every reply as its turn ends. A command with anything after its name, a `/rename` to a name,
   `/autocompact 1m`, a release's with a version or one with a path, goes alone in a block of its
   own, under the sentence that says where it goes, so that it is copied with its button and never
   typed out by hand; one with nothing after its name, `/clear`, `/compact` or a release's bare
   `/commit`, goes in no block, and the message gives it inline, as code, in the sentence that says
   where to type it. The user pastes the block into a fresh thread and lets it run. Under that
   skill's rule a long milestone pauses for a compaction at a whole point of its work, with its
   state on file: `/compact` and then the prompt the thread gives are typed in that thread's own
   window and nothing here, where a "Continue" meanwhile is answered with that and no review. A
   thread that finds its window under the effort its work is set at, at a turn that the user, or
   Claude Code after a restart, starts in it, does nothing else: it says in one line what the window
   is at and what to set it to, and waits there for `continue` once it is set, or for the user's
   word to go on as it is. A window the user opens stands at the effort the settings hold for its
   model until it is set, and so does one reopened after a restart of Claude Code, which is what the
   check is for; under `/compact-prep` the paragraph is kept in the thread's note, so it holds after
   a compaction too. The prompt ends by having the thread send its verdict here by message once its
   report is written, and any decision that is not its own on the way, instead of asking the user.
   Where the thread runs under that skill and its model's auto-compact window is under a million
   tokens, the message also gives `/autocompact 1m` in a block of its own above the prompt's, to
   paste in the fresh thread first, so that the harness's own summary never ends the thread's cycle.
3. **The thread's closing message**, or the user's **"Done"** where none arrives, starts the
   review. A closing message needs no word from the user: the turn opens with one line saying it
   arrived, from which window and with what verdict, and that the review runs now, so that the
   window shows it at once and nothing is typed here, and no release or other step started
   elsewhere, in the minutes the review takes. The review
   reads the report from the transcript and never from the message: the milestone
   thread's transcript is the one the script lists with the prompt's words in its first typed
   message, and its tail is read with `tail.mjs`; the branch is checked with read-only git; each
   acceptance item is matched to a measurement in the report, an unmeasured claim counting as
   unmet whatever the verdict says; the PLAN CORRECTIONS are folded into the plan and named; what
   the last release corrected is carried into the next handoff, its report read from the tail for
   a plan fact it found wrong, a problem it reported and left, and a decision the user answered
   that a later milestone relies on; then the next step goes over alone, a fresh thread of its
   own: a commit the release waits for, then the release (a prompt names its model and effort, a
   release names none where the skill's frontmatter sets its own), then, on the "Done" that
   confirms it, the next milestone's prompt. That confirmation also moves the finished
   milestone's record, its progress row and its section of the plan, word for word into the
   plan's archive, a file beside the plan that no thread reads unless a question sends it there,
   and leaves a short row behind, so that the plan every thread carries holds only what is still
   ahead. Steps go together only where they can run at once, and the message says so; the table's
   `Pending` line names the step out. The review ends with a closing message to the thread: on
   CLEAR, that it is finished and its window is safe to close, which the thread answers with one
   line in its own window and no message back, since a message would start a turn here with nothing
   to do; on ACTION NEEDED, once the user has acted, the prompt that continues the milestone in
   that thread, sent there rather than pasted.
4. **A question from a milestone thread**, sent here by message as its prompt asks, is answered by
   message from the plan where the plan decides it; a decision that is the user's is posed to them
   here first, with a recommendation, and the answer sent on once given. **Anything else** gets an
   answer, with a prompt to paste where one applies. A decision a thread posed to the user instead
   is the user's to make where it is clear; otherwise "Continue" shows it and the executioner says
   what to answer, or the user has that thread message this one with
   `answer executioner's message`, and the answer goes back by message.
5. **The end**: §4 of the plan, the verification of the finished work, goes over as a final prompt
   and is reviewed the same way. Its CLEAR review opens the close-off instead of ending the run:
   the message lists what is left before it, each item with what closes it and whose it is (a
   check that is the user's own, a deploy not yet confirmed, a process a thread left running,
   which the thread stops on the user's word where its permission mode allows it and gives as the
   user's own command where it does not), and names the plan's open risks
   as staying for later work. Every message after it takes an item up and ends with the list as
   it stands, so that the user never has to ask where things were left. The turn that closes the
   last item closes the plan's execution: one `Closed` line takes the place of the table's last
   lines, the message says so with what the run delivered and what it left for later, its
   windows line closes this thread and the guide too, and its last line says that nothing is
   pending. A closed plan is not run again.

Every message but the one that closes the plan ends with `Next turn: high` or `Next turn: xhigh`,
computed from the flow: xhigh only where the message has just handed over a prompt whose review
runs at xhigh, or asked for a rewrite. At the start of each turn the thread checks the effort
that turn runs at, from its own last reply's record, against that line; an xhigh turn at any other
setting stops and asks for the change.

The line above `Next turn` is the user's next step: `Pending:` and one short sentence that says
what to do, where and on what setting, such as `Pending: paste M7's block above in a fresh thread,
on Fable at xhigh where available, otherwise Opus at xhigh.`, or, where a release's thread is
already at work, `Pending: "Done" here once "Commit review and itemised commits" has made the
version commit.` The end of the last message is where the user looks first on coming back to the
window, so the step is read there alone, and is never left to be worked out from the body, the
Clear line and the windows line. The line gives no reason and no account of the turn, names a
thread by the title its tab shows and a block by the step it is for or the command it holds, and
has its own words for each kind of step: a block to paste, a "Done" to give once a commit is
made, a thread to wait
for, a compaction to type elsewhere, a thread's window to set, a question to answer, a setting of
this window to change, nothing at all. What it never leaves out is whatever in the step is not as
its kind has gone
before, since the user does what the last such step had them do: a branch that changes, said as
the change it is (`with editor checked out, not development`), a worktree, a command to paste
first, a model this window is to be set to, a thread already open that takes the block. It is
240 characters at the most, which the skill's hook checks as each turn ends, sending back a
message that ends on `Next turn` with no such line above it, with a longer one, or with one that
names a thread whose report is waited for, or one paused for a compaction, without the model and
effort it runs on. The plan's
own `Pending` line is the file's record of the same step and holds what a later turn checks; the
message's line is written for the user and is never that line copied.

A thread the run starts on a prompt keeps its setting in these lines, from the handoff that names it
until its window is closed. The model and effort it runs on stand in the Pending line wherever that
line names the thread, as in `Pending: nothing from you until "M7 export dialog and file formats",
on Fable at xhigh, reports here on M7; "Done" here if no message comes.`, and otherwise in the
windows line, before what the window waits on. A restart of Claude Code is the reason: a window
comes back on its model and at the effort the settings hold for that model, whatever its thread ran
at, and nothing in the window says so, so a thread set a level higher runs on at the default unless
the user sets it again. The lines are what each window is set by then, read at the end of this
thread's last message and never worked out from a handoff further up. Until a thread has started,
its setting is given as the handoff gave it, a fallback with it; from then on it is the model the
thread runs on, at the effort its Model line gives that model. A milestone's thread checks its own
effort as well, at any turn that the user, or Claude Code after a restart, starts in it, and where
this thread finds a thread's last reply under the effort its line gives, it says so and makes the
change the user's next step. A release's thread has no setting in the lines where its skill sets its
own, this window's is the `Next turn` line's, and the guide's is the guide's to judge.

The line above that names the windows. The user keeps one open for every thread of the
run, and each message says which may close and which stay, by the names their tabs show, each
with what it waits on, and with the model and effort it runs on where the Pending line does not
name it, so that the open tabs show where the run is. This window is where the
user's steps come from, and no other thread of the run names one: a milestone thread's own
window asks only for the compaction it pauses for, and for its effort where a turn the user
starts there finds the window under the one its work is set at, and says it is safe to close only
once this thread has told it so, which the line here then states too. A milestone thread's window
closes when a CLEAR review tells the thread it is finished, a release's or a change's when its
"Done" is confirmed; this thread's and the guide's stay until the message that closes the plan,
and quotation marks are kept for a title a tab shows: a window the step has yet to open, or one
not yet titled, is named in plain words, as `the thread you open for the release`, and never by a
name of the executioner's making, which would read as a title the tab will not show. A window not
named closed is still live. A "Done" for one already closed, or with nothing out, and a message
that asks nothing, such as a thread's one line sent here on its closing word, are answered with
what is still out, in the words it was handed over with, the Clear line, the windows line and the
Pending line again,
and nothing else, since a reply that names only what the flow waits on reads as a word to type
now.

Above the windows line, a line opening `Clear:` says whether this thread's own window may be
cleared, so that a long run need not go on in a large context. Where it may, a
fenced block under the line holds the command that resumes the run, `/executioner` with the
plan's path written out, so that the path never has to be remembered or looked up: `/clear`
empties the view, so the line has the user copy the command, then type `/clear` and paste the
command, and the fresh thread resumes the run from the file. Where the message holds something
that is the user's to weigh or to act on beyond the step, as what a review changed in the plan
is, the line has them read the message above it first, because the resume gives the step out
again and nothing else of it. Under a message that holds nothing of that kind the line does not,
since a line that sends the user back to a message that asks nothing of them takes attention it
does not need. A clear keeps the window, its name and the
ref the listing shows beside it, and gives the thread a new transcript; a restart of the
thread's process is what changes the ref. The line says `now` while only a release runs, since a release
thread never messages here, or while nothing is out; `now, before you start` the step just
handed over, where that step's thread reports here by message, the step then being started from
the handoff the fresh thread gives again; and `not now`, with the event that makes a clear safe
and no command, while such a thread is at work or the message asks the user something, since a
message landing before the relaunch would meet a context without the skill's rules, and an
exchange in flight lives only in the old context.

A line that allows a clear also gives the size of the thread's context, in tokens, and the least a
clear would shed, which is what the context holds above what its setup read, a resume reading no
more than that. It counts in tokens and never in multiples of the setup, since a multiple says
neither what the context costs at every turn nor what a clear saves. A clear spends one resume,
written to the prompt cache at twice the price of fresh input, and once more where the thread then
waits out the cache's hour; what it sheds is saved at every request after, and in full at every turn
that follows a lapsed cache, as this thread's turns do while a milestone runs. So a clear is worth
making, and the line says so, once it would shed 100,000 tokens or more, about what a resume reads.
Under that the line says instead that there is nothing to gain yet, with the size and no command:
a line that allows a clear and gives its command reads at a glance as an instruction, so both are
given only once a clear is worth making, and the message that ends a setup or a resume never
offers to spend that reading again, nor does the first message after a summary. Whether to clear
is the user's choice, and the command is given to a user who asks for it. Where the auto-compact
window for the thread's model is under a million tokens, the size script also gives the sentence
that has the user paste `/autocompact 1m`, which the message puts above the Clear line with its
command in a block of its own, pasted once in this window, unless the run goes without
`/compact-prep`: the setting is the model's, for every thread on the machine, and a milestone thread
with no rule to pause it would then run on to a full window.

The harness's own summaries reach this thread more than any other, since it sits idle while each
milestone runs: once a thread of 200,000 tokens or more has sat for 54 minutes the harness writes a
summary, and the next turn opens from it where the prompt cache has gone by then, whatever the model
(2.1.336). The thread is built to go on from one. The plan file is its state, written before every
turn ends; a hook the skill carries, `tail.mjs --watch executioner`, tells the thread after a
summary, with its first tool call, to read the skill's file, the plan and its own last message again
before anything else, and, where the harness made the summary unasked, to say so in the first line
of its next message, with the size it summarised, since the user sees only the harness's notice; and
from 200,000 tokens up the Clear line says that the harness usually summarises a thread that size
once it has sat idle, so that `Compacted using a summary written while you were away` comes as no
surprise. Read so, a summarised thread is exact again without the user's hand, for about half of
what a clear would write, which is why a summary is no longer a reason for one. A restart of Claude
Code is one: the hook lasts as long as the thread's process, and a thread reopened after a restart
may be compacted before its first message, where its cache has gone
(`Resumed from a summary to save usage`), with nothing to send it back to its files. The thread can
tell, since the hook answers each measure it takes for its Clear line and a reopened thread's
measure goes unanswered: its Clear line then says that a clear is worth making, and `/clear` with
the command brings the skill and its hook back. So after a restart, clear this window and the
guide's and paste their commands before going on. The same hook speaks where the context comes
within 67,000 tokens of the harness's line in the middle of a turn, and the turn then writes what it
has settled into the plan before it reads on.

What keeps the thread small is what it never reads. The setup and every resume read the plan by its
parts, and a milestone's section when its turn comes: the milestones' sections are most of a long
plan, and what a setup reads every later request reads again, and every turn after a lapsed cache
writes again. A resume reads less still: the contract and the milestone at hand, and the rules, the
design and the closing sections when a confirmation, a handoff, a review, an answer or a decision
first needs them. A part too large for one read is read in ranges of lines; the open risks alone,
where they are that large, are read by number and title, and whole only for the risks the turn
touches.

## The scripts

`scripts/archive.mjs` moves a finished part of the plan into its archive, the file beside the plan
that takes its name with `-archive` before `.md`, and writes those two files and no other. `<plan>
M<n> --notes "<short notes>"` moves a milestone's progress row as it stands and its section of the
plan, leaving the row's release, state and date with the short notes and one line under the
section's heading; `--row` moves the row alone, for a milestone that goes on after a review; `--line
"<opening words>" --under "<heading>" --leave "<text>"` moves one line, as a decision on how the run
is conducted is one. Before it writes, it checks that the target is found exactly once, that the
plan's headings read the same, and that putting the moved text back gives the plan as it was,
character for character; `--dry` writes nothing and prints the sizes. A progress row has five
cells, under the columns Milestone, Release, State, Date and Notes, and the script refuses a row
of fewer, saying what mends it. It exists because a thread's
every request re-reads its whole context, what it holds of the plan in it, and the rows and sections
of the milestones released are a growing share of the plan as a run goes on.

`scripts/usage.mjs` reads the account's usage limits. It makes one headless call of Claude Code in
stream-json output, with no tools or MCP servers, a one-line system prompt and nothing saved, and
prints one line, opening `usage:`, from the windows of the `rate_limit_event` that comes with the
reply: the share used of the 5-hour window and of the week, and when each resets. `--model
<family>` makes the call on that model, the only way a model with a weekly window of its own is
reported, as `Fable week`; a window whose status is not `allowed` has the status after its figure,
and `--json` prints the windows as the harness reports them. Where nothing can be read it prints
`usage: not read` with the reason and exits 0. The executioner runs it before it hands over a
milestone's prompt, a change or a release and gives the line with the handoff; from 80% of a
window the handoff says that a thread started now may be cut before it ends, and leaves the
choice to the user: now, on the fallback the Model line gives where the window is the model's
own, or after the reset, a release's line giving the first and the last. Where the executioner
runs on a family with a week of its own that this reading does not cover, it reads that too, and
from 95% of it says that a turn of its own may be cut by that limit, and that the way round it is
its window set to the fallback, now or at its next clear, leaving the choice to the user.
`/execution-plan` runs
the same script before work goes out, and `tail.mjs --watch` where a thread under `/compact-prep`
starts its pause's timer.

`scripts/tail.mjs` finds and reads another thread's transcript, and writes only its log. `--find
"<text>" --cwd <dir>` lists the project's transcripts in which a message a person typed holds the
words, newest first, leaving this thread's own out, each with the model and effort its last reply
ran at and the name its tab shows, and marks the
ones where that is the thread's first message, as a milestone thread's prompt is, a command run
directly in the thread before it, such as `/rename`, not counting, nor a `/compact-prep` typed ahead
of the prompt, which opens no work; a transcript that only quotes the words in its replies, such as
this thread's handoffs, is not listed, and with `--exact` a typed message counts only where it is
the text alone, as a forked command the user typed is. `<transcript> --last <n>` prints the last
replies, which are the assistant's messages with any question they posed and the output of any
command run directly in the thread, such as a forked skill the user typed, then the model and effort
the last of them ran at and the name the tab shows, and, where the thread's requests ran at more
than one setting, each stretch of them in order with how many requests it holds, since a window
reopened after a restart of Claude Code comes back at the effort the settings hold for its model,
and the last reply's setting then says too little of the rest.
`--size` prints the size of a thread's context: the
tokens it held at the thread's last reply, how many more or fewer that is than the thread's first
turn ended with, which for this thread and the guide is the setup or the resume, the two sizes at
which the harness summarises a thread unasked, its line, worked out from the auto-compact window the
settings give for the thread's model, and the size from which it summarises a thread that sits idle,
the minimum `/compact-prep` takes for the thread where none is given, raised by what the thread held
past 100,000 tokens at the measure it marked `--resumed` after its last summary, with the sentence
that has the user paste `/autocompact 1m` where that window is under a million tokens, and how often
the context has been summarised; with no thread id after it, it reads the thread it runs in, which
is how the executioner and the guide read their own for the Clear line, and with one, the thread
named, which is how `/compact-prep` has a thread measure itself. `--window <model>...` prints the
auto-compact window the settings give each model, named by its family as a Model line names it, with
the same sentence for each that is under a million tokens, since the setting is each model's own and
each machine's. `--watch` is a hook, which the harness runs with the event on its input. With
nothing after it, it is that skill's: after a tool call it tells the thread the event names once its
context has passed its minimum, the one its note records raised as `--size` raises it, or come
within 67,000 tokens of the harness's line, and after a summary it sends the thread to its note.
Where the thread starts its pause's timer, it reads the account's usage with `usage.mjs`, on the
thread's own model, and where a window stands in warning it tells the thread to stop the timer,
since the harness makes no summary of an idle thread near a usage limit for the timer to wait on.
With `executioner` or `executioner-guide` and the skills' folder after it, it is this skill's or the
guide's: after a summary it sends the thread to its skill's file, the plan and its own last message,
and after a tool call it speaks only within 67,000 tokens of the harness's line, or to answer the
thread's own measure, which is how the thread knows that the hook still runs. Either way the line
that follows a summary comes from the first run of the hook to see it after a tool call, once and at
up to five requests after it: the harness runs a skill's hook after a tool call and as a turn ends,
and for neither of the two events that are a summary's own (2.1.335 and 2.1.336), so the skills
declare no hook for those. As a turn ends the hook checks the reply's command blocks, as
compact-prep's README has it under *Commands and pasted text*, and, for this skill's thread, the
reply's last lines: one that ends on `Next turn` with no `Pending` line above it, with one of
more than 240 characters, or with one that names a thread whose report is waited for, or one
paused for a compaction, without the model and effort it runs on, is sent back to the thread once,
which then ends its turn on the two
lines as they should stand. Each event that shows the hook a
summary, each thread's first turn it sees end, and each start of a pause's timer is a line in its
log, `~/.claude/plans/compact-prep/summaries.log`. Transcripts live under `~/.claude/projects/<folder>`,
the folder being the working directory with every character that is not a letter or a digit replaced
by `-`.

## With the other skills

- `/execution-runbook` writes the plan this skill runs, §0 included. The two skills state the
  same contract; a change to one is a change to the other.
- `/executioner-guide` is the companion thread: the user's questions about the plan and the code
  go there, and so do additions and changes to the plan, which that thread writes into the file
  in the plan's own shape and reports here by message; this thread reads them from the file at
  its next turn and judges the milestones it added like any other. Where a change cannot wait for
  the plan's order, the guide sends a redirect here by message, or writes one for the user to
  paste at the next turn, opening `From executioner-guide:` and read as the user's word once
  their approval releases it, or the first message of a fresh thread, a trial or a milestone run
  out of order, whose report this thread reviews where it is a milestone's while holding its next
  handover. The two reach each other by their threads' names, `executioner` and
  `executioner-guide`. A question the plan and the branch answer, where the run stands, what a
  step asks, which model runs it, can be asked here instead; its answer stays in this context
  until the next clear, so what needs the code read, a measurement, a change or an audit goes to
  the guide.
- `/commit` is the release review the plan's Commit lines name. The executioner never runs it: the
  user does, once it is handed over after a milestone's CLEAR review, in a fresh thread, on the
  model and effort its own frontmatter sets where it declares them, which no release step need
  name, and the next turn reads the changelog section it wrote and its report's tail for what it
  corrected, what it reported and left, and what the user decided in it.
- `/compact-prep` is what every milestone's thread is put under: each milestone's block opens with
  one line, the same at every handoff, that has the thread start that skill before its first read
  where the project has it, and work on without it where it has not, so this thread makes no call
  and reads no skill for it. A long milestone then pauses for a compaction at a whole point of its
  work, with its state on file, where the harness would otherwise summarise it mid-step. A run goes
  without it on the user's word, installed or not: this thread records the word in the plan's §0 and
  leaves the line out of every block from then on, which suits a run left unattended, where a paused
  thread waits about an hour, or for the user, while the harness's own summary lets it work on.
  Where the skill is not installed the run goes on as before, and the setup's one line about it
  stops once that word is given. This thread and the guide are not put under it, since the plan file
  is their whole state and the Clear line's clear serves them better, and each carries the script as
  a hook of its own for the harness's summaries. That skill measures a thread's context with this
  skill's `tail.mjs`, by `--size` and by the hook that runs `--watch`, and goes beside it for that,
  as a link or a copy of the same kind; it reads the size from the line the script prints, and the
  script leaves a typed `/compact-prep` out of what it takes for a thread's first message, so a
  change to either is a change to both skills.

## Keeping a copy current

This repository is the baseline; a project that links the skill runs the baseline itself and needs
none of this. The frontmatter's `metadata.baseline` is the date of the baseline a copy was adapted
from. A copy has nothing of its own but the rules a project adds, so compare the files whole, from
the root of the Claude-Skills clone, with `/path/to/project` as the root of the project that holds
the copy:

```bash
COPY=/path/to/project/.claude/skills/executioner
grep -n '^  baseline:' skills/executioner/SKILL.md "$COPY/SKILL.md"
diff skills/executioner/SKILL.md "$COPY/SKILL.md"
diff skills/executioner/scripts/tail.mjs "$COPY/scripts/tail.mjs"
diff skills/executioner/scripts/archive.mjs "$COPY/scripts/archive.mjs"
diff skills/executioner/scripts/usage.mjs "$COPY/scripts/usage.mjs"
```

Differences that are the project's own additions stay; the rest is drift to carry over, after
which the copy's `metadata.baseline` is set to this file's.
