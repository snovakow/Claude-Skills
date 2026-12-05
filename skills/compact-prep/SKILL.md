---
name: compact-prep
description: Put this thread under a standing rule that pauses it for /compact at an opportune moment once its context has passed a minimum size, which is the one given, or 400,000 tokens, or less where the harness would summarise the thread first. A hook the skill carries measures the context after every tool call; past the minimum the thread writes what only its context holds into its state file, or into its note where it keeps none, checks the real state, asks for /compact and gives the one prompt to send after it. It has the user type /autocompact 1m where the harness's own summary would come sooner than at a million tokens, and asks for a compaction where a piece of work ends near that minimum. With now it pauses at the nearest whole point whatever the size, and with off the rule is lifted. It never compacts, commits or stops anything. Typed by the user, or started by the thread when the user or its prompt asks for it or asks that the thread be made ready for a compaction; never on the thread's own judgment.
argument-hint: "[size | now | off]"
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
hooks:
  PostToolUse:
    - hooks:
        - type: command
          command: 'for d in "$HOME/.claude/skills" "$CLAUDE_PROJECT_DIR/.claude/skills"; do if [ -f "$d/executioner/scripts/tail.mjs" ]; then exec node "$d/executioner/scripts/tail.mjs" --watch; fi; done'
          timeout: 10
  PreCompact:
    - hooks:
        - type: command
          command: 'for d in "$HOME/.claude/skills" "$CLAUDE_PROJECT_DIR/.claude/skills"; do if [ -f "$d/executioner/scripts/tail.mjs" ]; then exec node "$d/executioner/scripts/tail.mjs" --watch; fi; done'
          timeout: 10
  SessionStart:
    - matcher: compact
      hooks:
        - type: command
          command: 'for d in "$HOME/.claude/skills" "$CLAUDE_PROJECT_DIR/.claude/skills"; do if [ -f "$d/executioner/scripts/tail.mjs" ]; then exec node "$d/executioner/scripts/tail.mjs" --watch; fi; done'
          timeout: 10
metadata:
  baseline: 2026-12-04
---

# Prepare a thread for a compaction

Arguments: $ARGUMENTS

Only the user or the harness compacts a thread: `/compact` is the user's to type, and the harness compacts on its own, on any model, when the context reaches its line, some 33,000 tokens under its auto-compact window, and once a thread of 200,000 tokens or more has sat idle for about 54 minutes, which is how most of its summaries come, or is reopened after a restart with its cache gone. A summary is lossy and a file is not, so this skill's work is everything before the compaction: it picks the moment, leaves nothing the thread needs in its context alone, and ends by asking for `/compact` and giving the one prompt to send after it.

The thread's own id is `${CLAUDE_SESSION_ID}`, which the harness fills in here, and this file is `${CLAUDE_SKILL_DIR}/SKILL.md`. The thread's note is `~/.claude/plans/compact-prep/${CLAUDE_SESSION_ID}.md`: the one place a resume starts from, which outlasts a reboot as a scratchpad does not. It is this skill's own file, written on the user's command whatever the thread's rules say of other files. The harness brings this text back after a summary of the thread's context, with the argument of its last run: that is the standing rule returning, and no new run (Rules). It does not always, which is why the note's line gives this file's path. Read from disk, this file shows a name in braces after a dollar sign where the harness fills a value in: CLAUDE_SKILL_DIR is the folder this file is in, and CLAUDE_SESSION_ID the thread's id, CLAUDE_CODE_SESSION_ID in the shell.

The skill carries a hook, which the harness runs from the skill's start until the thread's process ends, across a summary. It measures the context after every tool call, as *The standing rule* says, and after any summary, the harness's or the user's, it tells the thread to read the note, with the first tool call that follows. Its lines open `compact-prep:`.

The skill runs on the user's command, typed, or is started by the thread itself, with the Skill tool, where the user asks for it, or the prompt that opened the thread, or a skill the user typed there: by its name, as an executioner's handoff does in the first line of a milestone's block and `/execution-runbook` does before its survey, or in the user's own words that the thread be made ready for a compaction, which is `now`. Either way it is the same run and the user's word. A thread never starts it on its own judgment, whatever its context holds, and never again because this text has returned.

What follows is the rule a run leaves standing, and it is all a thread needs after a summary. What a run of the command itself does comes last, in *The argument* and *What the turn does*: the harness brings back only the first 20,000 characters of a skill's text, and a text cut short inside those two sections needs no reading again.

## The measure

One call, with the directory the thread was opened in:

```bash
node ${CLAUDE_SKILL_DIR}/../executioner/scripts/tail.mjs --size ${CLAUDE_SESSION_ID} --cwd <that directory>
```

