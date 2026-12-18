import {type ReactNode} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Redirect} from 'react-router-dom';

/**
 * 藏掉「标签」聚合云页面：访问 /blog/tags 时直接跳回博客列表。
 * 博文内的单标签文章页（/blog/tags/<某标签>）不受影响，标签功能照常可用。
 * 跳转目标需带 baseUrl（根路径为 /blog，GitHub Pages 子路径为 /Fblog/blog）。
 */
export default function BlogTagsListPageWrapper(): ReactNode {
  const blogUrl = useBaseUrl('/blog');
  return <Redirect to={blogUrl} />;
}
