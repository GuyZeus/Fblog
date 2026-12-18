import React, {type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import BlogPostItem from '@theme-original/BlogPostItem';
import type BlogPostItemType from '@theme/BlogPostItem';
import type {WrapperProps} from '@docusaurus/types';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import Comments from '@site/src/components/Comments';
import RelatedPosts from '@site/src/components/RelatedPosts';

type Props = WrapperProps<typeof BlogPostItemType>;

export default function BlogPostItemWrapper(props: Props): ReactNode {
  // 仅在单篇博文页（非博文列表/首页）渲染评论区与面包屑结构化数据
  const {isBlogPostPage, metadata} = useBlogPost();
  const {siteConfig} = useDocusaurusContext();
  // 站点可能部署在子路径（baseUrl 非 '/'），面包屑前两项用带 baseUrl 的绝对地址
  const homeUrl = useBaseUrl('/', {absolute: true});
  const blogUrl = useBaseUrl('/blog', {absolute: true});

  // 面包屑：首页 → 博客 → 当前文章；与内置 BlogPosting 并存，辅助搜索引擎展示层级
  const breadcrumbJsonLd = isBlogPostPage
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: '首页',
            item: homeUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: '博客',
            item: blogUrl,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: metadata.title,
            item: `${siteConfig.url}${metadata.permalink}`,
          },
        ],
      }
    : null;

  return (
    <>
      <BlogPostItem {...props} />
      {isBlogPostPage && (
        <Head>
          <script type="application/ld+json">
            {JSON.stringify(breadcrumbJsonLd)}
          </script>
        </Head>
      )}
      {isBlogPostPage && <RelatedPosts permalink={metadata.permalink} />}
      {isBlogPostPage && <Comments />}
    </>
  );
}
