#!/usr/bin/env node
// Helper for the /executioner and /executioner-guide skills: moves a finished part of an execution
// plan into the plan's archive, word for word, so that no thread of the run goes on carrying it in
// its context. It writes two files and no other: the plan it is given and the archive beside it,
// which takes the plan's name with -archive before .md. Node 18 or later, no dependencies.
//
//     node archive.mjs <plan.md> M<n> --notes "<short notes>" [--row] [--dry]
//         move milestone <n>'s record: its progress row as it stands and its section of §3, from
//         the section's heading to the next heading, appended to the archive under a heading that
//         names the milestone and the day. The plan keeps the row's first four cells with
//         <short notes> as its notes, ending with where the record is, and under the section's
//         heading one line saying the same. With --row only the row moves and the section stays,
//         for a milestone that goes on after a review
//     node archive.mjs <plan.md> --line "<opening words>" --under "<heading>" --leave "<text>" [--dry]
//         move the one line that begins with <opening words>, a list marker before them aside, as
//         a dated decision of §1 is one line, to the archive under <heading>, leaving <text> in
//         its place, after the line's list marker where it has one
//
// A move is checked before anything is written: the target is found exactly once, a section holds
// whole fenced blocks, the plan's headings read the same before and after, and putting the moved
// text back where the short text now stands gives the plan as it was, character for character.
// The archive is written first, so a failure between the two writes loses nothing. With --dry
// nothing is written and the sizes are printed.

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const fail = (message) => { console.error(`archive.mjs: ${message}`); process.exit(2); };
const usage = 'usage: archive.mjs <plan.md> M<n> --notes "<short notes>" [--row] [--dry]  |  archive.mjs <plan.md> --line "<opening words>" --under "<heading>" --leave "<text>" [--dry]';

const planPath = args[0];
if (!planPath || planPath.startsWith('--')) fail(usage);
if (!planPath.endsWith('.md')) fail('the plan is a .md file');
const archivePath = planPath.replace(/\.md$/, '-archive.md');
const archiveName = path.basename(archivePath);

