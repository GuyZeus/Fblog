import {translate} from '@docusaurus/Translate';
import {usePluralForm} from '@docusaurus/theme-common';

type TagLike = {
  readonly label: string;
  readonly count: number;
};

function useBlogPostsPlural(): (count: number) => string {
  const {selectMessage} = usePluralForm();
  return (count: number) =>
    selectMessage(
      count,
      translate(
        {
          id: 'theme.blog.post.plurals',
          description:
            'Pluralized label for "{count} posts". Use as much plural forms (separated by "|") as your language support (see https://www.unicode.org/cldr/cldr-aux/charts/34/supplemental/language_plural_rules.html)',
          message: 'One post|{count} posts',
        },
        {count},
      ),
    );
}

/**
 * 标签文章页标题（如「3 篇博文 含有标签「Java」」）。
 *
 * 与 `@docusaurus/theme-common/internal` 的 `useBlogTagsPostsPageTitle` 输出一致，
 * 使用相同的翻译 id（`theme.blog.tagTitle` / `theme.blog.post.plurals`），
 * 仅依赖公开 API（`@docusaurus/Translate`、`@docusaurus/theme-common` 的 `usePluralForm`）。
 */
export function useBlogTagsPostsPageTitle(tag: TagLike): string {
  const blogPostsPlural = useBlogPostsPlural();
  return translate(
    {
      id: 'theme.blog.tagTitle',
      description: 'The title of the page for a blog tag',
      message: '{nPosts} tagged with "{tagName}"',
    },
    {nPosts: blogPostsPlural(tag.count), tagName: tag.label},
  );
}