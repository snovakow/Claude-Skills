---
name: execution-plan
description: Make this thread a planning thread whose work outlasts a summary, a restart or a usage limit, for the planning that comes before /execution-runbook. It starts /compact-prep's rule, opens a folder under the plans directory with the source plan, a state file and a notes folder, writes there what the thread already holds where it is started mid-thread, and from then on keeps every decision of the user's, finding and result on file as it arrives, reads the account's usage before work goes out, launches subagents in small stages that each write their own result file, holds work back near a usage limit, and is taken up from the files in the same thread or a fresh one. It ends by handing the source plan to /execution-runbook. Changes nothing in the repository. Typed by the user, at a thread's start or once it has become a planning thread, or started by the thread when the user or its prompt asks for it; never on its own judgment.
argument-hint: "[topic | path to a planning folder]"
allowed-tools:
  - Read
  - Grep
  - Glob
  - Agent(Explore)
  - Skill(compact-prep)
  - Edit(~/.claude/plans/**)
  - Bash(mkdir -p ~/.claude/plans/*)
  - Bash(ls ~/.claude/plans/*)
  - Bash(git status *)
  - Bash(git log *)
  - Bash(git rev-parse *)
  - Bash(git branch --show-current *)
  - Bash(git config --get *)
  - Bash(git ls-files *)
  - Bash(git worktree list *)
  - Bash(code -r *)
  - Bash(open -a "Visual Studio Code" *)
  - Bash(node ${CLAUDE_SKILL_DIR}/../executioner/scripts/usage.mjs *)
metadata:
  baseline: 2026-12-11
---

# Plan with everything on file

Arguments: $ARGUMENTS

The planning that comes before `/execution-runbook` settles what is built: the user's asks and decisions, the readings of the code, the research, the design and what it was chosen over, and the order of the parts. Its product is the source plan, the file `/execution-runbook` turns into an execution plan, which `/executioner` then runs. A planning thread runs long, sends out subagents and whole workflows, and holds most of what it has settled in its context alone, where a summary thins it, a restart ends its hooks, and a usage limit cuts it mid-turn with no warning. This skill makes the files the planning's memory: from its run on, nothing the planning needs is in the context alone, so the thread can be cut, summarised or replaced by a fresh one at any moment for the cost of the step in hand.

The thread's id is `${CLAUDE_SESSION_ID}` and this file is `${CLAUDE_SKILL_DIR}/SKILL.md`. Read from disk, it shows a name in braces after a dollar sign where the harness fills a value in.

The user types it as the first message of a thread that is to plan, or later, once a thread has turned out to be one: the run is the same, and a later one first writes down what the thread already holds (*A start mid-thread*). A thread starts it itself, with the Skill tool, only where the user or its prompt asks for it, by name or in their own words that the planning be kept on file. A thread that sees its work has become the planning for a runbook says so in one line, with the command, and starts nothing. This text returning after a summary is the rules returning and no new run: no folder is made and nothing is written down a second time.

## The argument

- **Nothing, or a topic,** opens a new planning. The topic is a few words for what is built, the user's or else the thread's choice, said in the first message; it names the folder.
- **A path,** to a planning folder or to a file in one, takes up the planning that folder holds, from its files (*Taking a planning up*).

## The folder

`<plans directory>/<repository folder name>-<topic>/`, the plans directory being `~/.claude/plans` or the `plansDirectory` setting and the topic in kebab case, made with `mkdir -p`. It is outside the repository, so no thread commits it and every thread reads it, and it is the folder `/execution-runbook` writes its execution plan into outside plan mode, beside the source plan. A folder of that name that already holds a planning is taken up, never written over. It holds:

- **`source-plan.md`,** the product, in the shape *The source plan* gives. The setup opens it with its header and the headings of its parts, and a part is written when the planning settles it, never saved up for the end.
- **`state.md`,** the planning's state, short and written whole each time. Its first line is fixed: `Planning: <topic>. Folder: <path>. Skill: ${CLAUDE_SKILL_DIR}/SKILL.md. A fresh thread takes it up with /execution-plan <path>.` Under it: the stage; the resume list, in order, each step with the file it uses; what is in flight, each agent, workflow or thread due to answer with its id, its model, the file its result lands in and what the result is for; what has been asked of the user and not answered; what is still to confirm with them; and the files a resume reads, in order.
- **`notes/`,** one file for each result: a subagent's return, a reading of a library or a page, a comparison, a panel's designs and its judges' verdicts. Notes the project already keeps elsewhere stay where they are and are listed in `state.md` by their paths.

## Rules that hold throughout

- **Files before context.** What the planning rests on goes into its file in the turn it arrives, before anything is built on it: a decision of the user's into the source plan's first part, a finding into a note, a result into the note its agent was given.
- **The user's words are the user's.** A decision is written as the user's only where the user made it, in this thread or in a file they wrote, with its date and in their words where the wording matters. What the thread proposes, a design, an order of parts, a recommendation, is written as the thread's and as open until the user takes it. What reached the thread through a summary or another thread's relay is marked so and listed in `state.md` as still to confirm. `/execution-runbook` takes the source plan's decisions as standing and asks again only those the tree contradicts, so nothing goes among them on the thread's own reading.
- **A reading carries its source.** A claim about the code is a reading of the tree at a named commit on a named day; a claim about a library, a page or a tool names where it was read. The runbook checks readings against the tree and takes none as fact.
- **The repository is not changed:** no checkout, no commit, no install, no edit to a tracked file. A trial that needs code runs from a folder of its own under the planning folder; where it must run in the tree it is the user's to allow, and what it leaves there is listed in `state.md` until it is removed.
- **`state.md` is current before every wait and every launch:** before a turn ends, before an agent or a workflow goes out, and after each result is filed. It is what a cut thread is taken up from, and a state older than the last launch is the fault this skill is there to prevent.
- **After any summary** of the context, read `state.md`, then this file whole, then the source plan as far as the next step needs it, and go on from the resume list. Where the summary and a file disagree, the file stands; what only the summary holds is checked before it is used.
- **The thread's own work is judgment:** the design, the verdict between alternatives, each recommendation and the source plan's words. The first message names the model and effort the thread runs on, and where the model is weaker than the strongest the account has, Fable where available and otherwise Opus, says so once; what is mechanical goes out to cheaper models, as *Usage limits* has it.

## Usage limits

The harness shows the account's usage to the user alone, with `/usage`, and gives a thread no figure. A limit that is reached ends the turn where it stands, refuses every call of every agent the thread has out, and may refuse the harness's own summary of the idle thread, and the thread gets no turn in which to say so. So a limit is prepared for by every rule above, by reading the figures before work goes out, and by how it is sent out:

- **The figures are read before work goes out.** One call: `node ${CLAUDE_SKILL_DIR}/../executioner/scripts/usage.mjs`, the executioner skill's script, linked or copied beside this one, with `--model fable` after it where this thread, or an agent about to go out, runs on Fable: a model with a weekly window of its own is reported only by a call on that model. It prints one line, `usage: 5-hour 47%, resets 18:00; week 33%, resets Dec 13 12:00`, with `Fable week 63%` after it on a Fable call and any other window under the name the harness gives it, from a call of about a thousand tokens that belongs to no thread and saves nothing. Give the command as it stands here, its path not shortened: it is pre-approved in these words. Run it at the setup, before each stage of agents or a workflow goes out, and before a step that will run long; its line goes into the first message and into any reply that holds work back. Where it prints `usage: not read`, say so once and go on by the rules below without the figures.
- **Judgment stays here, and the rest goes to a cheaper model.** Searching, reading and extracting go to subagents on the cheapest model that does them well, named in the launch, `haiku` or `sonnet`, the Explore agent for a search of the tree; what they return is judged here. An agent that designs or judges runs on the model this thread runs on. A cheaper model spends less of every limit, and nothing of an allowance that is one model's own.
- **Each agent writes its own result.** Its brief names the one file under `notes/` its result goes into, whole and readable on its own, written before it reports, and asks for a few lines back and not the result. Where an agent cannot write a file, the thread files what it returns at once, before it reads the next.
- **A launch is listed first.** Before agents go out, `state.md` lists each with its task, its model and its file. A result counts as done when its file is there and whole, never because a notice said so or the thread remembers it.
- **Work goes out in stages.** No more goes out at once than the next step of judgment needs, six agents at most unless the user has said to run more, and a stage's files are read and judged before the next stage goes out. A workflow's agents are briefed the same way, each to its own file, so that after a cut one is run for the missing files alone; where the harness offers to resume the earlier run, that is used, and the files still say what is done.
- **From 80% of the 5-hour window, or 95% of a weekly one, nothing is launched** and no long step is begun, whether the script read the figure or the user gave it, as they may at any time, or said that a limit is near: the thread files what it holds, brings `state.md` current, says the figures, what is left and when the window resets, and stops there, with `/compact-prep hold` where that skill is listed. It gives both ways back: `continue` here, or the command for a fresh thread, which costs less where this one is large, a context left quiet for an hour being read again whole and uncached. Where it is one model's weekly allowance that runs short, it says that a fresh thread on another model takes the planning up, and gives the command.
- **A refusal ends the launching.** Where a call comes back refused for a limit, with a line such as `You've hit your 5-hour limit · resets 7pm`, launch nothing more, retry nothing, and start no timer to wait it out. Bring `state.md` current from the files that are there and, where the thread still has a turn, say the limit's line as it came, what finished, what did not, and that `continue` after the reset takes it up.
- **The turn after a cut,** the user's `continue` or any message after a turn that ended on a limit's line or mid-step: before anything else, read `state.md`, list `notes/`, and check each thing in flight against its file. Say in a few lines what landed and what is run again, then go on. Nothing is done again that a file holds, and nothing is taken as done that no file holds.

## What the turn does

1. In plan mode a thread writes its plan file alone, and this skill's files cannot be kept: say `In plan mode /execution-plan cannot keep its files: turn plan mode off and type it again.` and set nothing.
2. Start the compact-prep skill with the Skill tool, where this thread's skills list it and the thread is not already under its rule. Where they do not list it, say once that the planning goes on with nothing to pause it for a compaction, and go on.
3. Take the facts with read-only git: the repository's folder name, the branch, its tip, and whether the checkout is clean. Read the usage figures, as *Usage limits* has it.
4. Settle the folder. On a path, or where the folder the topic names already holds a `state.md`, go to *Taking a planning up*. Otherwise make the folder, write `source-plan.md` with its header and headings, and write `state.md`.
5. Where the thread already holds planning, write it down, as *A start mid-thread* has it, before any new step.
6. Where compact-prep's note is there, add under its rule's line the files a resume reads, by their full paths: `state.md`, this file, `source-plan.md`.
7. Give the first message, then go on with the planning, or with the rest of the prompt that had the thread start the skill.

The first message says, in this order: `Planning on file: <the folder>.`; the files made or taken up; whether compact-prep's rule stands; the model and effort the thread runs on, `${CLAUDE_EFFORT}` being the effort; the usage line as the script printed it; after a start mid-thread, the decisions as written, one line each, for the user to correct, and what the context no longer held; and last, `If a usage limit cuts this thread, send continue here after the reset, or take the planning up in a fresh thread with:` over one fenced block that holds `/execution-plan <the folder>` alone.

## A start mid-thread

Started in a thread that already holds planning, the run writes that planning down first:

- **The user's asks and decisions,** from their own messages in this context, each with its date, into the source plan's first part. Where the context opens on a summary, they are taken from the messages the summary quotes, each marked `(from a summary)` and listed in `state.md` as still to confirm.
- **What has been done.** A result that is in the context alone goes into a note; one a file already holds is listed by its path: the plan file the harness named for the thread, notes kept elsewhere, an earlier handoff. Such files are used where they are, never moved or rewritten, but for one in a folder a reboot clears, which is copied into `notes/`.
- **The readings of the tree,** with the commit they were made at, and the design as far as it has come, with what is still open, as the thread's.
- **What is in flight,** with its ids, into `state.md`.

What the thread holds that is no part of the planning is left as it is.

## Taking a planning up

Read `state.md`, then `source-plan.md`, then no more than the resume list's first step needs. Check what `state.md` lists as in flight against the files. The first message, in the order *What the turn does* gives, says in place of the files made where the planning stands, what landed while no thread held it, and what is done next; `state.md` is brought current, and the planning goes on. The thread that held it before is sent nothing and is taken as ended; where the user goes on there as well, they say so.

## The source plan

It opens `# Source plan: <what is built>`, and under that: that it is for `/execution-runbook`; when it was written and by which thread; the branch and commit it reads the tree at; that the execution plan goes beside it, at `<the folder>/execution-plan.md`, where the runbook runs outside plan mode; and how to read it, a line for each part. Its parts, numbered in this order, one left out where it would hold nothing:

1. **The user's decisions,** numbered and dated. They stand, and the runbook asks again only those the tree contradicts.
2. **What has been done,** and the file each result is in, so that no thread does it again.
3. **Readings of the tree** and of the machine, each with its commit and day: to check, never facts.
4. **The design,** as the thread's, saying which of it the user has gone through.
5. **The parts of the work and their order,** as proposed: open, unless the user has approved them.
6. **The choices that are the user's to make,** each with the thread's recommendation: the runbook asks them in one pass before it writes.
7. **The rules that bind every thread,** from the user's decisions and the project's own instructions.
8. **How the finished work is verified.**
9. **What was considered and left out,** each with the reason.
10. **Where the notes are.**

A part's detail may be a file of its own under `notes/`, named in the part and then part of the plan. The file is not edited once the runbook has read it, so that its line numbers hold.

## The close

The planning closes on the user's word, or where nothing is left open but what part 6 lists.

1. Fill every part, and check the plan: each decision in part 1 is the user's own and dated; nothing in `state.md` is still to confirm; each reading names its source; each result is in a file; part 6 holds every open choice.
2. Have one subagent that has seen nothing else read the source plan alone and list what a thread holding only that file could not act on. Mend what is real, and say what was left.
3. Write `state.md` a last time, its stage `closed`.
4. Report: the source plan's path, opened in the editor with `code -r <path>`, or `open -a "Visual Studio Code" <path>` where `code` is not installed; how many decisions it holds and which choices it leaves to the user; then the last lines, `Next, as the first message of a fresh thread, on Fable where available and otherwise Opus:` over one fenced block that holds `/execution-runbook <the source plan's path>` alone, the version before the path where the user has named one. The thread is fresh because the runbook keeps a thread only at its first context with nothing in it but the plan's making, which a planning thread is not; its model is named because the runbook's work calls for the strongest the account has, and a thread keeps the model it starts on, a change writing its whole context again.
