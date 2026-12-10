/**
 * 首页「精选文章」数据源插件。
 *
 * Docusaurus 3.10.2 的 blog 插件不写入 globalData，自定义首页拿不到博文元数据
 * （只有 docs 插件写），因此在 allContentLoaded 阶段读取 blog 插件已加载的内容，
 * 把卡片需要的字段投影后注入本站自己的 globalData。
 */

const BLOG_PLUGIN_NAME = 'docusaurus-plugin-content-blog';

// front matter 里的纯日期按 UTC 午夜解析，统一用 UTC 取值，构建机与访客时区
// 不同也不会让首页卡片日期错一天或触发 hydration 不匹配。
function formatCardDate(date) {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return `${parsed.getUTCFullYear()}年${parsed.getUTCMonth() + 1}月${parsed.getUTCDate()}日`;
}

function isShownOnHomepage(post) {
  return (
    !post.metadata.unlisted && post.metadata.frontMatter?.draft !== true
  );
}

function isFeatured(post) {
  return post.metadata.frontMatter?.featured === true;
}

function toCard(post) {
  const {metadata} = post;
  return {
    to: metadata.permalink,
    title: metadata.title,
    date: formatCardDate(metadata.date),
    excerpt: metadata.description,
    tags: metadata.tags.map((tag) => tag.label),
  };
}

/** @type {import('@docusaurus/types').PluginFactory<{limit?: number, blogPluginId?: string}>} */
module.exports = function featuredPostsPlugin(context, options) {
  const {limit = 3, blogPluginId = 'default'} = options ?? {};

  return {
    name: 'fblog-featured-posts',
    allContentLoaded({allContent, actions}) {
      const blogContent = allContent[BLOG_PLUGIN_NAME]?.[blogPluginId];
      const posts = (blogContent?.blogPosts ?? []).filter(isShownOnHomepage);
      const featured = posts.filter(isFeatured);

      // blog 插件按日期倒序返回，故未标记 featured 时退回取最新的 limit 篇，
      // 避免新站阶段精选区整块消失。
      actions.setGlobalData({
        posts: (featured.length > 0 ? featured : posts).slice(0, limit).map(toCard),
      });
    },
  };
};