const before = fs.readFileSync(planPath, 'utf8');
const lines = before.split('\n');
const title = /^# Execution plan: (.+)$/.exec(lines[0]);
if (!title) fail(`${planPath} does not open "# Execution plan: ", so it is not an execution plan`);

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const headings = (all) => all.filter((line) => /^#{1,6} /.test(line));
const one = (found, what) => {
  if (found.length !== 1) fail(`${what} was found ${found.length} times, and a move needs exactly one`);
  return found[0];
};
const indexes = (test) => lines.flatMap((line, i) => (test(line) ? [i] : []));
const oneLine = (text, what) => { if (!text || text.includes('\n')) fail(`${what} is one line of text`); return text.trim(); };

// Each edit replaces lines [start, end) of the plan with `put`; `moved` is what the archive gains.
const edits = [];
const blocks = [];

const milestone = /^M(\d+)$/.exec(args[1] ?? '');
if (milestone) {
  const n = milestone[1];
  const notes = oneLine(option('--notes'), '--notes');
  const rowOnly = flag('--row');
  // The first cell opens with the milestone's number, whatever follows it: `M3. Name`, `M3 Name` or `M3` alone.
  const rowAt = one(indexes((line) => new RegExp(`^\\|\\s*M${n}(?![0-9])`).test(line)), `the progress row of M${n}`);
  const row = lines[rowAt];
  const cells = row.split('|');
  if (cells.length < 7 || cells[0] !== '' || cells[cells.length - 1].trim() !== '') fail(`the row of M${n} is not a table row of five cells: the progress table's columns are Milestone, Release, State, Date and Notes, so add the missing column to its heading, its separator and every row, then run this again`);
  const name = cells[1].trim();
  const pointer = rowOnly ? `Earlier notes: \`${archiveName}\`, M${n}.` : `Record: \`${archiveName}\`, M${n}.`;
  if (cells.slice(5, -1).join('|').includes(`Record: \`${archiveName}\``)) fail(`the row of M${n} already points at its record in the archive`);
  edits.push({ start: rowAt, end: rowAt + 1, put: [`|${cells.slice(1, 5).join('|')}| ${notes} ${pointer} |`] });
  const block = [`## ${name}: ${rowOnly ? 'its row' : 'its record'}, moved ${today}`, '', '### The progress row as it stood', '', row, ''];
  if (!rowOnly) {
    const start = one(indexes((line) => line.startsWith(`### M${n}. `)), `the section "### M${n}. "`);
    let end = lines.findIndex((line, i) => i > start && /^#{2,3} /.test(line));
    if (end < 0) end = lines.length;
    let last = end;
    while (last > start + 1 && lines[last - 1] === '') last--;
    const section = lines.slice(start, last);
    if (section.length < 4) fail(`the section of M${n} holds ${section.length} lines: it has been moved already, or was never written`);
    if (section.filter((line) => line.startsWith('```')).length % 2) fail(`the section of M${n} ends inside a fenced block: a heading-like line stands in one of its prompts`);
    edits.push({ start, end: last, put: [lines[start], '', `Finished: this milestone's section is in \`${archiveName}\`, under M${n}, with its progress row as it stood.`] });
    block.push('### The section of §3 as it stood', '', ...section, '');
  }
  blocks.push({ heading: null, text: block });
} else if (option('--line') !== undefined) {
  const words = option('--line');
  const under = oneLine(option('--under'), '--under');
  const leave = oneLine(option('--leave'), '--leave');
  const at = one(indexes((line) => line.replace(/^\s*[-*]\s+/, '').startsWith(words)), `a line that begins "${words}"`);
  // The text left keeps the line's list marker, so that it stays an item of the list it stood in.
  const marker = /^\s*[-*]\s+/.exec(lines[at])?.[0] ?? '';
  edits.push({ start: at, end: at + 1, put: [marker + leave] });
  blocks.push({ heading: `## ${under}`, text: [lines[at], ''] });
} else fail(usage);

// The plan after the move, and the same edits undone, which must give the plan as it was.
const apply = (from, changes, pick) => {
  const out = from.slice();
  for (const change of [...changes].sort((a, b) => b.start - a.start)) out.splice(change.start, change.end - change.start, ...pick(change));
  return out;
};
const after = apply(lines, edits, (edit) => edit.put);
let shift = 0;
const undo = [...edits].sort((a, b) => a.start - b.start).map((edit) => {
  const start = edit.start + shift;
  shift += edit.put.length - (edit.end - edit.start);
  return { start, end: start + edit.put.length, back: lines.slice(edit.start, edit.end) };
});
if (apply(after, undo, (edit) => edit.back).join('\n') !== before) fail('putting the moved text back does not give the plan as it was; nothing was written');
if (headings(after).join('\n') !== headings(lines).join('\n')) fail("the plan's headings would change; nothing was written");
if (after.filter((line) => line.startsWith('```')).length % 2) fail('the plan would be left with an open fenced block; nothing was written');

const head = [
  `# Archive of the execution plan: ${title[1]}`,
  '',
  `What \`${path.basename(planPath)}\` held of the run's past, moved here word for word and never reworded: each finished milestone's progress row as it stood and its section of §3, and what else the plan's §0 sends here. No thread of the run reads this file unless a question sends it to one entry.`,
  '',
];
let archive = fs.existsSync(archivePath) ? fs.readFileSync(archivePath, 'utf8').replace(/\n+$/, '\n').split('\n').slice(0, -1) : head.slice(0, -1);
for (const block of blocks) {
  const lastHeading = [...archive].reverse().find((line) => line.startsWith('## '));
  if (block.heading === null || block.heading !== lastHeading) archive.push('', ...(block.heading === null ? [] : [block.heading, '']));
  archive.push(...block.text);
}
while (archive[archive.length - 1] === '') archive.pop();
const archiveText = `${archive.join('\n')}\n`;
const movedLines = edits.flatMap((edit) => lines.slice(edit.start, edit.end)).filter((line) => line !== '');
const archived = new Set(archiveText.split('\n'));
const lost = movedLines.filter((line) => !archived.has(line));
if (lost.length) fail(`${lost.length} moved lines would not stand in the archive unchanged; nothing was written`);

const afterText = after.join('\n');
const moved = before.length - afterText.length;
const tokens = (chars) => Math.round(chars * 0.32).toLocaleString('en-US');
console.log(`${flag('--dry') ? 'dry run, nothing written: ' : ''}${movedLines.length} lines to ${archivePath}`);
console.log(`plan ${before.length.toLocaleString('en-US')} -> ${afterText.length.toLocaleString('en-US')} characters, about ${tokens(moved)} tokens lighter (about ${tokens(afterText.length)} left)`);
for (const edit of edits) console.log(`left in the plan: ${edit.put.filter((line) => line !== '').join(' / ')}`);
if (flag('--dry')) process.exit(0);
fs.writeFileSync(archivePath, archiveText);
fs.writeFileSync(planPath, afterText);
