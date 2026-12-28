# Fblog

GuyZeus 的个人博客源码，基于 **Docusaurus 3.10.2**（React 19.3.1）构建，同一套源码同时发布两个站点：

- **主站（EdgeOne）**：<https://blog.guyzeus.top>，根路径部署，默认配置即可，不需要任何额外设置；
- **GitHub Pages 子路径站点**：<https://guyzeus.github.io/Fblog/>，由 GitHub Actions 在构建时注入
  `FBLOG_SITE_URL` / `FBLOG_SITE_BASE_URL` 生成，完全独立可用（资源、链接、站点地图、robots.txt、搜索索引均带 `/Fblog/` 前缀）。

## 技术栈与版本

当前锁定安装版本（`npm ls --depth=0`）：

| 依赖 | 版本 | 说明 |
| --- | --- | --- |
| Node.js | `>= 20`（`.nvmrc` 为 `22`，CI 使用 `22.x`） | `package.json` 的 `engines.node` 为 `>=20.0`；本地建议用 `.nvmrc` 指定的 Node 22 |
| Docusaurus | 3.10.2 | `@docusaurus/core` / `preset-classic` / `faster` / 类型包统一锁定同版本 |
| React / React DOM | 19.3.1 | 已从 React 18 升级；`package.json` 声明 `^19.3.1` |
| TypeScript | 5.6.3 | `npm run typecheck` |
| ESLint / typescript-eslint | 10.17.0 / 8.77.0 | `npm run lint` |
| `@easyops-cn/docusaurus-search-local` | 0.55.3 | 本地静态全文搜索 |
| `@giscus/react` / `@mdx-js/react` / `prism-react-renderer` | 3.1.0 / 3.1.1 / 2.4.1 | 评论 / MDX / 代码高亮 |
| 浏览器目标 | Chrome / Edge ≥ 125、Firefox ≥ 127、Safari / iOS ≥ 17.5 | `package.json` 的 `browserslist`；对齐 2026-12 的 Baseline Widely available，与站点使用的 `light-dark()`、`@layer` 支持范围一致 |

构建已启用 Docusaurus v4 前置配置：`future.v4` 已开启全部 5 个 flag：`removeLegacyPostBuildHeadAttribute`、`mdx1CompatDisabledByDefault`、`siteStorageNamespacing`、`fasterByDefault`、`useCssCascadeLayers`。其中 `useCssCascadeLayers` 依赖 `package.json` 的现代 `browserslist` 目标（否则 `postcss-preset-env` 会把 `@layer` 降级为 `:not(#\#)` 特异性补丁，导致 `custom.css` 覆盖失效）；若未来需要支持更旧浏览器，需同步评估自定义样式覆盖方式。

## 目录结构

```
Fblog/
├── .github/workflows/deploy.yml   # GitHub Actions 自动部署
├── blog/                          # 博客文章（Markdown）
├── docs/                          # 占位目录，仅用于支撑站内搜索
├── scripts/check-build-budget.js  # 构建产物体积预算检查（npm run build 后由 postbuild 自动执行，超阈值告警）
├── scripts/generate-og.py         # 生成文章社交分享图（本地运行，产物提交到 static/img/og/）
├── src/
│   ├── css/custom.css             # 全站样式覆盖
│   ├── pages/index.tsx            # 首页（个人介绍 + 精选文章）
│   ├── plugins/featuredPosts.js   # 首页精选文章数据源
│   ├── plugins/relatedPosts.js    # 文章页「相关文章」数据源（按共享标签计算）
│   ├── plugins/robots.js          # 构建期生成 robots.txt（Sitemap 地址随站点 url / baseUrl 变化）
│   ├── plugins/validateOgImages.js # 构建期校验 front matter 的 image 是否存在于 static/，缺失即构建失败
│   ├── components/RelatedPosts/   # 文章页「相关文章」区块组件
│   ├── theme/                     # swizzle 出来的主题组件
├── static/                        # 静态资源（文章分享图 static/img/og/、图标、site.webmanifest 等；无 CNAME、无 robots.txt）
├── docusaurus.config.js           # 站点配置（url / baseUrl 由环境变量驱动，导航 / 插件）
└── sidebars.js
```

## 本地开发

> 环境要求：Node.js >= 20（`package.json` 的 `engines.node` 为 `>=20.0`，`@docusaurus/core` 3.10 的最低要求）。推荐使用仓库根目录 `.nvmrc` 指定的版本（22），CI 使用 `22.x` 与之一致。

