# Building and maintaining the collection

English | [简体中文](COLLECTION-GUIDE.md)

**One source is one content collection shared by every platform.** Plugins,extensions,themes,simple modules and services belong to the same collection. Entries declare supported platforms and required host capabilities. A subscription tracks that collection. The initial separate Nekularity/Nekophage/Core publication folders have been removed.

## Documentation

- [Source,collection,entry,subscription and module boundaries](SOURCE-BOUNDARY.en.md)
- [Service plugin packages (Bangumi / TMDB / Trakt)](SERVICES.en.md)
- [Project state,upstream dependencies,Magpie,editors and themes](ECOSYSTEM.en.md)
- [AI manga colorization plan](COLORIZATION.en.md)
- [GitHub search/source evidence](../research/github-2026-11-04.json)
- [TMDB SDK and standard-polyfill prototype in actual Core](../prototypes/tmdb-sdk/README.en.md)

## Layout

```text
catalog/source.json       One collection; content kinds and per-entry supports
catalog/packages/         First-party published sources owned here (such as Plex)
plans/                    Non-installable service/colorization designs in that source
prototypes/               Reproducible reuse and catalogue contract evaluations
templates/                Theme,service,layout and simple configuration examples
tools/build.mjs           Shared-source publication builder
research/                 Discovery and verification records
docs/                     Paired boundaries,design and migration documents
compat/comic-index.json   Legacy comic index from that collection, for clients supporting the older format
build/source.json         Local unified index, not currently a client subscription URL
build/packages/           One content artifact per published entry
build/compat/             Legacy video format adapter from that collection,not per OS
```

The initial source ID is `veneracat.official`. Content identity is `source.id + entry.id`; its download URL may change. Platform compatibility is not a namespace. Additional publishers can maintain their own collections without separate iOS and desktop sources.

The authoritative published Plex source now lives in this repository at `catalog/packages/video.plex/plex.js`, so the builder reads local files without depending on an adjacent repository's Git history. In Nekularity, `node plugins/plex.test.mjs` tests that repository's `plugins/plex.js` against XML fixtures, not this published copy or a live Plex server.

## Build and validation

Requires Node.js 20+ only; no network,Git,adjacent repository or npm installation is needed for publication. The builder stages and verifies outputs before atomically replacing `build/`:

```sh
node tools/build.mjs
node prototypes/catalog-contract/run.mjs
node --test tools/convert/legado/convert.test.mjs tools/convert/vensrc/convert.test.mjs tools/services/services.test.mjs
```

The second also needs adjacent VeneraCat Core and its Go dependencies. It checks one collection,artifact hashes and platform/capability declarations,asserts no per-client publication folders exist,verifies real Core installation and execution of the `service.{bangumi,tmdb,trakt}` zip packages,and parses the legacy video adapter/installs video plugins.

Other optional prototypes: `node prototypes/moejs-webapi/run.mjs`; `npm install --no-package-lock` then `node check.mjs` in `prototypes/editor-highlight`; and the TMDB prototype's README. These are not production client implementations.

## Comic sources and the version declaration

