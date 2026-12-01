/**
 * 品牌常量 —— 与站点 src/styles/tokens.css 同源，视频和页面是同一套颜色。
 */
export const C = {
  canvas: '#f7faff',
  tint: '#eef4fc',
  ink: '#1b2739',
  body: '#3b4a61',
  muted: '#5a6b82',
  blue: '#1c6fc4',
  blueSoft: '#7fb2e0',
  navy: '#12386e',
  amber: '#b96c22',
} as const;

export const F = {
  display: '"Send Flowers", Georgia, serif',
  sans: 'system-ui, "Noto Sans CJK SC", "Source Han Sans SC", "PingFang SC", sans-serif',
} as const;

/** 标题渐变，与站点 --bm-gradient-title 一致 */
export const GRADIENT =
  'linear-gradient(96deg, #3b8fe0 0%, #2a4ca0 52%, #12386e 100%)';
