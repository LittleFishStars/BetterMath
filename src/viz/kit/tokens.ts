/**
 * 可视化工具包 · 配色
 *
 * Canvas 不认识 CSS 变量，所以三维/逐帧绘制要在挂载时把颜色取成字符串。
 * 这里给一份与 tokens.css 对齐的常量；页面不要自己写裸色值。
 */
export const PALETTE = {
  accent: '#1c6fc4',
  accentSoft: '#5b9bdd',
  line: '#2f7fd6',
  strong: '#1b2739',
  default: '#3b4a61',
  muted: '#5a6b82',
  grid: 'rgba(90, 107, 130, 0.14)',
  area: 'rgba(28, 111, 196, 0.14)',
  fill: 'rgba(28, 111, 196, 0.28)',
  surface: 'rgba(28, 111, 196, 0.07)',
  warm: '#b96c22',
  warmSoft: 'rgba(185, 108, 34, 0.18)',
  white: '#ffffff',
} as const;

/** #rrggbb → rgba(...) */
export function rgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 把基色按比例调暗/调亮（p ∈ [-1, 1]） */
export function shade(hex: string, p: number): string {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value;
  const channels = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  const mixed = channels.map((c) =>
    Math.round(p >= 0 ? c + (255 - c) * p : c * (1 + p)),
  );
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

/**
 * SVG 图表用的语义色（CSS 变量）。
 *
 * 声明式探索页里只按语义引用颜色（线/点/参考/误差/文字），
 * 具体色值由 tokens.css 统一定义 —— 页面不要自己写裸色值或重复这张表。
 */
export const CHART = {
  line: 'var(--bm-chart-line)',
  dot: 'var(--bm-chart-dot)',
  outline: 'var(--bm-chart-outline)',
  gap: 'var(--bm-chart-gap)',
  area: 'var(--bm-chart-area)',
  muted: 'var(--bm-fg-muted)',
  fg: 'var(--bm-fg-default)',
} as const;
