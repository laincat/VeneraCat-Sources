# 合集构建与维护

[English](COLLECTION-GUIDE.en.md) | 简体中文

**一个源就是一个多端统一的内容合集。** 插件、扩展、主题、简单模块和服务都收录在同一合集里;条目声明支持的平台与所需宿主能力。订阅是用户跟踪这个合集的关系。已移除最初按Nekularity、Nekophage、Core生成独立目录的方案。

## 资料

- [源、合集、条目、订阅与模块的明确边界](SOURCE-BOUNDARY.md)
- [服务插件包说明（Bangumi / TMDB / Trakt）](SERVICES.md)
- [三项目现状、上游依赖、Magpie、编辑器与主题方案](ECOSYSTEM.md)
- [漫画 AI 自动上色方案](COLORIZATION.md)
- [GitHub 检索与源码证据](../research/github-2026-11-04.json)
- [TMDB上游SDK与标准polyfill的真实Core运行原型](../prototypes/tmdb-sdk/README.md)

## 目录

```text
catalog/source.json       一个源合集,按内容类型登记,条目带supports
catalog/packages/         本仓维护的一方发布源码(如Plex)
plans/                    合集内尚不可安装的服务/上色设计
prototypes/               可重复的依赖复用与目录契约验证
templates/                主题、服务、布局、简单配置模块模板
tools/build.mjs           统一源发布构建器
research/                 检索和验证记录
docs/                     中英双语边界、方案和迁移说明
compat/comic-index.json   由同一合集生成的旧格式漫画索引，供支持旧格式的客户端订阅
build/source.json         本地统一索引，目前不是客户端订阅地址
build/packages/           每个可发布条目仅一份内容
build/compat/             由同一合集生成的旧视频格式适配,不按平台分开
```

当前官方合集的ID为`veneracat.official`。内容的身份由`source.id + entry.id`确定,下载地址可以变化;平台是兼容声明,不是命名空间。未来新增来源,每个来源维护自己的合集,而不是复制一套iOS源和桌面源。

Plex发布源码已迁入本仓`catalog/packages/video.plex/plex.js`,构建器直接读取本仓文件,不再依赖相邻仓库的Git历史。Nekularity 仓库的 `node plugins/plex.test.mjs` 只用 XML 夹具测试该仓的 `plugins/plex.js`，不测试本仓发布副本，也不连接真实 Plex 服务器。

## 构建与验证

构建仅需Node.js20+;零网络、无需Git或相邻仓库,也无需npm安装。构建先在临时目录校验再原子替换`build/`:

```sh
node tools/build.mjs
node prototypes/catalog-contract/run.mjs
node --test tools/convert/legado/convert.test.mjs tools/convert/vensrc/convert.test.mjs tools/services/services.test.mjs
```

第二条还需要相邻VeneraCat Core及其Go依赖。它核对一个合集、所有实际条目哈希、平台/能力声明,确认不存在按客户端划分的发布目录,并通过真实Core校验`service.{bangumi,tmdb,trakt}`三个服务zip包的安装与执行,以及解析旧视频适配并安装视频插件。

其它可选原型:`node prototypes/moejs-webapi/run.mjs`;在`prototypes/editor-highlight`执行`npm install --no-package-lock`与`node check.mjs`;TMDB原型按其README运行。这些不是客户端生产代码。

## 漫画源与版本声明

