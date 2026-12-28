#!/usr/bin/env node
/**
 * 构建产物体积预算检查（回归门禁）。
 *
 * 由 npm 生命周期 `postbuild` 在 `npm run build` 完成后自动执行（CI 的 Build website
 * 步骤同样触发），因此统计到的是全部最终产物（含 blog feed、search-index.json、static 拷贝）。
 * 对比四类预算：总产物体积、JS 总体积、CSS 总体积、单个 JS chunk 最大值；
 * 超出预算时只打印告警（不阻断构建）：本地用 console.warn，GitHub Actions 下额外输出
 * `::warning` 工作流注解。
 *
 * 基线（2026-12-28，P3-4 实施前根路径构建 81 个文件）：
 *   总产物 1,903,121 B / JS 947,760 B / CSS 152,650 B / 最大 JS chunk 562,644 B。
 * 阈值默认在基线之上留约 27%–38% 余量，避免日常文章更新频繁误报。
 */

const fs = require('node:fs');
const path = require('node:path');

const KiB = 1024;
const MiB = 1024 * KiB;

const DEFAULT_BUDGETS = {
  totalBytes: 2.5 * MiB,
  jsBytes: 1.2 * MiB,
  cssBytes: 200 * KiB,
  maxJsChunkBytes: 700 * KiB,
};

const METRIC_LABELS = {
  totalBytes: '总产物体积',
  jsBytes: 'JS 总体积',
  cssBytes: 'CSS 总体积',
  maxJsChunkBytes: '单个 JS chunk 最大值',
};

function collectFiles(dir) {
  const result = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...collectFiles(fullPath));
    } else if (entry.isFile()) {
      result.push({path: fullPath, size: fs.statSync(fullPath).size});
    }
  }
  return result;
}

function formatBytes(bytes) {
  if (bytes >= MiB) {
    return `${(bytes / MiB).toFixed(2)} MiB`;
  }
  if (bytes >= KiB) {
    return `${(bytes / KiB).toFixed(2)} KiB`;
  }
  return `${bytes} B`;
}

function checkBuildBudget(outDir, budgetOverrides = {}) {
  const budgets = {...DEFAULT_BUDGETS, ...budgetOverrides};
  const files = collectFiles(outDir);

  let totalBytes = 0;
  let jsBytes = 0;
  let cssBytes = 0;
  let maxJsChunk = {size: 0, path: ''};

  for (const file of files) {
    totalBytes += file.size;
    const ext = path.extname(file.path).toLowerCase();
    if (ext === '.js') {
      jsBytes += file.size;
      if (file.size > maxJsChunk.size) {
        maxJsChunk = file;
      }
    } else if (ext === '.css') {
      cssBytes += file.size;
    }
  }

  const actual = {
    totalBytes,
    jsBytes,
    cssBytes,
    maxJsChunkBytes: maxJsChunk.size,
  };

  const exceeded = Object.keys(budgets).filter(
    (key) => actual[key] > budgets[key],
  );

  return {budgets, actual, exceeded, fileCount: files.length, maxJsChunkPath: maxJsChunk.path};
}

function report(outDir, budgetOverrides) {
  const {budgets, actual, exceeded, fileCount, maxJsChunkPath} =
    checkBuildBudget(outDir, budgetOverrides);

  const summary = Object.keys(budgets)
    .map(
      (key) =>
        `${METRIC_LABELS[key]} ${formatBytes(actual[key])} / ${formatBytes(budgets[key])}`,
    )
    .join('；');
  console.log(
    `[fblog-build-budget] 产物体积（${fileCount} 个文件）：${summary}`,
  );

  for (const key of exceeded) {
    const overPercent = ((actual[key] / budgets[key] - 1) * 100).toFixed(1);
    const detail =
      key === 'maxJsChunkBytes' && maxJsChunkPath
        ? `${METRIC_LABELS[key]} ${formatBytes(actual[key])}（${path.relative(outDir, maxJsChunkPath)}）`
        : `${METRIC_LABELS[key]} ${formatBytes(actual[key])}`;
    const message = `${detail} 超过预算 ${formatBytes(budgets[key])}（+${overPercent}%，仅告警不阻断构建）`;
    console.warn(`[fblog-build-budget] ${message}`);
    if (process.env.GITHUB_ACTIONS === 'true') {
      console.log(`::warning title=Build budget exceeded::${message}`);
    }
  }

  return exceeded.length === 0;
}

if (require.main === module) {
  const outDir = path.resolve(__dirname, '..', 'build');
  if (!fs.existsSync(outDir)) {
    console.error(`[fblog-build-budget] 未找到构建产物目录：${outDir}`);
    process.exit(1);
  }
  report(outDir);
  // 超阈值仅告警，不设置非零退出码
}

module.exports = {checkBuildBudget, report, formatBytes, DEFAULT_BUDGETS};