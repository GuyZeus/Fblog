import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import Layout from '@theme/Layout';
import type {JSX} from 'react';
import {
  ArrowUpRightIcon,
  BlogIcon,
  CodeIcon,
  CompassIcon,
  FeatherIcon,
  FileTextIcon,
  GitHubIcon,
  GlobeIcon,
  GraduationCapIcon,
  MailIcon,
  MapIcon,
  PinIcon,
  ServerIcon,
} from '@site/src/components/icons';
import styles from './index.module.css';

/* ===== 首页内容：个人介绍、技术栈、正在做与联系信息 ===== */

type FeaturedPost = {
  to: string;
  title: string;
  date: string;
  excerpt: string;
  tags: string[];
};

const skills = [
  {
    label: '编程语言',
    tags: ['Java', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'SQL'],
  },
  {label: '后端', tags: ['Spring Boot', 'MyBatis', 'MySQL', 'Redis']},
  {
    label: '前端',
    tags: ['React', 'Docusaurus', 'Vue.js', 'HTML5', 'CSS3', 'JavaScript', 'Ajax'],
  },
  {
    label: '运维 & 工具',
    tags: [
      'Docker',
      '1Panel',
      'OpenResty',
      'Nginx',
      'Node.js',
      'GitHub Actions',
      'Git',
      'Linux',
    ],
  },
];

// Person.knowsAbout 数据源：从首页技术栈去重（HTML5/CSS3 归并为 HTML/CSS）
const skillAlias: Record<string, string> = {HTML5: 'HTML', CSS3: 'CSS'};
const knowsAbout = Array.from(
  new Set(
    skills.flatMap((group) =>
      group.tags.map((tag) => skillAlias[tag] ?? tag),
    ),
  ),
);

const doingIcons = {
  blog: FeatherIcon,
  nav: MapIcon,
  ops: ServerIcon,
} as const;

const doing: {icon: keyof typeof doingIcons; text: string}[] = [
  {
    icon: 'blog',
    text: '运营个人博客 blog.guyzeus.top，基于 Docusaurus 3.10.2 + React 19 + TypeScript 构建，EdgeOne 与 GitHub Pages 双站点部署',
  },
  {
    icon: 'nav',
    text: '运营 A-Nav 导航站 nav.guyzeus.top，Aurora Glass 极光玻璃主题，单文件静态 HTML、零运行时依赖，EdgeOne 主站 + GitHub Pages 镜像',
  },
  {icon: 'ops', text: '折腾服务器运维，1Panel / OpenResty 日常'},
];

const education = [
  {
    school: '苏州百年职业学院',
    major: '软件技术专业',
    date: '2025 - 至今',
    url: 'https://www.scc.edu.cn/',
  },
  {
    school: '南京信息工程大学',
    major: '软件工程专业',
    date: '2028 - 至今',
    url: 'http://www.nuist.edu.cn/',
  },
];

const contactIcons = {
  globe: GlobeIcon,
  github: GitHubIcon,
} as const;

type ContactItem = {
  icon: keyof typeof contactIcons;
  label: string;
  value?: string;
  to?: string;
  href?: string;
};

// 博客条目走站内链接（Link 会自动带 baseUrl），展示值在 Home() 中按当前站点动态生成；
// GitHub 条目保持外链。
const contact: ContactItem[] = [
  {icon: 'globe', label: '博客：', to: '/'},
  {
    icon: 'github',
    label: 'GitHub：',
    value: '@GuyZeus',
    href: 'https://github.com/GuyZeus',
  },
];

/* ===== 结构化数据（JSON-LD），提升 SEO 收录与富媒体展示 ===== */
// siteBase 由 siteConfig.url + siteConfig.baseUrl 去掉末尾斜杠得到：
// 主站为 https://blog.guyzeus.top，GitHub Pages 子路径站点为 https://guyzeus.github.io/Fblog
function buildJsonLd(siteBase: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteBase}/#website`,
        url: siteBase,
        name: "GuyZeus's Blog",
        description:
          '分享 Java、Spring Boot、前端、Docker、服务器运维等实践经验与踩坑记录。',
        inLanguage: 'zh-CN',
      },
      {
        '@type': 'Person',
        '@id': `${siteBase}/#person`,
        name: 'GuyZeus',
        // 身份表述来自 blog/authors.yml 的 title
        jobTitle: '软件技术专业在读学生 · 技术博主',
        url: siteBase,
        sameAs: ['https://github.com/GuyZeus'],
        knowsAbout,
      },
    ],
  };
}

/* ===== 页面 ===== */

