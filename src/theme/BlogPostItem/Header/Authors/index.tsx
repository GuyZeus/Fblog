import Link from '@docusaurus/Link';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import clsx from 'clsx';
import type {Props} from '@theme/BlogPostItem/Header/Authors';
import type {ReactNode} from 'react';
import styles from './styles.module.css';

// 无头像图片时用渐变圆形首字母头像（GuyZeus → GZ）
function getAuthorInitials(name?: string): string {
  if (!name) {
    return 'GZ';
  }
  const uppercase = name.match(/[A-Z]/g);
  if (uppercase && uppercase.length >= 2) {
    return `${uppercase[0]}${uppercase[1]}`;
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * 作者信息行（完全覆盖主题默认实现）：
 * GZ 渐变圆形头像 + 作者名（保留原链接与外部链接属性）+ 身份 title。
 */
export default function BlogPostItemHeaderAuthors({
  className,
}: Props): ReactNode {
  const {
    metadata: {authors},
    assets,
  } = useBlogPost();

  if (authors.length === 0) {
    return null;
  }

  return (
    <div
      className={clsx(
        'margin-top--md margin-bottom--sm',
        styles.authors,
        className,
      )}>
      {authors.map((author, idx) => {
        const {name, title, url, email, page} = author;
        const imageURL = assets.authorsImageUrls[idx] ?? author.imageURL;
        const link =
          page?.permalink || url || (email ? `mailto:${email}` : undefined);
        return (
          <div className={styles.author} key={idx}>
            {imageURL ? (
              <img
                className={styles.avatarImage}
                src={imageURL}
                alt=""
                aria-hidden="true"
              />
            ) : (
              <span className={styles.avatar} aria-hidden="true">
                {getAuthorInitials(name)}
              </span>
            )}
            <div className={styles.info}>
              {name && (
                <Link className={styles.nameLink} href={link}>
                  <span translate="no">{name}</span>
                </Link>
              )}
              {title && (
                <small className={styles.role} title={title}>
                  {title}
                </small>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
