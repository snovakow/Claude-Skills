# Claude-Skills
Claude skills to accelerate and enhance project workflow by keeping a planning thread's work on file
as it is made, compiling plans into precise execution plans, running those plans milestone by
milestone from a manager thread, thinking about and changing them from a companion thread while they
run, autonomously analyzing, staging, and committing workspace changes, deploying a clean build of a
project to its live folder, pausing a long thread for a compaction at an opportune moment with its
state on file, reviewing a decision a thread has put to the user and answering it where the answer
is clear, and linking any of the skills into a project, or out of it, with one command.

## Skills

- [execution-plan](skills/execution-plan/) — `/execution-plan` makes a thread a planning thread
  whose work is on file, for the planning that comes before `/execution-runbook`: it opens a folder
  outside the repository with the source plan, a state file and a notes folder, writes there what
  the thread already holds where it is started mid-thread, and keeps every decision, finding and
  result on file as it arrives, so that a summary, a restart or a usage limit costs the step in hand
  and no more. It reads the account's usage before work goes out, with the executioner's script,
  which goes beside it, and holds work back near a limit. Subagents go out in small stages, each
  writing its own result file, and the planning is taken up from the files in the same thread or a
  fresh one. It ends by handing the source plan to `/execution-runbook`, and changes nothing in the
  repository. See its [README](skills/execution-plan/README.md).
- [execution-runbook](skills/execution-runbook/) — `/execution-runbook` turns a plan, given by its
  path or held by the thread that made it, into an execution plan: the rules every thread works
  by, the design in one place, the milestones in execution order, each with its seams, acceptance
  checks, model and effort, a paste-ready prompt and its commit, the verification of the finished
  work, and the executioner's own contract. It writes one file outside the repository, names it
  and shows it, and changes nothing else. See its [README](skills/execution-runbook/README.md).
- [executioner](skills/executioner/) — `/executioner` makes the thread that wrote that plan, or a
  fresh one given its path, the plan's manager: it hands each milestone's prompt to a fresh
  thread, reviews each result against the plan's acceptance checks, folds the corrections into the
  plan, says how to proceed, guides what is left at the end until the plan is closed, and ends
  every message with the user's next step in one short line and the effort the next turn needs. It
  reads everything and writes only the plan and the archive its finished milestones move to. See
  its [README](skills/executioner/README.md).
- [executioner-guide](skills/executioner-guide/) — `/executioner-guide` makes the thread it runs
  in the executioner's companion: the user's questions about the plan, the code and the libraries
  are answered there from the tree and their sources, additions and changes to the plan are
  written there in the plan's own shape with every cross-reference carried and reported to the
  executioner, and an audit is made there where the user asks for one. It changes nothing but the
  plan and its archive, restates no step, and writes a prompt only where a change cannot wait for
  the plan's order: a redirect for the executioner, or the first message of a fresh thread. See its
  [README](skills/executioner-guide/README.md).
- [commit](skills/commit/) — `/commit` reviews everything since the last reviewed point, fixes
  what can still be fixed, commits the working tree as itemised commits with real messages, keeps
  the README and docs true, and ends with a version commit where the project keeps them, which
  carries the release's changelog section and takes its number from what the release holds. It
  never pushes. Runs as it is in a new repository; the settings at the top of the skill and of its
  scan adapt it to a project. See its [README](skills/commit/README.md).
- [deploy](skills/deploy/) — `/deploy` deploys `main`, or the branch it is given, to the project's
  live folder on the same machine: it builds the branch's committed files in a temp folder with
  `npm ci` and `npm run build`, copies what differs into the live folder in an order that is safe
  while the site is visited, and removes the asset files older builds left behind. The checkout
  and uncommitted work are never touched. It is linked, never adapted: a project whose deploy is
  more than its build adds the rest in a settings file of its own, and one with no build names
  there the files to copy. See its [README](skills/deploy/README.md).
- [compact-prep](skills/compact-prep/) — `/compact-prep`, typed once in a thread, or started by the
  thread where a milestone's handoff or the user asks for it, has a hook of the skill's measure its
  context after every tool call and, past a minimum size, 400,000 tokens unless one is given or the
  harness would summarise the thread sooner, has the thread pause for a compaction at an opportune
  moment: what only its context holds is written to the thread's state file, or to its note where it
  keeps none, the real state is checked, and the message ends by asking for `/compact` and giving
  the one prompt to send after it. Left alone, a pause ends itself in about an hour, by the
  harness's summary of an idle thread; with `hold` the thread stops and stays stopped until the
  user's word. The rule stands across every compaction the thread pauses for. It never compacts or
  commits, stops nothing but a timer of its own, and measures with the executioner's script, which
  goes beside it. See its [README](skills/compact-prep/README.md).
