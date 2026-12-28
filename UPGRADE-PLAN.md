# Fblog 升级计划（可执行清单）

> 制定日期：2026-12-27
> 范围：`D:\practice\web\Fblog\Fblog`（Docusaurus 3.10.2 + React 18.3.1）
> 原则：每个阶段独立分支、每个 flag / 依赖单独提交，任何一步都能 `git revert` 回滚。

## 现状基线（已核实）

- Docusaurus **3.10.2**（v3.x 最后一个版本，v4 尚未发布）；React / React DOM 18.3.1。
- `npm run lint`、`npm run typecheck` 均通过；未启用任何 `future.v4` flag；未安装 `@docusaurus/faster`。
- `package.json` 的 `engines.node` 为 `>=18.0`，但已安装的 `@docusaurus/core` 实际要求 `>=20.0`；CI 使用 Node 20.x，本机 22.23.2。
- 过期依赖：`eslint` 10.16.0 → 10.17.0、`typescript-eslint` 8.75.0 → 8.77.0（小版本）；React 19.3.1、TypeScript 7.1.2 为大版本，暂不动。
- 耦合面：10 个 swizzle 主题组件（含 3 个完全替换的列表 / 归档 / 标签页）、`react-router-dom@5.3.4` 的 `Redirect`、26 KB 全局 CSS 依赖 Infima 类名与 `.theme-layout-navbar-left` 等内部结构。

## 阶段 0 · 执行前准备（一次性）

1. 建分支：`chore/upgrade-p0`、`chore/upgrade-p1`……每阶段一个 PR。
2. 记录基线：`npm run build` 耗时与 `build/` 体积。
3. 截基线图：首页、博客列表、文章页、归档页、标签文章页、404、搜索页；明 / 暗各一套；根路径与 `/Fblog/` 子路径各构建一次。
4. 确认回滚方式：flag 与依赖不要混在同一个提交里。

## 阶段 P0 · 一致性与低风险修补

| # | 任务 | 涉及文件 | 操作 | 验收 |
|---|---|---|---|---|
| 0.1 | 修正 Node 引擎声明 | `package.json` | `engines.node` 由 `>=18.0` 改为 `>=20.0` | `npm ls` 无 engines 警告 |
| 0.2 | 锁定 Node 版本 | 新增 `.nvmrc`；`.github/workflows/deploy.yml` | 写 `22`（或保持 `20`），CI 的 `node-version` 与之对齐 | CI 构建通过 |
| 0.3 | 升级小版本依赖 | `package.json`、`package-lock.json` | `npm update eslint typescript-eslint`（eslint 10.17.0、typescript-eslint 8.77.0） | `npm run lint` 仍 0 错误 |
| 0.4 | 清理失真文档 | `src/css/custom.css`（约 312–318 行注释）、`.workbuddy/memory/2026-08-27.md`、`README.md` | 核对注释里的导航栏类名；README「最后更新」改为实际修改日 | 人工通读 |
| 0.5 | 可选：依赖体检 | `.github/workflows/deploy.yml` | 增加 `npm audit --omit=dev`（仅告警，不阻断） | CI 绿 |

**出口标准**：lint + typecheck + 两种 baseUrl 构建全绿，截图与基线无差异。

## 阶段 P1 · 面向 Docusaurus v4 的准备

### P1-A 逐个开启 future flag（每个 flag 一个提交）

在 `docusaurus.config.js` 的 `const config = {` 内新增 `future.v4`，按顺序逐条开启：

1. `removeLegacyPostBuildHeadAttribute: true`
   - 验收：构建通过，产物 `<head>` 无异常。
2. `mdx1CompatDisabledByDefault: true`
   - 前置：人工检查 `blog/*.md` 是否使用 MDX1 兼容语法（裸 `{`、未转义 `<`、HTML 注释等）。
   - 验收：现有 3 篇文章渲染一致。
3. `siteStorageNamespacing: true`
   - 决策点：会重置访客的明暗主题存储（读档后回到默认）；确认可接受再开。
   - 验收：切换主题后刷新仍保持。
4. `useCssCascadeLayers: true`（**最需要回归**）
   - 验收：明 / 暗两套截图与基线逐页比对，重点看导航栏、代码块、表格、标签胶囊、页脚。
   - **2026-12-27 实测：开启后 `custom.css` 的主题覆盖全部失效，已回退，暂不开启**（详见执行记录）。
5. `fasterByDefault: true`
   - 前置：`npm i @docusaurus/faster`。
   - 验收：构建耗时与产物体积对比基线；两种 baseUrl 下资源路径均正确。
   - **注意**：启用后 HTML 压缩会去掉属性引号，CI 的 basePath 防呆校验需同步改为不依赖引号（已完成，见执行记录）。

每条之后执行：

```powershell
npm run lint; npm run typecheck; npm run build
$env:FBLOG_SITE_URL='https://guyzeus.github.io'; $env:FBLOG_SITE_BASE_URL='/Fblog/'; npm run build
```

### P1-B React 18 → 19

1. `npm i react@^19 react-dom@^19`（Docusaurus 3.7+ 兼容 19，v4 将移除 18）。
2. 检查 `src/components/Comments/index.tsx`（`@giscus/react` 3.1）的挂载与主题切换。
3. 检查搜索：`@easyops-cn/docusaurus-search-local` 0.55.3 的搜索框、结果页、`/search` 路由。
4. `npm run typecheck`，修 `@types` 相关报错（`@docusaurus/module-type-aliases` 随套件同版本升级）。
5. 验收：dev 控制台无 hydration / key 警告；记录首屏 JS 体积与基线对比。

> **2026-12-27 已完成**：React / React DOM 19.3.1，`81a7c52`；详见执行记录。

### P1-C 降低 swizzle 耦合

1. 抽出共享列表组件：`src/theme/BlogListPage/index.tsx` 与 `src/theme/BlogTagsPostsPage/index.tsx` 中重复的 `<ul>` + `PostCard` 映射逻辑合并（`src/components/PostCard/` 或新建 `PostList`）。
2. 评估 `BlogArchivePage`、`BlogListPage`、`BlogTagsPostsPage` 能否从「完全替换」改为 wrapper（参考 `src/theme/BlogSidebar/index.tsx`），减少对 `@docusaurus/theme-common/internal`（`useDateTimeFormat`、`useBlogTagsPostsPageTitle`）的依赖。
3. `src/theme/BlogTagsListPage/index.tsx`：把 `react-router-dom@5` 的 `Redirect` 换成不依赖 v5 的方案（`@docusaurus/router` 的 `Navigate`，或构建期不生成该路由）；同步确认 sitemap 的 `${baseUrl}blog/tags/**` 排除规则仍成立。
4. `src/theme/BlogPostItem/index.tsx`：确认 `useBlogPost()`、`@theme-original/BlogPostItem` 在 v4 下的替代路径，必要时提前加抽象层。
5. 验收：以上页面截图与基线一致；`onBrokenLinks: 'throw'` 构建仍通过。

> **2026-12-27 已完成**：`fc65f2f`；详见执行记录。

**出口标准**：4 个可开启 flag 全开（`useCssCascadeLayers` 实测回归，挪至 P2 前置）+ React 19 + P1-C 下双站点构建通过、截图无回归、构建耗时 / 体积有记录。

## 阶段 P2 · 现代 Web 能力与体验

1. **暗色模式防白闪**：`docusaurus.config.js` 的 `headTags` 加 `<meta name="color-scheme" content="light dark">`；`src/css/custom.css` 的 `:root` 加 `color-scheme: light dark`。
   - 验收：暗色系统下首屏无白闪。
   - **2026-12-27 已完成**：`72a149e`；详见执行记录。
2. **令牌现代化**：把 `--gz-*` 颜色逐步改为 `light-dark(浅, 深)`，保留现有 `:root[data-theme="dark"]` 覆盖作为降级；一次改一类（品牌色 → 卡片 / 边框 → 胶囊）。
   - 验收：明暗截图一致。
   - **2026-12-27 已完成**：`454206d`（品牌强调色）、`5aa9b29`（卡片/边框/正文/页脚）、`3e5236e`（胶囊/徽标）；详见执行记录。
3. **动效降级重写**：把 `custom.css` 末尾全局 `* { animation-duration: 0.01ms !important }` 改为「默认静态 + `@media (prefers-reduced-motion: no-preference)` 内启用」的按组件写法；涉及 `index.module.css`、`PostCard`、`RelatedPosts`、`BlogArchivePage`、`NotFound`、`BlogListPage` 六个文件的 `prefers-reduced-motion` 块。
   - 验收：开 / 关系统「减少动效」各截图一次。
   - **2026-12-27 已完成**：`a096ec9`；详见执行记录。
4. **容器查询**：`PostCard/styles.module.css`、`RelatedPosts/styles.module.css` 的 576px / 640px 断点改为 `@container`，父级补 `container-type: inline-size`。
   - 验收：卡片放进窄栏 / 宽栏各截图一次。
   - **2026-12-28 已完成**：`f0f5ec5`；详见执行记录。
5. **视图过渡（可选）**：列表卡片 → 文章页共享元素过渡；需包裹 `document.startViewTransition`、处理焦点归位、`prefers-reduced-motion` 降级；不支持时直接更新 DOM。
   - 验收：不支持的浏览器下行为不变。
   - **2026-12-28 已完成**：`ed27fcd`；详见执行记录。
6. **无障碍修正**：
   - `src/theme/BlogArchivePage/index.tsx`：去掉与 `Layout` 重复的 `<main>`；
   - `src/theme/BlogTagsPostsPage/index.tsx`：站内跳转的 `<Link href>` 改为 `to`；
   - 归档年份标题 `id={year}` 加前缀（如 `archive-2026`）；
   - 键盘走查 + axe（首页、列表、文章、归档、搜索）。
   - **2026-12-28 已完成**：`5e63132`（原计划「去掉与 `Layout` 重复的 `<main>`」经核实不成立，保留 `<main>`；详见执行记录）。
7. **性能小项**：首页 LCP 元素加 `fetchpriority="high"`；长列表评估 `content-visibility: auto`；`static/img/og/*.jpg` 与正文图评估转 WebP（保留 JPEG 兜底以兼容 og:image）。
   - **2026-12-28 评估完成（无需代码改动）**：实测首页/全站 LCP 均为文本元素而非图片（全站唯一 `<img>` 是 32×32 导航 logo），`fetchpriority="high"` 不适用；列表最多 10 条，不满足启用 `content-visibility: auto` 的体量，不启用；博客/文档无正文图，4 张 OG 图仅出现在 `og:image` / `twitter:image` 元标签且页面加载零 `.jpg` 请求，保持 JPEG 不转 WebP；详见执行记录。

**出口标准**：明暗 + 减少动效 + 窄屏三套截图无回归；axe 无新增严重项。

> **2026-12-28 P2 阶段完成**：P2-1 ~ P2-7 全部完成，出口标准三套截图（14 + 14 + 16 张）均 0 像素差异，axe 无 serious / critical；详见执行记录。

