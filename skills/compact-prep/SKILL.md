---
name: compact-prep
description: Put this thread under a standing rule that pauses it for /compact at an opportune moment once its context has passed a minimum size, 300,000 tokens unless one is given. The thread measures its own context at each whole point of its work; past the minimum it writes what only its context holds into its state file, or into its note where it keeps none, checks the real state, asks for /compact and gives the one prompt to send after it. With now it pauses at the nearest whole point whatever the size, and with off the rule is lifted. It never compacts, commits or stops anything. Run by hand only, once, in the thread to be compacted.
argument-hint: "[size | now | off]"
disable-model-invocation: true
allowed-tools:
  - Read
  - Grep
  - Glob
  - Edit(~/.claude/plans/**)
  - Write(~/.claude/plans/compact-prep/**)
  - Bash(git status *)
  - Bash(git log *)
  - Bash(git rev-parse *)
  - Bash(git branch --show-current *)
  - Bash(git worktree list *)
  - Bash(git stash list *)
  - Bash(node ${CLAUDE_SKILL_DIR}/../executioner/scripts/tail.mjs *)
metadata:
  baseline: 2026-12-03
---

# Prepare a thread for a compaction

Arguments: $ARGUMENTS

Only the user or the harness compacts a thread: `/compact` is the user's to type, and the harness compacts on its own when the context nears its line or the thread has sat idle. A summary is lossy and a file is not, so this skill's work is everything before the compaction: it picks the moment, leaves nothing the thread needs in its context alone, and ends by asking for `/compact` and giving the one prompt to send after it.

The thread's own id is `${CLAUDE_SESSION_ID}`, which the harness fills in here, and this file is `${CLAUDE_SKILL_DIR}/SKILL.md`. The thread's note is `~/.claude/plans/compact-prep/${CLAUDE_SESSION_ID}.md`: the one place a resume starts from, which outlasts a reboot as a scratchpad does not. It is this skill's own file, written on the user's command whatever the thread's rules say of other files. The harness brings this text back after a summary of the thread's context, with the argument of its last run: that is the standing rule returning, and no new run (Rules). It does not always, which is why the note's line gives this file's path.

## The argument

- **A size, or nothing,** puts the thread under the standing rule below with that size as its minimum, 300,000 tokens where nothing is given. A size is tokens written out, a whole number of 1,000 or more, `300,000` or `300000`; thousands, a number with `k`, `300k`; or millions, a number with a decimal point or with `m`, `0.3` or `0.3m`, which on a window of a million tokens is also the share of it. Anything else is not guessed at: a whole number under 1,000 with no letter, such as a bare `300`, a zero, or a million tokens or more, which no window holds, gets the one line `Not a size: <the argument>. A size is tokens (300,000), thousands (300k) or millions (0.3). Nothing is set.`
- **`now`** pauses the thread whatever its size, at the nearest whole point: the edit in hand is finished and nothing more. It sets no rule and lifts none.
- **`off`** lifts the rule: its line comes out of the note, which stays with whatever else it holds, and the one line `The rule is lifted: this thread no longer pauses for a compaction on its own.` says so, or `No rule is set here.` where the note holds none.

## What the turn does

On `off`, or on an argument that is neither a size nor `now`, the turn is the one line above and nothing else. Otherwise:

1. Measure the context, in one call, with the directory the thread was opened in:

   ```bash
   node ${CLAUDE_SKILL_DIR}/../executioner/scripts/tail.mjs --size ${CLAUDE_SESSION_ID} --cwd <that directory>
   ```

   It prints `context: <n> tokens at its last reply`, and `<n>` is the size. The script is the executioner skill's, linked or copied beside this one. Where it is not there, or prints no size, say so in one line with the path it was looked for at, and set nothing: the rule cannot be kept without the measure.
2. On a size or nothing, write the rule into the note, making the note where there is none and replacing the line where one is there: the one line `Rule: /compact-prep, minimum <minimum> tokens. Its text is ${CLAUDE_SKILL_DIR}/SKILL.md, read again after a summary that has not brought it back.`
3. Under the minimum, answer in one line and go on with whatever the thread was doing: `Watching: this thread pauses for a compaction once its context passes <minimum> tokens. It holds <n> now.`, both sizes written out in full, as `300,000`.
4. Past the minimum, or on `now`, go on to the pause, at the opportune moment. A run that finds the context just summarised, with no work in it since, has nothing to prepare, as a `now` typed while the harness was compacting does: it answers in one line and carries on, `Just compacted: this thread holds <n> tokens, and there is nothing to prepare.`

## The standing rule

- **Measure at each whole point:** between the steps of the work and before ending a turn, one call of the script. Between steps the call goes out with the next step's first call, and only before ending a turn is it a round of its own, since every round reads the whole context again; where it shows the thread past the minimum, the step begun with it is the last. Under the minimum, say nothing and work on.
- **The size is a minimum.** The thread never pauses under it; past it, it pauses at its first opportune moment, which may be well past.
- **While paused,** a task's notice or another thread's message that arrives is recorded and not built on: do only what frees something another thread waits on, such as a lock, a port or a server, bring the files current, and end on the report's last lines again. No step is started until the compaction has been made, or the user says to carry on without one. The prompt of the last lines is no such word: where it arrives with the report still standing above it and no summary between, no compaction has been made, and the answer is the one line `No compaction has been made yet: type /compact, then send the prompt again.`
- **After any summary** of the context, the user's or the harness's, a pause is over. Read the note before anything else: it is the pointer, and the files it names follow in its order, which is the order the thread's own rules give. Then carry on, still under the rule. Where the summary and a file disagree, the file stands. Where the harness's summary came before a pause the thread had announced was reported, the first reply says so in one line, since the user may be waiting to type: `The harness compacted first: the pause is off, and no /compact is due.`

## The opportune moment

The thread pauses at the first point where all three hold:

- **Its own step is whole.** No file is half-edited, no change part-applied, no commit, rebase or merge mid-way, and a check it started in the foreground has reported.
- **Nothing in flight needs it before it ends.** Work in the background that reports by a notice is not waited for: it runs on across a compaction, and the pause records it.
- **No exchange lives in the context alone:** a question put to the user and not answered, another thread's message read and not acted on, a result returned and not yet used or written down.

Where the command finds the thread past the minimum and not at such a point, the thread says first, in one line, what it finishes and about how long: `Pausing once the suite reports, about 4 minutes.` It writes the state as it stands at once, since the harness may compact before the point is reached; then it carries the step in hand to its end, starts nothing after it, brings the files current and pauses. The wait is bounded by the step in hand, never the task: where that step is long, the thread takes the nearest whole point inside it, and the resume list opens with what is left of the step, a check to run again among it.

## The pause

1. **Find where the thread's state lives.** A thread that keeps it in a file already, a plan with a progress table, a ledger or a handoff, brings that file current in its own shape, under whatever rules its own skill or prompt sets for the file; its note then holds the rule's line and the files a resume reads, by their full paths and in the order the thread's own rules give, its skill or handoff first where it has one, and restates none of their state. A thread with no such file keeps its state in the note itself, written whole each time. A state file in a folder a reboot clears, a scratchpad or another temporary one, is first moved to `~/.claude/plans/compact-prep/${CLAUDE_SESSION_ID}/` and kept there from then on, unless the thread's own rules fix its place, which the report then says in one line; what else a resume needs from such a folder is listed in the state with how it is rebuilt.
2. **Write down what only the context holds:** the stage, and by whose word it runs or waits; the user's standing asks and decisions in this thread, in their words, each with its time where the thread still has it; what is settled, by commit, file or id; findings not yet filed, filed where the thread files them, and values measured and not yet written; what is left, as an ordered resume list, each step with the file it uses. A draft the thread keeps on disk whose claims have gone stale is corrected now.
3. **Record what is in flight:** each task, workflow or thread due to answer, with its id, where its output lands, when it should end, what its result is for, and how to read the result from disk where its notice is lost.
4. **Check the real state** with read-only commands and record what applies: the branch, its tip, the changed paths, stashes, worktrees, and every server, port, lock or setting the thread holds or changed. A value is recorded as read now, never as remembered.
5. **Report,** and end the turn on the report's last lines.

## The report

- **The verdict first:** `Paused for a compaction: its context holds <n> tokens, past the <minimum> minimum.`, or on `now`, `Ready to compact: its context holds <n> tokens.`, `<n>` being the last measure taken.
- **What was recorded and checked,** as a short list, each item with where it is written.
- **Another route, where one serves better,** in one line: a fresh thread, where the files hold everything, nothing is in flight and no other thread sends to this one. The last lines are given all the same, since the choice is the user's.
- **The last lines:** `Type /compact, then send this:` and under it one fenced block holding the prompt, with the note's path written out in full: `Continue. Read <the note> and the files it names, in its order, then carry on from the resume list, still under /compact-prep's rule.`, the last clause left out where the thread is under no rule. What the thread's own rules ask of every report goes above these lines, and nothing follows the block.
- No line is written for `/compact` to carry. Everything such a line would hold is in the files, this report is the last thing the summary reads, and the prompt sends the thread to the files whatever the summary says. A line of the user's own after `/compact` still steers the summary, and is theirs to add.

## Rules

- The skill writes the note and the thread's own working files: its state file, and the lists and drafts it already keeps, where a finding is filed or a stale claim corrected. It changes no other file, commits nothing, stops nothing and never runs `/compact`.
- The summary is taken as lossy: an id, a commit, a path or the user's wording that matters is in a file, and the prompt restates none of it, so it stays right where the summary is wrong.
- The harness may compact at any time, so the files are written before the report, never after.
- This text returning after a summary is no run of the skill: nothing is announced or paused on its account, a `now` it carries has been done, and the minimum is the one the note records, or none where the note records none.
- The commands the frontmatter names are pre-approved for the turn this skill opens, the measure among them, and are no limit: every other read-only check, every later measure, the move of a state file, and a write to a working file kept outside `~/.claude/plans`, runs under the permission mode the user set. Where a measure is refused or asked about, say once that the rule needs that one command allowed, give it in a fenced block, and go on.
