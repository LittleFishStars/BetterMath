/**
 * 素材采集：用本地 chromium 打开 dev server，截图 + 录屏。
 *
 * 输出：
 *   assets/shots/*.png      静态画面（2x 像素密度）
 *   assets/clips/*.webm     动态素材（页面真实播放/交互）
 */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = process.env.BM_BASE ?? 'http://127.0.0.1:5178';
const ROOT = resolve(import.meta.dirname, '..');
const SHOTS = resolve(ROOT, 'assets/shots');
const CLIPS = resolve(ROOT, 'assets/clips');
mkdirSync(SHOTS, { recursive: true });
mkdirSync(CLIPS, { recursive: true });

/** 等到首屏加载页消失、字体就位 */
async function ready(page) {
  await page.waitForFunction(() => {
    const boot = document.getElementById('boot');
    return !boot || boot.classList.contains('is-done');
  }, { timeout: 15000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(400);
}

const EXEC = '/usr/bin/chromium';

const browser = await chromium.launch({
  executablePath: EXEC,
  args: ['--no-sandbox', '--force-color-profile=srgb', '--font-render-hinting=none'],
});

async function shot(name, url, { width = 1920, height = 1080, scale = 2, before, wait = 1200 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await ready(page);
  if (before) await before(page);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: resolve(SHOTS, `${name}.png`) });
  await ctx.close();
  console.log('shot →', name);
}

/** 录一段页面真实运行的画面（视口 1920x1080，成品用作画中画） */
async function clip(name, url, steps, { width = 1920, height = 1080, scale = 1 } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    recordVideo: { dir: CLIPS, size: { width, height } },
  });
  const page = await ctx.newPage();
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await ready(page);
  await steps(page);
  const video = page.video();
  await ctx.close();
  const path = await video.path();
  console.log('clip →', path);
}

// ── 首页 ────────────────────────────────────────────────
await shot('home', '/', { before: async (p) => p.waitForTimeout(1500) });

// ── 章节网格 ────────────────────────────────────────────
await shot('chapters', '/chapters', {
  height: 1200,
  before: async (p) => p.waitForTimeout(900),
});

// ── 各可视化页：初始状态 ─────────────────────────────────
const VIZ = [
  ['riemann', '/chapters/mathematical-analysis/riemann-integral'],
  ['marginal', '/chapters/probability/marginal-distribution'],
  ['conditional', '/chapters/probability/conditional-distribution'],
  ['matrix', '/chapters/linear-algebra/matrix-multiply'],
];

for (const [name, url] of VIZ) {
  await shot(name, url, {
    before: async (p) => {
      // 各页都先推进到能看见结果的进度：点最后一个关键帧圆点
      const marks = p.locator('.viz__mark');
      const n = await marks.count();
      if (n > 2) await marks.nth(n - 2).click({ force: true }).catch(() => {});
      await p.waitForTimeout(700);
    },
  });
}

await browser.close();
console.log('done');
