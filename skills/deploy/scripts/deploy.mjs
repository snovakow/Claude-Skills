#!/usr/bin/env node
// Helper for the /deploy skill: deploys a branch of the project to its live folder on this machine.
// It builds the branch's committed files in a temp folder with npm ci and npm run build, then copies
// the build into the live folder, skipping files that already match, and removes the asset files
// older builds left behind. A project with no build names the committed files to copy instead. It never
// touches the checkout or its build folder. Node 18 or later, no dependencies.
//
//     node deploy.mjs [--branch <name>] [--dry-run] [--live <dir>]
//
// main is deployed unless --branch names another branch. Whatever is checked out, and any
// uncommitted change, stays out of it.
//
// Where the live folder is never enters the project's history, since it is a path on this machine.
// The machine says where its live folders are, once, and the project's settings file names its own
// folder there with liveName:    git config --global deploy.liveRoot <dir>
// Or the clone names the whole folder itself, which comes first:    git config deploy.live <dir>
//
// A project adds to the deploy with .claude/deploy.config.mjs, read from the checkout. Its default
// export may hold any of:
//
//     liveName    the project's folder under this machine's deploy.liveRoot, such as 'mysite'
//     neverCopy   top-level names in the live folder that the server owns; a build that holds them
//                 never overwrites them
//     copy        for a project with no build: the committed files that are its site, each with the name
//                 it goes live under, such as { 'page.html': 'index.html' }. npm is never run, one of them
//                 has to go live as index.html, and nothing is removed from the live folder. A page among
//                 them that loads a committed file they leave out, by a src or href with a path relative
//                 to the page, stops the deploy
//     outDir      the folder npm run build writes, 'dist' unless set
//     assetsDir   the folder in it for files named by their content, 'assets' unless set
//     options     names of extra options that take a value, such as ['update'] for --update <dir>
//     locate      ({ repoRoot, options }) => { liveDir, ... }: finds the live folder in place of the
//                 settings; whatever else it returns reaches steps as ctx.located
//     steps       (ctx) => [{ files: [{ from, to, label }], before }]: extra steps, run in order
//                 after the site's own files. ctx is { repoRoot, src, out, liveDir, located, files,
//                 options, dryRun }, with src the built commit's files and out its build output, or with
//                 no build the files in copy under their live names. A file's from is a file under src
//                 or out, so a step copies committed work only, and its to an absolute path outside the
//                 checkout. A file a step puts in the live folder is left out of the site's own copy,
//                 so a step can also move a file later in the order. before, where a step has one, runs
//                 just ahead of that step's copies, and only when it has some.
//
// An error thrown by locate or steps stops the deploy with its message, before anything is copied,
// and so does a file in copy or in a step that breaks those rules.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const CONFIG = '.claude/deploy.config.mjs';
const SETTING = 'deploy.live';
const ROOT_SETTING = 'deploy.liveRoot';

class Stop extends Error {}
const stop = (text) => { throw new Stop(text); };
const say = (text = '') => console.log(text);

