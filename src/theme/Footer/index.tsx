import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useThemeConfig} from '@docusaurus/theme-common';
import type {JSX} from 'react';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BlogIcon,
  ClockIcon,
  CompassIcon,
  GitHubIcon,
  RssIcon,
} from '@site/src/components/icons';
import styles from './styles.module.css';

type FooterLinkItem = {
  label?: string;
  to?: string;
  href?: string;
  className?: string;
  [key: string]: unknown;
};

type FooterColumn = {
  title?: string;
  items?: FooterLinkItem[];
};

type IconComponent = (props: {className?: string}) => JSX.Element;

const linkIcons: Record<string, IconComponent> = {
  全部文章: BlogIcon,
  归档: ClockIcon,
  RSS: RssIcon,
  'A-Nav 导航站': CompassIcon,
  GitHub: GitHubIcon,
};

const externalPattern = /^https?:\/\//;

function FooterLink({item}: {item: FooterLinkItem}): JSX.Element | null {
  const {label, to, href, className} = item;
  if (!label) {
    return null;
  }
  const Icon = linkIcons[label];
  const content = (
    <>
      {Icon ? (
        <Icon className={styles.linkIcon} />
      ) : (
        <span className={styles.linkBullet} aria-hidden="true" />
      )}
      <span>{label}</span>
      {href && externalPattern.test(href) && (
        <ArrowUpRightIcon className={styles.externalIcon} />
      )}
    </>
  );
  const linkClassName = className
    ? `${styles.link} ${className}`
    : styles.link;

  if (href) {
    return (
      <Link className={linkClassName} href={href}>
        {content}
      </Link>
    );
  }
  if (to) {
    return (
      <Link className={linkClassName} to={to}>
        {content}
      </Link>
    );
  }
  return <span className={linkClassName}>{content}</span>;
}

function scrollToTop(): void {
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  window.scrollTo({top: 0, behavior: reduceMotion ? 'auto' : 'smooth'});
}

export default function Footer(): JSX.Element | null {
  const {footer} = useThemeConfig();
  const {siteConfig} = useDocusaurusContext();
  const rssHref = useBaseUrl('/blog/rss.xml');
  if (!footer) {
    return null;
  }
  const columns = (footer.links ?? []) as unknown as FooterColumn[];
  const {copyright} = footer;

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <Link
              to="/"
              className={styles.brandLink}
              aria-label={`${siteConfig.title} 首页`}>
              <span className={styles.brandMark} aria-hidden="true">
                GZ
              </span>
              <span className={styles.brandCopy}>
                <span className={styles.brandName}>{siteConfig.title}</span>
                <span className={styles.brandSub}>技术博客 · 记录与分享</span>
              </span>
            </Link>
            <p className={styles.tagline}>{siteConfig.tagline}</p>
            <div className={styles.socials}>
              <a
                className={styles.socialBtn}
                href="https://github.com/GuyZeus"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub">
                <GitHubIcon className={styles.socialIcon} />
              </a>
              <a
                className={styles.socialBtn}
                href={rssHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="RSS 订阅">
                <RssIcon className={styles.socialIcon} />
              </a>
            </div>
          </div>

          {columns.length > 0 && (
            <nav className={styles.columns} aria-label="页脚导航">
              {columns.map((column, index) => (
                <div className={styles.column} key={column.title ?? index}>
                  {column.title && (
                    <h2 className={styles.columnTitle}>{column.title}</h2>
                  )}
                  <ul className={styles.linkList}>
                    {(column.items ?? []).map((item, itemIndex) => (
                      <li className={styles.linkItem} key={itemIndex}>
                        <FooterLink item={item} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          )}
        </div>

        <div className={styles.bottom}>
          {copyright && <p className={styles.copyright}>{copyright}</p>}
          <div className={styles.bottomMeta}>
            <span className={styles.builtWith}>Built with Docusaurus</span>
            <span className={styles.separator} aria-hidden="true">
              ·
            </span>
            <button type="button" className={styles.toTop} onClick={scrollToTop}>
              回到顶部
              <ArrowRightIcon className={styles.toTopIcon} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}