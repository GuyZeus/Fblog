import Link from '@docusaurus/Link';
import {translate} from '@docusaurus/Translate';
import {usePluralForm} from '@docusaurus/theme-common';
import {useRef, type ReactNode} from 'react';
import {useDateTimeFormat} from '@site/src/utils/useDateTimeFormat';
import {usePostTitleTransition} from '@site/src/utils/usePostTitleTransition';
import {
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
} from '@site/src/components/icons';
import styles from './styles.module.css';

export type PostCardTag = {
  readonly label: string;
  readonly permalink: string;
};

export type PostCardProps = {
  title: string;
  permalink: string;
  /** ISO 字符串（BlogPostMetadata.date 序列化后的值） */
  date: string;
  description?: string;
  readingTime?: number;
  tags?: readonly PostCardTag[];
};

/**
 * 列表卡片摘要：优先取 front matter 的 description / excerpt，
 * 缺失时回退到 Docusaurus 自动生成的 description。
 */
export function getPostExcerpt(metadata: {
  readonly description: string;
  readonly frontMatter: {[key: string]: unknown};
}): string {
  const {frontMatter} = metadata;
  for (const key of ['description', 'excerpt'] as const) {
    const value = frontMatter[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return metadata.description ?? '';
}

// 与文章页 BlogPostItem/Header/Info 完全一致的阅读时长文案
function useReadingTimePlural() {
  const {selectMessage} = usePluralForm();
  return (readingTimeFloat: number) => {
    const readingTime = Math.ceil(readingTimeFloat);
    return selectMessage(
      readingTime,
      translate(
        {
          id: 'theme.blog.post.readingTime.plurals',
          description:
            'Pluralized label for "{readingTime} min read". Use as much plural forms (separated by "|") as your language support (see https://www.unicode.org/cldr/cldr-aux/charts/34/supplemental/language_plural_rules.html)',
          message: 'One min read|{readingTime} min read',
        },
        {readingTime},
      ),
    );
  };
}

/**
 * 博客列表 / 标签文章页通用文章卡片。
 * 整卡可点击（标题链接的 ::after 拉伸覆盖整张卡片），
 * 但链接的无障碍名称仍仅为文章标题。
 */
export default function PostCard({
  title,
  permalink,
  date,
  description,
  readingTime,
  tags,
}: PostCardProps): ReactNode {
  const dateTimeFormat = useDateTimeFormat({
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const readingTimePlural = useReadingTimePlural();
  const formattedDate = dateTimeFormat.format(new Date(date));
  // 标题作为「卡片 → 文章页」视图过渡的共享元素来源（见 usePostTitleTransition）
  const titleRef = useRef<HTMLHeadingElement>(null);
  const handleTitleClick = usePostTitleTransition(titleRef, permalink);

  return (
    <article className={styles.card}>
      <div className={styles.meta}>
        <span className={styles.metaItem}>
          <CalendarIcon className={styles.metaIcon} />
          <time dateTime={date}>{formattedDate}</time>
        </span>
        {typeof readingTime !== 'undefined' && (
          <span className={styles.metaItem}>
            <ClockIcon className={styles.metaIcon} />
            {readingTimePlural(readingTime)}
          </span>
        )}
      </div>

      <h2 className={styles.title} ref={titleRef}>
        <Link
          className={styles.titleLink}
          to={permalink}
          onClick={handleTitleClick}>
          {title}
        </Link>
      </h2>

      {description && <p className={styles.excerpt}>{description}</p>}

      <div className={styles.footer}>
        <div className={styles.tags}>
          {(tags ?? []).map((tag) => (
            <span className={styles.tag} key={tag.permalink}>
              {tag.label}
            </span>
          ))}
        </div>
        <span className={styles.readMore} aria-hidden="true">
          阅读全文
          <ArrowRightIcon className={styles.readMoreIcon} />
        </span>
      </div>
    </article>
  );
}
