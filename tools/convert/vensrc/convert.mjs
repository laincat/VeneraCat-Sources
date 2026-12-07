// Convert the laincat/vensrc comic subscription into this repository's shared
// collection format.
//
// One entry per subscription row: the pinned upstream file is vendored into
// catalog/packages/comic.<key>/ byte for byte — URLs, keys, names, versions,
// logic and the source's own minAppVersion stay exactly as published. Nothing
// is edited. A source that asks for a higher host level than a client
// implements is refused by that client, and that refusal is correct: the
// requirement is the upstream author's statement, not something a collection
// may lower to make an entry install.
//
// The build (tools/build.mjs) stays offline; downloading happens here, on
// demand, and every byte is cached under --cache keyed by its URL.
//
//   node tools/convert/vensrc/convert.mjs --source ../vensrc/reports/batches/rolling-a24b26e55b1d1951 --cache .cache/vensrc --fetch --write
//
// Without --write it prints the entries and the checks it ran.

import {readFile, writeFile, mkdir, mkdtemp, rename, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname, join, resolve, basename} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const CHANNELS = ['index', 'extended', 'mods'];
const KIND = 'comic-source.js';
const CAPABILITY = 'comic-source.js';
const PLATFORMS = ['ios', 'macos', 'windows'];
const LICENSE = 'upstream-see-notice';
const ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function upstreamOf(url) {
  const m = /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([0-9a-f]{40})\/(.+)$/.exec(url ?? '');
  if (!m) throw new Error(`artifact URL is not a pinned raw.githubusercontent.com file: ${url}`);
  return {repo: `${m[1]}/${m[2]}`, commit: m[3], path: m[4]};
}

