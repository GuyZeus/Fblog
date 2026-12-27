import {type ReactNode, useEffect} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

/**
 * 藏掉「标签」聚合云页面：访问 /blog/tags 时直接跳回博客列表。
 * 博文内的单标签文章页（/blog/tags/<某标签>）不受影响，标签功能照常可用。
 * 跳转目标需带 baseUrl（根路径为 /blog，GitHub Pages 子路径为 /Fblog/blog）。
 *
 * 不使用 react-router 的 <Redirect>（react-router v5 专属 API，Docusaurus v4 将升级
 * React Router 并移除它），改用浏览器原生跳转：服务端渲染输出空内容，客户端挂载后
 * 立刻 window.location.replace，行为与原先的声明式重定向一致（不留历史记录）。
 */
export default function BlogTagsListPageWrapper(): ReactNode {
  const blogUrl = useBaseUrl('/blog');

  useEffect(() => {
    window.location.replace(blogUrl);
  }, [blogUrl]);

  return null;
}