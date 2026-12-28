const {themes} = require('prism-react-renderer');

const lightCodeTheme = themes.github;
const darkCodeTheme = themes.dracula;

// 站点地址与部署路径由环境变量驱动，默认值保持 EdgeOne 主站（根路径）行为不变：
// - FBLOG_SITE_URL：站点源地址，默认 https://blog.guyzeus.top（trim 并去掉末尾多余 /）。
// - FBLOG_SITE_BASE_URL：访问路径前缀，默认 /（归一化为以 / 开头、以 / 结尾并折叠连续斜杠，
//   /Fblog、Fblog/、/Fblog/ 均归一为 /Fblog/）。
// - FBLOG_GOATCOUNTER_SRC：GoatCounter 访问统计脚本地址，默认留空 = 不注入脚本、零外部请求；
//   配置后全站注入统计（仅统计整页加载，站内 SPA 跳转不重复上报）。
//   GitHub Actions 仅在 Build 步骤通过仓库 Variable 注入；EdgeOne 主站在 EdgeOne 环境变量中配置同名变量。
// GitHub Actions 只在 Build 步骤为 GitHub Pages 子路径站点注入 FBLOG_SITE_URL / FBLOG_SITE_BASE_URL，
// EdgeOne 与本地开发不设置时与现状完全一致。
const DEFAULT_SITE_URL = 'https://blog.guyzeus.top';
const DEFAULT_SITE_BASE_URL = '/';

function resolveSiteUrl(value) {
  const trimmed =
    typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
  return trimmed || DEFAULT_SITE_URL;
}

function resolveBaseUrl(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    return DEFAULT_SITE_BASE_URL;
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const withTrailingSlash = withLeadingSlash.endsWith('/')
    ? withLeadingSlash
    : `${withLeadingSlash}/`;
  return withTrailingSlash.replace(/\/{2,}/g, '/');
}

// GoatCounter 统计脚本地址归一化与校验：
// - 非字符串或空值 → 返回 ''（不注入统计脚本）；
// - 仅接受 https 且 pathname 以 /count 结尾（允许 /count/），归一化为 `${origin}${pathname}`（丢弃 query/hash 与末尾多余斜杠）；
// - 任何非法值只打印警告并返回 ''，绝不抛错中断构建。
function resolveGoatCounterSrc(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    return '';
  }
  try {
    const url = new URL(trimmed);
    const pathname = url.pathname.replace(/\/+$/, '');
    if (url.protocol === 'https:' && pathname.endsWith('/count')) {
      return `${url.origin}${pathname}`;
    }
  } catch {
    // 非法 URL：不抛错，交由下方统一打印警告并忽略
  }
  console.warn(
    `[fblog] 忽略无效的 FBLOG_GOATCOUNTER_SRC=${trimmed}（需为 https:// 且以 /count 结尾）`,
  );
  return '';
}

