# answer

A `/answer` skill for Claude Code. It reviews a decision a thread has put to the user, a question
panel or the question, choice or offer a reply ended on, and applies its answer where that is clear
and obvious, or poses it again, with what the review found, where it is not. With nothing after it
the decision is the thread's own; given a thread's name, or a description such as `commit thread`,
it finds the one that thread posed. The model and effort are judged for each decision, and the
run stops to ask for them only where the thread is set under what the decision warrants. It
reads, and changes nothing of its own.

## Install

Link the folder into the project and type `/answer` in a thread. It needs no other skill beside
it. A link runs the skill as this repository has it, with no copy to keep current, and is kept out
of the project's history.

Run these from the root of this repository, the Claude-Skills clone, not from the project.
`/path/to/project` is the root of the project that gets the skill:

```bash
mkdir -p /path/to/project/.claude/skills
ln -sn "$PWD/skills/answer" /path/to/project/.claude/skills/answer
echo .claude/skills/answer >> /path/to/project/.git/info/exclude
```

With `/link-skill`, the three lines are one command: `/link-skill answer /path/to/project` from
the clone, or `/link-skill answer` from the project, and a bare `/link-skill` in the project links
it with the rest.

A copy, for a project's own version, also from the root of the Claude-Skills clone:

```bash
mkdir -p /path/to/project/.claude/skills
cp -R skills/answer /path/to/project/.claude/skills/answer
```