```bash
npm install        # 安装依赖（首次或依赖变更后）
npm start          # 开发预览，热更新，默认 http://localhost:3000
npm run build      # 生产构建，产物在 build/；完成后自动执行 postbuild 体积预算检查
npm run serve      # 预览构建产物
npm run lint       # ESLint 检查
npm run typecheck  # TypeScript 类型检查
npm run og         # 重新生成全部文章分享图（需本机 Python + Pillow，本地脚本不参与 CI 构建）
```

`npm run build` 完成后会自动执行 `postbuild`（`scripts/check-build-budget.js`），统计 `build/` 下的总产物体积、JS/CSS 总体积与最大单个 JS chunk，对比预算（总产物 ≤ 2.5 MiB、JS ≤ 1.2 MiB、CSS ≤ 200 KiB、单个 JS chunk ≤ 700 KiB）。超出阈值只在终端与 GitHub Actions 输出告警（`::warning` 注解），不阻断构建。

## 写文章

在 `blog/` 下新建 `YYYY-MM-DD-<slug>.md`，front matter 形如：

```yaml
---
title: 文章标题
date: 2026-07-31
slug: url-slug
tags: [标签]
authors: [guyzeus]
description: 一句话摘要，会同时用于首页卡片、SEO 描述和 RSS。
image: /img/og/url-slug.jpg  # 可选，文章专属分享图（1200×630）；不写则回退站点默认图 /img/og-image.jpg
featured: true    # 可选，勾选后进入首页精选区；全部未勾选时精选区退回显示最新 3 篇
priority: 1       # 可选，仅决定首页精选区的卡片先后，数字小者在前
---
```

`priority` 只作用于首页精选区，博客列表页仍按 `date` 倒序。日期相同的文章在列表里的相对顺序
取决于构建机的文件读取顺序，要让精选区稳定就必须写 `priority`。

正文里需要截断的地方放 `{/* truncate */}`，否则构建会提示文章未截断。

**分享图（og:image）**：每篇文章可单独配置 1200×630 的社交分享图。写完 front matter 后在本地执行
`npm run og`（等价于 `python scripts/generate-og.py`，需 Python + Pillow，脚本读取各篇文章的
title / slug / date / tags 生成到 `static/img/og/<slug>.jpg`，只重做某一篇可加 `--only <slug>`），
再把生成的图片与 `image: /img/og/<slug>.jpg` 一起提交。图片是构建期静态资源，CI 无需 Python。
未配置 `image` 的文章自动沿用 `docusaurus.config.js` 的默认分享图 `static/img/og-image.jpg`。
构建期由 `src/plugins/validateOgImages.js` 校验该字段：本地路径（如 `/img/og/<slug>.jpg`）必须对应 `static/` 下真实存在的文件，缺失会直接令构建失败（CI 同样拦截）；`http(s)://` 等外链跳过校验。

**相关文章**：文章页底部的「相关文章」由 `src/plugins/relatedPosts.js` 在构建期按共享标签数自动计算
（共享标签多的优先，同分取日期更新者，最多展示 2 篇），无需手工维护。

**正文图片**：文章插图统一放在 `static/img/posts/<slug>/`，与分享图目录 `static/img/og/` 分开，互不混用。
正文里用 Markdown 图片语法 + 根路径引用，例如：

```markdown
![A-Nav 首页截图](/img/posts/a-nav/home.png)
```

构建时 Docusaurus 会自动为这类站内图片加上 baseUrl 前缀与内容哈希，并注入 `width` / `height`
以及 `loading="lazy" decoding="async"`，在根路径主站与 `/Fblog/` 子路径站点上都能正常显示。

- **禁止写原生 `<img src="/img/...">`**：原生标签不会自动加 baseUrl，GitHub Pages 子路径站点会 404；图片也不要使用 `pathname://`。
- 引用的文件必须真实存在，否则断图门禁（Docusaurus 默认 `onBrokenMarkdownImages: 'throw'`）会直接令构建失败。
- 文件名区分大小写，必须与磁盘上的文件名完全一致（Linux CI 文件系统大小写敏感）。
- 优先使用 WebP（PNG / JPEG 也可）；不要与 1200×630 的分享图混用。
- `alt` 写描述性中文，说明图片内容。
- 想缩小展示尺寸请先缩放 / 裁剪源图，不要手写 `width` / `height`。
- 外部 https 图片不经过校验，也不受站点托管，不推荐使用。

## 部署

