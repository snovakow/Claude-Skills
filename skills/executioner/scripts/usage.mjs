#!/usr/bin/env node
// Read the account's usage figures, which no thread can see for itself.
//
//   node usage.mjs [--model haiku|sonnet|opus|fable] [--json]
//
// Claude Code shows the 5-hour and weekly figures to the user alone, with /usage. A headless call
// in stream-json output does carry them, in a `rate_limit_event` that comes with the reply. So
// this makes the smallest such call there is, about a thousand tokens with no tools and nothing
// saved, on the model named (haiku unless one is given), and prints what came back in one line:
//
//   usage: 5-hour 47%, resets 18:00; week 33%, resets Dec 13 12:00
//
// A model with a weekly window of its own is reported only by a call on that model, so give
// --model fable to see Fable's: the record names it `seven_day_overage_included`, /usage shows it
// as the model's weekly bar, and it is printed here as `Fable week`. Any other window is printed
// under the name the harness gives it. Where nothing can be read, the line says why, and the
// exit code is 0 all the same: the caller goes on by its rules without the figures.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i === -1 ? null : (args[i + 1] ?? ''); };
const model = flag('--model') || 'haiku';
const asJson = args.includes('--json');

function say(line) { console.log(line); process.exit(0); }

// The harness names its own binary to what it starts; a terminal install is on the PATH; the
// editor's extension keeps one in a folder named for its version.
function binary() {
  const own = process.env.CLAUDE_CODE_EXECPATH;
  if (own && existsSync(own)) return own;
  const found = spawnSync('/bin/sh', ['-c', 'command -v claude'], { encoding: 'utf8' });
  if (found.status === 0 && found.stdout.trim()) return found.stdout.trim();
  const dir = join(homedir(), '.vscode', 'extensions');
  let best = null;
  try {
    for (const name of readdirSync(dir)) {
      const m = /^anthropic\.claude-code-(\d+)\.(\d+)\.(\d+)/.exec(name);
      if (!m) continue;
      const path = join(dir, name, 'resources', 'native-binary', 'claude');
      if (!existsSync(path)) continue;
      const version = Number(m[1]) * 1e8 + Number(m[2]) * 1e4 + Number(m[3]);
      if (!best || version > best.version) best = { path, version };
    }
  } catch { /* no such folder */ }
  return best && best.path;
}

function when(epoch) {
  const d = new Date(epoch * 1000);
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return hm;
  return `${d.toLocaleString('en-US', { month: 'short' })} ${d.getDate()} ${hm}`;
}

const bin = binary();
if (!bin) say('usage: not read: no Claude Code binary was found');

// The call belongs to no thread: what ties a child to the thread that started it is left out.
const env = { ...process.env };
for (const k of ['CLAUDE_CODE_MESSAGING_SOCKET', 'CLAUDE_CODE_MESSAGING_TOKEN', 'CLAUDE_CODE_SESSION_ID',
  'CLAUDE_CODE_CHILD_NOTES_DIR', 'CLAUDE_CODE_CHILD_SESSION', 'CLAUDE_PID']) delete env[k];

const run = spawnSync(bin, ['-p', '--model', model, '--output-format', 'stream-json', '--verbose',
  '--no-session-persistence', '--system-prompt', 'Reply with the single word ok.', '--tools', '',
  '--strict-mcp-config'], {
  input: 'Reply with the single word ok', encoding: 'utf8', cwd: tmpdir(), env, timeout: 60_000,
  maxBuffer: 8 * 1024 * 1024,
});

let info = null;
let failure = null;
for (const line of (run.stdout || '').split('\n')) {
  if (!line.trim()) continue;
  let record;
  try { record = JSON.parse(line); } catch { continue; }
  if (record.type === 'rate_limit_event' && record.rate_limit_info) info = record.rate_limit_info;
  if (record.type === 'result' && record.is_error) failure = String(record.result || record.subtype || 'the call failed');
}

if (!info) {
  const why = failure || (run.error && run.error.message) || (run.stderr || '').trim().split('\n')[0]
    || `the call ended with code ${run.status} and no usage record`;
  say(`usage: not read: ${why.slice(0, 200)}`);
}

const windows = info.unifiedWindows || {};
// A harness that reports one window alone gives it at the top of the record.
if (Object.keys(windows).length === 0 && info.rateLimitType) {
  windows[info.rateLimitType] = { utilization: info.utilization, resetsAt: info.resetsAt, status: info.status };
}

if (asJson) say(JSON.stringify({ model, status: info.status, windows }, null, 2));

const NAMES = { five_hour: '5-hour', seven_day: 'week', seven_day_overage_included: `${model[0].toUpperCase()}${model.slice(1)} week` };
const order = (name) => (name === 'five_hour' ? 0 : name === 'seven_day' ? 1 : 2);
const parts = Object.entries(windows).sort((a, b) => order(a[0]) - order(b[0])).map(([name, w]) => {
  const label = NAMES[name] || `${name} (on ${model})`;
  const share = typeof w.utilization === 'number' ? `${Math.round(w.utilization * 100)}%` : 'no figure';
  const reset = typeof w.resetsAt === 'number' ? `, resets ${when(w.resetsAt)}` : '';
  const status = w.status && w.status !== 'allowed' ? ` [${w.status}]` : '';
  return `${label} ${share}${status}${reset}`;
});
say(`usage: ${parts.join('; ')}` + (failure ? `; the call itself failed: ${failure.slice(0, 120)}` : ''));
