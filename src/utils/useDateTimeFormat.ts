import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

/**
 * 日期格式化 Hook。
 *
 * 与 `@docusaurus/theme-common/internal` 的 `useDateTimeFormat` 行为一致
 * （按当前语言 + `localeConfigs[currentLocale].calendar` 创建 Intl.DateTimeFormat），
 * 但只依赖公开 API `@docusaurus/useDocusaurusContext`，避免依赖内部路径
 * 在 Docusaurus v4 中变动。
 */
export function useDateTimeFormat(
  options: Intl.DateTimeFormatOptions = {},
): Intl.DateTimeFormat {
  const {
    i18n: {currentLocale, localeConfigs},
  } = useDocusaurusContext();
  const calendar = localeConfigs[currentLocale]?.calendar;
  return new Intl.DateTimeFormat(currentLocale, {
    calendar,
    ...options,
  });
}