A link or copy at `~/.claude/skills/answer` works in every project; the repository's
[Install](../../README.md#install) says when the user level suits.

## Usage

```
/answer                  the decision this thread posed and the user has not answered
/answer commit thread    the decision posed by the thread a /commit opened
/answer executioner      the decision posed by the thread of that name
/answer the M7 thread    the decision posed by the thread whose title holds M7
```

- **In the thread that posed it,** after a reply that ends on a question, a choice or an offer:
  type `/answer`.
- **With a panel open,** choose `Other` and enter `/answer` there. A panel's options take no text
  and no note; `Other`, which every panel has, is the one entry that does, so it is how the command
  reaches a thread that waits on a panel. The thread starts the skill itself on reading it. A panel
  closed without an answer, with `/answer` typed after it, comes to the same.
- **From another thread,** with the name of the thread that posed it, or a few words that describe
  it. This is the way for a decision in a thread whose model is set by its plan or its skill, a
  milestone's or a `/commit` run's: the review is made in a fresh thread on the model the decision
  warrants, and the thread that posed it keeps its own.

A thread starts the skill itself only where the user asks for it by name, in a message or under a
panel's `Other`. It never starts it on its own judgment, to settle what it would otherwise put to
the user.

## The model and effort

No setting is fixed. What a decision warrants cannot be known before the decision is found, so the
thread judges it then, from three things it reads off the decision and never from how sure it
feels of an answer: what the answer governs, what must be read and held together to judge it, and
what a wrong answer would cost. Three marks give the range and fix nothing:

- **A lookup,** which one fact or rule on file settles, is answered on any model at any effort.
- **An ordinary decision,** judged over a few sources, narrow in what it governs and cheap to
  undo, is answered on Fable or on Opus, whichever the thread is on, at about `high`. No change of
  model is asked for it.
- **A decision that warrants the strongest model in earnest,** one that governs a whole milestone,
  a release or a design, calls for Fable, and at `xhigh` where its reach is that wide.

Not every account has Fable, and a thread on another model cannot tell whether this one has. So
wherever Fable is named, the next best is named with it and judged for the same decision: Opus, at
an effort never under the one named for Fable, the weaker model needing at least what the stronger
does, and as far above it as the decision calls for, `max` where Fable was warranted in earnest.

Finding the decision is reading, and is done at any setting. The thread then reads what it runs
on, and the review is made where it stands wherever that answers the decision well:

| The thread, against what the decision warrants | What the run does |
| --- | --- |
| At or above it | goes on, and says nothing of either |
| On a model that serves, under the effort | stops, and gives the `/effort` command to paste; `continue` takes it up |
| On Opus where Fable is warranted, the first time | stops whatever the effort: asks for Fable, says that not every account has it, and names Opus at its effort as the next best; `continue` takes it up either way |
| On Opus after that stop | accepts Opus for the thread, and checks the effort alone |
| On a model under Opus, for more than a lookup | stops, as for Opus, and again at a `continue` that finds the model unchanged |

A `continue` on Opus is taken as the answer to whether the account has Fable. A `continue` that
finds the effort still under what the decision warrants gets the same stop. A stop is lifted only
by words of the user's that name the setting they keep, as `go on at high`, and for that run
alone. Each stop names the decision that waits on it, and none is made where nothing is open.

A change of effort writes nothing again. A change of model writes a thread's whole context again
at the new model's price, and leaves the thread on a model its own work may not be set for. So a
stop for the model also gives the other way, a fresh thread on the model and effort it names, in
the form the decision's grounds call for:

- **The command,** `/answer` with the thread's name, where what was posed is whole in itself or
  its grounds are on file and named in it: the fresh thread reads the decision from the transcript
  and needs nothing more.
- **A prompt** to paste, where the decision is the thread's own and what it rests on lies in the
  thread's context, neither in what it posed nor on file: a finding of its work, a word of the
  user's from earlier, a measurement, a state that is not committed. Its first sentence has the
  fresh thread start the skill with the posing thread's name. Under that it gives the grounds and
  no case: each with where it is read, the user's words quoted, and what no file holds marked as
  the thread's own claim. It argues for no option and names no answer, and the fresh thread reads
  each ground where the prompt says and takes none on its word.

It sets no `model` and no `effort` in its frontmatter: either would hold for the one turn the
command opens and for no later one, a `model` field would change the model under a thread whose
context is cached for another, and neither could follow the decision.

## What a run does

1. Finds the decision. In its own thread that is what the thread last put to the user and the
   user has not answered: a panel closed without an answer, a panel answered with the command
   under `Other`, or the question a reply ended on. For another thread, it lists the threads open
   now with ListAgents and the project's threads with the script, matches the name or the
   description, taking of several the one that is open now and stands at a panel or on a
   question, and asking which where that leaves more than one or none. It then reads what that
   thread last put to its user, any panel in full, from its transcript, never the transcript
   whole. Where nothing is open it says so, with where the thread stands, and ends.
2. Judges the model and effort the decision warrants, and stops only where the thread is under
   it, as above.
3. Reviews each decision alone, from what it reads in that run: the question and every option as
   worded, what the decision rests on in the tree, the rule of the skill, plan or project
   instructions the posing thread works by, and what the user has already said of the matter.
4. Applies each clear answer where the decision stands, and poses every other again.

### What counts as clear and obvious

All five hold, or the decision is posed again:

1. Something read settles it: the user's own word, or a fact of the tree, a tool or a source,
   which the review can name.
2. Every other option fails on something named, a fact or a rule, and not a preference.
3. Nothing in it is the user's alone: taste, naming, scope, what is built or left out, cost,
   priorities, or a trade in which each option gives something the others do not. What the user
   has already settled, by a word on file or a practice the tree keeps throughout, is the first
   test's and no longer one of these.
4. It sets off nothing hard to undo, nothing outside the project's own folder and nothing that
   leaves the machine: no push, deploy or delete, no discarding of work, no change to the
   machine's or the user's own settings, no message, post or payment sent.
5. The user, reading what the review read, would not stop to think.

A recommendation is not evidence: an option marked `(Recommended)` is the opinion under review,
and the review reaches its own answer from what the recommendation rests on, checking what the
posing thread states against the tree, which stands where the two differ. That a skill told its
thread to ask is no bar: the user was asked, and the command is their word on how the question
is settled.

### Where an answer goes

| Where the decision stands | A clear answer | Any other |
| --- | --- | --- |
| This thread | said in one line, `Answered: …`, with why, and the work goes on by it in the same turn; the user reverses it by saying so | posed again by panel, with what the review found above it |
| A panel open in another thread | marked `Clear:`, nothing being answered until the user enters it there; the reply closes on the entry, `Question <k>: Choose <n>. <label>`, or `Choose Other and paste:` over the text | posed again in the reply's words, with what the review found for and against each option, and answered in the panel where it stands |
| Another thread whose turn has ended, or whose panel was closed | sent to it by message, and the reply says it was sent, never that it was acted on | posed in the answering thread by panel, and the user's answer sent on by message |

No thread can choose an option in another thread's panel, and a message sent to a thread that
waits on one is read only once the panel is answered, so an open panel is always the user's to
enter, and a second panel in the answering thread would have them answer twice. A message that
cannot be sent, the thread not listed or sharing its name, goes into the reply as a block to
paste.

A decision posed again is posed better than before. The panel gets one question for each
decision; options that are each a whole answer, since none takes text, with no `Other` listed,
the panel adding its own; a last sentence in the question that says what to enter under `Other`
where a partial or qualified answer is likely; the review's recommendation first, marked
`(Recommended)`, only where the review has one; and an option the review found to fail on a fact
left out, and named above the panel with the fact. A decision the skill has posed again is the
user's: the command given again on it, in the same thread or in another, reviews again only where
something has changed since, which is a word of the user's, a fact on file, or the setting, the
command being given on a stronger model, or on the same model at a higher effort, than the run
that posed it again. The second review's verdict then gives both settings.

## The script

`scripts/decision.mjs` reads transcripts and changes nothing. Node 18 or later, no dependencies.

```
node decision.mjs --threads [--all] [--cwd <dir>] [--days <n>] [--not <thread id>]
node decision.mjs <transcript.jsonl | thread id | self> [--last <n>] [--all] [--cwd <dir>]
```

- `--threads` lists the project's threads written to in the last seven days, newest first, each
  with the name its tab shows, where it stands, when it was last written to, the message that
  opened it and its transcript; `--all` lists every project's, two days by default, each with its
  working directory. A thread stands at `panel open`, `panel closed unanswered`, `turn ended`,
  with `asks` where its last reply holds a question near its end, `turn stopped`, where its user
  stopped the turn, or `mid-turn`, where a turn is running or was cut off. The thread the script
  runs in is left out.
- With a thread, it prints the last two replies the thread put to its user, a reply that ended a
  turn or held a panel, each panel in full, every option with its label, description and preview,
  and what became of the panel: open, answered and with what, an answer that is no option being
  marked as text entered under `Other`, or closed with no answer. Then the messages typed among
  and after them, the last lines of a turn still running, where the thread stands, its working
  directory, and the model and effort its own last reply ran on. What a turn said on its way,
  between tool calls, is counted and left out, and a long reply is printed by its start and its
  end, where a question lies. `--last <n>` reaches further back. `self` is the thread it runs in.

The record shape inside a transcript is internal to Claude Code and may change; the script reads
only text blocks, a panel's questions and results, and a few labelled fields. Whether a thread is
open now, and busy or idle, is what ListAgents shows: the script reads what a transcript holds,
which does not tell a turn that is running from one that was cut off.

## With the other skills

It stands beside the others and needs none of them. A run's threads put decisions to the user
often: a `/commit` asks what to do with unpushed commits, an executioner poses what a milestone's
thread sent it, a guide asks before it changes the plan. `/answer` with that thread's name, typed
in a fresh thread, reviews the decision from the tree and the plan and gives the answer or hands
the decision back. In the loop's own threads the model is set by the plan or by the skill, so the
review is made from another thread and their model is left as it is.

## Keeping a copy current

This repository is the baseline; a project that links the skill runs the baseline itself and
needs none of this. The frontmatter's `metadata.baseline` is the date of the baseline a copy was
adapted from. A copy has no settings block of its own: what a project changes is nothing, or the
marks *The model and effort* gives for its decisions. To compare a copy, diff the files, from the
root of the Claude-Skills clone, with `/path/to/project` as the root of the project that holds the
copy:

```bash
COPY=/path/to/project/.claude/skills/answer
grep -n '^  baseline:' skills/answer/SKILL.md "$COPY/SKILL.md"
diff skills/answer/SKILL.md "$COPY/SKILL.md"
diff skills/answer/scripts/decision.mjs "$COPY/scripts/decision.mjs"
```

Differences that are the project's own stay; the rest is drift to carry over, after which the
copy's `metadata.baseline` is set to this file's.