`catalog/packages/comic.*/` 是 96 个来自 [laincat/vensrc](https://github.com/laincat/vensrc) 冻结批次的漫画源，作为同一个合集的 `comic-source.js` 条目发布。转换器见 [tools/convert/vensrc](../tools/convert/vensrc/README.md)，第三方归属见 [NOTICE-VENERA-COMIC-SOURCES.md](../catalog/packages/NOTICE-VENERA-COMIC-SOURCES.md)。

**第三方源逐字节保持上游原文，包括它们自己声明的 `minAppVersion`。** 供兼容客户端订阅的旧格式 `index.json` 也由构建生成：`compat/comic-index.json` 是同一合集里 `comic-source.js` 条目的旧格式适配，条目地址指向本仓已提交的脚本，`minAppVersion` 抄录源自述值。它由 `node tools/build.mjs` 写出并提交，改了合集就该重跑。Nekophage v0.3.1 默认漫画地址指向它；Nekularity v0.5.1 的默认三份漫画索引来自 [vensrc Releases](https://github.com/laincat/vensrc/releases/latest)，此兼容索引可以作为自定义漫画订阅，独立的视频栏默认使用本仓的 `compat/vcvideo.json`。本仓不改这些脚本：源要求什么级别由作者决定，客户端做不到就拒绝安装并说明不支持。合集条目里的 `minHostVersion` 只是把源自述的级别抄成元数据，供客户端下载前判断，不覆盖脚本内的声明。

宿主级别由各客户端按自己实际实现并验证过的接口决定，不用来迁就某个源：Core 的视频插件级别是 `1.0.0`；Nekophage v0.3.1 与 Nekularity v0.5.1 声明的漫画源级别是 `1.17.0`。API 声明不等于所有源都已实测。

## 当前内容与兼容性

合集统一列出漫画源、视频/小说源、主题示例、Surge风格的阅读偏好模块示例、已打包的Trakt/TMDB/Bangumi服务包（`experimental`、`fixture-verified`）,以及漫画AI上色设计。已转换的漫画源都是 `experimental`：字节来自固定提交，但本仓没有对站点重跑验收。实际内容、原型、计划分别标记;计划没有可安装artifact。

- `source.json`是新的统一草案协议,当前客户端尚无总目录消费者。
- `compat/vcvideo.json`适配现有视频索引格式,来自同一合集,不独立维护;待客户端支持统一合集安装视频源后再退役。旧客户端暂不能用一个新合集入口自动安装所有种类。
- 当前iOS可手动安装legacy主题JSON;桌面全局主题与新模块执行器尚未实现。
- `.vcmodule`示例只借鉴Surge元信息头与INI配置覆盖形式,不宣称兼容Surge的代理、MITM或脚本行为。
- 本轮没有真实Plex服务器、服务账号登录、模型推理或新客户端界面验收。

## 视频源

视频源与漫画源放在一起，不另建目录：脚本在 `catalog/packages/<id>/<id>.js`，条目写在 `catalog/source.json`，`kind` 为 `video-source`，并声明 `supports.requiresCapabilities: ["video-source.js"]`。`node tools/build.mjs` 会把它们同时写进 `compat/vcvideo.json`（客户端订阅的地址）与 `build/compat/vcvideo.json`（整包）。

契约在 Core 的 `docs/VIDEO-PLUGIN-DESIGN.md`：插件继承 `VideoSource`，实现 `search.load`、`video.loadInfo`、`video.loadPlay`。

播放答案有两条硬约束，写错会被引擎拒：

- `url` 与 `sniff` **只能二选一**，两个都给会报 `play has both url and sniff`；
- `sniff.match` 是**正则**，不是通配符，`*.m3u8` 会报 `minimum argument to repetition operator`。

验收要看四段真的跑过，而不是“代码写完了”：搜索有结果条数、详情有线路与集数、播放拿到具体地址或 `sniff` 规则。只有前三段都真跑过，条目才能写 `live-verified`；`loadPlay` 只能返回 `sniff`、需要客户端 WebView 才能出流的源，写 `experimental` 并说明。

**探测环境的 403 不等于源不能用。** Core 有挑战链路（`host.Verifier` + `challenge`），客户端可以弹出 WebView 让人自己过验证；但在没有 Verifier 的环境里（CI、无界面探测）站点一定拒绝。所以一个站被 Cloudflare 拦住时，结论是“这里验不了”，不是“做不了”，两者要分开写。

一次具体的记录（2026-12-09，本机带代理出口，curl 与 Chrome 158 无头一致）：`hanime1.me` 与 `missav.ai` 都已收录，`verification.level` 是 `fixture-verified`——搜索、详情、播放是用存档页面在 Core 引擎里跑通的，**未在能过挑战的环境里跑 live**。两个站在没有 Verifier 的探测环境（CI、无头探测）里返回 `403`，带 `Cf-Mitigated: challenge`；客户端有 `host.Verifier` + `challenge` 时会弹 WebView 让人过验证，过了之后 Cookie 复用、重试原请求，所以这是环境差异而非源不可用。scope 里写明了用的是哪一天的存档页。媒体侧两条实测细节：`missav` 的 CDN 要 Referer **加一个完整的浏览器 UA** 才回 200（缺 UA、UA 只是 `Mozilla/5.0`、或 curl 默认 UA 都是 403，同一 URL 三种头分别 403 / 403 / 200），其 playlist 的 `content-type` 是 `application/octet-stream` 并带 `#EXT-X-TOKEN=`，所以播放答案要显式写 `format: "hls"`，不要依赖内容类型自动识别。

## 发布与维护

所有端共享源ID、条目ID、版本和内容,按`supports.platforms`与`requiresCapabilities`判断可用性;支持声明不等于真机验证。订阅不会自动执行所有条目,安装/启用/权限授权分别处理。

客户端可用的兼容索引和脚本随 `main` 发布至 GitHub Raw；没有单独的 GitHub Release。统一目录 `build/source.json` 和包只在本地构建。先保留现有索引的正文哈希含义,新压缩包另有整包哈希;哈希证明完整性,不自动证明发布者身份。第三方代码和模型按各自许可证处理,本仓库LGPL-3.0-or-later不替它们重新授权。

发布后自检:`node tools/check-published.mjs`(或 `npm run check-published`)拿仓内 `compat/vcvideo.json`,逐条拉取 `plugins[].url` 并比对 `bytes` 与 `sha256`,不一致时列出 `期望版本+sha / 实拉版本+sha / 字节差` 并以非 0 退出。**它不接进 CI**:刚推送后 CDN 仍按 `Cache-Control: max-age=300` 提供旧字节,这几分钟内它本就应失败;`--wait 180` 遇到字节不符时每次间隔 180 秒，最多检查三轮；下载失败会直接报错。该命令只读取本地索引，不验证线上索引是否已更新；发布后另对照 GitHub Raw 上的 `compat/vcvideo.json` 与当前构建。给 URL 加 `?cb=` 参数没有用——缓存键在 CDN 侧;要让一个 URL 永远对应同一份字节,只能把版本写进文件名。
