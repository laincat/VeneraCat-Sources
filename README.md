# VeneraCat Sources

[English](README.en.md) | 简体中文

VeneraCat 客户端共用的漫画源、视频源、小说源、主题、模块与服务合集。每个条目标明支持的平台和所需的宿主能力。

## 快速开始

在仓库根目录使用 Node.js 20 或更新版本运行以下命令。

```sh
node tools/build.mjs
```

本地构建会生成合集索引 `build/source.json`。客户端尚不能用这一份统一索引安装所有条目。现有客户端需要对应种类的兼容索引：[漫画 `index.json`](https://raw.githubusercontent.com/laincat/VeneraCat-Sources/main/compat/comic-index.json) 或[视频 `vcvideo/1`](https://raw.githubusercontent.com/laincat/VeneraCat-Sources/main/compat/vcvideo.json)。这些地址来自仓库的 `main`，不代表所有客户端都默认使用它们。

- [目录、验证、兼容性与发布](docs/COLLECTION-GUIDE.md)
- [合集与订阅格式](docs/SOURCE-BOUNDARY.md)

## 依赖维护

Dependabot 每周检查 npm 与 Actions（`package.json` 目前还没有依赖，登记它是为将来引入工具时先有门禁），patch/minor 各合成一个 PR、major 单独看，**不自动合并**，配置见 `.github/dependabot.yml`。

本仓自有内容采用 [LGPL-3.0-or-later](LICENSE)，第三方内容保留各自的许可证。
