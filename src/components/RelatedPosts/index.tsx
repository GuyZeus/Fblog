import Link from '@docusaurus/Link';
import {usePluginData} from '@docusaurus/useGlobalData';
import type {JSX} from 'react';
import styles from './styles.module.css';

type RelatedPost = {
  to: string;
  title: string;
  date: string;
  tags: string[];
};

type RelatedPostsData = {
  relatedByPermalink: Record<string, RelatedPost[]>;
};

type Props = {
  permalink: string;
};

/**
 * 文章页「相关文章」区块。
 * 数据由 src/plugins/relatedPosts.js 在构建期按标签重叠度计算；
 * 没有相关文章时不渲染任何内容。
 * 整张卡片可点击（伪元素拉伸覆盖），但链接文字保持为文章标题本身。
 */
export default function RelatedPosts({permalink}: Props): JSX.Element | null {
  const data = usePluginData('fblog-related-posts', 'default', {
    failfast: true,
  }) as RelatedPostsData;
  const posts = data.relatedByPermalink?.[permalink] ?? [];

  if (posts.length === 0) {
    return null;
  }

  return (
    <div className={styles.container}>
      <section className={styles.wrap} aria-labelledby="related-posts-title">
        <h2 className={styles.title} id="related-posts-title">
          相关文章
        </h2>
        <ul className={styles.grid}>
          {posts.map((post) => (
            <li key={post.to}>
              <article className={styles.card}>
                <div className={styles.date}>{post.date}</div>
                <Link className={styles.cardTitle} to={post.to}>
                  {post.title}
                </Link>
                {post.tags.length > 0 && (
                  <div className={styles.tags}>
                    {post.tags.map((tag) => (
                      <span className={styles.tag} key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
