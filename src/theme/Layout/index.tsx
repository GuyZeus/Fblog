/**
 * 搜索页补 `<main>` 地标。
 *
 * `@easyops-cn/docusaurus-search-local` 的 `SearchPage` 直接渲染在 `Layout` 的
 * 内容容器内，自身没有 `<main>`，导致 axe 报 `landmark-one-main` 与 `region`。
 * 这里在 `Layout` 包装层只对搜索页（`${baseUrl}search`）把 children 包进 `<main>`，
 * 其余页面保持原样，避免与各页面已有的 `<main>` 重复。
 */
import {useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import OriginalLayout from '@theme-original/Layout';
import type {ReactNode} from 'react';

interface LayoutProps {
  children?: ReactNode;
  noFooter?: boolean;
  wrapperClassName?: string;
  title?: string;
  description?: string;
}

function normalizePath(path: string): string {
  return path.replace(/\/+$/, '') || '/';
}

export default function Layout({children, ...props}: LayoutProps): ReactNode {
  const {pathname} = useLocation();
  const searchPath = normalizePath(useBaseUrl('/search'));
  const isSearchPage = normalizePath(pathname) === searchPath;

  return (
    <OriginalLayout {...props}>
      {isSearchPage ? <main>{children}</main> : children}
    </OriginalLayout>
  );
}