同一套源码有两个部署目标，`docusaurus.config.js` 的 `url` / `baseUrl` 由环境变量驱动：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `FBLOG_SITE_URL` | `https://blog.guyzeus.top` | 站点源地址，自动 trim 并去掉末尾多余 `/` |
| `FBLOG_SITE_BASE_URL` | `/` | 访问路径前缀，归一化为以 `/` 开头、以 `/` 结尾并折叠连续 `/`（`/Fblog`、`Fblog/`、`/Fblog/` → `/Fblog/`） |
| `FBLOG_GOATCOUNTER_SRC` | 空（关闭） | 可选，GoatCounter 访问统计脚本地址（`https://<code>.goatcounter.com/count`）；留空则不注入任何脚本、零外部请求 |

- **EdgeOne 主站**：不设置上述变量直接构建，默认即为主站根路径行为（`https://blog.guyzeus.top/`），EdgeOne 侧无需任何配置。
- **GitHub Pages 子路径站点**：`.github/workflows/deploy.yml` 只在 Build 步骤注入
  `FBLOG_SITE_URL=https://guyzeus.github.io` 与 `FBLOG_SITE_BASE_URL=/Fblog/`，推送到 `main` 即自动构建并发布，
  无需本地执行部署命令。工作流在构建后还会校验 `build/index.html` 的资源确实带 `/Fblog/` 前缀，防止变量未生效时发布坏站点。
- **CNAME 不再使用**：仓库中原有的 `static/CNAME` 已删除（两个站点的域名不再依赖 GitHub Pages 自定义域名）。
  仓库 **Settings → Pages → Custom domain 应保持为空**，否则 GitHub Pages 会按自定义域名根路径提供子路径构建产物，导致资源 404。
- `robots.txt` 不再静态托管，由 `src/plugins/robots.js` 在构建期按最终站点配置生成到构建产物根目录
  （默认：`Sitemap: https://blog.guyzeus.top/sitemap.xml`；GitHub Pages：`Sitemap: https://guyzeus.github.io/Fblog/sitemap.xml`）。

本地模拟 GitHub Pages 子路径构建（Git Bash 需加 `MSYS_NO_PATHCONV=1`，否则 `/Fblog/` 可能被路径转换）：

```bash
# Git Bash
MSYS_NO_PATHCONV=1 FBLOG_SITE_URL=https://guyzeus.github.io FBLOG_SITE_BASE_URL=/Fblog/ npm run build
```

```powershell
# PowerShell
$env:FBLOG_SITE_URL='https://guyzeus.github.io'; $env:FBLOG_SITE_BASE_URL='/Fblog/'; npm run build
```

完整流程（仓库设置、域名解析、常见问题）见博客文章：
[Fblog 部署指南（GitHub Pages + Docusaurus）](https://blog.guyzeus.top/blog/Github-doc)

### 访问统计（GoatCounter，可选，默认关闭）

- **默认关闭**：不设置 `FBLOG_GOATCOUNTER_SRC` 时不注入任何统计脚本，站点零外部请求。
- **启用方式**：在 [GoatCounter](https://www.goatcounter.com/) 注册站点获得 code 后：
  - **GitHub Pages 子路径站点**：在仓库 **Settings → Secrets and variables → Actions → Variables** 新增
    `FBLOG_GOATCOUNTER_SRC`，值为 `https://<code>.goatcounter.com/count`（`.github/workflows/deploy.yml` 在 Build 步骤注入，
    仓库 Variable 未设置时为空，即关闭统计）；
  - **EdgeOne 主站**：在 EdgeOne 的环境变量中配置同名变量 `FBLOG_GOATCOUNTER_SRC`。
- **校验规则**：变量值必须为 `https://` 且路径以 `/count` 结尾；末尾斜杠、query / hash 会被自动规范化
  （如 `https://<code>.goatcounter.com/count/`、`https://<code>.goatcounter.com/count?x=1` 均归一为
  `https://<code>.goatcounter.com/count`）。无效值（如 `http://`、路径不以 `/count` 结尾）只会在构建日志打印警告
  并关闭统计，不会让构建失败。
- **两站共用一个 code**：GitHub Pages 站的页面路径带 `/Fblog/` 前缀（如 `/Fblog/blog/<slug>`），与主站的
  `/blog/<slug>` 在 GoatCounter 报表中可区分；也可以两个平台各填不同的 code，无需改代码。
- **已知限制**：
  - 只统计整页加载（首次落地 / 刷新），站内 SPA 跳转不重复上报；
  - `localhost` 与私有 IP 会被 count.js 忽略；
  - 访客可访问 `#toggle-goatcounter` 自行退出统计；
  - 部分广告拦截器会拦截统计脚本。

---

_最后更新：2026-12-28_
