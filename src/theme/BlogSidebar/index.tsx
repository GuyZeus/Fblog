import type {ReactNode} from 'react';
import BlogSidebarOriginal from '@theme-original/BlogSidebar';
import type {Props} from '@theme/BlogSidebar';

/**
 * 博客侧栏文案本地化（wrapper 方式复用原始实现，不改变桌面 / 移动端切换、
 * 当前文章高亮与 baseUrl 链接逻辑）。
 * 博客插件默认把侧栏标题写死为英文 "Recent posts"，这里仅替换标题文案。
 */
const SIDEBAR_TITLE_TRANSLATIONS: Record<string, string> = {
  'Recent posts': '近期文章',
};

export default function BlogSidebarWrapper({
  sidebar,
}: Props): ReactNode {
  const title = sidebar?.title;
  const localizedSidebar =
    sidebar && title && SIDEBAR_TITLE_TRANSLATIONS[title]
      ? {...sidebar, title: SIDEBAR_TITLE_TRANSLATIONS[title]}
      : sidebar;

  return <BlogSidebarOriginal sidebar={localizedSidebar} />;
}
