# execution-plan

`/execution-plan` makes a thread a planning thread whose work is on file: the planning that comes
before `/execution-runbook`, where the user's asks and decisions, the readings of the code, the
research, the design and the order of the parts are settled. Its product is the source plan, the
file `/execution-runbook` turns into an execution plan.

A planning thread runs long, sends out subagents and workflows, and holds most of what it has
settled in its context alone. A summary of the context thins that, a restart of Claude Code ends the
thread's hooks, and a usage limit cuts the thread mid-turn with no warning to it. The skill makes
the files the planning's memory: every decision, finding and result goes into a file as it arrives,
so the thread can be cut, summarised or replaced by a fresh one at any moment for the cost of the
step in hand. It changes nothing in the repository.

## Install

Link the folder into the project, or copy it there where the project adds rules of its own. The
executioner skill goes beside it, as a link or a copy of the same kind, since the account's usage
is read with the executioner's `usage.mjs`. A link runs the skill as this repository has it, with
no copy to keep current, and is kept out of the project's history. `/compact-prep` belongs beside
it, with the executioner's script that skill measures with: the planning thread is put under its
rule at the setup, and goes without a pause for a compaction where it is not linked.

Run these from the root of this repository, the Claude-Skills clone, not from the project.
`/path/to/project` is the root of the project that gets the skill:

```bash
mkdir -p /path/to/project/.claude/skills
ln -sn "$PWD/skills/execution-plan" /path/to/project/.claude/skills/execution-plan
echo .claude/skills/execution-plan >> /path/to/project/.git/info/exclude
```

With `/link-skill`, the three lines are one command: `/link-skill execution-plan /path/to/project`
from the clone, or `/link-skill execution-plan` from the project.

A copy, for a project's own version, also from the root of the Claude-Skills clone:

```bash
mkdir -p /path/to/project/.claude/skills
cp -R skills/execution-plan /path/to/project/.claude/skills/execution-plan
```

A link or copy at `~/.claude/skills/execution-plan` works in every project but is not recommended:
it runs in place of any project's own `execution-plan`, which would then need a name of its own; the
repository's [Install](../../README.md#install) says when it suits.

## Usage

```
/execution-plan                 open a planning, the thread choosing the topic
/execution-plan <topic>         open a planning with that topic
/execution-plan <path>          take up the planning a folder holds, in this thread
```

- **At the start of a thread** that is to plan, as its first message, with the ask as the next
  message or under the command.
- **Mid-thread,** once a thread has turned out to be a planning one. The run is the same, and it
  first writes down what the thread already holds: the user's decisions from their own messages, the
  results so far, the readings of the tree, the design as far as it has come, and what is in flight.
  Where the thread's context opens on a summary, the decisions are taken from the messages the
  summary quotes and marked as still to confirm.
- **With a path,** to a planning folder or a file in one, as the first message of a fresh thread:
  the planning is taken up from its files. This is the way back after a usage limit where the
  earlier thread had grown large, after a restart, and the way to go on with another model.

A thread starts the skill itself, with the Skill tool, only where the user or its prompt asks for
it, by name or in their own words that the planning be kept on file. A thread that sees its work has
become the planning for a runbook says so in one line with the command, and starts nothing.

The first message says where the planning is on file, which files were made or taken up, whether
`/compact-prep`'s rule stands, the model and effort the thread runs on, and the account's usage as
the usage script reads it. After a start mid-thread it lists the decisions as written, one line
each, to be corrected, and says what the context no longer held. It ends on the command that takes
the planning up in a fresh thread, in a block of its own, since a thread cut by a usage limit gets
no turn in which to give it.

In plan mode a thread writes its plan file alone, so the skill's files cannot be kept: it says so
and sets nothing. The folder is under `~/.claude`, a protected one: the default permission mode asks
before a write there, and auto mode's classifier judges it.

## The folder