## 阶段 P3 · 工程化与内容（持续）

1. **OG 图校验入 CI**：front matter 的 `image` 指向的文件必须存在于 `static/`，缺失即构建失败。
   - **2026-12-28 已完成**：`6e51801`；详见执行记录。
2. **内容核对**：首页所在地（保定）、教育经历 `2028 - 至今` 等由作者确认后更新 `src/pages/index.tsx`。
   - **2026-12-28 已完成（教育经历跳过）**：`2676c63` 所在地按作者确认改为「苏州」；教育经历按要求跳过、保持现状；详见执行记录。
3. **标签页策略**：`/blog/tags` 目前是客户端重定向，评估是否改为构建期不生成。
   - **2026-12-28 评估完成，结论：维持现状（保留客户端重定向），不改为构建期不生成**；详见执行记录。
4. **回归门禁（可选）**：Lighthouse CI 或构建产物体积预算，超阈值告警。
   - **2026-12-28 已完成（选定构建产物体积预算，未引入 Lighthouse CI）**：`03b6aa5`；详见执行记录。
5. **文档同步**：每完成一阶段，更新 `README.md` 的依赖版本、Node 要求与「最后更新」日期。
   - **2026-12-28 已完成**：`42931d7`；详见执行记录。

> **2026-12-28 P3 清单 1–5 全部处理完毕**：P3-1 OG 图校验、P3-2 所在地更新（教育经历跳过）、P3-3 标签页评估维持现状、P3-4 构建体积预算门禁、P3-5 README 同步均已完成并记录。

## 暂不建议现在做

- 升级到 Docusaurus v4 正式版（尚未发布）。
- TypeScript 5.6 → 7.x 大版本升级。
- 一次性 `future.v4: true` 全开（应逐条开启、逐条回归）。
- 更换搜索方案（Algolia 等），与本次升级无关。

## 执行记录

### 2026-12-28 · CI 推送与 PR 校验（分支 `chore/upgrade-p2`，`5b86056`，PR #6）