const siteUrl = resolveSiteUrl(process.env.FBLOG_SITE_URL);
const baseUrl = resolveBaseUrl(process.env.FBLOG_SITE_BASE_URL);
const goatCounterSrc = resolveGoatCounterSrc(process.env.FBLOG_GOATCOUNTER_SRC);

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: "GuyZeus's Blog",
  tagline: '分享 Java、Spring Boot、前端、Docker 等技术文章',
  favicon: 'img/favicon.svg',

  // 部署信息：默认构建面向 EdgeOne 主站（https://blog.guyzeus.top，根路径）；
  // GitHub Actions 在构建 GitHub Pages 子路径站点（https://guyzeus.github.io/Fblog/）时
  // 仅通过 FBLOG_SITE_URL / FBLOG_SITE_BASE_URL 注入对应配置，主站无需任何配置。
  url: siteUrl,
  baseUrl,
  organizationName: 'GuyZeus',
  projectName: 'Fblog',

  // Docusaurus v4 预备：逐条开启 future flag（每条单独提交，便于定位回归）。
  // removeLegacyPostBuildHeadAttribute：移除旧的 postBuild({head}) API，
  // 本站插件（robots.js）未使用 head 参数，开启后行为不变。
  future: {
    v4: {
      removeLegacyPostBuildHeadAttribute: true,
      // 关闭 MDX v1 兼容选项（v4 默认行为）。已核对 blog/ 与 docs/ 未使用
      // HTML 注释、::: 告示、{#自定义id} 等 MDX1 语法，正文截断已用 {/* truncate */}。
      mdx1CompatDisabledByDefault: true,
      // 浏览器存储键自动加站点命名空间（theme → theme-<hash>），避免同域多站点键冲突。
      // 副作用：手动选过明暗主题的访客，下次访问会回到系统默认（一次性）。
      siteStorageNamespacing: true,
      // 启用 Docusaurus Faster（v4 默认行为）：Rspack 打包 + SWC + Lightning CSS 等。
      // 需依赖 @docusaurus/faster（已与套件同版本 3.10.2 固定安装）。
      fasterByDefault: true,
      // CSS 原生级联层（v4 默认行为）：Infima / 主题样式放入 @layer，custom.css 保持未分层优先级。
      // 需配合 package.json 的现代 browserslist 目标，否则 postcss-preset-env 会把 @layer
      // 降级为 :not(#\#) 特异性补丁，令 custom.css 覆盖失效。
      useCssCascadeLayers: true,
    },
  },

  // 断链门禁：站内死链、失效锚点、Markdown 相对链接失效均令构建失败，
  // 避免坏链接随部署上线（如需临时放行，改回 'warn' 并在修复后恢复）。
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  i18n: {
    defaultLocale: 'zh-Hans',
    locales: ['zh-Hans'],
  },

  // 站点图标与 Web App 清单（仅图标/manifest 元数据，不引入 service worker 或离线缓存）。
  // headTags 的 href 不会被 Docusaurus 自动加 baseUrl，需基于 baseUrl 手动拼接（根路径下与原绝对路径一致）；
  // theme-color 已在上方 metadata 中声明，此处不重复。
  headTags: [
    // 首屏即告知浏览器本站同时支持明 / 暗两种配色：在样式表加载与 body 开头脚本
    // 写入 data-theme 之前，画布底色 / 滚动条 / 表单控件就按系统偏好取色，减少暗色系统下的白闪。
    // 不覆盖手动选择的主题：data-theme 写入后由 custom.css 的 :root[data-theme] 规则接管。
    {
      tagName: 'meta',
      attributes: {name: 'color-scheme', content: 'light dark'},
    },
    {
      tagName: 'link',
      attributes: {rel: 'manifest', href: `${baseUrl}site.webmanifest`},
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: `${baseUrl}img/apple-touch-icon.png`,
      },
    },
  ],

  // 访问统计（GoatCounter，可选）：未配置 FBLOG_GOATCOUNTER_SRC 时不注入任何脚本、零外部请求；
  // 配置合法地址后全站注入 count.js，仅统计整页加载（首次落地/刷新），站内 SPA 跳转不重复上报。
  scripts: goatCounterSrc
    ? [
        {
          src: 'https://gc.zgo.at/count.js',
          async: true,
          'data-goatcounter': goatCounterSrc,
        },
      ]
    : [],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        // 启用 docs 插件：本地搜索（@easyops-cn/docusaurus-search-local）的
        // SearchBar 依赖 docs 插件提供的版本上下文，关闭时会导致 /search 渲染失败。
        // 此处仅放一个占位文档，不加入导航栏，仅用于支撑站内搜索。
        docs: {
          routeBasePath: 'docs',
          sidebarPath: require.resolve('./sidebars.js'),
        },
        blog: {
          showReadingTime: true,
          postsPerPage: 10,
          // 规范化 RSS / Atom / JSON feed 标题与描述
          feedOptions: {
            type: 'all',
            title: "GuyZeus's Blog",
            description: '分享 Java、Spring Boot、前端、Docker 等技术文章',
            copyright: `Copyright © ${new Date().getFullYear()} GuyZeus`,
          },
        },
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
        // 站点地图：classic 预设内置，这里细化收录策略。
        // ignorePatterns 由 @docusaurus/plugin-sitemap 用 micromatch 匹配路由 path（含 baseUrl 前缀），
        // 模式需写完整路径（原 '/tags/**' 匹配不到 /blog/tags 下的路由，实际未生效）。
        sitemap: {
          changefreq: 'weekly',
          priority: 0.5,
          // 排除：标签总览页及其全部标签子页（`${baseUrl}blog/tags/**` 同时匹配标签总览本身）、
          // 本地搜索页、占位文档区（`${baseUrl}docs/**` 同时匹配带尾斜杠的 /docs/）。
          // baseUrl 为 '/' 时与原先的 '/blog/tags/**'、'/search'、'/docs/**' 完全一致。
          ignorePatterns: [
            `${baseUrl}blog/tags/**`,
            `${baseUrl}search`,
            `${baseUrl}docs/**`,
          ],
        },
      }),
    ],
  ],

  // 本地全文搜索：纯静态、无外部服务，适配 GitHub Pages
  plugins: [
    // 构建期生成 robots.txt：Sitemap 地址随 url / baseUrl 变化（主站根路径、GitHub Pages 子路径）
    require.resolve('./src/plugins/robots.js'),
    // 构建期校验博客 front matter 的 image 指向 static/ 下真实文件，缺失即构建失败（CI Build 步骤同步生效）
    require.resolve('./src/plugins/validateOgImages.js'),
    // 首页精选区数据源：读取 blog 文章 front matter 的 featured 标记
    [require.resolve('./src/plugins/featuredPosts.js'), {limit: 3}],
    // 文章页「相关文章」数据源：按共享标签数计算，无相关文章时不渲染
    [require.resolve('./src/plugins/relatedPosts.js'), {limit: 2}],
    [
      '@easyops-cn/docusaurus-search-local',
      /** @type {import('@easyops-cn/docusaurus-search-local').Options} */
      ({
        // indexPages 不开：插件会跳过首页/404/search，而 docs 在 indexDocs=false 时会落入
        // indexPages 分支，等于把仅为搜索而存在的占位 /docs/ 页重新纳入索引。
        indexDocs: false,
        indexBlog: true,
        indexPages: false,
        searchBarPosition: 'navbar',
        hashed: true,
        language: 'zh',
        // 默认会把 /blog/archive 与 /blog/authors 也收录成无标题条目（route 为去掉 baseUrl
        // 与尾部斜杠的路径，字符串为精确匹配），这里排除；/blog 列表与标签页插件本身已跳过。
        ignoreFiles: ['blog/archive', 'blog/authors'],
        // 跳转到目标页后高亮命中词；搜索结果展示标题层级路径（便于区分同名小节）
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'light',
        // 只保留浅色 / 深色两态，去掉主题切换中的「跟随系统」第三态
        respectPrefersColorScheme: false,
      },
      // 社交分享卡片图（OG / Twitter）：1200×630 JPEG，含站名与技术方向
      image: 'img/og-image.jpg',
      // 全站默认 meta 标签（SEO / Open Graph / Twitter Card）
      metadata: [
        {
          name: 'description',
          content:
            'GuyZeus 的技术博客，分享 Java、Spring Boot、前端、Docker、服务器运维等实践经验与踩坑记录。',
        },
        {
          name: 'keywords',
          content: 'Java, Spring Boot, 前端, Docker, 运维, 博客, 技术分享',
        },
        {name: 'author', content: 'GuyZeus'},
        {name: 'theme-color', content: '#4263eb'},
        {property: 'og:type', content: 'website'},
        {property: 'og:site_name', content: "GuyZeus's Blog"},
        {property: 'og:locale', content: 'zh_CN'},
        {name: 'twitter:card', content: 'summary_large_image'},
      ],
      navbar: {
        title: "GuyZeus's Blog",
        logo: {
          alt: 'GuyZeus',
          src: 'img/favicon.svg',
        },
        items: [
          {to: '/', label: '关于', position: 'left'},
          {to: '/blog', label: '博客', position: 'left'},
          {
            href: 'https://github.com/GuyZeus',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: '博客',
            items: [
              {label: '全部文章', to: '/blog'},
              {label: '归档', to: '/blog/archive'},
              // rss.xml 由博客插件在构建产物的 postBuild 阶段生成，不在路由表中；
              // 用 pathname:// 声明为静态资源链接，避开 onBrokenLinks 的站内路由校验，
              // 渲染后的 href 仍为 /blog/rss.xml（见 @docusaurus/Link 对 pathname:// 的处理）。
              {label: 'RSS', href: 'pathname:///blog/rss.xml'},
            ],
          },
          {
            title: '我的项目',
            items: [
              {label: 'A-Nav 导航站', href: 'https://nav.guyzeus.top/'},
              {label: 'GitHub', href: 'https://github.com/GuyZeus'},
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} GuyZeus. 保留所有权利.`,
      },
      prism: {
        theme: lightCodeTheme,
        darkTheme: darkCodeTheme,
      },
    }),
};

module.exports = config;
