# vensrc 漫画源转换器

[English](README.en.md) | 简体中文

把 [laincat/vensrc](https://github.com/laincat/vensrc) 的冻结订阅批次转换成同一个跨端合集里的 `comic-source.js` 条目。

## 输入与产物

- 输入：一个含 `index.json`、`extended.json`、`mods.json` 的目录（取自 vensrc 的 `reports/batches/<tag>/`，或 release 附件解开的目录）。
- 产物：`catalog/source.json` 里的 `comic.*` 条目、`catalog/packages/comic.*/` 下的脚本副本、以及 [catalog/comics.lock.json](../../../catalog/comics.lock.json)。
- 第三方归属与改动说明见 [NOTICE-VENERA-COMIC-SOURCES.md](../../../catalog/packages/NOTICE-VENERA-COMIC-SOURCES.md)。

## 用法

```sh
# 首次或需要拉取新脚本时加 --fetch；缓存按 URL 保存，重跑不再联网
node tools/convert/vensrc/convert.mjs \
  --source ../vensrc/reports/batches/rolling-a24b26e55b1d1951 \
  --cache .cache/vensrc --fetch

# 去掉 --write 是试运行：只打印条目数与问题清单，不改仓库
node tools/convert/vensrc/convert.mjs --source ... --cache .cache/vensrc --write

node --test tools/convert/vensrc/convert.test.mjs
```

`tools/build.mjs` 仍然零网络：下载只发生在本转换器的 `--fetch` 里。

## 逐字节收录，不改第三方声明

收录的文件与上游固定提交逐字节相同，包括每个源自己声明的 `minAppVersion`。本仓不改第三方脚本：源要求什么级别由作者决定，客户端做不到就应当拒绝安装并说明不支持，而不是把声明改小。lock 文件记录上游 SHA-256、收录后的 SHA-256（两者相同）以及源自述的级别，可据上游提交复算。

`minHostVersion` 只是把源自述的级别抄成合集元数据，方便客户端在下载前判断；脚本仍以自己文件里的声明为准，不存在覆盖。

以下情况不会被猜测处理，而是列为问题并跳过该行：

- 上游 URL 不是 `raw.githubusercontent.com/<owner>/<repo>/<40 位提交>/<路径>` 形式的固定文件；
- 固定文件已不可取（例如返回 404）；
- 同一个 key 出现在两个通道里（一个合集不能同时装两个同 key 构建，MOD 行除外，用 `key.mod` 区分）；
- `minAppVersion` 在同一文件里声明多次（无法判断哪个有效，需人工看）。

`--fetch` 只按订阅里写明的固定 URL 取文件；订阅本身不发布逐文件哈希，所以完整性以 lock 文件记录的上游 SHA-256 为准，重跑会与它比对。
