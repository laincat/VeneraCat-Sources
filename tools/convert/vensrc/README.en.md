# vensrc comic source converter

English | [简体中文](README.md)

Turns a frozen [laincat/vensrc](https://github.com/laincat/vensrc) subscription batch into `comic-source.js` entries of this one cross-platform collection.

## Input and output

- Input: a directory holding `index.json`, `extended.json` and `mods.json` (from vensrc's `reports/batches/<tag>/`, or an unpacked release).
- Output: the `comic.*` entries in `catalog/source.json`, script copies under `catalog/packages/comic.*/`, and [catalog/comics.lock.json](../../../catalog/comics.lock.json).
- Attribution and the exact change are in [NOTICE-VENERA-COMIC-SOURCES.en.md](../../../catalog/packages/NOTICE-VENERA-COMIC-SOURCES.en.md).

## Usage

```sh
# --fetch only when new scripts are needed; the cache is keyed by URL, so a re-run stays offline
node tools/convert/vensrc/convert.mjs \
  --source ../vensrc/reports/batches/rolling-a24b26e55b1d1951 \
  --cache .cache/vensrc --fetch

# without --write it is a dry run: entry count and problems, no repository change
node tools/convert/vensrc/convert.mjs --source ... --cache .cache/vensrc --write

node --test tools/convert/vensrc/convert.test.mjs
```

`tools/build.mjs` stays offline; downloads happen only in this converter's `--fetch`.

## Byte-for-byte, with upstream declarations intact

A collected file is byte-identical to the pinned upstream file, including the `minAppVersion` each source declares for itself. This repository does not edit third-party scripts: the level a source asks for is the author's decision, and a client that cannot meet it should refuse the install and say the source is unsupported, not shrink the claim. The lock file records the upstream SHA-256, the collected SHA-256 (the same value) and the source's own declared level, so the artifact is re-derivable from the upstream commit.

`minHostVersion` only repeats the source's own declaration as collection metadata so a client can judge before downloading; the script's own declaration remains the authority, and nothing is overridden.

These are reported and skipped rather than guessed at:

- the URL is not a pinned `raw.githubusercontent.com/<owner>/<repo>/<40-char commit>/<path>` file;
- the pinned file no longer answers (a 404, for instance);
- one key appears in two channels (a collection cannot install two builds of one key; MOD rows are the exception and use `key.mod`);
- `minAppVersion` is declared more than once in one file (no way to tell which wins; a human looks).

`--fetch` retrieves only the pinned URLs the subscription names. The subscription publishes no per-file hash, so integrity rests on the upstream SHA-256 in the lock file, which a re-run compares against.
