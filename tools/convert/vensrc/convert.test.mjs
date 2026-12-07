import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, mkdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {upstreamOf, entryId, declaredRequirement, convert} from './convert.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

test('only a pinned raw.githubusercontent.com file is an upstream', () => {
  const pinned = 'https://raw.githubusercontent.com/owner/repo/0123456789abcdef0123456789abcdef01234567/sources/a.js';
  assert.deepEqual(upstreamOf(pinned), {repo: 'owner/repo', commit: '0123456789abcdef0123456789abcdef01234567', path: 'sources/a.js'});
  for (const bad of [
    'https://raw.githubusercontent.com/owner/repo/main/a.js',
    'https://cdn.jsdelivr.net/gh/owner/repo@main/a.js',
    'https://example.test/a.js',
    undefined,
  ]) assert.throws(() => upstreamOf(bad), /not a pinned/);
});

test('ids are stable, legal and never collide', () => {
  const taken = new Set();
  assert.equal(entryId('jm', taken), 'comic.jm');
  taken.add('comic.jm');
  assert.equal(entryId('jm', taken), 'comic.jm.2');
  taken.add('comic.jm.2');
  assert.equal(entryId('jm', taken), 'comic.jm.3');
  assert.equal(entryId('ManHuaGui', new Set()), 'comic.manhuagui');
  assert.equal(entryId('a_b.c-d', new Set()), 'comic.a_b.c-d');
  assert.equal(entryId('wnacg', new Set(), '.mod'), 'comic.wnacg.mod');
});

test('the declared requirement is recorded, not rewritten', () => {
  assert.equal(declaredRequirement(`class S { minAppVersion = "1.16.0" }`), '1.16.0');
  assert.equal(declaredRequirement(`class S {minAppVersion='1.4.0'}`), '1.4.0');
  assert.equal(declaredRequirement(`class S extends ComicSource { name = "x" }`), null);
  assert.throws(() => declaredRequirement(`minAppVersion = "1.0.0"\nminAppVersion = "2.0.0"`), /more than once/);
});

async function fixture(scriptBytes) {
  const dir = await mkdtemp(join(tmpdir(), 'vensrc-convert-'));
  const source = join(dir, 'source'), cache = join(dir, 'cache');
  await mkdir(source, {recursive: true});
  await mkdir(cache, {recursive: true});
  const url = 'https://raw.githubusercontent.com/owner/repo/0123456789abcdef0123456789abcdef01234567/alpha.js';
  await writeFile(join(cache, `${sha256(Buffer.from(url))}.js`), scriptBytes);
  await writeFile(join(source, 'index.json'), JSON.stringify([{
    name: '甲', key: 'alpha', version: '1.2.0', fileName: 'alpha.js', url, minAppVersion: '1.6.0',
  }]));
  await writeFile(join(source, 'extended.json'), JSON.stringify([{
    name: '乙', key: 'alpha', version: '1.0.0', fileName: 'beta.js', url, minAppVersion: '1.0.0',
  }]));
  return {dir, source, cache};
}

test('the vendored artifact is the upstream bytes, untouched', async () => {
  // CRLF and the upstream's own requirement must both survive: a collection
  // that normalises either one is editing a third-party file.
  const original = Buffer.from('class A extends ComicSource {\r\n  name = "甲"\r\n  key = "alpha"\r\n  version = "1.2.0"\r\n  minAppVersion = "1.6.0"\r\n}\r\n', 'utf8');
  const {dir, source, cache} = await fixture(original);
  try {
    const result = await convert({source, cache, fetch: false});
    assert.equal(result.entries.length, 1, 'a second build of the same key is reported, not installed twice');
    assert.equal(result.problems.length, 1);
    assert.match(result.problems[0].reason, /also listed in index/);
    const entry = result.entries[0];
    assert.equal(entry.id, 'comic.alpha');
    assert.equal(entry.kind, 'comic-source.js');
    assert.equal(entry.key, 'alpha');
    assert.equal(entry.minHostVersion, '1.6.0', 'the collection repeats the source requirement as metadata');
    assert.equal(entry.upstream.commit, '0123456789abcdef0123456789abcdef01234567');
    assert.deepEqual(entry.supports.requiresCapabilities, ['comic-source.js']);
    const item = result.lock[0];
    assert.equal(item.byteIdentical, true);
    assert.equal(item.declared.minAppVersion, '1.6.0');
    assert.equal(item.upstreamSha256, sha256(original));
    assert.equal(item.artifact.sha256, item.upstreamSha256, 'artifact hash equals the upstream hash');
    assert.deepEqual(item._bytes, original, 'vendored bytes, line endings included');
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});

test('a script missing from the cache is reported, not invented', async () => {
  const {dir, source} = await fixture(Buffer.from('class A extends ComicSource {}\n'));
  try {
    const empty = await mkdtemp(join(tmpdir(), 'vensrc-empty-'));
    const result = await convert({source, cache: empty, fetch: false});
    assert.equal(result.entries.length, 0);
    assert.ok(result.problems.some(p => /not in the cache/.test(p.reason)));
    await rm(empty, {recursive: true, force: true});
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});
