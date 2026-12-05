/**
 * 几何光学成像 · 纯数学（不碰 DOM）
 *
 * 薄透镜公式： 1/f = 1/u + 1/v  ⇒  v = fu/(u-f)
 * 横向放大率： m = -v/u（负号表示倒立）。
 * 物在焦点外（u>f）成倒立实像；u=2f 时 v=2f、|m|=1。
 */
export const FOCAL_LENGTH = 2; // 示意焦距（世界单位）

/** 像距（世界单位）；u 必须大于 f，否则 no real image */
export function imageDistance(f: number, u: number): number {
  return (f * u) / (u - f);
}

/** 横向放大率，负号代表倒立 */
export function magnification(f: number, u: number): number {
  return -imageDistance(f, u) / u;
}

/** 由物顶 (x=-u,y=h) 出发、平行主轴后过焦点的折射线在 x 处的高度 */
export function refractedHeight(f: number, h: number, x: number): number {
  return h * (1 - x / f);
}

/** 过光心的光线在 x 处的高度（直线） */
export function centralHeight(u: number, h: number, x: number): number {
  return (-h / u) * x;
}

/** 验算：f=2、u=6 → v=3、m=-0.5；u=4 → v=4、m=-1 */
export const EXAMPLE = {
  f: FOCAL_LENGTH,
  u: 6,
  uMin: 2.6,
  uMax: 7,
  height: 1.8,
} as const;