const run = (command, commandArgs, extra = {}) => execFileSync(command, commandArgs, {
  encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], ...extra,
});
const tryRun = (command, commandArgs) => { try { return run(command, commandArgs).replace(/\n$/, ''); } catch { return null; } };
const git = (...gitArgs) => tryRun('git', gitArgs);
const expand = (path, from = '.') => resolve(from, path === '~' ? homedir() : path.startsWith('~/') ? join(homedir(), path.slice(2)) : path);
const inside = (dir, path) => { const rel = relative(dir, path); return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel); };
// A path of plain names, which stays inside whatever folder it is joined to
const plainPath = (path) => typeof path === 'string' && !isAbsolute(path) && !path.startsWith('~') && path.split(/[\\/]/).every((part) => part && part !== '.' && part !== '..');
const decoded = (text) => { try { return decodeURIComponent(text); } catch { return text; } };
// A page's markup, piece by piece: a comment, a script or another element that holds only text, with that text, or a
// tag, which runs to the first > outside its quotes. One that never ends takes the rest of the page, as in a browser
const TAG = String.raw`([a-z][^\s/>]*)(?=[\s/>])([^>=]*(?:=(?:\s*(?:"[^"]*"|'[^']*')|(?!\s*["']))[^>=]*)*)>`;
const MARKUP = new RegExp(String.raw`<!--[\s\S]*?(?:-->|$)|<(?=(?:script|style|textarea|title|iframe)[\s/>])${TAG}[\s\S]*?(?:</\1\b|$)|<${TAG}|<[a-z][\s\S]*`, 'gi');
const ATTRIBUTE = /([^\s/>=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
// The files a page's tags name within its own site, as written and decoded, and whether each is a link to follow rather
// than a file to load. A tag's attributes are read one by one, so text in the value of one is never taken for another.
// A commented-out tag, the code inside a script, a data: URL and another site's file name nothing
const refsIn = (text) => [...text.matchAll(MARKUP)].flatMap(([, textTag, itsAttributes, tag = textTag, attributes = itsAttributes ?? '']) => {
  const pairs = [...attributes.matchAll(ATTRIBUTE)];
  const valueOf = (name) => { const [, , double, single, bare] = pairs.find(([, other]) => other.toLowerCase() === name) ?? []; return (double ?? single ?? bare ?? '').trim(); };
  return [valueOf('src'), valueOf('href')]
    .map((raw) => ({ raw, ref: decoded(raw.replace(/[?#].*$/, '').replaceAll('&amp;', '&')), followed: /^(?:a|area|base)$/i.test(tag) }));
}).filter(({ ref }) => ref && !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref));
const statOf = (path) => { try { return statSync(path); } catch { return null; } };
const isFile = (path) => !!path && !!statOf(path)?.isFile();
const isDir = (path) => !!path && !!statOf(path)?.isDirectory();
const listDir = (path) => { try { return readdirSync(path); } catch { return []; } };
const readText = (path) => { try { return readFileSync(path, 'utf8'); } catch { return null; } };
const sameBytes = (a, b) => { try { return readFileSync(a).equals(readFileSync(b)); } catch { return false; } };
const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };

// Every file under a folder, as paths relative to it, skipping Finder's .DS_Store
const walk = (root) => {
  const files = [];
  const visit = (dir, prefix) => {
    for (const name of listDir(dir)) {
      if (name === '.DS_Store') continue;
      const path = join(dir, name);
      const relativePath = prefix ? `${prefix}/${name}` : name;
      const info = statOf(path);
      if (info?.isDirectory()) visit(path, relativePath);
      else if (info?.isFile()) files.push(relativePath);
    }
  };
  visit(root, '');
  return files.sort();
};

// Writes beside the target, then renames over it, so nothing ever loads a half-written file
const copied = [];
const place = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  const temp = join(dirname(to), `.${basename(to)}.deploy-${process.pid}`);
  try {
    copyFileSync(from, temp);
    renameSync(temp, to);
    copied.push(to);
  } catch (error) {
    try { unlinkSync(temp); } catch { /* never written */ }
    throw error;
  }
};

// Runs a build step, and on failure stops with the end of its output
const buildStep = (label, command, commandArgs, cwd) => {
  const begin = Date.now();
  try {
    run(command, commandArgs, { cwd, timeout: 15 * 60 * 1000 });
  } catch (error) {
    const output = `${error.stdout ?? ''}\n${error.stderr ?? ''}`.trim().split('\n').slice(-25).join('\n');
    stop(`${label} failed, so nothing was copied:\n${output || error.message}`);
  }
  return (Date.now() - begin) / 1000;
};

// A project's own hook: whatever it throws stops the deploy with its message
const hook = async (name, call) => {
  try {
    return await call();
  } catch (error) {
    if (error instanceof Stop) throw error;
    return stop(`${CONFIG}, ${name}: ${error?.message ?? error}`);
  }
};

let buildDir = null;

const deploy = async () => {
  const startDir = process.cwd();
  const repoRoot = git('rev-parse', '--show-toplevel') ?? stop('Run this inside the project\'s checkout');
  process.chdir(repoRoot);

  // The project's additions, read from the checkout as the skill itself is
  let config = {};
  if (isFile(join(repoRoot, CONFIG))) {
    const loaded = await hook('loading', () => import(pathToFileURL(join(repoRoot, CONFIG)).href));
    config = loaded.default ?? {};
  }
  const liveName = config.liveName ?? null;
  const neverCopy = config.neverCopy ?? [];
  if (config.copy && (typeof config.copy !== 'object' || Array.isArray(config.copy))) stop(`${CONFIG}, copy: it gives each committed file the name it goes live under, such as { 'page.html': 'index.html' }`);
  const copy = config.copy ? Object.entries(config.copy) : null;
  const outName = config.outDir ?? 'dist';
  const assetsDir = `${config.assetsDir ?? 'assets'}/`;
  // A build's assets are named by their content, so a changed one is a new name and an older one can go. The
  // files in copy keep their names whatever they hold, so none of them is one, in a folder of that name or not
  const isAsset = (path) => !copy && path.startsWith(assetsDir);
  const extraOptions = config.options ?? [];

  // Options
  const usage = `Usage: deploy.mjs [--branch <name>] [--dry-run] [--live <dir>]${extraOptions.map((name) => ` [--${name} <value>]`).join('')}`;
  const options = { branch: 'main', dryRun: false, live: null };
  const args = process.argv.slice(2).flatMap((arg) => (/^--[\w-]+=/.test(arg) ? [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)] : [arg]));
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    const value = () => {
      const next = args[++index];
      if (!next || next.startsWith('-')) stop(`${arg} needs a value. ${usage}`);
      return next;
    };
    if (arg === '--branch') options.branch = value();
    else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--live') options.live = value();
    else if (arg === '--help' || arg === '-h') { say(usage); return; }
    else if (arg.startsWith('--') && extraOptions.includes(arg.slice(2))) options[arg.slice(2)] = value();
    else stop(`Unknown argument ${arg}. ${usage}`);
  }

  // The branch: its committed files, whatever is checked out
  const { branch } = options;
  const sha = git('rev-parse', '--verify', '-q', `refs/heads/${branch}^{commit}`) ?? stop(`There is no local branch ${branch}`);
  const read = (path) => git('show', `${sha}:${path}`);
  const packageText = read('package.json');
  if (!copy) {
    if (packageText === null) stop(`${branch} has no package.json, and the deploy builds with npm ci and npm run build. A project with no build names the files to copy in ${CONFIG}, as copy`);
    if (read('package-lock.json') === null) stop(`${branch} has no package-lock.json, which npm ci needs`);
  }
  let version = null;
  try { version = JSON.parse(packageText).version ?? null; } catch { /* not worth stopping for */ }
  say(`${options.dryRun ? 'Dry run of deploying' : 'Deploying'} ${branch} at ${sha.slice(0, 7)} "${git('log', '-1', '--format=%s', sha)}"${version ? `, version ${version}` : ''}`);
  if (git('rev-parse', '--verify', '-q', `refs/remotes/origin/${branch}`)) {
    const [ahead, behind] = (git('rev-list', '--left-right', '--count', `${sha}...origin/${branch}`) ?? '0 0').split(/\s+/).map(Number);
    if (ahead) say(`Note: ${branch} has ${plural(ahead, 'commit')} not pushed to origin/${branch}`);
    if (behind) say(`Note: ${branch} is ${plural(behind, 'commit')} behind origin/${branch}, as of the last fetch`);
  }
  const current = git('symbolic-ref', '--short', '-q', 'HEAD');
  if (current && current !== branch) {
    const waiting = Number(git('rev-list', '--count', `${sha}..${current}`) ?? 0);
    if (waiting) say(`Note: ${current}, checked out here, has ${plural(waiting, 'commit')} ${branch} doesn't; ${waiting === 1 ? 'it isn\'t' : 'they aren\'t'} part of this deploy`);
  }
  if (branch !== 'main') {
    if (git('rev-parse', '--verify', '-q', 'refs/heads/main^{commit}') === sha) say(`Note: ${branch} is at the same commit as main`);
    else say(`Note: this deploys ${branch}, not main`);
  }
  if (current === branch && git('status', '--porcelain', '--untracked-files=no')) {
    say(`Note: the working tree has uncommitted changes; only what's committed on ${branch} is deployed`);
  }

  // The live folder: an option, the project's own way of finding it, this clone's setting, or the
  // folder the project names under this machine's root
  let located = {};
  let liveDir = options.live ? expand(options.live, startDir) : null;
  if (config.locate) {
    located = (await hook('locate', () => config.locate({ repoRoot, options }))) ?? {};
    liveDir ??= located.liveDir ? expand(located.liveDir) : null;
  }
  const setting = git('config', '--get', SETTING);
  liveDir ??= setting ? expand(setting) : null;
  if (!liveDir && liveName !== null) {
    if (!plainPath(liveName)) stop(`${CONFIG}, liveName: ${JSON.stringify(liveName)} isn't a folder name. A path on this machine goes in a setting, never in the project`);
    const root = git('config', '--get', ROOT_SETTING);
    if (!root) stop(`This machine doesn't say where its live folders are; the project names its own there, ${liveName}. Set it once, then run this again:\n    git config --global ${ROOT_SETTING} <dir>`);
    liveDir = join(expand(root), liveName);
  }
  if (!liveDir) stop(`This clone doesn't say where the live folder is. Set it once, then run this again:\n    git config ${SETTING} <dir>`);
  if (!isDir(liveDir)) stop(`The live folder ${liveDir} doesn't exist; make it first if this is the site's first deploy`);
  if (inside(repoRoot, liveDir)) stop(`${liveDir} is inside this checkout, not a deployed folder`);
  if (isDir(join(liveDir, '.git')) || isFile(join(liveDir, '.git'))) stop(`${liveDir} is a git checkout, not a deployed folder`);
  if (listDir(liveDir).some((name) => name !== '.DS_Store') && !isFile(join(liveDir, 'index.html'))) stop(`${liveDir} holds files but no index.html, so it doesn't look like the site's live folder`);
  say(`Live folder: ${liveDir}`);

  // The build, from a clean archive of the commit: only tracked files, so nothing the checkout holds
  // besides them. The folder is fixed per project, since a bundler can name a file after the folder it
  // was built in as well as its contents, and a fixed one keeps a commit's names the same between deploys
  buildDir = join(tmpdir(), `deploy-${basename(repoRoot)}-${createHash('sha256').update(repoRoot).digest('hex').slice(0, 8)}`);
  const lock = join(buildDir, 'pid');
  if (isDir(buildDir)) {
    const pid = Number(readText(lock));
    if (pid && pid !== process.pid && alive(pid)) { buildDir = null; stop(`Another deploy of this project is running (process ${pid})`); }
    rmSync(buildDir, { recursive: true, force: true });
  }
  const src = join(buildDir, 'src');
  mkdirSync(src, { recursive: true });
  writeFileSync(lock, String(process.pid));
  run('git', ['archive', '--format=tar', `--output=${join(buildDir, 'ref.tar')}`, sha]);
  run('tar', ['-xf', join(buildDir, 'ref.tar'), '-C', src]);
  let out;
  if (copy) {
    // No build: the files the project names, gathered under their live names, in a folder of their own since
    // a project can commit a folder of any name, dist among them
    out = mkdtempSync(join(src, 'site-'));
    for (const [from, to] of copy) {
      for (const path of [from, to]) if (!plainPath(path)) stop(`${CONFIG}, copy: ${JSON.stringify(path)} isn't a file's path in the project or the live folder, so nothing was copied`);
      const [source, target] = [join(src, from), join(out, to)];
      if (!isFile(source)) stop(`${CONFIG}, copy: ${isDir(source) ? `${from} is a folder, and each file is named on its own` : `${branch} has no file ${from}`}, so nothing was copied`);
      const goesLive = (path) => copy.some(([, other]) => other === path);
      const taken = to.split('/').slice(0, -1).map((_, at, names) => names.slice(0, at + 1).join('/')).find((path) => goesLive(path) || isFile(join(liveDir, path)));
      if (taken) stop(`${CONFIG}, copy: ${taken} is a file ${goesLive(taken) ? 'that goes live' : 'in the live folder'}, not a folder to put ${to} in, so nothing was copied`);
      if (statOf(target)) stop(`${CONFIG}, copy: more than one file goes live as ${to}, so nothing was copied`);
      if (isDir(join(liveDir, to))) stop(`${CONFIG}, copy: ${to} is a folder in the live folder, not a file to put in place, so nothing was copied`);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(source, target);
    }
    if (!isFile(join(out, 'index.html'))) stop(`${CONFIG}, copy: no file goes live as index.html, so nothing was copied`);
    say(`No build: the site is ${copy.map(([from, to]) => (from === to ? from : `${from} as ${to}`)).join(', ')}`);
  } else {
    const installTime = buildStep('npm ci', 'npm', ['ci', '--prefer-offline', '--no-audit', '--no-fund'], src);
    const buildTime = buildStep('npm run build', 'npm', ['run', 'build'], src);
    out = join(src, outName);
    if (!isFile(join(out, 'index.html'))) stop(`The build wrote no ${outName}/index.html, so nothing was copied`);
    say(`Build: npm ci in ${installTime.toFixed(1)} s, npm run build in ${buildTime.toFixed(1)} s`);
  }

  const built = walk(out);
  const held = built.filter((path) => neverCopy.includes(path.split('/')[0]));
  if (held.length) say(`Note: ${copy ? 'copy names' : 'the build holds'} ${[...new Set(held.map((path) => path.split('/')[0]))].join(', ')}, which a deploy never copies`);
  const files = built.filter((path) => !held.includes(path));

  // The project's extra steps, and the live files they take over from the site's own copy
  const steps = config.steps ? ((await hook('steps', () => config.steps({ repoRoot, src, out, liveDir, located, files, options, dryRun: options.dryRun }))) ?? []) : [];

  // A step's files: each one from the built commit, so only committed work is deployed, to an absolute path
  // outside the checkout. Checked before anything is copied, so a wrong one never leaves a deploy half done
  for (const { from, to } of steps.flatMap((step) => step.files ?? [])) {
    if (typeof from !== 'string' || !isAbsolute(from) || !inside(src, from)) stop(`${CONFIG}, steps: ${JSON.stringify(from)} isn't in the built commit; a step's files come from ctx.src or ctx.out, so only committed work is deployed`);
    if (!isFile(from)) stop(`${CONFIG}, steps: ${from} isn't a file`);
    if (typeof to !== 'string' || !isAbsolute(to)) stop(`${CONFIG}, steps: ${JSON.stringify(to)} isn't an absolute path`);
    if (inside(repoRoot, to)) stop(`${CONFIG}, steps: ${to} is inside this checkout, not a deployed folder`);
    if (isDir(to)) stop(`${CONFIG}, steps: ${to} is a folder, not a file to put in place`);
  }
  const claimed = new Set(steps.flatMap((step) => step.files ?? []).map((file) => relative(liveDir, resolve(file.to)).split('\\').join('/')).filter((path) => !path.startsWith('..')));
  const own = files.filter((path) => !claimed.has(path));

  // No build gathers what the pages in copy load, so one can load a committed file that copy leaves out. Where
  // a tag names it by a path relative to the page, that stops the deploy here, before the page goes live without
  // it. Either name makes a file a page, since index.html can go live from one that is called something else
  if (copy) {
    const placed = (path) => built.includes(path) || claimed.has(path) || neverCopy.includes(path.split('/')[0]);
    const lacking = copy.filter((names) => names.some((name) => name.endsWith('.html'))).map(([from, to]) => [from, refsIn(readText(join(src, from)) ?? '').filter(({ ref, followed }) => {
      const path = posix.join(posix.dirname(to), ref);
      return !followed && !ref.startsWith('/') && !path.startsWith('../') && !placed(path) && isFile(join(src, dirname(from), ref));
    })]).filter(([, refs]) => refs.length);
    if (lacking.length) stop(`${CONFIG}, copy: ${lacking.map(([from, refs]) => `${from} loads ${[...new Set(refs.map(({ raw }) => raw))].join(', ')}`).join('; ')}, which it doesn't put live, so nothing was copied`);
  }

  const assets = own.filter((path) => isAsset(path));
  const others = own.filter((path) => !isAsset(path) && path !== 'index.html');
  // The site's pages: index.html, whoever owns it, and the build's other pages
  const pages = [...new Set(['index.html', ...files.filter((path) => path.endsWith('.html') && !isAsset(path))])];

  // The front end is already live when every asset has a byte-identical live copy, under whatever name,
  // index.html matches the live one with those names swapped in, and the site's other files match too,
  // since a page among them would name the build's assets, which are then never copied
  const assetsNow = () => (copy ? [] : walk(join(liveDir, assetsDir)).map((path) => `${assetsDir}${path}`));
  const liveAssets = assetsNow();
  const liveByDigest = new Map(liveAssets.map((path) => [digest(join(liveDir, path)), path]));
  const twins = new Map(assets.map((path) => [path, liveByDigest.get(digest(join(out, path)))]).filter(([, twin]) => twin));
  let frontEndLive = false;
  if (own.includes('index.html') && twins.size === assets.length && others.every((path) => sameBytes(join(out, path), join(liveDir, path)))) {
    let index = readText(join(out, 'index.html')) ?? '';
    for (const [path, twin] of twins) index = index.replaceAll(path, twin);
    frontEndLive = index === readText(join(liveDir, 'index.html'));
  }

  // What to copy, in order, leaving out files whose bytes already match: the assets, which are new names
  // beside the old ones; then the site's other files; then index.html, which is what moves a visitor to
  // the new build; then the project's steps
  const plan = [];
  let unchanged = 0;
  const add = (group, from, to, label) => {
    if (sameBytes(from, to)) unchanged += 1;
    else plan.push({ group, from, to, label });
  };
  const ownLabel = (path) => `${path} into the live folder`;
  if (frontEndLive) unchanged += assets.length;
  else for (const path of assets) add('site', join(out, path), join(liveDir, path), ownLabel(path));
  for (const path of others) add('site', join(out, path), join(liveDir, path), ownLabel(path));
  if (frontEndLive) unchanged += 1;
  else if (own.includes('index.html')) add('site', join(out, 'index.html'), join(liveDir, 'index.html'), ownLabel('index.html'));
  steps.forEach((step, number) => {
    for (const file of step.files ?? []) {
      const to = resolve(file.to);
      const rel = relative(liveDir, to);
      add(number, file.from, to, file.label ?? (rel.startsWith('..') ? to : ownLabel(rel)));
    }
  });

  // What the site's pages load, as the live folder holds them, each path taken from the page's own folder:
  // the asset files they reach, the asset files they name that aren't there, and the other files they load
  // that aren't there. Only a path relative to the page is certain to be the site's own. One from the site's
  // root, or one that climbs out of the live folder, lands wherever the site is served from, so it counts only
  // where it is found
  const survey = () => {
    const present = assetsNow();
    const reached = new Set();
    const missing = [];
    const absent = [];
    for (const page of pages) {
      for (const { raw, ref, followed } of refsIn(readText(join(liveDir, page)) ?? '')) {
        const path = ref.startsWith('/') ? ref.replace(/^\/+/, '') : posix.join(posix.dirname(page), ref);
        if (ref.startsWith('/') || path === '..' || path.startsWith('../')) {
          const parts = path.split('/').filter((part) => part !== '..');
          const found = parts.map((_, at) => parts.slice(at).join('/')).find((tail) => isAsset(tail) && isFile(join(liveDir, tail)));
          if (found) reached.add(found);
        } else if (isAsset(path)) {
          if (isFile(join(liveDir, path))) reached.add(path);
          else missing.push({ page, ref: raw });
        } else if (!followed && !statOf(join(liveDir, path))) {
          absent.push({ page, ref: raw });
        }
      }
    }
    // And the asset files their scripts and styles name in turn
    for (const path of reached) {
      if (!/\.(?:js|css)$/.test(path)) continue;
      const text = readText(join(liveDir, path)) ?? '';
      for (const other of present) if (text.includes(basename(other))) reached.add(other);
    }
    return { reached, missing, absent };
  };
  const named = (list) => pages.map((page) => [page, list.filter((item) => item.page === page).map((item) => item.ref)])
    .filter(([, refs]) => refs.length).map(([page, refs]) => `${page} loads ${refs.join(', ')}`).join('; ');

  // Asset files from older builds. The ones the site's pages reach before this deploy stay until the next
  // deploy, since a visitor who opened a page then can still ask for them, such as the code of a route not yet
  // visited; the rest go once the copy checks out. A file a step puts in the assets folder is in use
  const inUse = new Set([...(frontEndLive ? twins.values() : assets), ...claimed]);
  const before = survey().reached;
  const stale = liveAssets.filter((path) => !inUse.has(path));
  const removable = stale.filter((path) => !before.has(path));
  const kept = stale.filter((path) => before.has(path));
  const pagesChange = plan.some(({ to }) => pages.some((page) => to === join(liveDir, page)));

  if (frontEndLive) say('Front end: already live');
  if (!plan.length) {
    say(`Nothing to copy; everything already matches ${branch} (${plural(unchanged, 'file')} checked)`);
  } else {
    say(`${options.dryRun ? 'Would copy' : 'Copying'}, in this order (${plural(unchanged, 'file')} already ${unchanged === 1 ? 'matches' : 'match'}):`);
    plan.forEach((item, index) => say(`  ${index + 1}. ${item.label}`));
  }
  if (options.dryRun) {
    if (removable.length) say(`Would remove ${plural(removable.length, 'older asset file')} once the copy checks out: ${removable.join(', ')}`);
    if (kept.length) say(pagesChange ? `Would keep ${plural(kept.length, 'asset file')} of the build live now until the next deploy, for a visitor still on it` : `Would keep ${plural(kept.length, 'older asset file')} the live front end still loads`);
    say('Dry run: nothing was copied');
    return;
  }

  // Copy
  for (const item of plan.filter(({ group }) => group === 'site')) place(item.from, item.to);
  for (let number = 0; number < steps.length; number += 1) {
    const items = plan.filter(({ group }) => group === number);
    if (!items.length) continue;
    if (steps[number].before) await hook('a step\'s before', () => steps[number].before({ say }));
    for (const item of items) place(item.from, item.to);
  }

  // Check what landed: every copied file matches the build, or the commit where there is none, and the site's
  // pages load only asset files that exist. Another file a page loads that isn't there is only noted, since a
  // deploy removes nothing outside the assets folder
  const wrong = plan.filter((item) => !sameBytes(item.from, item.to));
  const origin = copy ? 'commit' : 'build';
  if (wrong.length) stop(`These don't match the ${origin} after copying: ${wrong.map((item) => item.label).join(', ')}`);
  const landed = survey();
  if (landed.missing.length) stop(`The live ${named(landed.missing)}, which the live folder doesn't have`);
  if (plan.length) say(`Copied ${plural(plan.length, 'file')}; each one matches the ${origin}`);
  if (landed.absent.length) say(`Note: the live ${named(landed.absent)}, which the live folder doesn't have`);

  // Only after the deploy checks out: remove older asset files, but keep anything the live pages still
  // reach, whatever the build says, and what they reached before this deploy until the next one
  if (stale.length) {
    const after = landed.reached;
    const pruned = removable.filter((path) => !after.has(path));
    for (const path of pruned) unlinkSync(join(liveDir, path));
    const stillLoaded = stale.filter((path) => after.has(path)).length;
    const outgoing = stale.length - pruned.length - stillLoaded;
    if (pruned.length) say(`Removed ${plural(pruned.length, 'older asset file')}`);
    if (stillLoaded) say(`Kept ${plural(stillLoaded, 'older asset file')} the live front end still loads`);
    if (outgoing) say(`Kept ${plural(outgoing, 'asset file')} of the build this deploy replaced until the next one, for a visitor still on it`);
  }
  say(`Live: ${branch} at ${sha.slice(0, 7)}${version ? `, version ${version}` : ''}`);
};

let status = 0;
try {
  await deploy();
} catch (error) {
  console.error(error instanceof Stop ? error.message : `The deploy stopped: ${error?.stack ?? error}`);
  if (copied.length) console.error(`Copied before it stopped:\n${copied.map((path) => `  ${path}`).join('\n')}`);
  status = 1;
} finally {
  // Only this run's own build folder is removed
  if (buildDir && Number(readText(join(buildDir, 'pid'))) === process.pid && dirname(buildDir) === resolve(tmpdir())) {
    rmSync(buildDir, { recursive: true, force: true });
  }
}
process.exit(status);
