#!/usr/bin/env node
/*
 * Is the publication finished?
 *
 * `compat/vcvideo.json` names a sha256 and a byte count for every video
 * script, and a client refuses to install a script whose bytes do not match.
 * The index and the scripts are two separate objects on
 * raw.githubusercontent.com, and each one is cached there for
 * `Cache-Control: max-age=300`. So for up to five minutes after a push, the
 * index can already claim the new checksum while the CDN still serves the old
 * script — and in that window every install fails. This tool compares the
 * index this repository just built with the bytes the CDN actually hands out,
 * so "did the release land" has an answer instead of a guess.
 *
 * It is meant to be run by hand after a merge, not from CI. Inside the window
 * it is *supposed* to fail; wiring it into CI would turn every source change
 * red for a few minutes and teach everyone to ignore it. `--wait` lets one
 * command outlast the window and re-check until both sides agree.
 *
 * Why not a cache-busting `?cb=`: the five minutes live in the CDN's cache
 * key, and a query string does not change it. Measured on this repository,
 * both the index and a script answered `200` with `X-Cache: HIT` and
 * `Cache-Control: max-age=300` whether or not the URL carried a parameter. A
 * version in the file name (`agedm-0.1.2.js`) is the only answer that keeps a
 * URL pointing at the same bytes forever.
 *
 * Usage:
 *   node tools/check-published.mjs                 # one pass over the built index
 *   node tools/check-published.mjs --wait 120      # retry every 120 s, at most 3 tries
 *   node tools/check-published.mjs --index FILE    # check a different index (e.g. an older one)
 *
 * Exit codes: 0 every plugin matches, 1 at least one does not, 2 the index or a
 * download could not be read at all.
 *
 * Only the video index is checked. The comic index has its own verification.
 */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const DEFAULT_INDEX = fileURLToPath(new URL('../compat/vcvideo.json', import.meta.url));
const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 30_000;

const USAGE = `usage: node tools/check-published.mjs [--wait SECONDS] [--index FILE]

  --wait SECONDS   on a mismatch, wait this long and check again (at most ${MAX_ATTEMPTS} tries, default 0)
  --index FILE     index to check (default: this repository's compat/vcvideo.json)`;

function parseArgs(argv) {
  const options = {wait: 0, index: DEFAULT_INDEX, help: false};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--wait') {
      const raw = argv[++i];
      const seconds = Number(raw);
      if (!Number.isFinite(seconds) || seconds < 0) throw new Error(`--wait needs a number of seconds, got ${JSON.stringify(raw)}`);
      options.wait = seconds;
    } else if (arg.startsWith('--wait=')) {
      const seconds = Number(arg.slice('--wait='.length));
      if (!Number.isFinite(seconds) || seconds < 0) throw new Error('--wait needs a number of seconds');
      options.wait = seconds;
    } else if (arg === '--index') {
      const value = argv[++i];
      if (!value) throw new Error('--index needs a path');
      options.index = value;
    } else if (arg.startsWith('--index=')) {
      options.index = arg.slice('--index='.length);
    } else {
      throw new Error(`unknown argument ${JSON.stringify(arg)}`);
    }
  }
  return options;
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** The version a video script declares, or "" when it does not say. */
function declaredVersion(text) {
  const match = /^\s*version\s*=\s*["']([^"']+)["']/m.exec(text);
  return match ? match[1] : '';
}

function readIndex(path) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`cannot read index ${path}: ${err.message}`);
  }
  if (!parsed || !Array.isArray(parsed.plugins) || parsed.plugins.length === 0) {
    throw new Error(`index ${path} has no plugins array`);
  }
  return parsed.plugins;
}

async function fetchScript(url) {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new Error(`not an http(s) url: ${JSON.stringify(url)}`);
  }
  const response = await fetch(url, {
    // Neither a query parameter nor this header changes the CDN's cache key;
    // it only keeps a local proxy from answering out of its own store.
    headers: {'cache-control': 'no-cache'},
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`GET ${url} answered HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function fetchBytes(url) {
  try {
    return {bytes: await fetchScript(url)};
  } catch (err) {
    return {error: err.message};
  }
}

/** One pass: [{plugin, expected, actual}] plus the rows that disagree. */
async function checkOnce(plugins) {
  const rows = [];
  for (const plugin of plugins) {
    const expected = {
      version: String(plugin.version ?? ''),
      bytes: Number(plugin.bytes ?? NaN),
      sha256: String(plugin.sha256 ?? ''),
    };
    const fetched = await fetchBytes(plugin.url);
    if (fetched.error) {
      rows.push({plugin, expected, error: fetched.error});
      continue;
    }
    const bytes = fetched.bytes;
    const actual = {
      version: declaredVersion(new TextDecoder().decode(bytes)),
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
    const ok = actual.sha256 === expected.sha256 && actual.bytes === expected.bytes;
    rows.push({plugin, expected, actual, ok});
  }
  return {rows, consistent: rows.filter((row) => row.ok).length};
}

const short = (value) => (value ? value.slice(0, 16) : '(none)');

function describe(row) {
  const {plugin, expected, actual} = row;
  if (row.error) {
    return `${plugin.key.padEnd(10)} ${plugin.url} -> ${row.error}`;
  }
  const delta = actual.bytes - expected.bytes;
  const difference = delta === 0 ? 'same size' : `${delta > 0 ? '+' : ''}${delta} B`;
  return [
    `${plugin.key.padEnd(10)}`,
    `expected ${expected.version || '?'} ${expected.bytes} B ${short(expected.sha256)}`,
    `| served ${actual.version || '?'} ${actual.bytes} B ${short(actual.sha256)}`,
    `| ${difference}`,
  ].join(' ');
}

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return 0;
  }
  const plugins = readIndex(options.index);
  const attempts = options.wait > 0 ? MAX_ATTEMPTS : 1;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const {rows, consistent} = await checkOnce(plugins);
    const unreadable = rows.filter((row) => row.error);
    if (unreadable.length > 0) {
      // A download that never answered says nothing about the bytes on the
      // CDN, so it is reported apart from a checksum mismatch.
      for (const row of unreadable) console.error(describe(row));
      console.error(`published: could not read ${unreadable.length}/${rows.length} script(s)`);
      return 2;
    }
    if (consistent === rows.length) {
      console.log(`published: ${consistent}/${rows.length} consistent`);
      return 0;
    }
    for (const row of rows) {
      if (!row.ok) console.error(describe(row));
    }
    console.error(`published: ${consistent}/${rows.length} consistent (${rows.length - consistent} mismatch)`);
    if (attempt < attempts) {
      console.error(`retrying in ${options.wait}s — the CDN keeps the previous bytes for up to Cache-Control: max-age=300`);
      await sleep(options.wait);
    }
  }
  console.error('published: still inconsistent; wait one cache lifetime, or publish the script first and the index afterwards');
  return 1;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err.message);
    console.error(USAGE);
    process.exit(2);
  },
);