It prints `context: <n> tokens at its last reply`, and `<n>` is the size; further on it prints the harness's line, the size at which the harness summarises a thread unasked, or that it summarises none, the size from which it summarises a thread that sits idle, and the default minimum, with a sentence to say with it where the harness's auto-compact window is under a million tokens. Give the command as it stands here, its path not shortened: it is pre-approved in these words, and asked about in any others. The script is the executioner skill's, linked or copied beside this one.

## The standing rule

- **The hook measures,** after every tool call, and is silent under the minimum; past it, it tells the thread so, at the pass and again for every 25,000 tokens gained. The minimum it holds a thread to is the rule's, raised by what the thread's context held past 100,000 tokens when its cycle's work began, so that a large resume leaves the span of work what it was, and raised to 150,000 past the size at which the thread wrote the cycle's first file, where that is more, so that a thread that read and designed long before it wrote is not paused part-built. A sentence its line gives to say to the user goes into the turn's reply word for word, its command in a fenced block of its own. It takes the thread as past its minimum from 67,000 tokens short of the harness's line too, and says so, where the size given is more than the window allows or the thread has moved to a model on a smaller window, as from Fable to Opus: the harness would otherwise summarise it first. A restart of the thread's process ends it. It answers the note's write, and every measure the thread takes, in a line that opens `compact-prep:`; the thread measures so once after any summary, and before it ends a turn that is not its last. Where no such line comes back the hook is not running: the thread then measures at each whole point itself, with the next step's first call, since every round reads the whole context again, and says once that `/compact-prep`, typed again, brings the hook back.
- **Past the minimum the state goes on file at once,** as steps 1 to 3 of the pause have it, before anything else is begun, since the harness may summarise the thread before a whole point comes; each whole point after that brings it current. The size is a minimum: the thread never pauses under it, and past it pauses at its first opportune moment, which may be well past.
- **Where little of the work is left,** its last steps and its report, the thread does not pause: it keeps the state current and works on to the end, since a summary and the reading after it then cost more than they save. Not further than 100,000 tokens past the minimum: from there the hook says so, and the thread pauses at the nearest whole point whatever is left but its closing report. The turn that closes the thread's work measures nothing.
- **A wait is prepared for.** Before a turn ends on a wait for the user or another thread, with the context at or past the size from which the harness summarises an idle thread, 200,000 tokens unless the measure prints another, the state is brought current: 54 minutes of quiet bring the harness's summary, on any model, and the next turn then opens on `Compacted using a summary written while you were away`.
- **Work that ends near the minimum is a place to compact.** Where a turn ends with a piece of the thread's work finished, its result reported and on file, and the context within 100,000 tokens of the minimum, the state is brought current and the turn ends on the request for a compaction: the line `This thread holds <n> tokens, most of them from work now on file.`, and under it the report's last lines, with their prompt, as *The report* gives them. The next piece of work would carry the thread past its minimum part-way, and a pause between two pieces loses nothing in hand, where one in the middle of a piece has its reading to do again. Further under the minimum no compaction is asked for, whatever ends: a reset there about pays for itself in tokens and no more, while it costs the user a step and the thread a lossy summary after every piece of work (measured 2026-12-04, when the size was 200,000 and the user asked why a thread at a fifth of its window called for one: a reset made at 226,214 tokens spent some $1.30 and saved some $1.10 over the 37 requests that followed, and one thread had asked six times in under five hours, four of them under 300,000). The thread then waits as it is, its state current as the rule on a wait has it, so that the harness's idle summary, where the wait is long, finds it prepared. The hook's answer to the measure taken before the turn ends says which of the two holds. The prompt goes with the request since nothing else is sure to send the thread to its note, the hook speaking only with the first tool call after a summary. The request is left out where the next task is known and builds on what the context holds, and in a thread whose turns another thread's messages start.
- **While paused,** a task's notice or another thread's message that arrives is recorded and not built on: do only what frees something another thread waits on, such as a lock, a port or a server, bring the files current, and end on the report's last lines again. A message of the user's that is not their word to carry on is treated the same: it is answered in one line, what it asks goes into the resume list, and the last lines are given again, since a `/compact` typed while a turn works on it finds the state on file behind the context (the user's word, 2026-12-04). No step is started until the compaction has been made, or the user says to carry on without one. The prompt of the last lines is no such word: where it arrives with the report still standing above it and no summary between, no compaction has been made, and the answer is the one line `No compaction has been made yet: type /compact, then send the prompt again.`
- **After any summary** of the context, the user's or the harness's, a pause is over. Read the note before anything else: it is the pointer, and the files it names follow in its order, which is the order the thread's own rules give. Then, the reading done and before the first step of work, measure once with `--resumed` added to the measure's command: the hook counts the cycle's span of work from that size and raises the minimum by what it holds past 100,000 tokens, and a note that names less to read still serves better than the raise. Then carry on, still under the rule. Where the summary and a file disagree, the file stands. Where the harness's summary came before a pause the thread had announced was reported, the first reply says so in one line, since the user may be waiting to type: `The harness compacted first: the pause is off, and no /compact is due.`

## The opportune moment

The thread pauses at the first point where all three hold:

- **Its own step is whole.** No file is half-edited, no change part-applied, no commit, rebase or merge mid-way, and a check it started in the foreground has reported.
- **Nothing in flight needs it before it ends.** Work in the background that reports by a notice is not waited for: it runs on across a compaction, and the pause records it.
- **No exchange lives in the context alone:** a question put to the user and not answered, another thread's message read and not acted on, a result returned and not yet used or written down.

Where the command finds the thread past the minimum and not at such a point, the thread says first, in one line, what it finishes and about how long: `Pausing once the suite reports, about 4 minutes.` It writes the state as it stands at once, since the harness may compact before the point is reached; then it carries the step in hand to its end, starts nothing after it, brings the files current and pauses. The wait is bounded by the step in hand, never the task: where that step is long, the thread takes the nearest whole point inside it, and the resume list opens with what is left of the step, a check to run again among it.

## The pause

1. **Find where the thread's state lives.** A thread that keeps it in a file already, a plan with a progress table, a ledger or a handoff, brings that file current in its own shape, under whatever rules its own skill or prompt sets for the file; its note then holds the rule's line and the files a resume reads, by their full paths and in the order the thread's own rules give, its skill or handoff first where it has one, and restates none of their state. A thread with no such file keeps its state in the note itself, written whole each time, under the rule's line and the paths of what its prompt had it read first, a plan's sections or a handoff's files, where it still works from them, and no more of each than the work left needs, by section or line range: a summary keeps their rules less well than they do, so a resume reads them again, and what it reads is written to the cache anew and carried to the thread's end. A state file in a folder a reboot clears, a scratchpad or another temporary one, is first moved to `~/.claude/plans/compact-prep/${CLAUDE_SESSION_ID}/` and kept there from then on, unless the thread's own rules fix its place, which the report then says in one line; what else a resume needs from such a folder is listed in the state with how it is rebuilt.
2. **Write down what only the context holds:** the stage, and by whose word it runs or waits; the user's standing asks and decisions in this thread, in their words, each with its time where the thread still has it; what is settled, by commit, file or id; findings not yet filed, filed where the thread files them, and values measured and not yet written; what is left, as an ordered resume list, each step with the file it uses. A draft the thread keeps on disk whose claims have gone stale is corrected now.
3. **Record what is in flight:** each task, workflow or thread due to answer, with its id, where its output lands, when it should end, what its result is for, and how to read the result from disk where its notice is lost.
4. **Check the real state** with read-only commands and record what applies: the branch, its tip, the changed paths, stashes, worktrees, and every server, port, lock or setting the thread holds or changed. A value is recorded as read now, never as remembered.
5. **Report,** and end the turn on the report's last lines.

## The report

- **The verdict first:** `Paused for a compaction: its context holds <n> tokens, past the <minimum> minimum.`, or on `now`, `Ready to compact: its context holds <n> tokens.`, `<n>` being the last measure taken.
- **What was recorded and checked,** as a short list, each item with where it is written.
- **Another route, where one serves better,** in one line: a fresh thread, where the files hold everything, nothing is in flight and no other thread sends to this one; or the clear the thread's own skill provides, as `/executioner` and `/executioner-guide` do in their Clear line, whose command is then the one to give. The last lines are given all the same, since the choice is the user's.
- **The last lines:** `Type /compact, then send this:` and under it one fenced block holding the prompt, with the note's path written out in full: `Continue. Read <the note> and the files it names, in its order, then carry on from the resume list, still under /compact-prep's rule.`, the last clause left out where the thread is under no rule, and where the report offers a fresh thread, ending instead `under /compact-prep's rule, which a fresh thread starts first, with the Skill tool.`, a fresh thread having neither the rule nor its hook. Where the thread's work has ended, `, alone or with your next request under it` goes before the colon. What the thread's own rules ask of every report goes above these lines, and nothing follows the block.
- **The request stands alone.** The report asks nothing else of the user in this window: no question, no other step answered here, and no list that sets the compaction beside other things to do. A step of theirs in another thread is named above the last lines as needing no word here until the compaction is made. Asked for several things at once, a user answers them at once, and the thread is at work on the answer when `/compact` arrives (the user's word, 2026-12-04).
- No line is written for `/compact` to carry. Everything such a line would hold is in the files, this report is the last thing the summary reads, and the prompt sends the thread to the files whatever the summary says. A line of the user's own after `/compact` still steers the summary, and is theirs to add.
- The report goes to the user, here, and to no other thread: a message about a pause would start a turn in the thread that got it, with nothing for it to do. A thread that reports to another when its work is done sends that report as its prompt says, and nothing before it about a pause.

## Rules

- The skill writes the note and the thread's own working files: its state file, and the lists and drafts it already keeps, where a finding is filed or a stale claim corrected. It changes no other file, commits nothing, stops nothing and never runs `/compact`.
- The summary is taken as lossy: an id, a commit, a path or the user's wording that matters is in a file, and the prompt restates none of it, so it stays right where the summary is wrong.
- The harness may compact at any time, so the files are written before the report, never after.
- This text returning after a summary is no run of the skill: nothing is announced or paused on its account, a `now` it carries has been done, and the minimum is the one the note records, or none where the note records none.
- The commands the frontmatter names are pre-approved for the turn this skill opens, the measure among them, and are no limit: every other read-only check, every later measure, the move of a state file, and a write to a working file kept outside `~/.claude/plans`, runs under the permission mode the user set. Where a measure is refused or asked about, say once that the rule needs that one command allowed, give it in a fenced block, and go on.

## The argument

- **A size, or nothing,** puts the thread under the standing rule with that size as its minimum. Where nothing is given, the minimum is the size the note records as given, or else the default, which the measure prints as `/compact-prep's default minimum for this thread`: 400,000 tokens on any model, and never within 67,000 of the harness's line, the room a step needs, which makes 300,000 while the harness's window is at its default; the size is chosen for the work and not for the price (README, *Choosing the size*). A size is tokens written out, a whole number of 1,000 or more, `300,000` or `300000`; thousands, a number with `k`, `300k`; or millions, a number with a decimal point or with `m`, `0.3` or `0.3m`, which on a window of a million tokens is also the share of it. Anything else is not guessed at: a whole number under 1,000 with no letter, such as a bare `300`, a zero, or a million tokens or more, which no window holds, gets the one line `Not a size: <the argument>. A size is tokens (300,000), thousands (300k) or millions (0.3). Nothing is set.`
- **`now`** pauses the thread whatever its size, at the nearest whole point: the edit in hand is finished and nothing more. It sets no rule and lifts none.
- **`off`** lifts the rule: its line comes out of the note, which stays with whatever else it holds, and the one line `The rule is lifted: this thread no longer pauses for a compaction on its own.` says so, or `No rule is set here.` where the note holds none.

## What the turn does

On `off`, or on an argument that is neither a size nor `now`, the turn is the one line above and nothing else. Otherwise:

1. Take the measure, as *The measure* gives it. Where the script is not there, or prints no size, say so in one line with the path it was looked for at, and set nothing: the rule cannot be kept without the measure.
2. On a size or nothing, write the rule into the note, making the note where there is none and replacing the line where one is there: the one line `Rule: /compact-prep, minimum <minimum> tokens. Its text is ${CLAUDE_SKILL_DIR}/SKILL.md, read again after a summary that has not brought it back.` The minimum is always a number, written out in full. Where no size gave it, it is the default the measure printed, and `, the default` follows `tokens`, as in `Rule: /compact-prep, minimum 400,000 tokens, the default. Its text is …`: the hook then works it out at every measure from the model the thread runs on and the harness's line as they then are, and a later run with no size writes it again, where a given size is kept. Where the note already holds a state and the context opens on a summary since which the thread has not read it, as in a thread reopened after a restart, the note is read now, with the files it names, as *After any summary* has it. The note is read with the Read tool and written with the Write tool, which makes its folder, so no shell command is needed for it. Where the harness refuses the write, as it may for a file under `~/.claude` in a permission mode that asks, or the thread is in plan mode, which lets it write its plan file alone, say so in one line with the note's path and set nothing: the rule has nowhere to stand. The hook answers the write in a line that opens `compact-prep:`; where none comes back, the hook is not watching this thread, and the thread says so once and measures for itself, as *The standing rule* has it.
3. Under the minimum, answer in one line and go on with whatever the thread was doing, or with the rest of the prompt that had it start the skill: `Watching: this thread pauses for a compaction once its context passes <minimum> tokens. It holds <n> now.`, both sizes written out in full, as `300,000`. Where the measure, or the hook's answer to the note's write, gives a sentence to say, the harness's auto-compact window being under a million tokens, it follows word for word, with its command under it in a fenced block of its own: it has the user type the `/autocompact` that sets the window, which is each model's own setting and each machine's. Until that is typed, a thread whose window leaves its minimum less than 67,000 of room is taken as past the minimum from 67,000 short of the line.
4. Past the minimum, or on `now`, go on to the pause, at the opportune moment. A run that finds the context just summarised, with no work in it since, has nothing to prepare, as a `now` typed while the harness was compacting does: it answers in one line and carries on, `Just compacted: this thread holds <n> tokens, and there is nothing to prepare.`
