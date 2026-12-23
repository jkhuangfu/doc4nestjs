# doc4nestjs

NestJS 的 Swagger UI 增强工具。pnpm workspace：`web/` 为 React 前端，`npm/` 为 `doc4nestjs` 插件包；使用者接入说明见 [`npm/README.md`](npm/README.md)。

## 开发

环境：Node.js 20.10+、pnpm 10.12.4。以下命令均在仓库根目录执行。

```bash
pnpm install   # 安装依赖
pnpm dev       # 启动前端开发服务器 http://localhost:5777
pnpm check     # 类型检查 + lint + test + format:check
pnpm build     # 构建前端、复制到 npm/ui 并编译插件
```

### 同步上游 UI

`web/` 通过 `git subtree` 同步 [`NextDoc4j/nextdoc4j`](https://github.com/NextDoc4j/nextdoc4j) `master` 分支的 `nextdoc4j-ui` 目录。先保证工作区干净，再按网络选择源执行：

```bash
bash ./scripts/pull-upstream-ui.sh --source github   # 默认
bash ./scripts/pull-upstream-ui.sh --source gitee    # GitHub 不通时用 Gitee 镜像
```

同步结束后脚本会自动删除默认的上游临时缓存；加 `--skip-check` 可跳过 `pnpm install` 与 `pnpm check`。需要保留缓存或自定义上游地址、分支时，可用 `UPSTREAM_URL`、`UPSTREAM_BRANCH`、`UPSTREAM_DIR` 覆盖。

GitHub Actions 已配置每天 10:00（Asia/Shanghai）自动同步 `2.x` 分支（[`.github/workflows/sync-upstream-ui.yml`](.github/workflows/sync-upstream-ui.yml)），也可在 Actions 页面手动触发。
