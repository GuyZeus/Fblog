import Link from '@docusaurus/Link';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import clsx from 'clsx';
import type {Props} from '@theme/BlogPostItem/Header/Title';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

/**
 * 文章标题（完全覆盖主题默认实现）：
 * 文章页使用 h1 + clamp() 响应式比例与深色正文色，取代默认 3rem 固定字号；
 * 非文章页场景仍保留 h2 + 链接结构。
 */
export default function BlogPostItemHeaderTitle({
  className,
}: Props): ReactNode {
  const {metadata, isBlogPostPage} = useBlogPost();
  const {permalink, title} = metadata;
  const TitleHeading = isBlogPostPage ? 'h1' : 'h2';

  return (
    <TitleHeading
      className={clsx(styles.title, className)}
      // 文章页 h1 作为视图过渡的共享元素目标（PostCard 标题 → 文章标题，见 usePostTitleTransition）
      data-post-title={isBlogPostPage ? '' : undefined}>
      {isBlogPostPage ? title : <Link to={permalink}>{title}</Link>}
    </TitleHeading>
  );
}
