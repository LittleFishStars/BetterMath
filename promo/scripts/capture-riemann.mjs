/**
 * 补拍：黎曼和两个关键状态（粗切 vs 细切），用于视频里的「误差对比」。
 */
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';

const BASE = process.env.BM_BASE ?? 'http://127.0.0.1:5178';
const ROOT = resolve(import.meta.dirname, '..');
const SHOTS = resolve(ROOT, 'assets/shots');
mkdirSync(SHOTS, {recursive: true});

const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--force-color-profile=srgb', '--font-render-hinting=none'],
});

/** 把进度条点到 ratio（0..1）位置 */
async function seek(page, ratio) {
  const track = page.locator('.viz__track').first();
  const box = await track.boundingBox();
  if (!box) throw new Error('找不到进度条');
  await page.mouse.click(box.x + box.width * ratio, box.y + box.height / 2);
  await page.waitForTimeout(900);
}

const ctx = await browser.newContext({
  viewport: {width: 1920, height: 1080},
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();
await page.goto(BASE + '/chapters/mathematical-analysis/riemann-integral', {
  waitUntil: 'networkidle',
});
await page.waitForFunction(() => {
  const boot = document.getElementById('boot');
  return !boot || boot.classList.contains('is-done');
});
await page.evaluate(() => document.fonts?.ready);
await page.waitForTimeout(1200);

for (const [name, ratio] of [
  ['riemann-early', 0.19],
  ['riemann-late', 0.995],
]) {
  await seek(page, ratio);
  await page.screenshot({path: resolve(SHOTS, `${name}.png`)});
  console.log('shot →', name);
}

// 顺便把「可积判据」这一段也拍下来（同页第二部分，点「下一节」之后的画面就是）
await ctx.close();
await browser.close();
