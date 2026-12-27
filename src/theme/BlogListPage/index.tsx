import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {
  HtmlClassNameProvider,
  PageMetadata,
  ThemeClassNames,
} from '@docusaurus/theme-common';
import BlogLayout from '@theme/BlogLayout';
import BlogListPaginator from '@theme/BlogListPaginator';
import BlogListPageStructuredData from '@theme/BlogListPage/StructuredData';
import SearchMetadata from '@theme/SearchMetadata';
import type {Props} from '@theme/BlogListPage';
import type {ReactNode} from 'react';
import PostList from '@site/src/components/PostList';
import {RssIcon} from '@site/src/components/icons';
import styles from './styles.module.css';

/** 列表页主标题：首页「博客」，翻页后「博客 · 第 N 页」 */
function getListPageTitle(page: number): string {
  return page > 1 ? `博客 · 第 ${page} 页` : '博客';
}

function BlogListPageMetadata({
  metadata,
}: Pick<Props, 'metadata'>): ReactNode {
  const {
    siteConfig: {title: siteTitle, tagline},
  } = useDocusaurusContext();
  const {blogDescription, blogTitle, permalink, page} = metadata;
  const isBlogOnlyMode = permalink === '/';
  const title = isBlogOnlyMode ? siteTitle : getListPageTitle(page);
  const description =
    blogDescription && blogDescription !== blogTitle
      ? blogDescription
      : tagline;
  return (
    <>
      <PageMetadata title={title} description={description} />
      <SearchMetadata tag="blog_posts_list" />
    </>
  );
}

function BlogListPageContent({
  metadata,
  items,
  sidebar,
}: Props): ReactNode {
  const {
    siteConfig: {tagline},
  } = useDocusaurusContext();
  const rssHref = useBaseUrl('/blog/rss.xml');
  const title = getListPageTitle(metadata.page);

  return (
    <BlogLayout sidebar={sidebar}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{title}</h1>
          <a
            className={styles.rssLink}
            href={rssHref}
            title="RSS 订阅"
            aria-label="RSS 订阅">
            <RssIcon className={styles.rssIcon} />
            <span>RSS</span>
          </a>
        </div>
        <p className={styles.subtitle}>{tagline}</p>
      </header>

      <PostList items={items} />

      <BlogListPaginator metadata={metadata} />
    </BlogLayout>
  );
}

export default function BlogListPage(props: Props): ReactNode {
  return (
    <HtmlClassNameProvider
      className={`${ThemeClassNames.wrapper.blogPages} ${ThemeClassNames.page.blogListPage}`}>
      <BlogListPageMetadata metadata={props.metadata} />
      <BlogListPageStructuredData {...props} />
      <BlogListPageContent {...props} />
    </HtmlClassNameProvider>
  );
}
