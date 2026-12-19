import Link from '@docusaurus/Link';
import {translate} from '@docusaurus/Translate';
import {PageMetadata} from '@docusaurus/theme-common';
import {useDateTimeFormat} from '@docusaurus/theme-common/internal';
import Layout from '@theme/Layout';
import type {Props} from '@theme/BlogArchivePage';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

type ArchivePost = Props['archive']['blogPosts'][number];

type YearGroup = {
  year: string;
  posts: ArchivePost[];
};

// 与主题默认实现一致：按年份分组，同一年内保持与 archive.blogPosts 一致的展示顺序
function listPostsByYears(blogPosts: readonly ArchivePost[]): YearGroup[] {
  const postsByYear = blogPosts.reduce((posts, post) => {
    const year = post.metadata.date.split('-')[0] ?? '';
    const yearPosts = posts.get(year) ?? [];
    return posts.set(year, [post, ...yearPosts]);
  }, new Map<string, ArchivePost[]>());
  return Array.from(postsByYear, ([year, posts]) => ({
    year,
    posts,
  }));
}

function Year({year, posts}: YearGroup): ReactNode {
  const dateTimeFormat = useDateTimeFormat({
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const formatDate = (date: string | Date) =>
    dateTimeFormat.format(new Date(date));

  return (
    <section className={styles.yearSection} aria-labelledby={year}>
      <h2 className={styles.yearTitle} id={year}>
        {year}
      </h2>
      <ul className={styles.list}>
        {posts.map((post) => (
          <li key={post.metadata.permalink}>
            <Link className={styles.itemLink} to={post.metadata.permalink}>
              <time className={styles.itemDate} dateTime={post.metadata.date}>
                {formatDate(post.metadata.date)}
              </time>
              <span className={styles.itemTitle}>{post.metadata.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function BlogArchivePage({archive}: Props): ReactNode {
  const title = translate({
    id: 'theme.blog.archive.title',
    message: 'Archive',
    description: 'The page & hero title of the blog archive page',
  });
  const description = translate({
    id: 'theme.blog.archive.description',
    message: 'Archive',
    description: 'The page & hero description of the blog archive page',
  });
  const years = listPostsByYears(archive.blogPosts);

  return (
    <>
      <PageMetadata title={title} description={description} />
      <Layout>
        <div className={styles.page}>
          <header className={styles.header}>
            <h1 className={styles.title}>{title}</h1>
            {description && description !== title && (
              <p className={styles.subtitle}>{description}</p>
            )}
          </header>
          <main>
            {years.map(({year, posts}) => (
              <Year year={year} posts={posts} key={year} />
            ))}
          </main>
        </div>
      </Layout>
    </>
  );
}