- [answer](skills/answer/) — `/answer` reviews a decision a thread has put to the user, a question
  panel or the question a reply ended on, and applies its answer where that is clear and obvious,
  or poses it again, with what the review found, where it is not. With nothing after it the
  decision is the thread's own, and the command can be entered under a panel's `Other`, the one
  entry of a panel that takes text; with a thread's name, or a description such as
  `commit thread`, it finds the one that thread posed, and the answer goes there by message or,
  for a panel still open, as the option to choose. The model and effort are judged for each
  decision from what it governs, and the run stops to ask for them only where the thread is set
  under what the decision warrants, giving a fresh thread as the other way. It reads, and changes
  nothing of its own. See its [README](skills/answer/README.md).
- [link-skill](skills/link-skill/) — `/link-skill` links a skill of this clone into a project's
  `.claude/skills` and keeps the link out of the project's history, from the clone or from the
  project, with the arguments worked out from where it runs. With nothing after it, it links
  every skill of the clone but itself and `/unlink-skill` into a project, and in the clone it
  links those two at the user level where they are not there yet and lists the skills. It runs in
  the clone as checked out. See its [README](skills/link-skill/README.md).
- [unlink-skill](skills/unlink-skill/) — `/unlink-skill` is the reverse: it takes a skill's link
  out of a project's `.claude/skills` and its line out of the project's exclude file, from the
  project or from the clone naming the project. With nothing after it, it takes every link to a
  clone's skills out of a project, and in the clone it takes `/link-skill` and itself out of the
  user level. It removes links and their exclude lines only, never a copy or what a link points
  to. It runs in the clone as checked out, and everywhere once `/link-skill` has put the two at
  the user level. See its [README](skills/unlink-skill/README.md).

## The workflow

`/execution-plan` comes before the loop. It keeps a planning thread's decisions, findings and
results on file as they arrive, in a folder outside the repository, so that the thread can be
summarised, cut by a usage limit or replaced by a fresh one, and it ends on the path of the source
plan, for `/execution-runbook` in a fresh thread.

Three of the skills are one loop. A plan laid out in a thread goes to `/execution-runbook`, run in
that thread or in a fresh one given the plan's path, which explores the code, asks what the plan
leaves open, writes the execution plan and stress-tests it. `/executioner` then runs the execution
plan, in the same thread or in a fresh one given its path, and hands over the first milestone's
prompt; each milestone runs in its own fresh thread on the model and effort the plan names, makes
ordinary content commits, and ends with a verdict, which it sends the executioner by message, as it
sends any decision that is not its own instead of asking the user. The executioner, on that message
or on the user's "Done" where none arrives, reviews the result, folds the thread's corrections into
the plan, and hands over the next step alone: `/commit` for the review, the version and the
changelog section, then, on the "Done" that confirms it, the next milestone's prompt. The next
review reads what that release corrected. Beside the loop, `/executioner-guide` holds the thread the
user thinks in while it runs: questions about the plan and the code are answered there, and what the
user decides to add or change goes into the plan from there, in its own shape, with the executioner
told and reading it from the file at its next turn, or, where the change cannot wait for the plan's
order, as a redirect sent to the executioner, or a prompt the user pastes into it at its next turn
or into a fresh thread. The plan file is the state throughout: what each thread needs is in it, and
nothing travels by memory. So the executioner and the guide can each move to a fresh context in its
own window, `/clear` and its command again with the plan's path, at the moments its last message
says a clear is safe: that message gives the command itself, to copy before the view empties, and
the size of the context a clear would shed, or says that there is nothing to gain yet while the
context is still near its setup's size; the window keeps its name and the address the other threads
reach it by, and the thread resumes from the file. Each reads the plan by its parts and never whole,
so a setup or a resume stays small, and each carries a hook for the summaries the harness makes of a
thread that sits idle: it has the thread read its skill, the plan and its own last message again, so
that such a summary loses it nothing and is no reason for a clear. A restart of Claude Code ends
those hooks, which last as long as a thread's process: after one, clear each of the two windows and
paste its command again, as its Clear line then says, and type `/compact-prep` again in a thread
that was under its rule. A restart also brings every window back at the effort the settings hold for
its model, whatever its thread ran at: the executioner's closing lines give the model and effort of
each thread it started, for as long as its window is open, and a milestone's thread checks its own
where the user next types in it. A milestone's thread, which works
long between replies and holds what a clear would lose, is kept by `/compact-prep` instead, where
that skill is linked beside the others: the first line of its handoff has the thread start it, and
past a minimum size the thread pauses at a whole point of its work with its state on file, for the
user to type `/compact` and the one prompt it gives, where the harness would otherwise summarise it
mid-step. `/execution-runbook` starts it for its own thread the same way.

Any of these threads puts a decision to the user where it cannot settle one itself: a release's
`/commit` on commits not yet pushed, the executioner on what a milestone's thread sent it.
`/answer` reviews such a decision from the tree and the plan, in the thread that posed it or, given
that thread's name, from a fresh one, which leaves a thread on the model its plan or its skill set.
A clear answer is applied, and any other comes back to the user with what the review found.

