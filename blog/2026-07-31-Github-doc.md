---
title: Fblog 部署指南（GitHub Pages + Docusaurus）
date: 2026-07-31
slug: Github-doc
tags: [GitHub Pages, Docusaurus]
authors: [guyzeus]
description: 本文档说明如何用同一套 Docusaurus 3.10.2 源码，将 Fblog 同时部署为 EdgeOne 主站（https://blog.guyzeus.top）与 GitHub Pages 子路径站点（https://guyzeus.github.io/Fblog/），并介绍环境变量、GitHub Actions 与本地模拟构建。
image: /img/og/Github-doc.jpg
featured: true
priority: 3
---

# Fblog 部署指南（GitHub Pages + Docusaurus）
{/* truncate */}

本文档说明如何把基于 **Docusaurus 3.10.2** 重构后的 `Fblog` 个人博客部署为两个并存的站点：主站 `https://blog.guyzeus.top` 由 EdgeOne 托管（根路径，默认配置），GitHub Pages 子路径站点 `https://名称.github.io/Fblog/` 由 GitHub Actions 自动构建发布（构建时注入 `FBLOG_SITE_URL` / `FBLOG_SITE_BASE_URL`，完全独立可用）。

---

## 一、项目结构概览

```
Fblog/
├── .github/workflows/deploy.yml   # GitHub Pages 自动部署工作流（Build 步骤注入子路径环境变量）
├── blog/                          # 博客文章（Markdown）
├── scripts/                       # 本地辅助脚本（如生成文章分享图）
├── src/                           # 首页、自定义组件、主题覆盖、构建期插件
├── static/                        # 静态资源（图标、文章分享图等；无 CNAME、无 robots.txt）
├── docusaurus.config.js           # 站点配置（url / baseUrl 由环境变量驱动）
├── sidebars.js
├── package.json
├── .gitignore
└── README.md                      # 仓库说明（部署细节见本文）
```


---

## 二、部署前置条件

- 已安装 Node.js 20+（工作流使用 Node 20）。
- 已拥有 GitHub 仓库 `https://github.com/名称/Fblog.git`（分支 `main`）。
- GitHub Pages 站点使用 GitHub 默认域名 `https://名称.github.io/Fblog/`（项目仓库子路径），**不需要**在 GitHub Pages 中配置自定义域名；主站 `blog.guyzeus.top` 由 EdgeOne 独立托管（见第五节）。

---

## 三、本地提交（最关键的一步）


> 而 Docusaurus 源码（`blog/`、`src/`、`docusaurus.config.js` 等）和部署工作流是**未跟踪**状态。
> 必须先提交，否则 GitHub 上干净的 checkout 缺少 `package.json` / `docusaurus.config.js`，
> 工作流里的 `npm ci` / `npm run build` 会直接失败。

在 `Fblog/` 根目录执行：

```bash
# 暂存：旧文件删除 + 新 Docusaurus 源码 / 配置
# （.gitignore 已自动排除 node_modules、build、.docusaurus、.workbuddy）
git add -A

# 提交
git commit -m "重构为 Docusaurus 并接入 GitHub Pages 自动部署"

# 推送到 main，触发自动部署
git push origin main
```

---

## 四、GitHub 仓库设置

1. 打开仓库 **Settings → Pages**。
2. **Source（构建与部署来源）** 选择 **GitHub Actions**（不要选 “Deploy from a branch”）。
3. **Custom domain 保持为空**：
   - 本项目的 GitHub Pages 站点固定走默认子路径 `https://名称.github.io/Fblog/`，不再使用自定义域名，也不需要 `static/CNAME` 文件（已从仓库删除）。
   - GitHub Actions 发布方式下，Pages 的域名以 Settings → Pages 中的 **Custom domain** 设置为准，而不是仓库里的文件；如果之前填写过域名，请清空并点击 **Save**，否则 Pages 会按自定义域名根路径提供子路径构建产物，导致资源 404。

---

## 五、域名 DNS 配置

GitHub Pages 子路径站点使用 GitHub 默认域名 `https://名称.github.io/Fblog/`，**无需添加任何 DNS 记录**。

主站 `blog.guyzeus.top` 由 EdgeOne 托管，其域名解析在 EdgeOne 控制台按接入指引配置（通常是 CNAME 指向 EdgeOne 提供的目标地址，HTTPS 证书也在 EdgeOne 侧管理），与 GitHub Pages 无关；不再需要为 GitHub Pages 配置 185.199.108.153 等 A 记录或指向 `名称.github.io` 的 CNAME 记录。

> 两个站点共用同一套源码与同一个仓库：GitHub Pages 站点由 GitHub Actions 构建发布；EdgeOne 主站使用默认配置（不设置环境变量）构建即可，见第七节。

---

## 六、等待部署完成

1. 推送后进入仓库 **Actions** 标签页，查看 `Deploy to GitHub Pages` 工作流。
2. 包含两个 Job：`build`（Lint、类型检查、按 `/Fblog/` 子路径构建 Docusaurus 并校验产物前缀）→ `deploy`（发布到 Pages），均变绿即通过。
3. 浏览器访问 `https://名称.github.io/Fblog/` 查看 GitHub Pages 站点；主站 `https://blog.guyzeus.top` 由 EdgeOne 侧使用同一份源码（默认配置）构建发布。

