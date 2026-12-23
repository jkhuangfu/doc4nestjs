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

开发代理目标在 [`web/.env.development`](web/.env.development) 中配置。

### 同步上游 UI

`web/` 通过 `git subtree` 同步 [`NextDoc4j/nextdoc4j`](https://github.com/NextDoc4j/nextdoc4j) `master` 分支的 `nextdoc4j-ui` 目录。先保证工作区干净，再按网络选择源执行：

```bash
bash ./scripts/pull-upstream-ui.sh --source github   # 默认
bash ./scripts/pull-upstream-ui.sh --source gitee    # GitHub 不通时用 Gitee 镜像
```

Windows PowerShell：

```powershell
pwsh ./scripts/pull-upstream-ui.ps1                 # 默认 github
pwsh ./scripts/pull-upstream-ui.ps1 -Source gitee   # GitHub 不通时用 Gitee 镜像
```

跳过检查加 `--skip-check` / `-SkipCheck`；自定义上游地址、分支、缓存目录用 `UPSTREAM_URL`、`UPSTREAM_BRANCH`、`UPSTREAM_DIR` 或对应 `-UpstreamUrl`、`-UpstreamBranch`、`-UpstreamDir` 参数。

同步后检查并提交变更；需要更新 npm 包时执行 `pnpm build`。