## Baseline

This repository is the baseline that project copies are checked against as models, effort
levels, agent fields and tool syntax change; a project that links a skill instead of copying it
runs the baseline itself, so only copies are checked. Each skill's frontmatter carries
`metadata.baseline`, the date of the baseline a copy was adapted from, and each skill's README
says how to compare a copy and bring it up to date. This repository's own commits are made with
its copy at [.claude/skills/commit/](.claude/skills/commit/), the first project copy and a worked
example of the comparison.

## Install

Claude Code loads a skill from a folder of the skill's name: in a project's `.claude/skills/` for
that project, or in `~/.claude/skills/` for every project on the machine. The folder can be a link
to the skill's folder here or a copy of it, and either way the skill runs by its name.

### Which one runs

Where `~/.claude/skills/` and a project's `.claude/skills/` both hold a skill of the same name,
`/<name>` in that project runs the one in `~/.claude/skills/`, whether either is a link or a copy.
The project's own version runs only under a name of its own, with its folder and the `name` field
in its `SKILL.md` renamed together, since either one invokes a skill.

### Recommended: in each project

When `~/.claude/skills/` holds nothing of a skill's name, each project runs the one in its own
`.claude/skills/`: one project can link a skill while another keeps its own version under the
same name.

**A link** runs the skill as this repository has it. The project reads what this clone holds, so
updating the clone updates every project linked to it, and there is no copy to keep current.
`$PWD` gives the link the absolute path it needs, and the exclude line keeps it out of the
project's history, since it points into this machine's file system.

Run these from the root of this repository, the Claude-Skills clone, not from the project.
`/path/to/project` is the root of the project that gets the skill:

```bash
mkdir -p /path/to/project/.claude/skills
ln -sn "$PWD/skills/executioner" /path/to/project/.claude/skills/executioner
echo .claude/skills/executioner >> /path/to/project/.git/info/exclude
```

The link reads whatever this clone has on disk, the branch checked out here and uncommitted edits
included, and an edit made through it, by hand or by a thread in the project, is an edit to this
repository.

With `/link-skill`, the three commands are one, from either repository: `/link-skill
executioner /path/to/project` in the clone, or `/link-skill executioner` in the project, which
finds the clone that `/link-skill` itself was linked from; a bare name is a folder beside the
one it runs in. The clone carries a link to that skill and to `/unlink-skill` under its own
`.claude/skills`, so both run there as checked out, and a bare `/link-skill` links both at the
user level for every repository and prints the help. From then on, a bare `/link-skill` in a
project links every other skill of the clone into it at once. See its
[README](skills/link-skill/README.md).

**A copy** is for a project that needs its own version, such as `/commit` with the project's
settings, or for a skill that is committed with the project, so that every clone of the project
has it. A copy is checked against this repository as its skill's README describes under *Keeping
a copy current*.

Run these from the root of the Claude-Skills clone too:

```bash
mkdir -p /path/to/project/.claude/skills
cp -R skills/commit /path/to/project/.claude/skills/commit
```

To switch a project between the two, take out what is there first. A link is deleted with a plain
`rm`, which removes the link and nothing it points to, and its line comes out of
`.git/info/exclude` so that a copy can be committed; `/unlink-skill executioner` in the project,
or `/unlink-skill executioner /path/to/project` in the clone, does both. A copy is moved out of
`.claude/skills/`, since `ln` onto an existing folder puts the link inside it.

### Not recommended: the user level

A link or copy in `~/.claude/skills/` gives every project the skill with nothing to set up per
project, at the cost set out under *Which one runs*: it runs in place of each project's own
version of that name, and every such version must be renamed and run by its new name. It suits a
skill run unmodified in nearly every project, where no project keeps a version of its own. It
suits `/commit` least, since a project copy of `/commit` is adapted by design. It is made with the
same commands, with `~/.claude/skills/` as the destination and no exclude line; as a link it
stays current, and as a copy it is checked like any copy. `/link-skill` and `/unlink-skill` are
the exceptions that suit it: both are run from any repository, no project keeps a version of its
own, and a bare `/link-skill` in the clone puts both there as links, which a bare `/unlink-skill`
in the clone takes out again.

## Instructions

- [claude-ai.txt](instructions/claude-ai.txt) — the text of the Instructions for Claude setting in
  claude.ai, under Settings > Account, described there as:

  > Claude will keep these in mind for this and any of your associated accounts across chats within Anthropic’s guidelines.

  The file is the source: edit it here, commit it, then copy it into the field with
  `pbcopy < instructions/claude-ai.txt`. It holds exactly what the field holds, line breaks
  included, and nothing else, so it keeps its own wrapping rather than this repository's.
