# VeneraCat Sources

English | [简体中文](README.md)

A shared collection of comic, video and novel sources, themes, modules and services for VeneraCat clients. Entries declare the platforms and host capabilities they require.

## Quick start

With Node.js 20 or later, run this command from the repository root.

```sh
node tools/build.mjs
```

The local build writes the collection index to `build/source.json`. Clients cannot install every type from this unified index yet. Use the matching compatibility index for an existing client: [comic `index.json`](https://raw.githubusercontent.com/laincat/VeneraCat-Sources/main/compat/comic-index.json) or [video `vcvideo/1`](https://raw.githubusercontent.com/laincat/VeneraCat-Sources/main/compat/vcvideo.json). These URLs are served from this repository’s `main`; they are not every client’s defaults.

- [Layout, validation, compatibility and publication](docs/COLLECTION-GUIDE.en.md)
- [Collection and subscription format](docs/SOURCE-BOUNDARY.en.md)

## Dependency maintenance

Dependabot checks npm and Actions weekly (`package.json` declares no dependencies yet; it is enrolled so that the first one a tool needs is already covered), groups patch/minor into one PR per ecosystem, leaves a major version as a decision of its own, and **merges nothing by itself**; configuration is `.github/dependabot.yml`.

First-party content is licensed under [LGPL-3.0-or-later](LICENSE). Third-party content retains its own licenses.
