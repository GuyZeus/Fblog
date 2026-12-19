import Link from '@docusaurus/Link';
import Translate from '@docusaurus/Translate';
import {
  HtmlClassNameProvider,
  PageMetadata,
  ThemeClassNames,
} from '@docusaurus/theme-common';
import {useBlogTagsPostsPageTitle} from '@docusaurus/theme-common/internal';
import BlogLayout from '@theme/BlogLayout';
import BlogListPaginator from '@theme/BlogListPaginator';
import Unlisted from '@theme/ContentVisibility/Unlisted';
import SearchMetadata from '@theme/SearchMetadata';
import type {Props} from '@theme/BlogTagsPostsPage';
import type {ReactNode} from 'react';
import PostCard, {getPostExcerpt} from '@site/src/components/PostCard';
import {ArrowLeftIcon} from '@site/src/components/icons';
import styles from './styles.module.css';

function BlogTagsPostsPageMetadata({tag}: Pick<Props, 'tag'>): ReactNode {
  const title = useBlogTagsPostsPageTitle(tag);
  return (
    <>
      <PageMetadata title={title} description={tag.description} />
      <SearchMetadata tag="blog_tags_posts" />
    </>
  );
}

function BlogTagsPostsPageContent({
  tag,
  items,
  sidebar,
  listMetadata,
}: Props): ReactNode {
  const title = useBlogTagsPostsPageTitle(tag);

  return (
    <BlogLayout sidebar={sidebar}>
      {tag.unlisted && <Unlisted />}

      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        {tag.description && (
          <p className={styles.description}>{tag.description}</p>
        )}
        <Link className={styles.allTagsLink} href={tag.allTagsPath}>
          <ArrowLeftIcon className={styles.allTagsIcon} />
          <Translate
            id="theme.tags.tagsPageLink"
            description="The label of the link targeting the tag list page">
            View All Tags
          </Translate>
        </Link>
      </header>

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

      <BlogListPaginator metadata={listMetadata} />
    </BlogLayout>
  );
}

export default function BlogTagsPostsPage(props: Props): ReactNode {
  return (
    <HtmlClassNameProvider
      className={`${ThemeClassNames.wrapper.blogPages} ${ThemeClassNames.page.blogTagPostListPage}`}>
      <BlogTagsPostsPageMetadata tag={props.tag} />
      <BlogTagsPostsPageContent {...props} />
    </HtmlClassNameProvider>
  );
}