`<plans directory>/<repository folder name>-<topic>/`, the plans directory being `~/.claude/plans`
or the `plansDirectory` setting. It is outside the repository, so no thread commits it and every
thread reads it, and `/execution-runbook` run outside plan mode writes its execution plan into the
same folder, beside the source plan. A folder that already holds a planning is taken up, never
written over.

- `source-plan.md` is the product. The setup opens it with its header and the headings of its parts,
  and each part is written when the planning settles it.
- `state.md` is the planning's state, short and written whole each time: the stage, the resume list,
  what is in flight with its ids, models and result files, what has been asked of the user and not
  answered, what is still to confirm, and the files a resume reads. Its first line names the folder,
  the skill's text and the command a fresh thread takes the planning up with. It is brought current
  before a turn ends, before an agent or a workflow goes out, and after each result is filed.
- `notes/` holds one file for each result: a subagent's return, a reading of a library or a page, a
  comparison, a panel's designs and verdicts. Notes the project keeps elsewhere stay where they are
  and are listed in `state.md`.

## The rules a planning thread works by

- What the planning rests on goes into its file in the turn it arrives, before anything is built on
  it.
- A decision is written as the user's only where the user made it, with its date and in their words
  where the wording matters. What the thread proposes is written as the thread's and as open. What
  reached the thread through a summary or another thread's relay is marked so and listed as still to
  confirm. `/execution-runbook` takes the source plan's decisions as standing and asks again only
  those the tree contradicts.
- A claim about the code is a reading of the tree at a named commit on a named day, and a claim
  about a library, a page or a tool names where it was read.
- The repository is not changed: no checkout, no commit, no install, no edit to a tracked file. A
  trial that needs code runs from a folder of its own under the planning folder; in the tree it is
  the user's to allow.
- After any summary of its context the thread reads `state.md`, the skill's text and the source plan
  as far as the next step needs, and goes on from the resume list. The skill's text is short enough
  for the harness to bring it back whole.
- The thread's own work is judgment: the design, the verdict between alternatives, each
  recommendation and the source plan's words. Where it runs on a weaker model than the strongest the
  account has, Fable where available and otherwise Opus, the first message says so once.

## Usage limits

Claude Code shows the account's usage to the user alone, with `/usage`, and gives a thread no
figure. A limit that is reached ends the turn where it stands, refuses every call of every agent the
thread has out, and may refuse the harness's summary of the idle thread. The thread gets no turn in
which to say so. The skill prepares for that by reading the figures itself before work goes out, and
in how the work is sent out:

- The figures are read with the executioner skill's script, `usage.mjs`: at the setup, before each
  stage of agents or a workflow goes out, and before a step that will run long. Its line goes into
  the first message and into any reply that holds work back.
- Searching, reading and extracting go to subagents on the cheapest model that does them well, and
  what they return is judged in the thread. An agent that designs or judges runs on the thread's own
  model. A cheaper model spends less of every limit, and nothing of an allowance that is one model's
  own.
- Each agent's brief names the one file under `notes/` its result goes into, written before it
  reports, and asks for a few lines back. `state.md` lists a launch before it goes out, and a result
  counts as done when its file is there and whole.
- Work goes out in stages of six agents at most, unless the user has said to run more, and a stage's
  files are read and judged before the next stage goes out. A workflow's agents are briefed the same
  way, so that after a cut one is run for the missing files alone.
- From 80% of the 5-hour window, or 95% of a weekly one, nothing is launched and no long step begun,
  whether the script read the figure or the user gave it, or said that a limit is near: the thread
  files what it holds, says the figures, what is left and when the window resets, and stops, with
  `/compact-prep hold` where that skill is linked. Where one model's weekly allowance runs short, it
  gives the command for a fresh thread on another model.
- A call refused for a limit ends the launching: nothing more goes out, nothing is retried and no
  timer is started to wait the limit out.
- The turn after a cut starts from the files: the thread reads `state.md`, lists `notes/`, checks
  each thing in flight against its file, says what landed and what is run again, and goes on.