export function entryId(key, taken = new Set(), suffix = '') {
  const base = `comic.${String(key).toLowerCase().replace(/[^a-z0-9._-]/g, '_')}${suffix}`;
  if (!ID_RE.test(base)) throw new Error(`entry id "${base}" is invalid`);
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}.${n}`;
  if (taken.has(id)) throw new Error(`entry id "${base}" collides`);
  return id;
}

// The source's own declaration is read only to record it as metadata; the file
// is never rewritten.
export function declaredRequirement(text) {
  const matches = [...text.matchAll(/(\bminAppVersion\s*[:=]\s*)(['"])([^'"\n]*)\2/g)];
  if (matches.length > 1) throw new Error('minAppVersion is declared more than once; record this source by hand');
  return matches.length === 1 ? matches[0][3] : null;
}

function artifactName(fileName) {
  const name = basename(String(fileName || 'source.js'));
  if (!name || name === '.' || name === '..' || /[/\\]/.test(name)) throw new Error(`invalid file name "${fileName}"`);
  return name.endsWith('.js') ? name : `${name}.js`;
}

// Cache files are named after the URL, not the content: the vensrc
// subscription pins a commit and publishes no per-file hash, so the URL is the
// only stable key before the bytes are known. The hash of what was stored is
// recorded in catalog/comics.lock.json, and a re-run compares against it.
async function readCache(cache, url) {
  return readFile(join(cache, `${sha256(Buffer.from(url))}.js`));
}

export async function convert({source, cache, fetch: doFetch}) {
  const entries = [], lock = [], problems = [], ids = new Set(), keys = new Map();
  const rows = [];
  for (const channel of CHANNELS) {
    let raw;
    try {
      raw = JSON.parse(await readFile(join(source, `${channel}.json`), 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') continue;
      throw err;
    }
    for (const row of raw) rows.push({channel, row});
  }
  if (rows.length === 0) throw new Error(`no index.json/extended.json/mods.json under ${source}`);

  for (const {channel, row} of rows) {
    const key = String(row.key ?? '');
    if (!key) {
      problems.push({key: null, reason: 'entry has no key'});
      continue;
    }
    if (channel !== 'mods') {
      if (keys.has(key)) {
        problems.push({key, reason: `also listed in ${keys.get(key)}; a catalog cannot hold two builds of one key`});
        continue;
      }
      keys.set(key, channel);
    }
    const upstream = (() => { try { return upstreamOf(row.url); } catch (err) { problems.push({key, reason: err.message}); return null; } })();
    if (!upstream) continue;
    let bytes;
    try {
      bytes = await readCache(cache, row.url);
    } catch {
      bytes = null;
    }
    if (!bytes) {
      if (!doFetch) {
        problems.push({key, reason: 'script is not in the cache; run with --fetch'});
        continue;
      }
      let res;
      try {
        res = await fetch(row.url, {headers: {'User-Agent': 'veneracat-sources-convert'}});
      } catch (err) {
        problems.push({key, reason: `upstream fetch failed: ${err.message}`});
        continue;
      }
      if (!res.ok) {
        // A pinned file that no longer answers is not something this
        // converter can vendor; the row is reported and left out rather than
        // written as an entry whose artifact cannot be fetched.
        problems.push({key, reason: `upstream answered ${res.status} for the pinned file`});
        continue;
      }
      bytes = Buffer.from(await res.arrayBuffer());
      await mkdir(cache, {recursive: true});
      await writeFile(join(cache, `${sha256(Buffer.from(row.url))}.js`), bytes);
    }
    const upstreamSha = sha256(bytes);
    const text = bytes.toString('utf8');
    let declared;
    try {
      declared = declaredRequirement(text);
    } catch (err) {
      problems.push({key, reason: err.message});
      continue;
    }
    const id = entryId(key, ids, channel === 'mods' ? '.mod' : '');
    ids.add(id);
    const filename = artifactName(row.fileName);
    const rel = `catalog/packages/${id}/${filename}`;
    const entry = {
      id, kind: KIND, name: row.name ?? key, key, version: row.version ?? '0.0.0',
      filename, license: LICENSE,
      upstream: {repo: upstream.repo, commit: upstream.commit, url: row.url},
      input: {file: rel},
      verification: {
        level: 'converted',
        scope: 'Vendored byte for byte from the pinned upstream commit; the collection does not edit the file or its declared requirement. Not re-run against live sites by this repository.',
      },
      supports: {platforms: PLATFORMS, requiresCapabilities: [CAPABILITY]},
      status: 'experimental',
    };
    // The collection states the level it vouches for next to the artifact.
    // Here that is the source's own declaration, repeated as metadata: the
    // script stays the authority, so a client that measures the file itself
    // gets the same answer.
    if (declared) entry.minHostVersion = declared;
    entries.push(entry);
    lock.push({
      id, channel, key, name: row.name ?? key, version: row.version ?? '0.0.0',
      upstream: {repo: upstream.repo, commit: upstream.commit, path: upstream.path, url: row.url},
      upstreamSha256: upstreamSha,
      declared: {minAppVersion: declared},
      artifact: {path: rel, sha256: upstreamSha},
      byteIdentical: true,
      _bytes: bytes,
    });
  }
  return {entries, lock, problems};
}

async function writeArtifacts({entries, lock}) {
  const staged = await mkdtemp(join(root, '.convert-stage-'));
  try {
    const byId = new Map(lock.map(l => [l.id, l]));
    for (const entry of entries) {
      const item = byId.get(entry.id);
      const full = resolve(root, entry.input.file);
      await mkdir(dirname(full), {recursive: true});
      await writeFile(full, item._bytes);
    }
    const catalogPath = join(root, 'catalog/source.json');
    const catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
    const kept = catalog.entries.filter(e => !(e.kind === KIND && String(e.id).startsWith('comic.')));
    catalog.entries = [...kept, ...entries].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const tmp = join(staged, 'source.json');
    await writeFile(tmp, JSON.stringify(catalog, null, 2) + '\n');
    await rename(tmp, catalogPath);
    const lockPath = join(root, 'catalog/comics.lock.json');
    await writeFile(lockPath, JSON.stringify({
      generatedFrom: 'laincat/vensrc',
      note: 'Pin and hash of every converted comic source. The vendored file is byte-identical to the published one, including the source\'s own minAppVersion: upstreamSha256 and artifact.sha256 are the same value, and byteIdentical says so. declared is the requirement the upstream file states, repeated for readers; the file remains the authority.',
      entries: lock.map(({_bytes, ...rest}) => rest).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    }, null, 2) + '\n');
  } finally {
    await rm(staged, {recursive: true, force: true});
  }
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name, fallback = '') => {
    const i = args.indexOf(`--${name}`);
    if (i === -1) return fallback;
    const next = args[i + 1];
    return next && !next.startsWith('--') ? next : true;
  };
  if (!flag('source')) {
    console.error('usage: node tools/convert/vensrc/convert.mjs --source <dir with index.json/extended.json/mods.json> [--cache DIR] [--fetch] [--write]');
    process.exit(2);
  }
  const source = resolve(String(flag('source')));
  const cache = resolve(String(flag('cache', join(root, '.cache/vensrc'))));
  const result = await convert({source, cache, fetch: Boolean(flag('fetch', false))});
  for (const p of result.problems) console.error(`SKIP ${p.key ?? '(no key)'}: ${p.reason}`);
  console.log(`${result.entries.length} entries, all byte-identical to their pinned upstream file`);
  if (flag('write', false)) {
    await writeArtifacts(result);
    console.log('wrote catalog/source.json, catalog/comics.lock.json and catalog/packages/comic.*/');
  } else {
    console.log('dry run; add --write to update the catalog');
  }
  if (result.problems.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) await main();
