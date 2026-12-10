# Fblog

GuyZeus 的个人博客源码，站点地址 <https://blog.guyzeus.top>，基于 **Docusaurus 3.10.2** 构建，托管在 GitHub Pages。

## 目录结构

```
Fblog/
├── .github/workflows/deploy.yml   # GitHub Actions 自动部署
├── blog/                          # 博客文章（Markdown）
├── docs/                          # 占位目录，仅用于支撑站内搜索
├── src/
│   ├── css/custom.css             # 全站样式覆盖
│   ├── pages/index.tsx            # 首页（个人介绍 + 精选文章）
│   ├── plugins/featuredPosts.js   # 首页精选文章数据源
│   ├── theme/                     # swizzle 出来的主题组件
├── static/                        # 静态资源（含 CNAME）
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
featured: true    # 可选，勾选后进入首页精选区；全部未勾选时精选区退回显示最新 3 篇
priority: 1       # 可选，仅决定首页精选区的卡片先后，数字小者在前
---
```

`priority` 只作用于首页精选区，博客列表页仍按 `date` 倒序。日期相同的文章在列表里的相对顺序
取决于构建机的文件读取顺序，要让精选区稳定就必须写 `priority`。

正文里需要截断的地方放 `{/* truncate */}`，否则构建会提示文章未截断。

## 部署

推送到 `main` 即由 `.github/workflows/deploy.yml` 自动构建并发布，无需本地执行部署命令。
完整流程（仓库设置、自定义域名 DNS、常见问题）见博客文章：
[Fblog 部署指南（GitHub Pages + Docusaurus）](https://blog.guyzeus.top/blog/Github-doc)

---

_最后更新：2026-12-10_
