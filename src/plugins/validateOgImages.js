/**
 * OG 图校验插件（构建期）。
 *
 * 在 allContentLoaded 阶段检查每篇博客 front matter 的 `image`：
 * - 未声明 `image`：跳过（页面会退回站点默认 themeConfig.image）；
 * - 外部地址（http/https、协议相对 `//` 或其它 scheme）：跳过，构建期不联网校验；
 * - 本地路径（如 `/img/og/a-nav.jpg`，允许省略前导 `/` 或带 baseUrl 前缀）：
 *   必须指向 `static/` 目录内真实存在的文件，否则抛错令构建失败
 *   （GitHub Actions 的 Build website 步骤随之失败，避免坏 OG 图随部署上线）。
 */
const fs = require('node:fs');
const path = require('node:path');

const BLOG_PLUGIN_NAME = 'docusaurus-plugin-content-blog';

function isExternalImage(value) {
  return value.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(value);
}

function resolveStaticFile(siteDir, baseUrl, image) {
  // 丢弃 query / hash 后再解码（兼容中文等 Unicode 文件名）
  let pathname = image.split(/[?#]/, 1)[0];
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    // 非法百分号编码：按原样继续，后面会因文件不存在报错
  }

  let normalized = pathname.replace(/^\/+/, '');
  const basePrefix = baseUrl.replace(/^\/+|\/+$/g, '');
  if (
    basePrefix &&
    (normalized === basePrefix || normalized.startsWith(`${basePrefix}/`))
  ) {
    normalized = normalized.slice(basePrefix.length).replace(/^\/+/, '');
  }

  const staticRoot = path.resolve(siteDir, 'static');
  const filePath = path.resolve(staticRoot, normalized);
  const insideStatic =
    filePath !== staticRoot && filePath.startsWith(`${staticRoot}${path.sep}`);

  return {
    normalized,
    insideStatic,
    exists:
      insideStatic &&
      fs.existsSync(filePath) &&
      fs.statSync(filePath).isFile(),
  };
}

/** @type {import('@docusaurus/types').PluginFactory<{blogPluginId?: string}>} */
module.exports = function validateOgImagesPlugin(context, options) {
  const {blogPluginId = 'default'} = options ?? {};
  const {siteDir, siteConfig} = context;
  const {baseUrl} = siteConfig;

  return {
    name: 'fblog-validate-og-images',
    allContentLoaded({allContent}) {
      const blogContent = allContent[BLOG_PLUGIN_NAME]?.[blogPluginId];
      const posts = blogContent?.blogPosts ?? [];
      const errors = [];

      for (const post of posts) {
        const {metadata} = post;
        const raw = metadata.frontMatter?.image;
        if (raw === undefined || raw === null) {
          continue;
        }

        const source =
          typeof metadata.source === 'string'
            ? metadata.source.replace(/^@site\//, '')
            : (metadata.permalink ?? '(unknown)');

        if (typeof raw !== 'string' || raw.trim() === '') {
          errors.push(
            `- ${source}：front matter 的 image 为空或不是字符串（实际：${JSON.stringify(raw)}）`,
          );
          continue;
        }

        const image = raw.trim();
        if (isExternalImage(image)) {
          continue;
        }

        const resolved = resolveStaticFile(siteDir, baseUrl, image);
        if (!resolved.insideStatic) {
          errors.push(`- ${source}：image "${image}" 超出 static/ 目录范围`);
        } else if (!resolved.exists) {
          errors.push(
            `- ${source}：image "${image}" 对应的文件不存在 → 缺少 static/${resolved.normalized}`,
          );
        }
      }

      if (errors.length > 0) {
        throw new Error(
          `[fblog-validate-og-images] 发现 ${errors.length} 篇博客的 front matter image 无效或文件不存在：\n` +
            `${errors.join('\n')}\n` +
            '请检查 front matter 的 image，或在 static/ 下放置对应文件（可使用 npm run og 生成分享图）。',
        );
      }
    },
  };
};