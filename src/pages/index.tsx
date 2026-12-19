import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import Layout from '@theme/Layout';
import type {JSX} from 'react';
import styles from './index.module.css';

/* ===== 首页数据（保留原 index.html / 侧边栏全部内容） ===== */

type FeaturedPost = {
  to: string;
  title: string;
  date: string;
  excerpt: string;
  tags: string[];
};

const skills = [
  {label: '编程语言', tags: ['Java', 'JavaScript', 'HTML', 'CSS', 'SQL']},
  {label: '后端', tags: ['Spring Boot', 'MyBatis', 'MySQL', 'Redis']},
  {label: '前端', tags: ['HTML5', 'CSS3', 'JavaScript', 'Vue.js', 'Ajax']},
  {
    label: '运维 & 工具',
    tags: ['Docker', '1Panel', 'OpenResty', 'Nginx', 'Git', 'Linux'],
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

const doing = [
  {
    icon: '✍️',
    text: '运营个人博客 blog.guyzeus.top，基于 Docusaurus 构建，EdgeOne 与 GitHub Pages 双站点部署',
  },
  {
    icon: '🗂️',
    text: '运营 A-Nav 导航站 nav.guyzeus.top，纯 HTML 手写，无任何前端框架，依托 GitHub Pages 免费托管',
  },
  {icon: '🔧', text: '折腾服务器运维，1Panel / OpenResty 日常'},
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

type ContactItem = {
  icon: string;
  label: string;
  value?: string;
  to?: string;
  href?: string;
};

// 博客条目走站内链接（Link 会自动带 baseUrl），展示值在 Home() 中按当前站点动态生成；
// GitHub 条目保持外链。
const contact: ContactItem[] = [
  {icon: '🌐', label: '博客：', to: '/'},
  {icon: '💻', label: 'GitHub：', value: '@GuyZeus', href: 'https://github.com/GuyZeus'},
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

/* ===== 社交图标 ===== */

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

function BlogIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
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

      {/* Hero / 个人简介（原侧边栏 + 关于我头部） */}
      <section className={styles.hero}>
        <div className={styles.avatar}>GZ</div>
        <h1 className={styles.name}>GuyZeus</h1>
        <div className={styles.location}>
          <PinIcon />
          保定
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

      {/* 关于我（标题与列表中的 emoji 为纯装饰，对读屏隐藏） */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <span aria-hidden="true">👋</span> 关于我
        </h2>
        <p className={styles.paragraph}>
          一个软件技术专业的在读学生，也是个爱折腾的技术博主。喜欢用代码解决问题，也喜欢把踩过的坑写出来分享给别人。
        </p>

        <h2 className={styles.sectionTitle}>
          <span aria-hidden="true">🛠️</span> 技术栈
        </h2>
        {skills.map((group) => (
          <div className={styles.skillGroup} key={group.label}>
            <p className={styles.skillLabel}>{group.label}</p>
            <div className={styles.skillTags}>
              {group.tags.map((tag) => (
                <span className={styles.skillTag} key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
        ))}

        <h2 className={styles.sectionTitle}>
          <span aria-hidden="true">🚀</span> 正在做
        </h2>
        <ul className={styles.doingList}>
          {doing.map((item) => (
            <li key={item.text}>
              <span aria-hidden="true">{item.icon}</span> {item.text}
            </li>
          ))}
        </ul>

        <h2 className={styles.sectionTitle}>
          <span aria-hidden="true">🎓</span> 教育背景
        </h2>
        <div className={styles.educationGrid}>
          {education.map((edu) => (
            <a
              className={styles.eduCard}
              href={edu.url}
              target="_blank"
              rel="noopener noreferrer"
              key={edu.school}>
              <div className={styles.eduSchool}>{edu.school}</div>
              <div className={styles.eduMajor}>{edu.major}</div>
              <div className={styles.eduDate}>{edu.date}</div>
            </a>
          ))}
        </div>

        <h2 className={styles.sectionTitle}>
          <span aria-hidden="true">📮</span> 联系我
        </h2>
        <div className={styles.contactGrid}>
          {contact.map((c) =>
            c.to ? (
              <Link className={styles.contactCard} to={c.to} key={c.label}>
                <span aria-hidden="true">{c.icon}</span> {c.label}
                <span style={{fontWeight: 400}}>{siteDisplay}</span>
              </Link>
            ) : (
              <a className={styles.contactCard} href={c.href} key={c.label}>
                <span aria-hidden="true">{c.icon}</span> {c.label}
                <span style={{fontWeight: 400}}>{c.value}</span>
              </a>
            ),
          )}
        </div>
      </section>

      {/* 精选文章：由 src/plugins/featuredPosts.js 从 blog/ front matter 读取 */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <span aria-hidden="true">📝</span> 精选文章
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
