---
title: Fblog 部署指南（GitHub Pages + Docusaurus）
date: 2026-07-31
slug: Github-doc
tags: [GitHub Pages, Docusaurus, GitHub Actions]
authors: [guyzeus]
description: 本文档说明如何用同一套 Docusaurus 3.10.2 源码，将 Fblog 同时部署为 EdgeOne 主站（https://blog.guyzeus.top）与 GitHub Pages 子路径站点（https://guyzeus.github.io/Fblog/），并介绍环境变量、GitHub Actions 质量门禁、本地模拟构建与可选的 GoatCounter 统计。
image: /img/og/Github-doc.jpg
featured: true
priority: 3
---

本文档说明如何把基于 **Docusaurus 3.10.2（React 19 + TypeScript 5.6）** 的 `Fblog` 个人博客同时部署为两个并存的站点：

- **EdgeOne 主站**：[blog.guyzeus.top](https://blog.guyzeus.top/)（根路径，使用默认配置）；
- **GitHub Pages 子路径站点**：[guyzeus.github.io/Fblog/](https://guyzeus.github.io/Fblog/)（由 GitHub Actions 自动构建发布，构建时注入 `FBLOG_SITE_URL` / `FBLOG_SITE_BASE_URL`）。

{/* truncate */}

仓库地址：[GuyZeus/Fblog](https://github.com/GuyZeus/Fblog)。

> 本文已按仓库当前状态（2026-12-28）更新，覆盖 Docusaurus 3.10.2、Node 22、新版 GitHub Actions 工作流、构建体积预算与可选的 GoatCounter 访问统计。

## 一、项目结构概览

```text
Fblog/
├── .github/
│   ├── workflows/deploy.yml       # GitHub Pages 构建校验与部署工作流
│   └── dependabot.yml
├── blog/                          # 博客文章（Markdown / MDX）
├── docs/                          # 占位文档（仅用于支撑站内本地搜索）
├── scripts/
│   ├── check-build-budget.js      # postbuild 产物体积预算检查
│   └── generate-og.py             # 本地生成文章分享图（Python + Pillow）
├── src/
│   ├── css/custom.css             # 全局样式与设计令牌
│   ├── components/                # 通用组件（图标、相关文章等）
│   ├── pages/index.tsx            # 自定义首页
│   ├── plugins/                   # 构建期插件：精选文章 / 相关文章 / robots / OG 校验
│   └── theme/                     # swizzle 主题组件（含自定义 Footer、404 等）
├── static/                        # 静态资源（favicon、分享图、文章图片等；无 CNAME）
├── docusaurus.config.js           # 站点配置（url / baseUrl 由环境变量驱动）
├── eslint.config.mjs
├── package.json
├── tsconfig.json
└── README.md
```

## 二、部署前置条件

- 推荐 Node.js 22（仓库 `.nvmrc` 为 `22`，CI 使用 `22.x`）；`package.json` 要求 `>=20`，Docusaurus 3.10 最低要求 Node 20。
- 已拥有 GitHub 仓库 `GuyZeus/Fblog`（分支 `main`）；GitHub Pages 免费部署需要公开仓库（或账户支持私有仓库 Pages）。
- GitHub Pages 站点使用默认域名 `https://<用户名>.github.io/Fblog/`（项目仓库子路径），**不需要配置自定义域名**；主站 `blog.guyzeus.top` 由 EdgeOne 独立托管（见第五节）。
- 仓库根目录有 `package-lock.json`，CI 使用 `npm ci` 安装锁定版本依赖。

## 三、本地提交并触发部署

在 `Fblog/` 根目录提交并推送即可，无需手动执行部署命令：

```bash
git add -A
git commit -m "更新内容或配置"
git push origin main
```

推送到 `main` 会触发 GitHub Actions 自动构建并部署 GitHub Pages；也可以用 `workflow_dispatch` 在 Actions 页面手动触发。对 `pull_request` 同样会触发工作流，但 PR **只跑构建校验**，不上传产物也不部署，合并进 `main` 后才会发布。

## 四、GitHub 仓库设置

1. 打开仓库 **Settings → Pages**。
2. **Source（构建与部署来源）** 选择 **GitHub Actions**（不要选 “Deploy from a branch”）。
3. **Custom domain 保持为空**：
   - GitHub Pages 站点固定走默认子路径 `https://<用户名>.github.io/Fblog/`，不使用自定义域名，也不需要 `static/CNAME` 文件（已从仓库删除）。
   - GitHub Actions 发布方式下，Pages 的域名以 Settings → Pages 中的 **Custom domain** 设置为准，而不是仓库里的文件；如果之前填写过域名，请清空并点击 **Save**，否则 Pages 会按自定义域名根路径提供子路径构建产物，导致资源 404。

## 五、域名 DNS 配置

GitHub Pages 子路径站点使用 GitHub 默认域名，**无需添加任何 DNS 记录**。

主站 `blog.guyzeus.top` 由 EdgeOne 托管，其域名解析在 EdgeOne 控制台按接入指引配置（通常是 CNAME 指向 EdgeOne 提供的目标地址，HTTPS 证书也在 EdgeOne 侧管理），与 GitHub Pages 无关；不需要为 GitHub Pages 配置 `185.199.108.153` 等 A 记录或指向 `<用户名>.github.io` 的 CNAME 记录。

> 两个站点共用同一套源码与同一个仓库：GitHub Pages 站点由 GitHub Actions 使用 `/Fblog/` 子路径配置构建发布；EdgeOne 主站不设置环境变量，按默认根路径配置构建即可。

## 六、CI 质量门禁与部署流程

工作流文件：`.github/workflows/deploy.yml`，名称 `Deploy to GitHub Pages`。

### 触发与并发

- `push` 到 `main`：完整构建 + 部署；
- `pull_request`：只运行构建校验（上传制品与部署步骤会跳过）；
- `workflow_dispatch`：在 Actions 标签页手动触发；
- 同一时间只允许一个 Pages 部署（`concurrency` 组为 `pages`），PR 使用独立并发组，互不影响。

### Build Website 作业（Node 22）

| 步骤 | 说明 |
| --- | --- |
| Checkout / Setup Node | `actions/checkout@v7`、`actions/setup-node@v7`（Node `22.x`，启用 npm 缓存） |
| Install dependencies | `npm ci` 按 lockfile 安装 |
| Audit production dependencies | `npm audit --omit=dev` 发现漏洞或接口不可用时仅输出 warning，不阻断构建 |
| Cache Docusaurus persistent cache | `actions/cache@v6` 缓存 `node_modules/.cache`，key 纳入 `package.json` 与 `package-lock.json`（含 browserslist） |
| Lint / Type check | `npm run lint`（ESLint 10）、`npm run typecheck`（`tsc --noEmit`） |
| Build website | 注入 `/Fblog/` 环境变量执行 `npm run build`，自动触发 `postbuild` 产物体积预算检查 |
| Verify GitHub Pages base path | 校验 `build/index.html` 不再包含根路径 `/assets/`，且确实包含 `/Fblog/assets/`，防呆失败即中止发布 |
| Upload Build Artifact | `actions/upload-pages-artifact@v5` 上传 `build/`（仅非 PR 执行） |

### Deploy to GitHub Pages 作业

依赖 `build` 作业，仅在非 PR 时执行，使用 `actions/deploy-pages@v5` 发布到 `github-pages` 环境。

推送后在仓库 **Actions** 标签页查看 `Deploy to GitHub Pages`：`push main` 时 `Build Website` 与 `Deploy to GitHub Pages` 均变绿即发布成功；PR 时只有 `Build Website` 运行。

### 构建期门禁与体积预算

- `npm run build` 完成后自动执行 `postbuild`（`scripts/check-build-budget.js`），统计 `build/` 的总产物体积、JS/CSS 总体积与最大 JS chunk：
  - 总产物 ≤ **2.5 MiB**
  - JS 总体积 ≤ **1.2 MiB**
  - CSS 总体积 ≤ **200 KiB**
  - 单个 JS chunk ≤ **700 KiB**
- 超出预算只在终端与 GitHub Actions 输出 warning 注解（`::warning`），**不阻断构建**；但建议关注趋势。
- `docusaurus.config.js` 开启了断链门禁：`onBrokenLinks: 'throw'`、`onBrokenAnchors: 'throw'`、失效的 Markdown 链接会令构建失败；文章 `image` 字段指定的本地分享图不存在也会由 `src/plugins/validateOgImages.js` 直接拦截。

## 七、环境变量与双站配置

`docusaurus.config.js` 不再写死域名与路径，而是由环境变量驱动；不设置变量时默认即 EdgeOne 主站（根路径）：

```js
// 默认值（不设置环境变量时）
url: 'https://blog.guyzeus.top',
baseUrl: '/',
```

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `FBLOG_SITE_URL` | `https://blog.guyzeus.top` | 站点源地址，自动 trim 并去掉末尾多余 `/` |
| `FBLOG_SITE_BASE_URL` | `/` | 访问路径前缀，自动归一化为以 `/` 开头、以 `/` 结尾并折叠连续 `/`（`/Fblog`、`Fblog/`、`/Fblog/` 均归一为 `/Fblog/`） |
| `FBLOG_GOATCOUNTER_SRC` | 空（关闭） | 可选的 GoatCounter 访问统计脚本地址；留空不注入任何脚本，站点零外部请求 |

GitHub Actions 在 **Build website** 步骤注入 GitHub Pages 站点所需变量（`FBLOG_GOATCOUNTER_SRC` 来自仓库 Variable，未设置则为空即关闭统计）：

```yaml
env:
  FBLOG_SITE_URL: https://guyzeus.github.io
  FBLOG_SITE_BASE_URL: /Fblog/
  FBLOG_GOATCOUNTER_SRC: ${{ vars.FBLOG_GOATCOUNTER_SRC }}
```

| 站点 | FBLOG_SITE_URL | FBLOG_SITE_BASE_URL | 附加操作 |
| --- | --- | --- | --- |
| EdgeOne 主站（默认） | 不设置（默认 `https://blog.guyzeus.top`） | 不设置（默认 `/`） | EdgeOne 侧无需配置；如需统计在 EdgeOne 环境变量中配置 `FBLOG_GOATCOUNTER_SRC` |
| GitHub Pages 子路径站点 | `https://guyzeus.github.io` | `/Fblog/` | workflow 已注入；不需要 CNAME，Settings → Pages 的 Custom domain 保持为空；统计变量在仓库 Actions Variables 中配置 |

`url` / `baseUrl` 变化后，站点资源、站内链接（含自定义 Footer 的首页与 RSS 链接）、canonical / `og:url`、首页 JSON-LD、文章面包屑、站点地图（`sitemap.xml`）、`robots.txt`（由 `src/plugins/robots.js` 构建期生成）、Web App 清单与本地搜索索引都会自动适配子路径。

> 注意：`baseUrl` 必须与访问路径一致。用项目仓库路径时若仍写 `/`，站内资源（CSS/JS/图片）会出现 404；工作流在构建后已内置 `/Fblog/` 前缀校验，校验失败会中止发布。

### 可选：GoatCounter 访问统计

默认关闭，不设置 `FBLOG_GOATCOUNTER_SRC` 就不会有任何统计请求。启用方式：

- **GitHub Pages**：在仓库 **Settings → Secrets and variables → Actions → Variables** 新增 `FBLOG_GOATCOUNTER_SRC`，值为 `https://<code>.goatcounter.com/count`；
- **EdgeOne 主站**：在 EdgeOne 环境变量中配置同名变量。

变量值必须是 `https://` 且路径以 `/count` 结尾，末尾斜杠、query / hash 会自动规范化；无效值只在构建日志打印警告并关闭统计，不会让构建失败。统计只覆盖整页加载（首次落地/刷新），站内 SPA 跳转不重复上报，`localhost` 与私有 IP 会被忽略。

### 本地模拟 GitHub Pages 子路径构建

```bash
# Git Bash（MSYS_NO_PATHCONV=1 防止 /Fblog/ 被路径转换）
MSYS_NO_PATHCONV=1 FBLOG_SITE_URL=https://guyzeus.github.io FBLOG_SITE_BASE_URL=/Fblog/ npm run build
```

```powershell
# PowerShell
$env:FBLOG_SITE_URL='https://guyzeus.github.io'
$env:FBLOG_SITE_BASE_URL='/Fblog/'
npm run build
```

> 当前项目已开启 Docusaurus v4 前置配置（`@docusaurus/faster` 的 Rspack/SWC 构建、CSS `@layer` 级联层、站点存储命名空间等），浏览器目标为现代浏览器基线（Chrome/Edge ≥ 125、Firefox ≥ 127、Safari/iOS ≥ 17.5），与 `light-dark()`、`@layer` 等现代 CSS 能力匹配；若要支持更旧浏览器，需要同步评估样式降级与构建配置。

## 八、本地开发与预览

```bash
npm ci             # 按 lockfile 安装依赖（首次或依赖变更后）
npm start          # 本地开发预览，带热更新，默认 http://localhost:3000
npm run lint       # ESLint 检查
npm run typecheck  # TypeScript 类型检查
npm run build      # 生产构建到 build/（默认 EdgeOne 主站配置），并自动执行体积预算检查
npm run serve      # 预览生产构建
npm run clear      # 清理 Docusaurus 缓存
npm run og         # 重新生成文章分享图（需本机 Python + Pillow，本地脚本不参与 CI）
```

如需在本地预览 GitHub Pages 子路径站点，先按第七节示例设置 `FBLOG_SITE_URL` / `FBLOG_SITE_BASE_URL` 再执行 `npm run build`。

## 九、常见问题

- **`npm ci` 或构建失败：Node 版本不匹配**
  确认本地 Node 为 22（与 `.nvmrc` 一致）或至少满足 `>=20`；CI 固定使用 Node `22.x`。另外 `npm ci` 要求 `package.json` 与 `package-lock.json` 同步，修改依赖后记得提交 lockfile。

- **部署后样式/图片 404**
  通常是 `baseUrl` 与访问路径不匹配。GitHub Pages 子路径站点应确认 workflow 的 Build 步骤注入了 `FBLOG_SITE_BASE_URL=/Fblog/`，且 `build/index.html` 中的资源为 `/Fblog/assets/...`（工作流内置校验）；EdgeOne 主站应确认没有设置这两个环境变量，保持默认 `/` 路径。

- **GitHub Pages 站点访问 404、样式丢失，或提示“不安全”**
  先检查仓库 Settings → Pages 的 **Custom domain** 是否被填写：本项目 GitHub Pages 站点固定走默认子路径，Custom domain 必须留空（仓库不使用 `static/CNAME`）；若误填，清空并保存后重新触发部署。主站 `blog.guyzeus.top` 的 HTTPS 证书与解析由 EdgeOne 控制台管理，若访问异常请检查 EdgeOne 侧接入配置。

- **PR 已经通过但线上没有更新**
  PR 工作流只执行构建校验，不上传制品也不部署；需要合并或推送改动到 `main` 才会触发 `Deploy to GitHub Pages`。

- **构建日志出现体积预算 warning**
  `postbuild` 只告警不阻断，查看终端统计的四项指标（总产物、JS、CSS、最大 JS chunk）是否超过预算；如果是文章图片等正常增长，可评估后调整资源或预算阈值。

- **想彻底不用 GitHub Actions，改用分支部署**
  不推荐。Docusaurus 官方已弃用 `npm run deploy`（基于 `gh-pages` 分支）方式，GitHub Actions 更稳定且无需本地 token。

## 十、常用命令速查

| 命令 | 作用 |
| --- | --- |
| `git push origin main` | 提交并触发 GitHub Pages 构建部署 |
| `npm ci` | 按 lockfile 安装依赖 |
| `npm start` | 本地开发预览 |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run build` | 生产构建（默认 EdgeOne 主站配置，自动做体积预算检查） |
| `MSYS_NO_PATHCONV=1 FBLOG_SITE_URL=https://guyzeus.github.io FBLOG_SITE_BASE_URL=/Fblog/ npm run build` | 本地模拟 GitHub Pages 子路径构建（Git Bash） |
| `npm run serve` | 预览构建产物 |
| `npm run clear` | 清理 Docusaurus 缓存 |
| `npm run og` | 重新生成文章分享图（需 Python + Pillow） |

---

_最后更新：2026-12-28 · 适用于 Docusaurus 3.10.2 + Node 22 + GitHub Actions（checkout@v7 / setup-node@v7 / cache@v6 / upload-pages-artifact@v5 / deploy-pages@v5）_