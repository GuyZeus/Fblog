/**
 * 「相关文章」数据源插件。
 *
 * 在 allContentLoaded 阶段读取 blog 插件已加载的博文元数据，按共享标签数为每篇文章挑选
 * 相关文章，投影后注入本站 globalData，供 src/components/RelatedPosts 在文章页渲染。
 *
 * 规则：
 * - 候选与当前文章都排除 unlisted / draft；
 * - 标签身份以 tag.permalink 为准（同一标签页路由即同一标签），展示文案取文章自身的 tag.label；
 * - 排序：共享标签数降序 → 日期新者在前 → permalink 升序兜底
 *   （现有三篇文章日期相同，同分同日期时必须给出与构建机 glob 读文件顺序无关的确定性顺序）；
 * - 共享 0 个标签的其它公开文章仍按日期排在最后，保证存在其它公开文章时区块不空缺。
 */

const BLOG_PLUGIN_NAME = 'docusaurus-plugin-content-blog';

function parseDate(date) {
  const parsed = date instanceof Date ? date : new Date(date);
  return parsed;
}

function timestampOf(date) {
  const time = parseDate(date).getTime();
  return Number.isNaN(time) ? 0 : time;
}

// 与 src/plugins/featuredPosts.js 的 formatCardDate 保持一致：UTC 取值，首页卡片同款文案
function formatCardDate(date) {
  const parsed = parseDate(date);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return `${parsed.getUTCFullYear()}年${parsed.getUTCMonth() + 1}月${parsed.getUTCDate()}日`;
}

function isPublicPost(post) {
  return !post.metadata.unlisted && post.metadata.frontMatter?.draft !== true;
}

function tagKeysOf(post) {
  return new Set((post.metadata.tags ?? []).map((tag) => tag.permalink));
}

function countSharedTags(a, b) {
  let count = 0;
  for (const key of a) {
    if (b.has(key)) {
      count += 1;
    }
  }
  return count;
}

function compareCandidates(a, b) {
  if (a.score !== b.score) {
    return b.score - a.score;
  }
  if (a.time !== b.time) {
    return b.time - a.time;
  }
  const pa = a.post.metadata.permalink;
  const pb = b.post.metadata.permalink;
  if (pa === pb) {
    return 0;
  }
  return pa < pb ? -1 : 1;
}

function toCard(post) {
  const {metadata} = post;
  return {
    to: metadata.permalink,
    title: metadata.title,
    date: formatCardDate(metadata.date),
    tags: (metadata.tags ?? []).map((tag) => tag.label),
  };
}

/** @type {import('@docusaurus/types').PluginFactory<{limit?: number, blogPluginId?: string}>} */
module.exports = function relatedPostsPlugin(context, options) {
  const {limit = 2, blogPluginId = 'default'} = options ?? {};

  return {
    name: 'fblog-related-posts',
    allContentLoaded({allContent, actions}) {
      const blogContent = allContent[BLOG_PLUGIN_NAME]?.[blogPluginId];
      const posts = (blogContent?.blogPosts ?? []).filter(isPublicPost);
      const tagKeys = new Map(posts.map((post) => [post, tagKeysOf(post)]));

      /** @type {Record<string, ReturnType<typeof toCard>[]>} */
      const relatedByPermalink = {};
      for (const post of posts) {
        const ownTags = tagKeys.get(post);
        relatedByPermalink[post.metadata.permalink] = posts
          .filter((other) => other !== post)
          .map((other) => ({
            post: other,
            score: countSharedTags(ownTags, tagKeys.get(other)),
            time: timestampOf(other.metadata.date),
          }))
          .sort(compareCandidates)
          .slice(0, limit)
          .map((candidate) => toCard(candidate.post));
      }

      actions.setGlobalData({relatedByPermalink});
    },
  };
};
