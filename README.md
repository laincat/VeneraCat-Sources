# VeneraCat Sources

[English](README.en.md) | 简体中文

VeneraCat 客户端共用的视频源、小说源、主题、模块与服务合集。每个条目标明支持的平台和所需的宿主能力。

## 快速开始

在仓库根目录使用 Node.js 20 或更新版本运行以下命令。

```sh
node tools/build.mjs
```

本地构建会生成合集索引 `build/source.json`。客户端自动订阅统一索引的功能仍待实现。

- [目录、验证、兼容性与发布](docs/COLLECTION-GUIDE.md)
- [合集与订阅格式](docs/SOURCE-BOUNDARY.md)

本仓自有内容采用 [LGPL-3.0-or-later](LICENSE)，第三方内容保留各自的许可证。
