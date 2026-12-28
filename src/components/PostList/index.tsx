import type {ReactNode} from 'react';
import type {Props as BlogListPageProps} from '@theme/BlogListPage';
import PostCard, {getPostExcerpt} from '@site/src/components/PostCard';
import styles from './styles.module.css';

/** 列表页 / 标签文章页共用的单条数据结构（两页的 items 类型一致） */
export type PostListItem = BlogListPageProps['items'][number];

export type PostListProps = {
  items: readonly PostListItem[];
};

/**
 * 博客列表页（/blog）与标签文章页（/blog/tags/<tag>）共用的文章卡片列表。
 * 仅负责 <ul> 容器与 PostCard 映射，页头、分页与布局由各页面自行负责。
 */
export default function PostList({items}: PostListProps): ReactNode {
  return (
    <ul className={styles.list}>
      {items.map(({content}) => {
        const postMetadata = content.metadata;
        return (
          <li key={postMetadata.permalink}>
            <PostCard
              title={postMetadata.title}
              permalink={postMetadata.permalink}
              date={postMetadata.date}
              description={getPostExcerpt(postMetadata)}
              readingTime={postMetadata.readingTime}
              tags={postMetadata.tags}
            />
          </li>
        );
      })}
    </ul>
  );
}