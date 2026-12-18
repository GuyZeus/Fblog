/**
 * robots.txt 构建期生成插件。
 *
 * Sitemap 地址需要随站点配置变化：EdgeOne 主站为根路径（https://blog.guyzeus.top/），
 * GitHub Pages 站点位于 /Fblog/ 子路径（https://guyzeus.github.io/Fblog/）。
 * 因此不再保留静态文件 static/robots.txt，而是在 postBuild 阶段按最终的
 * siteConfig.url + siteConfig.baseUrl 写出到构建产物根目录。
 */

const fs = require('node:fs/promises');
const path = require('node:path');

/** @type {import('@docusaurus/types').PluginFactory<Record<string, never>>} */
module.exports = function robotsPlugin(context) {
  const {siteConfig, outDir} = context;

  return {
    name: 'fblog-robots',
    async postBuild() {
      const sitemapUrl = `${siteConfig.url}${siteConfig.baseUrl}sitemap.xml`;
      // 与原先静态文件保持一致：LF 换行，末尾带换行符
      const content = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
      await fs.writeFile(path.join(outDir, 'robots.txt'), content, 'utf8');
    },
  };
};
