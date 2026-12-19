import {translate} from '@docusaurus/Translate';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import {usePluralForm} from '@docusaurus/theme-common';
import {useDateTimeFormat} from '@docusaurus/theme-common/internal';
import clsx from 'clsx';
import type {Props} from '@theme/BlogPostItem/Header/Info';
import type {ReactNode} from 'react';
import {CalendarIcon, ClockIcon} from '@site/src/components/icons';
import styles from './styles.module.css';

// 与主题默认实现完全一致的阅读时长文案 / 复数处理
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

function ReadingTime({readingTime}: {readingTime: number}): ReactNode {
  const readingTimePlural = useReadingTimePlural();
  return <>{readingTimePlural(readingTime)}</>;
}

/**
 * 文章元信息行（完全覆盖主题默认实现）：日期 + 阅读时长分组展示，
 * 日期格式与阅读时长文案与默认主题保持完全一致，仅补充图标与排版。
 */
export default function BlogPostItemHeaderInfo({
  className,
}: Props): ReactNode {
  const {metadata} = useBlogPost();
  const {date, readingTime} = metadata;
  const dateTimeFormat = useDateTimeFormat({
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const formatDate = (blogDate: string) =>
    dateTimeFormat.format(new Date(blogDate));

  return (
    <div className={clsx(styles.container, 'margin-vert--md', className)}>
      <span className={styles.metaItem}>
        <CalendarIcon className={styles.icon} />
        <time dateTime={date}>{formatDate(date)}</time>
      </span>
      {typeof readingTime !== 'undefined' && (
        <span className={styles.metaItem}>
          <ClockIcon className={styles.icon} />
          <ReadingTime readingTime={readingTime} />
        </span>
      )}
    </div>
  );
}
