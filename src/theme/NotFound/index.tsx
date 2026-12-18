import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import type {JSX} from 'react';
import styles from './styles.module.css';

/**
 * 自定义 404 页：替换 Docusaurus 默认的 @theme/NotFound 模板，
 * 为任意不存在的路径（* 通配路由）给出中文说明与站内常用入口。
 * 入口均为现有路由（onBrokenLinks = 'throw' 会校验）。
 *
 * 注：不通过 src/pages/404.tsx 实现——它只注册 /404 单一页面路由，
 * 任意未知路径在客户端仍会落入 * 路由展示默认模板（且 /404.html 水合时整页重复）。
 */
export default function NotFound(): JSX.Element {
  return (
    <Layout
      title="页面未找到"
      description="访问的页面不存在，可返回首页、浏览博客或使用站内搜索。">
      <main className={styles.wrap}>
        <p className={styles.code} aria-hidden="true">
          404
        </p>
        <h1 className={styles.title}>页面未找到</h1>
        <p className={styles.text}>
          你访问的页面不存在，可能已被移动或删除。可以试试从下面的入口继续浏览：
        </p>
        <nav className={styles.actions} aria-label="常用入口">
          <Link className={styles.primary} to="/">
            返回首页
          </Link>
          <Link className={styles.secondary} to="/blog">
            浏览博客
          </Link>
          <Link className={styles.secondary} to="/search">
            站内搜索
          </Link>
        </nav>
      </main>
    </Layout>
  );
}