export default function Home(): JSX.Element {
  const {posts} = usePluginData('fblog-featured-posts', 'default', {
    failfast: true,
  }) as {posts: FeaturedPost[]};
  const {siteConfig} = useDocusaurusContext();
  const siteBase = `${siteConfig.url}${siteConfig.baseUrl}`.replace(/\/+$/, '');
  // 联系卡片里的博客展示值：主站显示 blog.guyzeus.top，GitHub Pages 显示 guyzeus.github.io/Fblog
  const siteDisplay = siteBase.replace(/^https?:\/\//, '');
  const jsonLd = buildJsonLd(siteBase);

  return (
    <Layout>
      <main>
        {/* 结构化数据：搜索引擎 / 富媒体卡片使用 */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}}
        />

        {/* Hero / 个人简介（简介全文只在此处出现一次） */}
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.avatarRing}>
            <div className={styles.avatar} aria-hidden="true">
              GZ
            </div>
          </div>
          <h1 className={styles.name} id="hero-title">
            GuyZeus
          </h1>
          <div className={styles.location}>
            <PinIcon className={styles.locationIcon} />
            苏州
          </div>
          <p className={styles.bio}>
            一个软件技术专业的在读学生，也是个爱折腾的技术博主。喜欢用代码解决问题，也喜欢把踩过的坑写出来分享给别人。
          </p>
          <div className={styles.socials}>
            <a
              className={styles.socialBtn}
              href="https://github.com/GuyZeus"
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub"
              aria-label="GitHub">
              <GitHubIcon />
            </a>
            <Link
              className={styles.socialBtn}
              to="/"
              title="博客"
              aria-label="博客">
              <BlogIcon />
            </Link>
          </div>
        </section>

        {/* 技术栈：桌面端两列卡片，窄屏单列 */}
        <section
          className={styles.section}
          aria-labelledby="skills-title">
          <h2 className={styles.sectionTitle} id="skills-title">
            <CodeIcon className={styles.sectionIcon} />
            <span>技术栈</span>
          </h2>
          <div className={styles.skillGrid}>
            {skills.map((group) => (
              <div className={styles.skillGroup} key={group.label}>
                <h3 className={styles.skillLabel}>{group.label}</h3>
                <div className={styles.skillTags}>
                  {group.tags.map((tag) => (
                    <span className={styles.skillTag} key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 正在做 */}
        <section
          className={styles.section}
          aria-labelledby="doing-title">
          <h2 className={styles.sectionTitle} id="doing-title">
            <CompassIcon className={styles.sectionIcon} />
            <span>正在做</span>
          </h2>
          <ul className={styles.doingList}>
            {doing.map((item) => {
              const Icon = doingIcons[item.icon];
              return (
                <li key={item.text}>
                  <span className={styles.iconBadge} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className={styles.doingText}>{item.text}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 教育背景 */}
        <section
          className={styles.section}
          aria-labelledby="education-title">
          <h2 className={styles.sectionTitle} id="education-title">
            <GraduationCapIcon className={styles.sectionIcon} />
            <span>教育背景</span>
          </h2>
          <div className={styles.educationGrid}>
            {education.map((edu) => (
              <a
                className={styles.eduCard}
                href={edu.url}
                target="_blank"
                rel="noopener noreferrer"
                key={edu.school}>
                <div className={styles.eduBody}>
                  <div className={styles.eduSchool}>{edu.school}</div>
                  <div className={styles.eduMajor}>{edu.major}</div>
                  <div className={styles.eduDate}>{edu.date}</div>
                </div>
                <ArrowUpRightIcon className={styles.externalIcon} />
              </a>
            ))}
          </div>
        </section>

        {/* 联系我 */}
        <section
          className={styles.section}
          aria-labelledby="contact-title">
          <h2 className={styles.sectionTitle} id="contact-title">
            <MailIcon className={styles.sectionIcon} />
            <span>联系我</span>
          </h2>
          <div className={styles.contactGrid}>
            {contact.map((c) => {
              const Icon = contactIcons[c.icon];
              const value = c.to ? siteDisplay : c.value;
              return c.to ? (
                <Link className={styles.contactCard} to={c.to} key={c.label}>
                  <span className={styles.iconBadge} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className={styles.contactBody}>
                    <span className={styles.contactLabel}>{c.label}</span>
                    <span className={styles.contactValue}>{value}</span>
                  </span>
                </Link>
              ) : (
                <a className={styles.contactCard} href={c.href} key={c.label}>
                  <span className={styles.iconBadge} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className={styles.contactBody}>
                    <span className={styles.contactLabel}>{c.label}</span>
                    <span className={styles.contactValue}>{value}</span>
                  </span>
                  <ArrowUpRightIcon className={styles.externalIcon} />
                </a>
              );
            })}
          </div>
        </section>

        {/* 精选文章：由 src/plugins/featuredPosts.js 从 blog/ front matter 读取 */}
        <section
          className={`${styles.section} ${styles.featuredSection}`}
          aria-labelledby="featured-title">
          <h2 className={styles.sectionTitle} id="featured-title">
            <FileTextIcon className={styles.sectionIcon} />
            <span>精选文章</span>
          </h2>
          <div className={styles.postGrid}>
            {posts.map((post) => (
              <Link className={styles.postCard} to={post.to} key={post.to}>
                <div className={styles.postDate}>{post.date}</div>
                <div className={styles.postTitle}>{post.title}</div>
                <p className={styles.postExcerpt}>{post.excerpt}</p>
                <div className={styles.postTags}>
                  {post.tags.map((tag) => (
                    <span className={styles.postTag} key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </Layout>
  );
}
