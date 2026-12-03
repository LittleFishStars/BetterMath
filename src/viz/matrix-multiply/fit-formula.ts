/**
 * 让一整条式子「刚好铺满」面板宽度
 *
 * 面板宽度不是固定的（窄屏一栏、宽屏按 fr 分、面板还能声明自己要多宽），
 * 而式子里塞几个矩阵是内容的事 —— 纯 CSS 没法同时兼顾两边的实际宽度。
 * 所以这里量一次：把字号按住基线试排，读出内容实际要多少宽，
 * 再按「容器宽 ÷ 内容宽」缩放，最后夹在上下限之间。
 *
 * 上限取 17px：再大就比正文（0.86rem ≈ 13.8px）还抢眼，也不像公式像标题。
 * 下限 10px：真的窄到放不下就让它横向滚动，而不是缩成看不清的一团。
 *
 * 注意：**必须在 KaTeX 渲染完成之后调**（此时 .katex 才有宽度），
 * 并且字体迟到、面板宽度变化时都要重测一次 —— 两个来源都挂在 ResizeObserver 上。
 */

const BASELINE = 16;
const MAX_PX = 17;
const MIN_PX = 10;

export function fitFormula(host: HTMLElement | null): void {
  if (!host) return;
  const content = host.querySelector<HTMLElement>('.katex');
  if (!content || host.clientWidth < 1) return;

  // 先按基线字号量一遍，量的是**内容**的宽度：
  // KaTeX 的 .katex / .katex-display 都是 block，宽度永远等于容器，
  // 拿它们量只能得到 ratio = 1（式子再也放不大，踩过一次）；
  // host.scrollWidth 在内容比容器窄时也等于 clientWidth，同样不行。
  // 真正有宽度的是 .katex-html 里的那几个 inline-block 子节点，加总即可
  // （通常是一个 .base 加一个 strut）。
  host.style.fontSize = `${BASELINE}px`;
  const parts = [...content.querySelectorAll<HTMLElement>('.katex-html > *')];
  const needed = parts.reduce((sum, node) => sum + node.getBoundingClientRect().width, 0);
  if (needed < 1) {
    host.style.fontSize = '';
    return;
  }

  const ratio = host.clientWidth / needed;
  const px = Math.max(MIN_PX, Math.min(MAX_PX, BASELINE * ratio));
  host.style.fontSize = `${px.toFixed(2)}px`;
}
