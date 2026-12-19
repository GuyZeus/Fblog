import React, {useEffect, useRef, useState} from 'react';
import Giscus from '@giscus/react';
import { useColorMode } from '@docusaurus/theme-common';
import useIsBrowser from '@docusaurus/useIsBrowser';

/**
 * Giscus 评论区组件（基于 GitHub Discussions）。
 * 仅渲染于单篇博文页（由 BlogPostItem 包装层控制）。
 *
 * 配置对应 giscus.app 向导输出（仓库 GuyZeus/Fblog，分类 Q&A）。
 * theme 跟随 Docusaurus 明暗模式（useColorMode），比 preferred_color_scheme
 * 更贴合站点主题切换。
 *
 * 按需挂载：评论容器进入视口（提前 200px）后才挂载 Giscus，避免文章页初始就加载
 * 第三方 iframe 与脚本；挂载后单向保持，不再卸载。环境不支持 IntersectionObserver
 * 时降级为立即挂载。
 */
export default function Comments(): React.JSX.Element | null {
  const isBrowser = useIsBrowser();
  const { colorMode } = useColorMode();
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // 所有 hooks 必须在 if (!isBrowser) return null 之前，保持 hooks 顺序稳定
  useEffect(() => {
    if (!isBrowser) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      {rootMargin: '200px 0px'},
    );
    io.observe(node);
    return () => io.disconnect();
  }, [isBrowser]);

  if (!isBrowser) {
    return null;
  }

  return (
    <div className="gz-comments" ref={ref}>
      {visible && (
        <Giscus
          repo="GuyZeus/Fblog"
          repoId="R_kgDOTgL5sg"
          category="Q&A"
          categoryId="DIC_kwDOTgL5ss4DDxsh"
          mapping="pathname"
          reactionsEnabled="1"
          emitMetadata="0"
          inputPosition="bottom"
          theme={colorMode === 'dark' ? 'transparent_dark' : 'light'}
          lang="zh-CN"
          loading="lazy"
        />
      )}
    </div>
  );
}
