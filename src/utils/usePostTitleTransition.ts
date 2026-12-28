import {useHistory} from '@docusaurus/router';
import {useCallback, useRef, type MouseEvent, type RefObject} from 'react';
import {flushSync} from 'react-dom';

/** 视图过渡共享元素名：列表卡片标题 ↔ 文章页标题（新旧 DOM 同一时刻各只允许一个元素携带） */
const POST_TITLE_VIEW_TRANSITION_NAME = 'post-title';

/** 文章页标题：BlogPostItem/Header/Title 在文章页渲染的 h1（带 data-post-title 标记） */
const POST_TITLE_SELECTOR = 'h1[data-post-title]';

/** 等待新路由标题进入 DOM 的最长时间；超时则不再等待（过渡按当前状态进行、后续正常完成跳转） */
const WAIT_POST_TITLE_TIMEOUT_MS = 3000;

/**
 * 等待文章页标题进入 DOM。
 * Docusaurus 的 PendingNavigation 会先异步预加载路由 chunk，再提交新页面，
 * 所以 `history.push` 之后新页面 DOM 不是同步出现的。
 */
function waitForPostTitle(timeoutMs: number): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLElement>(POST_TITLE_SELECTOR);
    if (existing) {
      resolve(existing);
      return;
    }

    let timer = 0;
    function finish(heading: HTMLElement | null) {
      observer.disconnect();
      window.clearTimeout(timer);
      resolve(heading);
    }

    const observer = new MutationObserver(() => {
      const heading = document.querySelector<HTMLElement>(POST_TITLE_SELECTOR);
      if (heading) {
        finish(heading);
      }
    });
    observer.observe(document.documentElement, {childList: true, subtree: true});
    timer = window.setTimeout(() => {
      finish(document.querySelector<HTMLElement>(POST_TITLE_SELECTOR));
    }, timeoutMs);
  });
}

/** 把焦点移到新页面标题（tabindex="-1" 使其可编程聚焦，preventScroll 避免打断滚动复位） */
function focusPostTitle(heading: HTMLElement | null): void {
  if (!heading) {
    return;
  }
  heading.setAttribute('tabindex', '-1');
  heading.focus({preventScroll: true});
}

/**
 * 文章卡片标题链接的「视图过渡 + 焦点归位」点击处理器（渐进增强）。
 *
 * - 支持 View Transitions 且未要求减少动效：把 SPA 路由更新包进 `document.startViewTransition`，
 *   点击时为来源卡片标题（`sourceRef`）临时挂上与文章页 h1 相同的 `view-transition-name`，
 *   由浏览器做「卡片标题 → 文章标题」共享元素过渡；过渡结束后移除临时名称并把焦点移到文章标题。
 * - 不支持 View Transitions / `prefers-reduced-motion: reduce`：不启动过渡，直接执行与
 *   `@docusaurus/Link` 等价的 SPA 跳转，新页面渲染后再把焦点移到文章标题。
 * - 带修饰键（Ctrl / Cmd / Shift / Alt）或非左键的点击不接管，保留浏览器原生行为（新标签页打开等）。
 */
export function usePostTitleTransition(
  sourceRef: RefObject<HTMLElement | null>,
  to: string,
): (event: MouseEvent<HTMLAnchorElement>) => void {
  const history = useHistory();
  const navigatingRef = useRef(false);

  return useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      // 修饰键 / 非左键点击交给浏览器与 Link 原生处理
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.shiftKey
      ) {
        return;
      }

      // 接管本次点击（阻止 Link 自身的 history.push），过渡/跳转统一由这里执行
      event.preventDefault();
      // 过渡或路由切换尚未完成时的重复点击（如双击卡片）直接忽略
      if (navigatingRef.current) {
        return;
      }
      navigatingRef.current = true;

      // 与 @docusaurus/Link 最终渲染的 href 完全一致（已含 baseUrl / trailingSlash 处理）
      const href = event.currentTarget.getAttribute('href') ?? to;
      const navigate = () => {
        flushSync(() => {
          history.push(href);
        });
      };

      const source = sourceRef.current;
      const canAnimate =
        typeof document.startViewTransition === 'function' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
        source !== null;

      // 降级：直接更新 DOM（等价普通 SPA 跳转），新页面渲染后归位焦点
      if (!canAnimate) {
        navigate();
        void waitForPostTitle(WAIT_POST_TITLE_TIMEOUT_MS).then((heading) => {
          navigatingRef.current = false;
          focusPostTitle(heading);
        });
        return;
      }

      // 动态列表项方案：点击时给来源卡片标题临时挂上与文章页标题相同的共享元素名
      const previousName = source.style.viewTransitionName;
      source.style.viewTransitionName = POST_TITLE_VIEW_TRANSITION_NAME;

      let updated = false;
      const cleanup = () => {
        // 过渡结束（含被跳过 / 中途再次导航）后移除临时名称，避免影响下一次过渡
        source.style.viewTransitionName = previousName;
        navigatingRef.current = false;
        focusPostTitle(document.querySelector<HTMLElement>(POST_TITLE_SELECTOR));
      };

      try {
        const transition = document.startViewTransition(() => {
          updated = true;
          navigate();
          // 返回 Promise：等新页面标题真正进入 DOM 后再让浏览器拍「新状态」快照
          return waitForPostTitle(WAIT_POST_TITLE_TIMEOUT_MS).then(() => undefined);
        });
        transition.finished.then(cleanup, cleanup);
      } catch {
        // startViewTransition 同步抛错（策略禁用等）：回退为普通 SPA 跳转
        source.style.viewTransitionName = previousName;
        if (!updated) {
          navigate();
        }
        void waitForPostTitle(WAIT_POST_TITLE_TIMEOUT_MS).then((heading) => {
          navigatingRef.current = false;
          focusPostTitle(heading);
        });
      }
    },
    [history, sourceRef, to],
  );
}