# Fblog

GuyZeus 的个人博客源码，站点地址 <https://blog.guyzeus.top>，基于 **Docusaurus 3.10.2** 构建，托管在 GitHub Pages。

## 目录结构

```
Fblog/
├── .github/workflows/deploy.yml   # GitHub Actions 自动部署
├── blog/                          # 博客文章（Markdown）
├── docs/                          # 占位目录，仅用于支撑站内搜索
├── scripts/generate-og.py         # 生成文章社交分享图（本地运行，产物提交到 static/img/og/）
├── src/
│   ├── css/custom.css             # 全站样式覆盖
│   ├── pages/index.tsx            # 首页（个人介绍 + 精选文章）
│   ├── plugins/featuredPosts.js   # 首页精选文章数据源
│   ├── plugins/relatedPosts.js    # 文章页「相关文章」数据源（按共享标签计算）
│   ├── components/RelatedPosts/   # 文章页「相关文章」区块组件
│   ├── theme/                     # swizzle 出来的主题组件
├── static/                        # 静态资源（含 CNAME、文章分享图 static/img/og/）
├── docusaurus.config.js           # 站点配置（url / baseUrl / 导航 / 插件）
└── sidebars.js
```

## 本地开发

```bash
npm install        # 安装依赖（首次或依赖变更后）
npm start          # 开发预览，热更新，默认 http://localhost:3000
npm run build      # 生产构建，产物在 build/
npm run serve      # 预览构建产物
npm run lint       # ESLint 检查
npm run typecheck  # TypeScript 类型检查
npm run og         # 重新生成全部文章分享图（需本机 Python + Pillow，本地脚本不参与 CI 构建）
```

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

**相关文章**：文章页底部的「相关文章」由 `src/plugins/relatedPosts.js` 在构建期按共享标签数自动计算
（共享标签多的优先，同分取日期更新者，最多展示 2 篇），无需手工维护。

## 部署

推送到 `main` 即由 `.github/workflows/deploy.yml` 自动构建并发布，无需本地执行部署命令。
完整流程（仓库设置、自定义域名 DNS、常见问题）见博客文章：
[Fblog 部署指南（GitHub Pages + Docusaurus）](https://blog.guyzeus.top/blog/Github-doc)

---

_最后更新：2026-12-18_