After a cut there are two ways back once the limit has reset. `continue` in the same thread goes on
with its context whole, which is read again uncached where the thread sat quiet for an hour.
`/execution-plan <the folder>` as the first message of a fresh thread takes the planning up from its
files, which costs less where the earlier thread had grown large.

### The usage script

The script is the executioner skill's, `scripts/usage.mjs` in that skill's folder, which is linked
or copied beside this one. It makes one headless call of Claude Code in stream-json output, with
no tools or MCP servers, a one-line system prompt and nothing saved, and prints the windows of the
`rate_limit_event` that comes with the reply:

```
node usage.mjs                  the 5-hour and the weekly window, by a call on Haiku
node usage.mjs --model fable    the same, and a weekly window that is Fable's own
node usage.mjs --json           the windows as the harness reports them
```

It prints one line, opening `usage:`, with the share of each window used and when it resets, the
5-hour window first and then the week. A model with a weekly window of its own is reported only by
a call on that model, as `Fable week`, the bar `/usage` shows for the model; any other window is
printed under the name the harness gives it. The script finds the Claude Code binary in the
environment of the thread that runs it, then on the `PATH`, then in the VS Code extension's folder.
Where nothing can be read it prints `usage: not read` with the reason and exits 0, and the thread
goes on without the figures. The status line's `rate_limits` holds the same two windows, but the
VS Code panel runs no status line command.

## The source plan

The file opens with what it is for, when and by which thread it was written, the branch and commit
it reads the tree at, where the execution plan goes, and how to read it. Its parts, in order, one
left out where it would hold nothing:

1. The user's decisions, numbered and dated. They stand.
2. What has been done, and the file each result is in.
3. Readings of the tree and of the machine, each with its commit and day: to check, never facts.
4. The design, as the thread's, saying which of it the user has gone through.
5. The parts of the work and their order, as proposed.
6. The choices that are the user's to make, each with the thread's recommendation.
7. The rules that bind every thread.
8. How the finished work is verified.
9. What was considered and left out, each with the reason.
10. Where the notes are.

The planning closes on the user's word, or where nothing is left open but the choices of part 6. The
thread then checks the plan, has one subagent that has seen nothing else read it alone and list what
a thread holding only that file could not act on, opens the file in the editor, and ends on
`/execution-runbook <the source plan's path>` in a block of its own, for the first message of a
fresh thread on the strongest model the account has, Fable where available and otherwise Opus. The
file is not edited once the runbook has read it, so that its line numbers hold.

## With the other skills

- `/compact-prep` is started at the setup, where it is linked. Its note names `state.md`, the
  skill's text and the source plan as the files a resume reads, and `state.md` is the state file its
  pause brings current. `/compact-prep hold` is the stop a usage figure calls for.
- `/execution-runbook` reads the source plan whole, takes its decisions as standing, asks the
  choices it leaves open in one pass, checks its readings against the tree, and, outside plan
  mode, writes the execution plan into the same folder. It runs in a fresh thread, given the source
  plan's path.
- `/executioner` and `/executioner-guide` come after the runbook and read the execution plan, not
  the source plan.

## Keeping a copy current

This repository is the baseline; a project that links the skill runs the baseline itself and needs
none of this. The frontmatter's `metadata.baseline` is the date of the baseline a copy was adapted
from. A copy has no settings block of its own: what a project changes is nothing, or the few rules
it adds for its plans. To compare a copy, diff the files, from the root of the Claude-Skills clone,
with `/path/to/project` as the root of the project that holds the copy:

```bash
COPY=/path/to/project/.claude/skills/execution-plan
grep -n '^  baseline:' skills/execution-plan/SKILL.md "$COPY/SKILL.md"
diff skills/execution-plan/SKILL.md "$COPY/SKILL.md"
```

Differences that are the project's own additions stay; the rest is drift to carry over, after which
the copy's `metadata.baseline` is set to this file's.