以后只要向 `main` 分支推送改动（新文章、配置调整等），就会**自动重新构建并部署**，无需手动操作。

---

## 七、自定义域名 vs GitHub 默认域名

当前 `docusaurus.config.js` 不再写死域名与路径，而是由环境变量驱动；不设置变量时默认即 EdgeOne 主站（根路径）：

```js
// 默认值（不设置环境变量时）
url: 'https://blog.guyzeus.top',
baseUrl: '/',
```

GitHub Actions 只在 **Build website** 步骤注入 GitHub Pages 子路径站点所需的两个变量：

```yaml
env:
  FBLOG_SITE_URL: https://guyzeus.github.io
  FBLOG_SITE_BASE_URL: /Fblog/
```

| 站点 | FBLOG_SITE_URL | FBLOG_SITE_BASE_URL | 附加操作 |
| --- | --- | --- | --- |
| EdgeOne 主站（默认） | 不设置（默认 `https://blog.guyzeus.top`） | 不设置（默认 `/`） | EdgeOne 侧无需任何配置 |
| GitHub Pages 子路径站点 | `https://guyzeus.github.io` | `/Fblog/` | workflow 已注入；不需要 CNAME，Settings → Pages 的 Custom domain 保持为空 |

变量归一化规则：`FBLOG_SITE_URL` 自动 trim 并去掉末尾多余的 `/`；`FBLOG_SITE_BASE_URL` 自动 trim，空值退回 `/`，并保证以 `/` 开头、以 `/` 结尾且折叠连续斜杠（`/Fblog`、`Fblog/`、`/Fblog/` 均归一为 `/Fblog/`）。

`url` / `baseUrl` 变化后，站点资源、站内链接、canonical / og:url、首页 JSON-LD、文章面包屑、站点地图（sitemap.xml）、`robots.txt`（由 `src/plugins/robots.js` 构建期生成）、Web App 清单与本地搜索索引都会自动适配子路径。

> 注意：`baseUrl` 必须与访问路径一致。用项目仓库路径时若仍写 `/`，站内资源（CSS/JS/图片）会出现 404；工作流在构建后会校验 `build/index.html` 的资源带 `/Fblog/` 前缀，校验失败即中止发布。

本地模拟 GitHub Pages 子路径构建：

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

---

## 八、本地开发与预览

```bash
npm install        # 安装依赖（首次或依赖变更后）
npm start          # 本地开发预览，带热更新，默认 http://localhost:3000
npm run build      # 生成静态文件到 build/（默认即 EdgeOne 主站配置）
npm run serve      # 预览生产构建（build/）
```

如需在本地预览 GitHub Pages 子路径站点，先按第七节示例设置 `FBLOG_SITE_URL` / `FBLOG_SITE_BASE_URL` 再执行 `npm run build`。

---

## 九、常见问题

- **工作流失败：`npm ci` 报错 / 找不到 package.json**
  说明仓库没有提交 Docusaurus 源码（仍在跟踪旧静态站）。回到第三节重新 `git add -A` + commit + push。

- **部署后样式/图片 404**
  通常是 `baseUrl` 与访问路径不匹配。GitHub Pages 子路径站点应确认 workflow 的 Build 步骤注入了 `FBLOG_SITE_BASE_URL=/Fblog/`，且 `build/index.html` 中的资源为 `/Fblog/assets/...`（工作流内置防呆校验）；EdgeOne 主站应确认没有设置这两个环境变量，保持默认 `/` 路径。

- **GitHub Pages 站点访问 404、样式丢失，或提示“不安全”**
  先检查仓库 Settings → Pages 的 **Custom domain** 是否被填写：本项目 GitHub Pages 站点固定走默认子路径 `https://名称.github.io/Fblog/`，Custom domain 必须留空（仓库已不再使用 `static/CNAME`）；若误填，清空并保存后重新触发部署。主站 `blog.guyzeus.top` 的 HTTPS 证书与解析由 EdgeOne 控制台管理，若访问异常请检查 EdgeOne 侧接入配置。

- **想彻底不用 GitHub Actions，改用分支部署**
  不推荐。Docusaurus 官方已弃用 `npm run deploy`（基于 `gh-pages` 分支）方式，GitHub Actions 更稳定且无需本地 token。

---

## 十、常用命令速查

| 命令 | 作用 |
| --- | --- |
| `git add -A && git commit -m "..." && git push origin main` | 提交并触发部署 |
| `npm start` | 本地开发预览 |
| `npm run build` | 生产构建（默认 EdgeOne 主站配置） |
| `MSYS_NO_PATHCONV=1 FBLOG_SITE_URL=https://guyzeus.github.io FBLOG_SITE_BASE_URL=/Fblog/ npm run build` | 本地模拟 GitHub Pages 子路径构建（Git Bash） |
| `npm run serve` | 预览构建产物 |

---

_最后更新：2026-12-18 · 适用于 Docusaurus 3.10.2 + GitHub Pages（GitHub Actions 部署）_