| 项 | 结果 |
|---|---|
| 分支与 PR | 已推送 `chore/upgrade-p2` 并创建 PR [#6](https://github.com/GuyZeus/Fblog/pull/6)（目标 `main`，50 个提交，35 files，+3265 / -1021） |
| 工作流调整 | `.github/workflows/deploy.yml` 增加 `pull_request` 触发（任意目标分支）；PR 仅运行构建校验步骤，`Upload Build Artifact` 与 `deploy` job 以 `if: github.event_name != 'pull_request'` 跳过；并发组 PR 使用 `github.ref`，其余（`push main` / `workflow_dispatch`）保持 `pages` 不变，避免 PR 运行取消或干扰主分支部署 |
| 首次运行（`52271572629`） | [`pull_request` run](https://github.com/GuyZeus/Fblog/actions/runs/52271572629)：`Build Website` success，`Deploy to GitHub Pages` skipped；lint / typecheck 通过；子路径构建成功，postbuild 预算输出 81 文件 / 1.79 MiB（JS 927.47 KiB / CSS 118.89 KiB / 最大 chunk 550.33 KiB） |
| 缓存首次保存 | 缓存步骤输出 `Cache not found for input keys: Linux-docusaurus-cache-94d656d4…, Linux-docusaurus-cache-`；job 结束后的 Post 步骤 `Cache saved with key: Linux-docusaurus-cache-94d656d44b4fc2692d1e9011b9919d16d188e71812063168415262b20b144f7d`（2,644,759 B，`refs/pull/6/merge`） |
| `npm audit` 告警 | 审计步骤输出 46 vulnerabilities（10 moderate / 19 high / 17 critical）并生成 `##[warning] npm audit --omit=dev 返回非零…` 注解，步骤退出码 0，后续步骤继续执行 |
| 第二次运行（`52272884260`） | [`pull_request` run](https://github.com/GuyZeus/Fblog/actions/runs/52272884260)（`f2f6114`）：`Build Website` success（38s），`Deploy to GitHub Pages` skipped；缓存步骤 `Cache restored successfully` / `Cache restored from key: Linux-docusaurus-cache-94d656d44b4fc2692d1e9011b9919d16d188e71812063168415262b20b144f7d`（exact key 命中）；审计步骤再次生成 `##[warning]` 注解且退出 0 |
| 备注 | 运行日志出现 GitHub 官方弃用提示：`actions/checkout@v4`、`actions/setup-node@v4`、`actions/cache@v4` 目标 Node 20 被 runner 强制以 Node 24 运行（仅提示不失败；仓库已有 Dependabot PR #2 升级 github-actions 组） |

### 2026-12-28 · 遗留项清理 5：开启 `useCssCascadeLayers`（分支 `chore/upgrade-p2`，`cf2e570`，未推送）

| 项 | 结果 |
|---|---|
| 根因定位 | P1-A 回退原因是 `postcss-preset-env` 按默认 browserslist `defaults`（含不支持原生 `@layer` / `light-dark()` 的旧目标）启用 `@csstools/postcss-cascade-layers`，把 `@layer` 降级为 `:not(#\#)` 特异性补丁（实测 1002 处），同时 `light-dark()` 被降级为 `--csstools-light-dark-toggle`，令未分层、低特异性的 `custom.css` 覆盖失效 |
| 改动 | `package.json` 新增 `browserslist` 现代目标：Chrome / Edge ≥ 125、Firefox ≥ 127、Safari / iOS ≥ 17.5、and_chr ≥ 125、and_ff ≥ 127（对应 2026-12 的 Baseline Widely available；Rspack 目标解析器不支持 `baseline widely available` 关键字，故展开为显式版本范围；与站点已依赖的 `light-dark()` 支持范围一致）；`docusaurus.config.js` 开启 `future.v4.useCssCascadeLayers: true`，至此 `future.v4` 5 个 flag 全开 |
| 缓存注意 | Rspack 持久缓存不把 `package.json` 的 `browserslist` 纳入版本依赖：修改后直接构建会复用旧 CSS（仍为降级形态），需清 `node_modules/.cache/rspack`；CI 缓存 key 已在 `b57b330` 纳入 `package.json` |
| lint / typecheck | 0 错误 / 通过 |
| CSS 产物 | 81 文件 / 1.79 MiB（改动前 1.82 MiB）；JS 926.49 KiB（+0.73 KiB，含 layers 声明客户端模块）/ CSS 118.89 KiB（-30.18 KiB，约 -20.2%）/ 最大 chunk 549.84 KiB；主 CSS 中 `@layer` 5 处、`:not(#\#)` 0 处、`--csstools-light-dark-toggle` 0 处、原生 `light-dark()` 22 处；`custom.css` 未分层位于所有 `@layer` 之后 |
| 双 baseUrl 构建 | 根路径：81 文件 / 1.79 MiB（JS 926.49 KiB / CSS 118.89 KiB / 最大 chunk 549.84 KiB），断言 3/0；子路径：81 文件 / 1.79 MiB（JS 927.45 KiB / CSS 118.89 KiB / 最大 chunk 550.35 KiB），断言 0/3，子路径 CSS 同样含 `@layer` 且无 `:not(#\#)`，`search/index.html` 的 `<main>` 数 1；已恢复根路径构建 |
| 视觉回归 | 默认动效 14/14 张 0 像素差异（`after-p0-cascade-hl` vs `after-p0-search-hl`）；响应式 16/16 张 0 像素差异（`after-p0-cascade-responsive` vs `after-p2j-responsive`） |
| axe | 6 页 × 明暗 12 组（`p0-cascade-axe.json`）：0 violations |

### 2026-12-28 · 遗留项清理 4：搜索页补 `<main>` 地标（分支 `chore/upgrade-p2`，`005a80a`，未推送）

| 项 | 结果 |
|---|---|
| 问题 | `@easyops-cn/docusaurus-search-local` 0.55.3 的 `SearchPage` 直接在 `Layout` 内容容器中渲染，无 `<main>`，axe 报 2 项 moderate：`landmark-one-main`、`region` |
| 改动 | 新增 `src/theme/Layout/index.tsx`（包装 `@theme-original/Layout`，未拷贝插件页面代码）：用 `useLocation` 与 `useBaseUrl('/search')`（统一去尾部斜杠）判断搜索页，仅搜索页把 children 包入 `<main>`；其余页面保持原样。选择改 `Layout` 包装层而非复制 vendor `SearchPage`，避免耦合插件内部相对路径导入与翻译模块 |
| lint / typecheck | 0 错误 / 通过 |
| 双 baseUrl 构建 | 根路径：81 文件 / 1.82 MiB（JS 925.76 KiB / CSS 149.07 KiB / 最大 chunk 549.67 KiB）；`build/search/index.html` 中 `<main>` 数 1，且 `<div class="container margin-vert--lg">` 位于 `<main>` 内；首页 `<main>` 数保持 1。子路径：81 文件 / 1.82 MiB（JS 926.71 KiB / CSS 149.07 KiB / 最大 chunk 550.18 KiB），资源断言 0/3，`build/search/index.html` 同样 `<main>` 数 1；已恢复根路径构建 |
| 视觉回归 | `after-p0-search-hl` vs `after-p0-babel-hl`：14/14 张 0 像素差异（新增 `<main>` 不改变布局） |
| axe 复测 | 6 页 × 明暗 12 组（`p0-search-axe.json`）：全部 0 violations（修复前搜索页明/暗各 2 项 moderate）；搜索页 probe：`mainCount: 1`、`h1Count: 1`、无重复 id |

### 2026-12-28 · 遗留项清理 3：0.5 `npm audit` CI 非阻断步骤（分支 `chore/upgrade-p2`，`6a69e2b`，未推送）

| 项 | 结果 |
|---|---|
| 改动 | `.github/workflows/deploy.yml` 在 `npm ci` 后新增 `Audit production dependencies (non-blocking)`：`npm audit --omit=dev \|\| echo "::warning title=npm audit::…"`，仅输出告警注解、始终退出 0，不阻断 Lint / Type check / Build |
| 本地实测 | 本机默认 registry 为 npmmirror，不支持 audit；切官方 registry（`npm_config_registry=https://registry.npmjs.org`）运行 `npm audit --omit=dev`：退出码 1，**46 个漏洞（10 moderate / 19 high / 17 critical）**，涉及生产依赖树 1324 个包 |
| 直接依赖与修复判断 | 直接依赖中 `@docusaurus/core`（critical）、`@docusaurus/preset-classic`（critical）、`@easyops-cn/docusaurus-search-local`（high）；核对官方 registry，`@docusaurus/core` 最新稳定版即 `3.10.2`、`docusaurus-search-local` 最新即 `0.55.3`，均无更高修复版本；`npm audit fix --force` 建议降级到 `@docusaurus/core@3.7.0`（破坏性变更，不采用）。多数为构建工具链传递依赖（webpack-dev-server、tinypool、cheerio、js-yaml 等），站点为纯静态产物、无 Node 运行时服务，先按计划仅告警并随上游版本再评估 |
| 验证 | `js-yaml` 解析 workflow 通过，步骤顺序 Checkout → Setup Node → Install dependencies → Audit production dependencies (non-blocking) → Cache Docusaurus persistent cache → Lint → Type check → Build website → Verify GitHub Pages base path → Upload Build Artifact；分支未推送，GitHub Actions 实际运行待首次 CI 确认；无站点代码改动，沿用现有构建与 14/14 视觉基线 |

### 2026-12-28 · 遗留项清理 2：CI 缓存 `node_modules/.cache`（分支 `chore/upgrade-p2`，`029ceb8`，未推送）

| 项 | 结果 |
|---|---|
| 改动 | `.github/workflows/deploy.yml` 新增 `actions/cache@v4` 步骤，缓存 `node_modules/.cache`（Rspack 持久编译缓存）；`key` 为 `${{ runner.os }}-docusaurus-cache-${{ hashFiles('package-lock.json') }}`，`restore-keys` 回退到同前缀 |
| 放置位置 | 位于 `npm ci` 之后：`npm ci` 会先清空 `node_modules`，提前恢复会被删掉；步骤顺序 Checkout → Setup Node → Install dependencies → Cache Docusaurus persistent cache → Lint → Type check → Build website → Verify GitHub Pages base path → Upload Build Artifact |
| 本地核对 | `js-yaml` 解析 workflow 通过；本地构建后 `node_modules/.cache/rspack` 目录存在（持久缓存实际写入路径） |
| 验证限制 | 分支未推送，GitHub Actions 未实际运行；缓存命中/保存效果需首次 CI 运行确认。本次不改站点代码与产物，沿用根路径构建与 14/14 视觉基线 |
| 补充 | `b57b330`：缓存 key 的 `hashFiles` 改为同时包含 `package.json` 与 `package-lock.json`（实测 Rspack 持久缓存不会因 `package.json` 的 `browserslist` 变化自动失效，避免 lock 未变时命中旧缓存）；`js-yaml` 解析通过 |

### 2026-12-28 · 遗留项清理 1：删除 `babel.config.js`（分支 `chore/upgrade-p2`，`5fb5522`，未推送）

| 项 | 结果 |
|---|---|
| 改动 | 删除根目录 `babel.config.js`（3 行）；SWC loader 已不使用 Babel，该文件为旧版遗留，无其他代码改动 |
| 构建日志 | 删除后 `npm run build` 日志不再出现 `babel.config.js` 相关提示（P1-A 记录的「可删除」警告消失） |
| lint / typecheck | 0 错误 / 通过 |
| 双 baseUrl 构建 | 根路径：81 文件 / 1.81 MiB（JS 925.55 KiB / CSS 149.07 KiB / 最大 chunk 549.46 KiB），`index.html` 资源断言 3/0；子路径：81 文件 / 1.82 MiB（JS 926.50 KiB / CSS 149.07 KiB / 最大 chunk 549.97 KiB），断言 0/3，`robots.txt` 与 `sitemap.xml` 指向 `https://guyzeus.github.io/Fblog/` |
| 视觉回归 | `after-p0-babel-hl` vs `after-p3d-hl`：14/14 张 0 像素差异 |

### 2026-12-28 · P3-5 README 文档同步（分支 `chore/upgrade-p2`，`42931d7`，未推送）

| 项 | 结果 |
|---|---|
| 改动 | 仅 `README.md`（+25 / -4 行），不参与站点构建，无运行时与样式变化；lint 0 / typecheck 0 |
| 依赖版本 | 新增「技术栈与版本」表（以 `npm ls --depth=0` 实测为准）：Node.js `>= 20`（`.nvmrc` 22、CI 22.x）、Docusaurus 3.10.2（`core` / `preset-classic` / `faster` / 类型包同版本）、React / React DOM 19.3.1（`package.json` 声明 `^19.3.1`）、TypeScript 5.6.3、ESLint 10.17.0 / typescript-eslint 8.77.0、`@easyops-cn/docusaurus-search-local` 0.55.3、`@giscus/react` 3.1.0 / `@mdx-js/react` 3.1.1 / `prism-react-renderer` 2.4.1；补充 `future.v4` 已开启的 4 个 flag 与 `useCssCascadeLayers` 暂未开启的说明；首段补「（React 19.3.1）」 |
| Node 要求 | 「本地开发」环境要求补充与 `package.json` `engines.node >=20.0`、`.nvmrc` 22、CI `22.x` 的对应关系 |
| 结构 / 脚本同步 | 目录树新增 `scripts/check-build-budget.js` 与 `src/plugins/validateOgImages.js`；本地开发命令注明 `npm run build` 完成后自动执行 `postbuild` 体积预算检查，并补充预算阈值（总 2.5 MiB / JS 1.2 MiB / CSS 200 KiB / 单 JS chunk 700 KiB）与超限仅告警（GitHub Actions `::warning`）说明；分享图段落补充 `image` 本地路径必须存在于 `static/`（缺失构建失败，外链跳过校验） |
| 日期 | 文末「最后更新」由 `2026-12-27` 改为 `2026-12-28` |
| 验证 | 复核 README 关键行（React 19.3.1、Node.js >= 20、`check-build-budget.js`、`validateOgImages.js`、预算说明、最后更新 2026-12-28）均存在；文档改动不影响构建产物，沿用 P3-4 根路径构建与 14/14 张 0 差异视觉基线 |

### 2026-12-28 · P3-4 回归门禁：构建产物体积预算（分支 `chore/upgrade-p2`，`03b6aa5`，未推送）

| 项 | 结果 |
|---|---|
| 方案选择 | 在「Lighthouse CI」与「构建产物体积预算」中选择后者：Lighthouse CI 需新增 `@lhci/cli` 依赖、在 CI 中起本地服务 + 拉 Chrome，耗时长且分数受运行环境影响易抖动/误报；体积预算零依赖、确定性高，直接守住 JS/CSS/总产物体积回归。未引入 Lighthouse CI |
| 实现 | 新增 `scripts/check-build-budget.js`（CommonJS，导出 `checkBuildBudget` / `report` / `formatBytes` / `DEFAULT_BUDGETS`），由 `package.json` 的 npm 生命周期脚本 `"postbuild": "node scripts/check-build-budget.js"` 自动执行；`eslint.config.mjs` 将 `scripts/**/*.js` 纳入 Node/CommonJS 规则。CI 无需改 workflow：现有 `Build website` 步骤执行 `npm run build`，npm 在 `docusaurus build` 成功后自动运行 `postbuild` |
| 预算阈值 | 以 P3-4 实施前根路径构建为基线（81 文件 / 总 1,903,121 B / JS 947,760 B（49 文件）/ CSS 152,650 B（1 文件）/ 最大 JS chunk `main.5e96562f.js` 562,644 B）：总产物 ≤ **2.50 MiB**（2,621,440 B，余量 +37.7%）；JS ≤ **1.20 MiB**（1,258,291 B，余量 +32.8%）；CSS ≤ **200 KiB**（204,800 B，余量 +34.2%）；单个 JS chunk ≤ **700 KiB**（716,800 B，余量 +27.4%）。超阈值**仅告警不阻断**（符合计划「超阈值告警」）：`console.warn` 打印各超限项与超出百分比，且在 `GITHUB_ACTIONS=true` 时额外输出 `::warning title=Build budget exceeded::…` 工作流注解；`build/` 缺失等异常才以退出码 1 报错 |
| 偏差记录（实现调整） | 最初做成 `postBuild` 插件，实测发现 Docusaurus 用 `Promise.all` 并行执行各插件 `postBuild`，插件读取 `outDir` 时 blog feed（rss/atom/feed.json 共约 122 KB）与 `search-index.json` 尚未写出（统计仅 1.59 MiB，漏算约 0.22 MiB）；改为 npm `postbuild` 生命周期脚本（在 `docusaurus build` 完全结束后执行），统计到最终 81 个文件 1,903,121 B，数值与手工统计一致 |
| 单测（正常） | `node scripts/check-build-budget.js`：`[fblog-build-budget] 产物体积（81 个文件）：总产物体积 1.81 MiB / 2.50 MiB；JS 总体积 925.55 KiB / 1.20 MiB；CSS 总体积 149.07 KiB / 200.00 KiB；单个 JS chunk 最大值 549.46 KiB / 700.00 KiB`，无警告，退出码 0 |
| 单测（超限告警） | 传入极小预算（四项均 1000 B）并设 `GITHUB_ACTIONS=true` 调用 `report()`：四项全部告警，各输出 1 条 `[fblog-build-budget] … 超过预算 1000 B（+…%，仅告警不阻断构建）` 与 1 条 `::warning title=Build budget exceeded::…`，无异常退出（告警不阻断） |
| 构建集成 | lint 0 / typecheck 0；根路径 `npm run build` 退出码 0，日志在 `[SUCCESS] Generated static files` 之后自动出现 `> fblog@1.0.0 postbuild` 与预算摘要（1.81 MiB / 925.55 KiB / 149.07 KiB / 549.46 KiB），资源断言 3/0（Sitemap `https://blog.guyzeus.top/sitemap.xml`）；`/Fblog/` 子路径构建通过（81 文件；总 1.82 MiB / JS 926.50 KiB / CSS 149.07 KiB / 最大 chunk 549.97 KiB），断言 0/3，Sitemap `https://guyzeus.github.io/Fblog/sitemap.xml`；已恢复根路径构建（断言 3/0） |
| 视觉回归 | 无头 Chrome 670×733 重采 `after-p3d-hl` 对比 P3-2 基线 `after-p3b-hl`（14 张）：**14/14 张 0.0000% 差异** |

### 2026-12-28 · P3-3 标签页策略评估（`/blog/tags` 维持现状，仅文档，未推送）

**结论：不改为构建期不生成，保留 P1-C 的客户端重定向（无代码改动）。**

| 项 | 证据 / 结论 |
|---|---|
| 插件能力 | Docusaurus 3.10.2 的 `@docusaurus/plugin-content-blog/lib/options.js` 仅有 `tagsBasePath`（默认 `'tags'`）与 `blogTagsListComponent`（默认 `'@theme/BlogTagsListPage'`），无禁用标签总览路由的选项；`lib/routes.js` 的 `createTagsRoutes()` 在存在标签时总会创建 `tagsListRoute`（path = `blogTagsListPath` = `/blog/tags`） |
| 强制不生成的代价 | 只能自定义 `postBuild` 删除 `build/blog/tags/index.html`（客户端路由仍留在 `.docusaurus/routes.js` 与 JS bundle 中、dev server 仍可访问，并非干净的「不生成」）；同时需把 `BlogTagsPostsPage` 的「查看全部标签」链接从 `tag.allTagsPath`（`/blog/tags`）改指 `/blog`；旧书签/外链直接访问 `/blog/tags` 会落到 404（GitHub Pages 不支持仓库内配置 301；EdgeOne 重定向需平台侧配置，不在仓库内） |
| 现状与收益 | 当前仅 1 个 `build/blog/tags/index.html` 空壳，**3,339 B**，占根路径构建总产物体积 1,903,121 B（81 文件）的 **0.175%**；`build/sitemap.xml` 无 `/blog/tags`（0 命中，既有 ignorePatterns 已排除）；`build/search-index.json` 无 `/blog/tags`（0 命中）；全站精确指向 `/blog/tags` 的站内链接仅 5 个标签文章页各 1 个 `allTagsLink` |
| 行为复核（无头 Chrome 159，根路径 `localhost:3000`） | JS 开启直接访问 `/blog/tags`：最终 URL `/blog`、title「博客 | GuyZeus's Blog」、`h1=1`（博客）、`main=1`；子路径点击 `allTagsLink` 跳 `/Fblog/blog/` 已在 P2-6 验证。禁用 JS（`Emulation.setScriptExecutionDisabled`）直接访问：停留在 `/blog/tags`，`body` 文本为空、`main=0`、`h1=0`、root HTML 长度 0（客户端重定向的已知局限，记录在案） |
| 可选后续（未做） | 若未来在意无 JS / SEO 体验，可保留路由并让 `BlogTagsListPage` 在构建期输出静态兜底（`<meta http-equiv="refresh" content="0; url=/blog">` + `noindex` + 可点击 `/blog` 链接），或等 Docusaurus 官方提供关闭选项；本期按计划结论维持现状，无代码改动，无需构建/视觉回归 |

### 2026-12-28 · P3-2 内容核对（所在地改为苏州，教育经历跳过）（分支 `chore/upgrade-p2`，`2676c63`，未推送）

| 项 | 结果 |
|---|---|
| 作者确认 | 所在地：**苏州**；教育经历：作者指示**跳过**，保持现状不改（苏州百年职业学院 2025 - 至今、南京信息工程大学 2028 - 至今） |
| 改动 | `src/pages/index.tsx` 首页 Hero 所在地文案 `保定` → `苏州`（仅 1 处）；`src/` 与配置中「保定」0 处残留 |
| 构建 | lint 0 / typecheck 0；根路径构建通过：`build/index.html` 含「苏州」2 处（所在地 + 学校名）、「保定」0 处，资源断言 3/0（Sitemap `https://blog.guyzeus.top/sitemap.xml`）；`/Fblog/` 子路径构建通过：断言 0/3，「苏州」2 /「保定」0，Sitemap `https://guyzeus.github.io/Fblog/sitemap.xml`；已恢复根路径构建 |
| 视觉回归 | 无头 Chrome 670×733 重采 `after-p3b-hl` 对比 P3-1 基线 `after-p3a-hl`（14 张）：仅 `home-light.png`（0.0595%，292 像素）与 `home-dark.png`（0.0629%，309 像素）变化，差异包围盒均为 `(323, 276, 352, 291)`（29×15 px，即「保定」→「苏州」两字区域，两主题 bbox 完全一致、无布局位移）；其余 12 张 **0.0000% 差异**；人工查看 `after-p3b-hl/home-light.png`：「苏州」+ 定位图标显示正常、排版无错位 |

### 2026-12-28 · P3-1 OG 图校验入 CI（分支 `chore/upgrade-p2`，`6e51801`，未推送）

| 项 | 结果 |
|---|---|
| 实现方式 | 新增本地 Docusaurus 插件 `src/plugins/validateOgImages.js`，在 `docusaurus.config.js` 的 `plugins` 中注册；`allContentLoaded` 阶段读取 blog 插件已解析的每篇文章 `metadata.frontMatter.image`，在打包前完成校验，失败即抛错中止构建。CI 无需新增 workflow 步骤：现有 `Build website`（`npm run build`）自动触发；本地 `npm run build` / `npm start` 同样生效 |
| 校验规则 | ① 未声明 `image`：跳过（页面退回站点默认 `themeConfig.image`）；② 外部地址（`http://`、`https://`、协议相对 `//` 或其它 scheme）：跳过，构建期不联网校验；③ 本地路径（`/img/og/a-nav.jpg`，兼容省略前导 `/`、带 baseUrl 前缀及中文 URL 编码）：去掉 query/hash、解码后解析到 `static/` 内，必须是真实存在的文件；越出 `static/` 目录（如 `../`）或文件不存在均报错；④ `image` 为空字符串或非字符串也报错 |
| 错误信息 | 聚合列出全部无效文章（一次列出所有问题），格式：`- blog/<文件>：image "<原值>" 对应的文件不存在 → 缺少 static/<路径>`，并提示可运行 `npm run og` 生成分享图 |
| 负例验证 | 临时新增 `blog/2099-01-01-og-check-temp.md`（`image: /img/og/does-not-exist.jpg`）后执行 `npm run build`：退出码 **1**，日志出现 `[fblog-validate-og-images] 发现 1 篇博客的 front matter image 无效或文件不存在：` 与 `- blog/2099-01-01-og-check-temp.md：image "/img/og/does-not-exist.jpg" ... 缺少 static/img/og/does-not-exist.jpg`；验证后已删除临时文件（`git status` 无残留） |
| 正例与构建 | 现有 3 篇文章校验通过；lint 0 / typecheck 0；根路径构建通过（`build/index.html` 根资源断言 3/0，Sitemap `https://blog.guyzeus.top/sitemap.xml`）；`/Fblog/` 子路径构建通过（断言 0/3，Sitemap `https://guyzeus.github.io/Fblog/sitemap.xml`）；已恢复根路径构建（断言 3/0） |
| 视觉回归 | 无头 Chrome 670×733 重采 7 页 × 明暗 14 张 `after-p3a-hl` 对比 P2-6 基线 `after-p2h-hl`：**14/14 张 0.0000% 差异**（纯构建期校验，无运行时/样式改动） |

### 2026-12-28 · P2-7 性能小项评估 + P2 出口验收（分支 `chore/upgrade-p2`，无代码改动，仅文档，未推送）

**结论：P2-7 三项经实测评估均不实施，无代码改动；P2 出口标准验收通过。**

| 子项 | 实测证据 | 决策 |
|---|---|---|
| 首页 LCP 元素加 `fetchpriority="high"` | 无头 Chrome 159（CDP）+ `PerformanceObserver('largest-contentful-paint', {buffered:true})`，本地 `build/` 预览（P2-6 最终构建）、每次清缓存，桌面 1280×800 / 移动 390×844 两套视口、6 页：**所有页面 LCP 均为文本节点**——首页 `<p class="bio_*">`（桌面 29743 px²，三次复测 172 / 44 / 48 ms；移动 28002 px² / 40 ms）、`/blog` 与标签页 `<p class="excerpt_*">`（55836 / 49266 px²）、文章页 `<h1>`（桌面，58873 px²）或正文 `<p>`（移动，48928 px²）、归档 `<span class="itemTitle_*">`（7119 px²）、搜索 `<p class="searchResultItemSummary_*">`（32923 / 26918 px²）。模拟慢速 4G（RTT 150 ms、下行 1.6 Mbps）+ 4× CPU：首页 LCP = FCP = 1924 ms（桌面）/ 2204 ms（移动），仍为简介 `<p>`。全站唯一 `<img>` 为导航栏 32×32 的 `/img/favicon.svg`（浅/深主题各 1 个副本，非 LCP），无 `<picture>`、无 CSS `background-image: url()`（6 页均为 0） | **不适用，不改代码**：`fetchpriority` 作用于 `<img>` / 图片预加载，文本 LCP 无法用其提速；给非 LCP 的 32×32 logo 加 `high` 只会稀释优先级（Modern Web Guidance 要求只用于 LCP 图片）。LCP = FCP 说明首屏耗时由阻塞 CSS（单文件 `styles.*.css` 约 153 KB）与本地/网络 HTML 响应决定，属另一类优化（CSS 拆分/内联）暂不在本阶段范围 |
| 长列表 `content-visibility: auto` | 各列表实际条目数：`/blog` 3 张卡片、`/blog/archive` 3 条、`/blog/tags/docusaurus` 1 条、搜索页最多 10 条；页面总高度 800–3637 px；`CSS.supports('content-visibility','auto')` 为 true。Modern Web Guidance 明确建议**不要**在小型、简单页面启用（收益可忽略，且有布局跳动、页内查找与顺序键盘可达性风险），启用时必须配对 `contain-intrinsic-size` 并在首屏以下 | **评估后暂不启用**：现有数据量不满足收益门槛。后续若文章增长到单页 >20–30 张卡片或页面远超 2–3 屏，再对首屏以下的列表项逐项启用 `content-visibility: auto` + `contain-intrinsic-size: auto <估算高度>`，并复跑键盘 Tab 与页内查找验证 |
| `static/img/og/*.jpg` 与正文图转 WebP | ① 正文图：`blog/*.md`（3 篇）与 `docs/intro.md` 共 4 个 Markdown 文件，`![...](`/`<img>` 计数均为 0；构建产物全部 15 个 HTML 中 `<img>` 仅导航 logo `favicon.svg`（每页 2 个主题副本），无正文图可转。② OG 图：`static/img` 下 4 张 JPEG 均为 1200×630、渐进式压缩（`scripts/generate-og.py` 以 `optimize=True, progressive=True` 输出）：`og-image.jpg` 83,060 B、`og/a-nav.jpg` 78,393 B、`og/Github-doc.jpg` 70,412 B、`og/github-pages-blog-online.jpg` 63,475 B，合计 295,340 B。构建 HTML 中它们**只出现于** `<meta property="og:image">` 与 `<meta name="twitter:image">`（文章页用各自 `/img/og/<slug>.jpg`，其余页用默认 `og-image.jpg`），无 `<img>`、无 `<link rel=preload>`；实测 6 页资源时序（resource timing）**均无 .jpg 请求**（仅有 css / js / svg / png 图标 / webmanifest） | **保持 JPEG，不转 WebP**：OG 图不在访客页面加载路径中，转 WebP 对 LCP/流量零收益，且部分社交平台/IM 抓取器（微信、X 等）对 `og:image` 的 WebP 支持不如 JPEG 稳定，保留 JPEG 兜底即保持当前 JPEG 现状。`scripts/generate-og.py` 不改。后续若新增正文图，按 `<picture>`（AVIF/WebP → JPEG 兜底）+ 显式 `width`/`height` + 首屏以下 `loading="lazy"` 实施 |

**P2 出口验收（当前构建，P2-6 `5e63132` 之后无代码改动）**

| 口径 | 结果 |
|---|---|
| 明暗（默认动效） | `after-p2h-hl` vs P2-5 基线 `after-p2g-hl`（`p2e-verify.mjs default`，670×733，7 页 × 明暗 14 张）：**14/14 张 0.0000% 差异** |
| 减少动效 | 重跑 `p2e-verify.mjs reduce` 得 `after-p2j-reduce`，环境读数 `reduce=true / noPref=false / scroll-behavior=auto`；对比 P2-3 基线 `after-p2e-reduce`：**14/14 张 0.0000% 差异**（`p2j-reduce.json`） |
| 窄屏 / 容器响应 | 重跑 `p2f-verify.mjs` 得 `after-p2j-responsive`（视口 360–900 与 900 视口下容器注入，共 16 张），对比 P2-4 基线 `after-p2f-responsive`：**16/16 张 0.0000% 差异**（`p2j-responsive.json`）；读数复现：blog 360→卡片 313 / `padding-top` 17.6px，640 起 22.4px；注入容器 576→17.6px、577→22.4px；post 相关文章 650 起双列（650: 2×303.5px），640 单列 593px；注入容器 601→双列、600→单列 |
| axe | 沿用 P2-6 当前构建扫描（`p2h-axe.json`，6 页 × 明暗）：**无 serious / critical**；仅搜索页 2 项 moderate 来自 vendor 搜索插件（`landmark-one-main`、`region`），无新增严重项 |
| 构建 / 静态检查 | 自 P2-6 代码提交 `5e63132` 后无代码改动；P2-6 已通过 lint 0 / typecheck 0 与根路径、`/Fblog/` 子路径双构建防呆（3/0 与 0/3）；本次仅修改 `UPGRADE-PLAN.md` |

### 2026-12-28 · P2-6 无障碍修正 + 键盘走查 + axe（分支 `chore/upgrade-p2`，`5e63132`，未推送）

| 项 | 结果 |
|---|---|
| 改动范围 | `src/theme/BlogArchivePage/index.tsx`：年份标题 `id` 与 `<section aria-labelledby>` 统一加前缀 `archive-${year}`（如 `archive-2026`）；`src/theme/BlogTagsPostsPage/index.tsx`：站内跳转 `<Link href={tag.allTagsPath}>` 改为 `<Link to={tag.allTagsPath}>` |
| `<main>` 核实（计划修正） | 原计划「`BlogArchivePage` 去掉与 `Layout` 重复的 `<main>`」不成立：Docusaurus 3.10.2 的 `@theme/Layout` 只渲染 `<div id="__docusaurus_skipToContent_fallback" class="main-wrapper …">`，不渲染 `<main>`（`SkipToContentLink` 源码明确优先聚焦 `main:first-of-type`，找不到才退回该 fallback div）；实测构建产物归档页只有 1 个 `<main>`，无重复。删掉会使归档页失去唯一主地标（axe `landmark-one-main`）且跳转链接失去首选目标，故**保留 `<main>` 未删** |
| 产物核对 | 根路径构建：`build/blog/archive/index.html` 中 `<main>` 1 个、`id=archive-2026` 与 `aria-labelledby=archive-2026` 成对、无纯数字 `id=2026`；标签文章页 `allTagsLink` 渲染为 `href=/blog/tags`；子路径构建：`href=/Fblog/blog/tags`，归档仍为 `archive-2026`。子路径静态服务下点击「查看全部标签」→ `/Fblog/blog/`（`/blog/tags` 在 P1-C 已定为 `window.location.replace(useBaseUrl('/blog'))` 跳回博客列表，故为整页跳转，符合既有设计；`window.__marker` 随整页刷新重建） |
| axe 扫描（axe-core 4.14.1，无头 Chrome 159，900×800，明/暗两套主题） | 首页 `/`、列表 `/blog`、文章 `/blog/a-nav`、归档 `/blog/archive`、标签 `/blog/tags/docusaurus`：明暗均 **0 violations**（passes：首页 40/38、列表 41/39、文章 41/39、归档 42/40、标签 40/38）；搜索 `/search?q=导航`：**无 serious / critical**，仅 2 项 **moderate**：`landmark-one-main`×1、`region`×1 —— 来源为搜索插件 `SearchPage` 只渲染 `<Layout><div class="container">…` 而没有 `<main>`（passes 37/35）。全部 6 页重复 id 0 个；首页/列表/文章/归档/标签 `main=1`、`h1=1` |
| axe 人工复核项 | 全部页面 `incomplete` 仅 1 项：`color-contrast` 落在导航栏搜索框 `input`（axe 对带 transition/圆角输入框未自动判定）。手工计算对比度：浅色输入文字 15.33:1、占位符 5.20:1；深色输入文字 13.04:1、占位符 7.12:1，均 ≥ 4.5:1（AA 通过） |
| 键盘走查（无头 Chrome CDP Tab，900×800） | Tab 序列：首页 18 项、列表 13 项、文章页进入 `GISCUS-WIDGET` 前 21 项（评论 iframe 内焦点在父文档不可见，CDP 下 `activeElement` 停在宿主元素；首轮完整走查共 27 项，含 10 个标题锚点、3 个标签、2 篇相关文章、分页与页脚）、归档 12 项、搜索 15 项（载入后焦点在 `autoFocus` 搜索框 → 10 条结果 → 页脚）；无键盘陷阱（到页尾后焦点离开文档或回到首个可聚焦项）。除文章页末尾第三方 `GISCUS-WIDGET` 自定义元素外，**所有 Tab 焦点均命中 `:focus-visible` 且有可见指示（自定义 `outline: 2px solid`）**；`GISCUS-WIDGET`（评论 iframe 宿主）无焦点环，属 giscus vendor 行为 |
| 跳转链接与 Enter 激活 | 首页/列表/文章/归档首个 Tab 均落在「跳到主要内容」；聚焦后 Enter：页面滚动到主内容区（scrollY 60 / 18 / 92 / 0），随后一次 Tab 直接进入主内容第一个可聚焦项（首页→GitHub 社交按钮、列表→RSS 订阅、文章→作者链接、归档→首个归档条目）。注：Enter 后 `document.activeElement` 落回 `BODY`，系 vendor `SkipToContentLink` 的 `setAttribute('tabindex','-1') → focus() → removeAttribute('tabindex')` 在 Chrome 159 下移除属性即失焦（直接复测 `focusOk=true, activeAfterRemove='BODY'`），但顺序焦点起点已到 main，下一次 Tab 仍进入主内容；属 vendor 行为，未在本期 swizzle。Enter 激活：归档条目 → `/blog/github-pages-blog-online`（h1「Github 部署博客上线」）、搜索结果 → `/blog/a-nav`（h1「自制A-Nav导航站…」）均正常 |
| 静态视觉回归 | 无头 Chrome 670×733 采 7 页 × 明暗 14 张 `after-p2h-hl` 对比 P2-5 基线 `after-p2g-hl`：**14/14 张 0 像素差异**；hover 读数与 P2-5 完全一致（本轮仅改 HTML 属性与 Link 属性，无样式变化） |
| 构建 | lint 0 / typecheck 0；根路径与 `/Fblog/` 子路径构建均通过防呆校验（3/0 与 0/3），`robots.txt` Sitemap 随 baseUrl（`https://blog.guyzeus.top/sitemap.xml` / `https://guyzeus.github.io/Fblog/sitemap.xml`） |

说明：

- 搜索页 2 项 moderate（`landmark-one-main`、`region`）来自 `@easyops-cn/docusaurus-search-local` 的 `SearchPage` 组件（渲染在 `Layout` 的 `<div>` 内、无 `<main>`）；修复需 swizzle 插件页面组件（内部依赖插件相对路径模块），耦合高、超出本期范围，记录为遗留项（可选后续：包裹 `<main>` 或向插件上游反馈）。
- 跳转链接焦点落回 body（vendor `removeAttribute('tabindex')` 导致）与 `GISCUS-WIDGET` 无焦点环同属 vendor 行为，均在走查记录中留痕，不影响本期验收（axe 无严重项、Tab 顺序与主内容可达）。

### 2026-12-28 · P2-5 视图过渡（可选）：卡片标题 → 文章标题（分支 `chore/upgrade-p2`，`ed27fcd`，未推送）

| 项 | 结果 |
|---|---|
| 改动范围 | 新增 `src/utils/usePostTitleTransition.ts`（hook：`useHistory` 取自 `@docusaurus/router` 公开 API，不新增 `react-router-dom` 直接导入）；`src/components/PostCard/index.tsx`：h2 挂 ref、标题 `Link` 挂 `onClick`；`src/components/PostCard/styles.module.css`：`.title { width: fit-content }`；`src/theme/BlogPostItem/Header/Title/index.tsx`：文章页 h1 加 `data-post-title` 标记；`src/theme/BlogPostItem/Header/Title/styles.module.css`：`h1.title { width: fit-content }`；`src/css/custom.css`：`h1[data-post-title] { view-transition-name: post-title }`、`::view-transition-old/new(post-title)` 快照等比缩放、`@media (prefers-reduced-motion: reduce)` 取消全部 `::view-transition-*` 伪元素动画 |
| 过渡方案 | 采用指南「动态列表项」方案：文章页 h1 常驻 `view-transition-name: post-title`，点击卡片时在来源 `<h2>` 上临时写内联同名，过渡 `finished` 后（含被跳过 / 失败）恢复原值；共享元素只做「卡片标题 → 文章 h1」一处（首页卡片与 RelatedPosts 卡片不改，避免定义过多过渡）。整个 SPA 更新包进 `document.startViewTransition`：回调内 `flushSync(() => history.push(href))`，并返回 `MutationObserver` 等待 `h1[data-post-title]` 出现的 Promise（Docusaurus `PendingNavigation` 先异步预载路由 chunk 再提交页面，同步回调拍不到新页面） |
| 焦点归位 | 过渡 `finished`（成功/失败均走）后查询 `h1[data-post-title]`，设 `tabindex="-1"` 并 `focus({preventScroll: true})`；支持的浏览器在过渡结束后聚焦，降级路径在新页面 DOM 出现后聚焦；`preventScroll` 不打断路由切换的滚动复位 |
| 降级 | ① `prefers-reduced-motion: reduce`：JS 侧 `matchMedia` 命中即跳过 `startViewTransition`，走普通 SPA 跳转；CSS 侧再加 `@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important } }` 兜底；② 不支持（`typeof document.startViewTransition !== 'function'`）或同步抛错：同一处理器里直接 `history.push(href)` + DOM 出现后聚焦，等价 `@docusaurus/Link` 的 SPA 跳转；③ 修饰键 / 非左键不拦截，保留新标签页等原生行为 |
| 过渡实测（无头 Chrome 159，900×800，默认动效） | 点击首张卡片标题：`startViewTransition` 调用 1 次、无报错，产出 10 个伪元素动画；`::view-transition-group(post-title)` 关键帧 `width 431.45→747.95px`、`height 29.69→46.08px`、`translate (41, 264.6)→(16, 92)`（卡片标题盒 → 文章 h1 盒）；`old/new(post-title)` 为 250ms 淡出/淡入 + `plus-lighter`，root 同 250ms 默认交叉淡化；过渡中 `h1[data-post-title]` 的 computed `view-transition-name: post-title`；暂停在 125ms 的过渡中帧截图 `after-p2g/s1-mid-transition.png`，`finish()` 放行后终态 `finished=resolved`、URL `/blog/a-nav`、`scrollY=0`、焦点在文章 h1（`tabindex="-1"`）、`[style*="view-transition-name"]` 残留 0 |
| 降级实测（无头 Chrome CDP 切换 / 删除 API） | ① `Emulation.setEmulatedMedia` 设 `prefers-reduced-motion: reduce`：点击后 `startViewTransition` 调用 0 次、URL → `/blog/a-nav`、焦点在文章 h1；另手动直接调 `document.startViewTransition` 验证 CSS 兜底：`document.getAnimations()` 为空、`::view-transition-group(root)` computed `animation-name: none / duration: 0s`；② 删除 `Document.prototype.startViewTransition`（`typeof` 为 `undefined`）：点击后正常 SPA 跳转、焦点在文章 h1、无 view-transition 动画、无内联残留；③ Ctrl+点击：URL 保持 `/blog`、`startViewTransition` 0 次、无内联残留；④ 相关文章卡片（非 PostCard）：`startViewTransition` 0 次、正常跳转（焦点不接管，保持原行为） |
| 键盘与滚动 | 键盘 Enter 激活卡片标题：`startViewTransition` 1 次、过渡完成、焦点在文章 h1（`tabindex="-1"`）；先把 `/blog` 滚到 305px 再点最后一张卡片：过渡正常（10 个动画）、终态 `scrollY=0`、焦点在文章 h1 |
| 标题宽度 / 静态视觉回归 | `width: fit-content` 生效：`/blog` 三张卡片 h2 宽 431 / 444 / 192px（短标题随文字收缩）；文章页 `/blog/github-pages-blog-online` h1 宽 332px（非全栏 748px），长标题 `/blog/a-nav` h1 单行 748px 占满可用宽度；无头 Chrome 670×733 采 7 页 × 明暗 14 张 `after-p2g-hl` 对比 P2-4 基线 `after-p2f-hl`：**14/14 张 0 像素差异**；hover 读数与 P2-4 完全一致 |
| 构建 | lint 0 / typecheck 0；根路径与 `/Fblog/` 子路径构建均通过防呆校验（3/0 与 0/3）；`styles.c3daf435.css`（152,650 B）含 `h1[data-post-title]{view-transition-name:post-title}` 1 处、`::view-transition-old/new(post-title)` 各 1 处、reduce 三层 `animation:none!important` 3 处、`no-preference` 块仍 8 个；子路径静态服务（`/Fblog/` 前缀）下整套 8 项验证通过：卡片 href `/Fblog/blog/a-nav` → 过渡 10 个动画 → 终态 `/Fblog/blog/a-nav`、焦点文章 h1；`/Fblog/blog/github-pages-blog-online` 滚动点击后 `scrollY=0` |

说明：

- 过渡仅覆盖「列表页 / 标签页 PostCard 标题 → 文章页 h1」这一主内容共享元素；首页卡片、相关文章卡片、导航等链接保持原有普通 SPA 跳转（遵循指南「不要定义过多过渡」，也把改动面收紧在 `PostCard`）。
- `useHistory` 来自 `@docusaurus/router`（Docusaurus 公开 API，内部转发 react-router-dom v5），未恢复 P1-C 清掉的 `react-router-dom` 直接依赖；若未来升级 Docusaurus v4 更换路由 API，只需改 `usePostTitleTransition.ts` 一处。
- 过渡 CSS 只在真正调用 `startViewTransition` 时由浏览器用于伪元素树，静态页面零影响（14/14 像素一致）；兼容性为渐进增强：Baseline 2025-10-14（Chrome/Edge 111+、Safari 18+、Firefox 144+），不支持即退回普通 SPA 跳转。
- 首次验证时发现只写了 `::view-transition-old/new(post-title)` 规则却漏了目标 h1 的 `view-transition-name: post-title`，表现为仅旧标题原地淡出、没有 `group(post-title)` 位移形变动画（6 个动画，只有 root 与 old(post-title)）；补上该规则后复测为 10 个动画且关键帧完整（记录中的数字为修复后结果）。

### 2026-12-28 · P2-4 容器查询（分支 `chore/upgrade-p2`，`f0f5ec5`，未推送）

| 项 | 结果 |
|---|---|
| 改动范围 | `src/components/PostList/styles.module.css`：`.list > li { container-type: inline-size }`（容器 = 每个列表项，宽度即卡片宽度）；`src/components/PostCard/styles.module.css`：`@media (max-width: 576px)` → `@container (max-width: 576px)`；`src/components/RelatedPosts/index.tsx`：`<section>` 外包一层 `<div className={styles.container}>`（`<section aria-labelledby="related-posts-title">` 语义与 id 不变）；`src/components/RelatedPosts/styles.module.css`：新增 `.container { container-type: inline-size }`，原 `@media (max-width: 640px)` 块整体改为 `@container (max-width: 600px)`（含 `.wrap` 间距、`.grid` 单列、`.card` 内边距） |
| 阈值换算 | PostCard 沿用 576px 作为容器阈值（列表项 ≤576 紧凑，约视口 ≤623；改前为视口 ≤576）。RelatedPosts 旧断点 640px 视口对应文章列宽 640 − 15（滚动条）− 32（主列左右内边距）= 593px，容器阈值取整 600px（约视口 647px），保证 670px 视口仍为两列（容器 623px > 600px）。670px 视口实测：`/blog` 列表项 623px、文章页 RelatedPosts 容器 623px |
| 编译产物 | `styles.*.css` 152.1 KB（+92 B）：`@container` 2 处（`(width<=576px)` → `.card_YBTB/.title_RyP4`；`(width<=600px)` → `.wrap_t8Fx/.grid_Pizh/.card_z9lP`），`container-type:inline-size` 2 处；原 576/640 媒体查询中已无 PostCard / RelatedPosts 规则（其余属于 vendor 或其他组件） |
| 视口扫描（无头 Chrome，/blog） | 360→容器 313、576→529、600→553、620→573：紧凑（内边距 17.6/16.8px、圆角 14px、标题 18.4px）；640→593、670→623、900→853：常规（22.4/24px、16px、20.48px） |
| 视口扫描（无头 Chrome，/blog/a-nav） | 360→313、600→553、640→593：单列紧凑（gap 13.6px、卡片上内边距 15.2px、wrap margin-top 32 / padding-top 20）；650→603、670→623、900→853：两列常规（gap 16px、16.8px、40/24） |
| 阈值边界（固定 900px 视口，人为改容器宽度） | 列表项 577px → 常规、576px → 紧凑；RelatedPosts 容器 601px → 两列、600px → 单列。900px 视口下把列表压到 420px、RelatedPosts 压到 480px 即切换为紧凑卡片 / 单列，证明排版只跟容器宽度走 |
| 验收截图（窄栏 / 宽栏） | 同 900px 视口：宽栏（容器 853）卡片常规、两列；窄栏（容器 420 / 480）卡片紧凑、单列，截图存于 `after-p2f-responsive/`（`blog-900-narrow420.png`、`post-900-wide.png`、`post-900-narrow480.png` 及视口扫描图） |
| 视觉回归（670×733） | 内置浏览器 14 组快照 `after-p2f` 对比 P1-C 基线 `after-p1c2`：**计算样式 0 差异**。本轮内置浏览器把过渡动画冻结在 `currentTime=0`（`getAnimations()` 为 `running:0`，暗色快照颜色停在过渡起点），采集脚本改为 `document.getAnimations().forEach(a => a.finish())` 后恢复正常；且该会话文字光栅化与上一轮不同（像素差 1.8%–9%，差异掩码为全页文字描边 + 指针光斑）。故像素对比改用确定性无头 Chrome：当前构建 `after-p2f-hl` vs P2-3 旧构建 `after-p2e-default-hl` **14/14 张 0 像素差异**（670×733、7 页 × 明暗） |
| 构建 | lint 0 / typecheck 0；根路径与 `/Fblog/` 子路径构建均通过防呆校验（3/0 与 0/3），`robots.txt` Sitemap 随 baseUrl，子路径 CSS 同样 2 个 `@container` / 2 处 `container-type` |

说明：

- 为让 `@container` 能查询到 `RelatedPosts` 区块自身（`.wrap` 的上下间距与 `.grid` 列数，容器不能查询自身），在 `<section>` 外增加一层仅承载 `container-type` 的 `<div>`。
- 容器查询为 Baseline Widely available（Chrome/Edge 105+、Safari 16+、Firefox 110+），未写媒体查询降级：不支持 `@container` 的旧浏览器自然落回常规两列 / 常规内边距排版。
- 与旧行为的小差异（属容器查询本意）：PostCard 紧凑态从「视口 ≤576」变为「列表项 ≤576」（约视口 ≤623 起生效）；RelatedPosts 单列从「视口 ≤640」变为「容器 ≤600」（约视口 ≤647 起生效，原为 640）。

### 2026-12-27 · P2-3 动效降级重写：默认静态 + no-preference（分支 `chore/upgrade-p2`，`a096ec9`，未推送）

| 项 | 结果 |
|---|---|
| 改动范围 | 8 个 CSS 文件：`src/css/custom.css`、`src/pages/index.module.css`、`src/components/PostCard/styles.module.css`、`src/components/RelatedPosts/styles.module.css`、`src/theme/BlogArchivePage/styles.module.css`、`src/theme/BlogListPage/styles.module.css`、`src/theme/BlogTagsPostsPage/styles.module.css`、`src/theme/NotFound/styles.module.css`（计划列 6 个 + 首页；`BlogTagsPostsPage` 同模式一并纳入，即 7 个 CSS Modules 文件 + `custom.css`） |
| 移除全局压缩 | 删除 `custom.css` 末尾 `@media (prefers-reduced-motion: reduce)` 内的 `* { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important }` 及整串 `transform: none !important`（含激活导航下划线 `translateX(-50%)` 的 `!important` 覆盖）；改后产物 CSS 中 `0.01ms` 计数为 0 |
| 默认静态 | 各 hover 规则里的位移动画 `transform: translateY(-2px/-3px/-1px)`、`translateX(±2/3px)`、`translate(2px, -2px)` 从基础规则移除；`html { scroll-behavior: smooth }` 与 `.markdown a` 的下划线划出过渡（`transition: background-size 0.25s ease`）也移出基础规则；`.navbar .navbar__link--active::after` 的 `translateX(-50%)` 属静态居中定位，保留在基础规则 |
| opt-in 启用 | 统一放进各文件末尾 `@media (prefers-reduced-motion: no-preference)` 块（产物 CSS 中 8 个块逐一核对：`custom.css` 滚动 + Logo hover + 正文链接过渡 + 3 组分页/标签/搜索卡片 hover；首页 4 组；6 个模块各 1 组）；`.markdown a:hover { background-size: 100% 2px }` 最终状态保留在默认规则（减少动效下下划线即时出现，只是不做「划出」动画） |
| 保留的过渡 | 颜色 / 背景 / 边框 / 阴影 / 透明度等非位移过渡（`transition` 声明及 0.2s 时长）原样保留，未再被全局压缩；vendor Infima 自带的 `@media (prefers-reduced-motion: reduce) { :root { --ifm-transition-fast: 0s; --ifm-transition-slow: 0s } }` 仍在（保持原样） |
| 行为验证（媒体特性切换） | 本机无头 Chrome（CDP 端口 9531/9532）通过原生 CDP `Emulation.setEmulatedMedia` 切换 `prefers-reduced-motion`（内置浏览器通道不支持该 CDP 域）：`reduce` 下 `matchMedia('(prefers-reduced-motion: reduce)').matches=true`、`html` computed `scroll-behavior: auto`；`no-preference` 下 `reduce=false`、`scroll-behavior: smooth`。16 个悬停点逐一实测：default 下位移矩阵与改前一致（homePostCard / blogCard / relatedPostCard `-3px`，socialBtn / eduCard / contactCard / tagPill / pagination / notFoundPrimary / notFoundSecondary / searchArticle `-2px`，skillTag / blogRssLink `-1px`，tagAllTagsLink `translateX(-2px)`，archiveItem `translateX(3px)`，正文链接 `transform: none`）；`reduce` 下 16 处 `transform` 全部为 `none`，边框 / 背景 / 阴影的 hover 颜色反馈保留（如首页卡片 hover 边框仍为 `rgb(66, 99, 235)`、阴影仍在）；`.markdown a` hover 下划线两种模式均为 `100% 2px`，default 过渡属性为 `background-size`、reduce 回落到 vendor hash-link 的 `opacity`（Infima 变量 0s） |
| 视觉回归（默认模式） | 内置浏览器采 7 页 × 明暗 14 组快照 `after-p2e` 与 P1-C 基线 `after-p1c2` 比对：**计算样式 0 差异**；像素差异 0.231%–0.431%，连通块仅为鼠标指针光斑（(558–594, 19–55) / (562–590, 22–49)）、自动化光标（约 (326–362, 159–195)）与搜索页输入框闪烁光标（(32–33, 161–178)），无页面内容变化 |
| 视觉回归（减少动效） | 无头 Chrome 同视口 670×733，分别以 `reduce` 与 `no-preference` 各采 7 页 × 明暗 14 张截图（`after-p2e-reduce` / `after-p2e-default-hl`）：两组 **14/14 张像素完全一致（0 像素差异）**，静态首屏不因关闭动效产生任何布局或外观变化 |
| 构建 | lint 0 / typecheck 0；根路径与 `/Fblog/` 子路径构建均通过防呆校验（3/0 与 0/3）；`robots.txt` 的 Sitemap 随 baseUrl；产物 CSS 两种构建均 `no-preference` 8 块 / `0.01ms` 0 处 |

说明：

- 计划列 6 个模块文件，实际改动 7 个：`BlogTagsPostsPage/styles.module.css` 也有同构的 `prefers-reduced-motion: reduce` 块（`.allTagsLink:hover { transform: translateX(-2px) }`），一并迁移保持全站一致。
- 验收「开 / 关系统『减少动效』各截图一次」：系统级开关需人工操作，本轮以无头 Chrome 的 `Emulation.setEmulatedMedia` 切换媒体特性等价验证并各出 14 张截图；人工复核可在系统「辅助功能 → 视觉效果 → 动画效果」关闭后确认悬停卡片/按钮无上浮、锚点跳转即时滚动。
- 遗留可选项（不在本期）：vendor（Infima / Docusaurus 主题）自带的位移动效（如移动端侧栏抽屉）仍按 vendor 自身策略处理，不在自定义样式范围。

### 2026-12-27 · P2-2 令牌现代化 light-dark()（分支 `chore/upgrade-p2`，`454206d` `5aa9b29` `3e5236e`，未推送）

| 项 | 结果 |
|---|---|
| 改动范围 | `src/css/custom.css`：20 个明暗成对的 `--gz-*` 颜色令牌（22 处 `light-dark()` 用法）由「`:root` 浅色 + `:root[data-theme="dark"]` 覆写」改为 `:root` 中的 `light-dark(浅, 深)`；按计划分 3 类、3 个提交：① 品牌强调色（`--gz-gradient-soft` `--gz-accent-text` `--gz-title-gradient`，并删除两主题同值的 `--gz-purple` `--gz-accent-gradient` 深色重复声明）② 卡片 / 边框 / 正文 / 页脚 / 光晕（`--gz-card-bg` `--gz-border` `--gz-divider` `--gz-hero-glow-a/b` `--gz-blockquote-bg` `--gz-table-head-bg` `--gz-table-stripe-bg` `--gz-code-border` `--gz-inline-code-bg` `--gz-inline-code-border` `--gz-footer-bg`）③ 胶囊 / 徽标（`--gz-pill-bg/border/text` `--gz-badge-bg/text`） |
| 保留在深色块 | `--ifm-*` 令牌（Infima 覆盖，非本期范围）、阴影（`--gz-shadow-card-hover` `--gz-pill-hover-shadow` `--gz-shadow-md/lg`，不是 `<color>` 无法用 `light-dark()`）、`--docusaurus-highlighted-code-line-bg`、`--ifm-navbar-search-input-*` |
| 降级 | 无需手写降级：Lightning CSS 把 `light-dark()` 编译为 `@supports (color: light-dark(red, red))`（原生路径）+ `@supports not (...)`（旧浏览器：`--csstools-light-dark-toggle--N` + `--csstools-color-scheme--light` 开关变量，随 `color-scheme` / `data-theme` 切换）；产物 CSS 中 `light-dark(` 共 24 处（22 处令牌用法 + 2 处 `@supports` 条件） |
| 生效验证 | 探针元素实测：`data-theme=light` → `#2f4dc9` / `#ffffff`；`data-theme=dark` → `#a5d8ff` / `#1a1a25`；移除 `data-theme`（JS 未执行）→ 跟随系统偏好（本机浅色系统下取浅色值） |
| 视觉回归 | 每类改完各采 7 页 × 明暗 14 组快照与 P1-C 基线比对：三组均 **计算样式 0 差异**；像素差异连通块仅两处鼠标指针光斑（(558–594, 19–55)、(74–110, 147–184)）与搜索框闪烁光标（x=32–33），无页面内容变化 |
| 体积 | `styles.*.css` 原始 132.0 → **149.1 KB**（+17.1 KB，来自 Lightning CSS 生成的旧浏览器降级变量与 `@supports` 双份声明）；gzip 25.8 KB |
| 构建 | lint 0 / typecheck 0；根路径与 `/Fblog/` 子路径构建均通过防呆校验（3/0 与 0/3）；全站产物 81 文件 / 1.81 MB |

说明：

- 采集环境特性：内置浏览器后台标签帧被节流时，切换 `data-theme` 后 `color` 过渡（0.2s）在墙钟上可能 2s 才推进完，等待不足会读到中间态（曾误报 search-dark 15 处导航栏令牌差异）。快照脚本已改为轮询 `.navbar__title` 颜色到达目标值再采样，与站点代码无关。
- 后续可选项（不在本期）：把 `--ifm-*` 令牌也迁到 `light-dark()`；或调整 `faster` 的 Lightning CSS 目标以去掉降级体积。

### 2026-12-27 · P2-1 暗色模式防白闪 color-scheme（分支 `chore/upgrade-p2`，`72a149e`，未推送）

| 项 | 结果 |
|---|---|
| headTags | `docusaurus.config.js` 的 `headTags` 新增 `<meta name="color-scheme" content="light dark">`；产物中位于 `<head>` 内、样式表 `<link rel=stylesheet>` 与 `<script defer>` 之前 |
| CSS | `src/css/custom.css`：`:root` 加 `color-scheme: light dark`（JS 未执行时跟随系统）；新增 `:root[data-theme="light"] { color-scheme: light }`，`:root[data-theme="dark"]` 块加 `color-scheme: dark` —— 让滚动条 / 表单控件 / 画布底色跟随实际生效的主题（含手动覆盖主题），与 Docusaurus `<body>` 开头内联脚本在首屏绘制前写入的 `data-theme` 对应 |
| 生效验证 | 浏览器实测 computed `color-scheme`：`data-theme=light` → `light`；`data-theme=dark` → `dark`；无 `data-theme` → `light dark`；`meta` 为 `light dark` |
| 视觉回归 | 7 页 × 明暗 14 组快照 vs P1-C 基线：计算样式 0 差异；像素差异仅为鼠标指针光斑 / 搜索框光标（同上说明） |
| 构建 | lint 0 / typecheck 0；根路径防呆 3/0，子路径防呆 0/3（meta 同步输出）；全站产物 81 文件 / 1.80 MB |

注：Infima 自身已在 `html` 上设置 `color-scheme: var(--ifm-color-scheme)`（`--ifm-color-scheme` 随 `data-theme=dark` 变 `dark`）；本次按其上层语义显式补齐 `:root` 声明，并保证 JS 未执行时退回 `light dark` 跟随系统。

### 2026-12-27 · P1-C 降低 swizzle 耦合（分支 `chore/upgrade-p1`，`fc65f2f`，未推送）

| 项 | 结果 |
|---|---|
| 1 共享列表组件 | 新增 `src/components/PostList/index.tsx` + `styles.module.css`，抽出 `BlogListPage` 与 `BlogTagsPostsPage` 重复的 `<ul>` + `PostCard` 映射；两个页面改为 `<PostList items={items} />`，各自 CSS 删除 `.list` |
| 2 internal 依赖 | `src/` 内 `@docusaurus/theme-common/internal` 导入清零：新增 `src/utils/useDateTimeFormat.ts`（用公开的 `useDocusaurusContext` + `i18n.localeConfigs[currentLocale].calendar` 实现等价逻辑），替换 `PostCard`、`BlogArchivePage`、`BlogPostItem/Header/Info` 三处；新增 `src/utils/blogTranslations.ts` 的 `useBlogTagsPostsPageTitle`（用公开 `translate` + `usePluralForm`，文案与主题 zh-Hans 翻译一致），替换 `BlogTagsPostsPage` |
| 2 评估结论 | `BlogListPage`、`BlogTagsPostsPage`、`BlogArchivePage` 为完全替换结构（自定义 header / RSS / 卡片 / 单列年份归档），wrapper 只能在首尾加内容、无法改内部，维持完全替换，但已不依赖任何 internal API；`BlogPostItem` 本就是 wrapper（`@theme-original/BlogPostItem` + 公开 `useBlogPost`），子 swizzle（Header/Authors、Header/Info、Header/Title）均为 safe swizzle |
| 3 `/blog/tags` 重定向 | `BlogTagsListPage` 去掉 `react-router-dom@5` 的 `Redirect`，改为 `useEffect` + `window.location.replace(useBaseUrl('/blog'))`，渲染 `null`（产物为空壳，约 3.2 KB，无 `<main>`）；`package.json` 未直接依赖 react-router-dom（仅随 `@docusaurus/core` / `theme-classic` 间接存在），无需改动 |
| 3 sitemap 排除 | 仍成立：`sitemap.xml` 7 条 URL，无 `blog/tags`、`/search`、`/docs` |
| 4 BlogPostItem 核对 | 已确认 `src/theme/BlogPostItem/index.tsx` 为 wrapper 模式，`useBlogPost` 从公开的 `@docusaurus/plugin-content-blog/client` 导入 |
| 构建 | lint 0 / typecheck 0；根路径构建通过（81 文件 / 1.79 MB，`main.d4a40955.js` 549.3 KB、`styles.c8e886a6.css` 132.0 KB，JS 合计 49 文件 / 922.7 KB，与 P1-B 持平）；子路径构建通过（CI 防呆等效校验：根路径资源 0、子路径资源 3；`robots.txt` 指向 `https://guyzeus.github.io/Fblog/sitemap.xml`） |
| 视觉回归 | 7 页 × 明暗 14 组快照：**计算样式 0 差异**；像素差异只在右上角鼠标指针光斑（bbox ≈ (558,19,595,56) light / (562,22,591,50) dark，search 页另含输入框闪烁光标 x=32–33），bbox 之外差异像素 0 |
| 功能验证 | `/blog/tags`（根路径）→ `/blog`；从标签页点击「查看所有标签」→ SPA 跳转后重定向到 `/blog`；标签文章页 `h1` 与 `title` 为「1 篇博文 含有标签「Docusaurus」」，与改动前一致；子路径构建（`/Fblog/` 前缀静态服务）下 `/Fblog/blog/tags` → `/Fblog/blog/` |

遗留：无。P1 阶段完成（P1-A 4 项开启 + 1 项挪至 P2 前置，P1-B React 19，P1-C）；下一阶段 P2。

### 2026-12-27 · P1-B React 18 → 19（分支 `chore/upgrade-p1`，`81a7c52`，未推送）

| 项 | 结果 |
|---|---|
| 版本 | `react` / `react-dom` 18.3.1 → **19.3.1**；`node_modules` 中仅一份 React 副本（无重复） |
| peer 兼容 | `@docusaurus/core` 3.10.2 声明 `^18 || ^19`；`@giscus/react` 3.1.0 声明 `... || ^19`；`@easyops-cn/docusaurus-search-local` 0.55.3 声明 `... || ^19`，均满足 |
| `@types` | `@types/react` 19.2.18 已在依赖树中（间接依赖），无需改动；`tsc --noEmit` 通过 |
| 构建 | 冷缓存 10.6s（Rspack + Faster）；根路径 / `/Fblog/` 子路径均通过防呆校验（根路径资源 0、子路径资源 3）；`robots.txt` 正常 |
| 首屏 JS | `main.js` 473.0 → **550.8 KB（+77.8 KB，+16.4%）**；JS 合计 913.4 KB / 48 个文件；全站产物 80 文件 / 1.79 MB（原 1.71 MB） |
| 视觉回归 | 7 页 × 明暗 14 组快照：像素变化 0%（仅 search-dark 36 像素），计算样式与 Faster 状态完全一致（仍是 10 处渐变停点序列化差异） |
| Giscus 评论 | 文章页滚动到评论区后 `giscus-widget` 挂载、Shadow DOM 内 iframe 指向 `giscus.app/widget?...theme=light`，正常 |
| 主题切换 | 连续点击：system → light → dark → light，`data-theme` 与按钮 aria-label 同步更新 |
| 本地搜索 | 输入「导航」出现下拉（11 条结果），回车跳转 `/blog/a-nav?_highlight=导航` 并高亮命中 |
| 开发模式 | `docusaurus start`（Rspack）编译成功；首页 / 列表 / 文章 / 归档 / 搜索页控制台 **0 条 warn / error**，无 hydration 报错 |
| 控制台（生产预览） | 仅 1 条 giscus 提示「Discussion not found…」（localhost 无对应 Discussion，正常） |

遗留：`main.js` 涨 77.8 KB，符合 React 19 `react-dom` 运行时增大的预期；无额外拆分需要。

### 2026-12-27 · P1-A 第 5 项 `fasterByDefault`（分支 `chore/upgrade-p1`，未推送）

| 项 | 结果 |
|---|---|
| 依赖 | 新增 `@docusaurus/faster@3.10.2`（`--save-exact`，与套件同版本） |
| 构建耗时 | 冷启动 13.0s、热缓存 6.6s（改动前基线 29.2s / 15.4s） |
| 产物 | 80 文件 / 1.71 MB（基线 82 / 1.77 MB）；`main.js` 493.8 → 473.0 KB；CSS 123.5 → 132.1 KB（Lightning CSS 输出） |
| 子路径构建 | 通过；`robots.txt` 正确 |
| CI 防呆校验 | **必须同步修改**：SWC 的 HTML 压缩去掉属性引号（`href=/Fblog/assets/...`），旧断言 `"/Fblog/assets/` 会误判失败；同时旧的「根路径资源」检测在无引号时会漏检。已改为 `(href|src)=.{0,1}/assets/` 与 `(href|src)=.{0,1}/Fblog/assets/` |
| 视觉回归 | 7 页 × 明暗 14 组快照：像素变化 0%（仅 search-dark 0.007%，36 像素）；计算样式 10 处差异全部为渐变序列化补上 `0% / 100%` 停点，渲染一致 |
| 开发服务器 | Rspack 1.7.12 编译成功，各路由正常（history fallback 仍要求 `Accept: text/html`，与改动前一致） |

遗留：

- 构建警告提示可删除 `babel.config.js`（SWC loader 已不使用 Babel），本次未删，需要时单独处理。
- `rspackPersistentCache` 依赖 `node_modules/.cache`；CI 每次 `npm ci` 都是冷缓存，如需进一步提速可在 Actions 中缓存该目录。

### 2026-12-27 · P1-A 第 3、4 项（分支 `chore/upgrade-p1`，未推送）

| flag | 结果 | 说明 |
|---|---|---|
| `siteStorageNamespacing` | 已开启（`f187b51`） | 产物内已确认 `storage:{type:"localStorage",namespace:!0}` 与命名空间后缀；两种 baseUrl 构建通过。副作用：手动选过主题的访客下次访问回到系统默认（一次性） |
| `useCssCascadeLayers` | **未开启（实测回归，已回退）** | 见下方「flag 4 回归详情」 |

**验证方法（flag 4）**：本地 `npm run serve` + 浏览器自动化，对 7 个页面（首页、博客列表、文章页、归档页、标签文章页、搜索页、404）各采集明 / 暗两套「计算样式快照 + 视口截图」，开启前后逐项对比。脚本与快照放在 agent 工作区，未入库。

**flag 4 回归详情**：

- 开启后产物 CSS 由 123.5 KB 增至 140.9 KB；产物中**没有出现 `@layer`**（运行时 `document.styleSheets` 中层规则数为 0），但 Infima / 主题选择器被加上 `:not(#\#)` 特异性提升。
- 结果是 `src/css/custom.css` 的覆盖全部失效：导航栏背景与阴影、导航链接颜色、页脚深色背景、页脚标题字号 / 字重等全部退回 Infima 默认值。
- 量化：14 组快照共 **1876 处计算样式差异**；截图像素变化从 6.2%（首页浅色）到 96.8%（文章页深色）。
- 结论：3.10.2 下该 flag 与当前「用低特异性选择器覆盖主题样式」的写法不兼容。**开启前必须先改造覆盖方式**（把覆盖迁到 CSS Modules、或提高选择器权重、或等 v4 正式版按层语义处理），因此该项并入 P2「令牌现代化」的前置工作，不在 P1-A 内强行开启。
- 已确认工作区回退干净：`docusaurus.config.js` 仅保留前三项 flag，根路径构建产物恢复为 `styles.68d1568a.css`（123.5 KB）。

### 2026-12-27 · P1-A 前两项（分支 `chore/upgrade-p1`，基于 `chore/upgrade-p0`，未推送）

| flag | 结果 | 验证 |
|---|---|---|
| `removeLegacyPostBuildHeadAttribute` | 已开启（`061e75e`） | lint / typecheck / 根路径 + 子路径构建通过；`robots.js` 未用 `head` 参数，产物 `robots.txt` 正常 |
| `mdx1CompatDisabledByDefault` | 已开启（`9855477`） | 同上；另抽查 `build/blog/a-nav/index.html`，正文小节与截断标记渲染正常 |

说明：

- 开启前已核对 `blog/` 与 `docs/`：无 HTML 注释、`:::` 告示、`{#自定义id}`、原生 HTML 标签，截断已使用 `{/* truncate */}`。
- 每项均单独提交；两种 baseUrl 构建均通过 CI 防呆等效校验；产物体积保持 82 文件 / 1.77 MB。
- 待办：`siteStorageNamespacing`（决策点，会重置访客主题存储）、`useCssCascadeLayers`（需先补截图基线）、`fasterByDefault`（需安装 `@docusaurus/faster`）。

### 2026-12-27 · 阶段 0 + P0（分支 `chore/upgrade-p0`，未推送）

基线（改动前，`main`）：

- 构建耗时 29.2s（首次）/ 15.4s（热缓存）；产物 82 个文件、1.77 MB；最大资源 `main.*.js` 493.8 KB、`styles.*.css` 123.5 KB。

已完成：

| # | 内容 | 结果 |
|---|---|---|
| 0 | 建分支 `chore/upgrade-p0` | 完成 |
| 0.1 | `package.json` 的 `engines.node` 改为 `>=20.0` | 完成 |
| 0.2 | 新增 `.nvmrc`（`22`），`.github/workflows/deploy.yml` 的 `node-version` 改为 `22.x` | 完成 |
| 0.3 | `npm update eslint typescript-eslint` → eslint 10.17.0、typescript-eslint 8.77.0 | 完成，`npm ls` 依赖树完整 |
| 0.4 | `README.md` 补充 Node >= 20 环境要求、「最后更新」改为 2026-12-27；`custom.css` 导航栏类名注释经核对与现状一致，无需修改 | 完成 |
| 0.5 | CI 依赖体检（`npm audit`） | **未做**：当前 npm 镜像（npmmirror）不支持 audit 接口，命令直接报错；如需启用要先换支持 audit 的 registry |

验证（改动后）：

- `npm run lint` 0 错误；`npm run typecheck` 通过。
- 根路径构建通过：15.4s、82 文件、1.77 MB（与基线一致）。
- 子路径构建（`FBLOG_SITE_URL=https://guyzeus.github.io`、`FBLOG_SITE_BASE_URL=/Fblog/`）通过：6.9s；CI 防呆校验等效通过（无 `"/assets/`，含 `"/Fblog/assets/`）；`robots.txt` 指向 `https://guyzeus.github.io/Fblog/sitemap.xml`。
- 未做截图基线：P0 改动不涉及视觉（引擎声明、Node 版本、lint 工具链、文档），视觉回归从 P1-A 第 4 项 `useCssCascadeLayers` 之前再补。

## 参考

- Docusaurus 3.10 发布说明（v4 future flags）：https://docusaurus.io/blog/releases/3.10
- `docusaurus.config.js` 配置 API（`future` 字段）：https://docusaurus.io/docs/api/docusaurus-config/
- Docusaurus 3.7（React 19 兼容）：https://docusaurus.io/blog/releases/3.7