`catalog/packages/comic.*/` holds 96 comic sources collected from a frozen [laincat/vensrc](https://github.com/laincat/vensrc) batch and published as `comic-source.js` entries of the same collection. The converter is [tools/convert/vensrc](../tools/convert/vensrc/README.en.md); attribution is in [NOTICE-VENERA-COMIC-SOURCES.en.md](../catalog/packages/NOTICE-VENERA-COMIC-SOURCES.en.md).

**A third-party source is byte-for-byte its published file, including the `minAppVersion` it declares.** The legacy `index.json` for compatible clients is generated too: `compat/comic-index.json` adapts the collection's `comic-source.js` entries to that format, pointing at the scripts committed here and repeating each source's own `minAppVersion`. `node tools/build.mjs` writes it; rebuild after changing the catalogue. Nekophage v0.3.1 uses it as its default comic index. Nekularity v0.5.1 defaults to three comic indexes from [vensrc Releases](https://github.com/laincat/vensrc/releases/latest), accepts this compatibility index as a custom comic subscription, and uses this repository’s `compat/vcvideo.json` for its separate video default. This repository does not edit those scripts: the level a source asks for belongs to its author, and a client that cannot meet it refuses the install and says the source is unsupported. The entry's `minHostVersion` merely repeats that declaration as metadata for a client to judge before downloading; it does not override the script.

The host level is whatever each client implements and has verified, never a number chosen to admit a source: Core reports `1.0.0` for video plugins. Nekophage v0.3.1 and Nekularity v0.5.1 declare `1.17.0` for comic sources. That declaration is not evidence that every source was tested.

## Current content and compatibility

One collection contains comic sources,video/novel sources,a theme example,a Surge-style reading-preferences example,packaged Trakt/TMDB/Bangumi service zips (`experimental`, `fixture-verified`),and the colorization design. Converted comic sources are all `experimental`: their bytes come from pinned commits, but this repository did not re-run them against live sites. Content,prototypes and plans have distinct statuses; plans have no installable artifact.

- `source.json` is a new draft protocol without a current unified client consumer.
- `compat/vcvideo.json` adapts the existing video index format from the same collection,without independent ownership,and stays until clients install video sources directly from the unified collection. Old clients cannot yet install every kind through the new single entry point.
- Current iOS supports manual legacy theme JSON; desktop global themes and the new module executor are not implemented.
- The `.vcmodule` example borrows metadata headers and INI settings-overlay syntax,without claiming compatibility with Surge proxy,MITM or script behavior.
- No real Plex server,service login,model inference or new client UI acceptance occurred.

## Video sources

Video sources live beside the comic ones; there is no separate directory: the script is `catalog/packages/<id>/<id>.js` and its entry sits in `catalog/source.json` with `kind: "video-source"` and `supports.requiresCapabilities: ["video-source.js"]`. `node tools/build.mjs` writes them into `compat/vcvideo.json` (the address a client subscribes to) and `build/compat/vcvideo.json` (the bundle).

The contract is Core's `docs/VIDEO-PLUGIN-DESIGN.md`: a plugin extends `VideoSource` and implements `search.load`, `video.loadInfo` and `video.loadPlay`.

Two play rules are enforced and reject the answer outright:

- `url` and `sniff` are exclusive; both set reads `play has both url and sniff`;
- `sniff.match` is a **regular expression**, not a wildcard: `*.m3u8` reads `missing argument to repetition operator`.

Acceptance is four stages actually run, not code written: a result count, lines with episode counts, and a play answer with an address or a sniff rule. Only a source whose first three stages really ran may claim `live-verified`; one whose play needs a client WebView to resolve the stream stays `experimental` and says so.

**A 403 in a probe environment does not mean a source cannot exist.** Core carries a challenge path (`host.Verifier` plus `challenge`), so a client can show a WebView and let the reader pass the challenge; without a verifier (CI, headless probes) the site always refuses. A Cloudflare-protected site therefore reads as "cannot be verified here", never as "cannot be built", and the two belong in different sentences.

One concrete record, 2026-12-09, from this machine behind its proxy exit, in curl and in headless Chrome 158 alike: `hanime1.me` and `missav.ai` are in the collection with `verification.level` = `fixture-verified`. Their search, details and play ran through Core's engine against saved pages, **not live in an environment that can pass the challenge**: without a verifier (CI, headless probes) both sites answer `403` with `Cf-Mitigated: challenge`, while a client carrying `host.Verifier` + `challenge` shows a WebView, keeps the resulting cookie and retries — an environment difference, not a broken source. Each entry's scope names the day of the saved pages. Two measured media details: the `missav` CDN answers 200 only with a Referer **and** a full browser UA (no UA, a bare `Mozilla/5.0`, and curl's default UA all answer 403 — the same URL gave 403 / 403 / 200 for those three header sets), and its playlist arrives as `application/octet-stream` with `#EXT-X-TOKEN=` lines, so the play answer should say `format: "hls"` instead of relying on content-type detection.

## Publication and maintenance

All platforms share source IDs,entry IDs,versions and content. Clients evaluate `supports.platforms` and `requiresCapabilities`; declarations are not device verification. Subscribing does not execute every entry: installation,enablement and permissions are separate.

The compatibility indexes and scripts are served from `main` via GitHub Raw, not through a dedicated GitHub Release. The unified `build/source.json` and its packages are local build output. Preserve existing script-body digest semantics and give future archives separate digests. A checksum establishes integrity,not publisher identity. Third-party code/models retain their own licenses; this repository's LGPL-3.0-or-later does not relicense them.

After a merge, `node tools/check-published.mjs` (or `npm run check-published`) takes this repository's `compat/vcvideo.json`, fetches every `plugins[].url` and compares `bytes` and `sha256`, listing `expected version+sha / served version+sha / byte difference` and exiting non-zero on a mismatch. It is deliberately **not** part of CI: right after a push the CDN keeps serving the previous bytes under `Cache-Control: max-age=300`, so for a few minutes the check is supposed to fail; `--wait 180` retries on byte mismatches every 180 seconds, at most three checks; a download error exits immediately. The tool reads the local index only, so separately compare the served GitHub Raw `compat/vcvideo.json` against the build to confirm that the remote index itself has arrived. A `?cb=` parameter does not help — the cache key lives on the CDN side; the only way to make a URL always mean the same bytes is a version in the file name.
