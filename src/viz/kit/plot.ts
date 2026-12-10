/**
 * 可视化工具包 · 二维图
 *
 * 一个薄薄的 SVG 绘图器：坐标映射、网格与刻度、曲线/面积/点/箭头/文字。
 * 只负责「画」，不负责数学；数学放在各页自己的 math.ts 里。
 *
 * 用法：
 *   const plot = new Plot(host, { xDomain: [-3, 3], yDomain: [-1, 4] });
 *   plot.clear();
 *   plot.axes({ xLabel: 'x', yLabel: 'y' });
 *   plot.curve((x) => Math.sin(x), { from: -3, to: 3 });
 */
import { el } from '../svg';

export type Point = readonly [number, number];

/**
 * 给文字上色要用**内联 style**，不能只写 `fill` 属性。
 *
 * 样式表里 `.kit-plot__text { fill: var(--bm-fg-default) }` 是 CSS 规则，
 * 优先级高于 presentation attribute —— 页面传进来的 `color`
 * （暖色警示、accent 强调）会被静默吃掉，全部变回默认灰。
 */
function paintText(node: SVGElement, color: string): SVGElement {
  node.style.fill = color;
  return node;
}


export interface PlotOptions {
  width?: number;
  height?: number;
  xDomain?: readonly [number, number];
  yDomain?: readonly [number, number];
  /** 上右下左，缺省 [28, 34, 44, 52] */
  padding?: readonly [number, number, number, number];
  /** 背景网格的格数，缺省 6 */
  tickCount?: number;
  /** 等比例坐标：x/y 的单位长度在屏幕上相同（几何页面用） */
  equal?: boolean;
}

export interface StrokeOptions {
  color?: string;
  width?: number;
  dash?: string;
  opacity?: number;
  /** 端点圆头，缺省 true */
  round?: boolean;
}

interface Range {
  min: number;
  max: number;
}

function niceStep(span: number, count: number): number {
  if (!(span > 0)) return 1;
  const rough = span / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / power;
  const step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return step * power;
}

function ticksOf(range: Range, count: number): number[] {
  const step = niceStep(range.max - range.min, count);
  const start = Math.ceil(range.min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= range.max + step * 1e-6; v += step) {
    // 避免 0.30000000000000004 这类浮点尾巴
    out.push(Math.abs(v) < step * 1e-6 ? 0 : Number(v.toFixed(10)));
  }
  return out;
}

function labelOf(value: number): string {
  if (Math.abs(value) < 1e-12) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e5 || abs < 1e-4) return value.toExponential(1).replace('e+', 'e');
  return String(Number(value.toFixed(4)));
}

export class Plot {
  readonly svg: SVGSVGElement;
  readonly root: SVGGElement;

  private xDomain: [number, number];
  private yDomain: [number, number];

  private readonly w: number;
  private readonly h: number;
  private readonly pad: [number, number, number, number];
  private readonly tickCount: number;

  constructor(host: HTMLElement, options: PlotOptions = {}) {
    this.w = options.width ?? 760;
    this.h = options.height ?? 460;
    this.pad = [...(options.padding ?? [30, 36, 46, 56])] as [number, number, number, number];
    this.tickCount = options.tickCount ?? 6;
    this.xDomain = [...(options.xDomain ?? [-5, 5])] as [number, number];
    this.yDomain = [...(options.yDomain ?? [-3, 3])] as [number, number];
    if (options.equal) this.makeEqual();

    this.svg = el('svg', {
      class: 'viz__plot kit-plot',
      viewBox: `0 0 ${this.w} ${this.h}`,
      role: 'img',
      'aria-label': '数学示意图',
    });
    this.root = el('g', {});
    this.svg.append(this.root);
    host.append(this.svg);
  }

  /** 把两个方向的比例调成一致：必要时对称扩展较短的一边 */
  private makeEqual(): void {
    const boxW = this.w - this.pad[1] - this.pad[3];
    const boxH = this.h - this.pad[0] - this.pad[2];
    if (boxW <= 0 || boxH <= 0) return;
    const [x0, x1] = this.xDomain;
    const [y0, y1] = this.yDomain;
    const dataAspect = (x1 - x0) / (y1 - y0 || 1);
    const viewAspect = boxW / boxH;
    if (dataAspect > viewAspect) {
      const center = (y0 + y1) / 2;
      const half = ((x1 - x0) / viewAspect) / 2;
      this.yDomain = [center - half, center + half];
    } else if (dataAspect < viewAspect) {
      const center = (x0 + x1) / 2;
      const half = ((y1 - y0) * viewAspect) / 2;
      this.xDomain = [center - half, center + half];
    }
  }

  get width(): number {
    return this.w;
  }

  get height(): number {
    return this.h;
  }

  /** 改坐标范围（不重画，下一次 axes/curve 生效） */
  setDomain(x?: readonly [number, number], y?: readonly [number, number]): void {
    if (x) this.xDomain = [...x];
    if (y) this.yDomain = [...y];
  }

  get xRange(): readonly [number, number] {
    return this.xDomain;
  }

  get yRange(): readonly [number, number] {
    return this.yDomain;
  }

  /** 世界坐标 → 屏幕 x */
  sx(x: number): number {
    const [x0, x1] = this.xDomain;
    const [left, right] = [this.pad[3], this.w - this.pad[1]];
    return left + ((x - x0) / (x1 - x0 || 1)) * (right - left);
  }

  /** 世界坐标 → 屏幕 y（y 轴朝上） */
  sy(y: number): number {
    const [y0, y1] = this.yDomain;
    const [top, bottom] = [this.pad[0], this.h - this.pad[2]];
    return bottom - ((y - y0) / (y1 - y0 || 1)) * (bottom - top);
  }

  /** 清空所有图层 */
  clear(): void {
    this.root.replaceChildren();
  }

  /** 新建一个图层（后建的在上面） */
  layer(): SVGGElement {
    const g = el('g', {});
    this.root.append(g);
    return g;
  }

  /** 画坐标网格、轴、刻度与轴名 */
  axes(
    options: {
      xLabel?: string;
      yLabel?: string;
      grid?: boolean;
      arrows?: boolean;
      xTicks?: number;
      yTicks?: number;
      labels?: boolean;
    } = {},
  ): void {
    const {
      xLabel,
      yLabel,
      grid = true,
      arrows = true,
      xTicks = this.tickCount,
      yTicks = this.tickCount,
      labels = true,
    } = options;

    const g = this.layer();
    const [x0, x1] = this.xDomain;
    const [y0, y1] = this.yDomain;

    // 轴的位置：0 在范围内就过原点，否则贴边
    const axisY = y0 <= 0 && y1 >= 0 ? this.sy(0) : this.sy(y0);
    const axisX = x0 <= 0 && x1 >= 0 ? this.sx(0) : this.sx(x0);

    const xTickValues = ticksOf({ min: x0, max: x1 }, xTicks);
    const yTickValues = ticksOf({ min: y0, max: y1 }, yTicks);

    if (grid) {
      for (const value of xTickValues) {
        const px = this.sx(value);
        g.append(
          el('line', {
            x1: px,
            y1: this.pad[0],
            x2: px,
            y2: this.h - this.pad[2],
            class: 'kit-plot__grid',
          }),
        );
      }
      for (const value of yTickValues) {
        const py = this.sy(value);
        g.append(
          el('line', {
            x1: this.pad[3],
            y1: py,
            x2: this.w - this.pad[1],
            y2: py,
            class: 'kit-plot__grid',
          }),
        );
      }
    }

    // 轴
    g.append(
      el('line', {
        x1: this.pad[3],
        y1: axisY,
        x2: this.w - this.pad[1],
        y2: axisY,
        class: 'viz__axis',
      }),
    );
    g.append(
      el('line', {
        x1: axisX,
        y1: this.h - this.pad[2],
        x2: axisX,
        y2: this.pad[0],
        class: 'viz__axis',
      }),
    );

    if (arrows) {
      // x 轴箭头
      g.append(
        el('path', {
          d: `M ${this.w - this.pad[1] - 9} ${axisY - 5} L ${this.w - this.pad[1]} ${axisY} L ${this.w - this.pad[1] - 9} ${axisY + 5}`,
          class: 'viz__axis',
          fill: 'none',
        }),
      );
      // y 轴箭头
      g.append(
        el('path', {
          d: `M ${axisX - 5} ${this.pad[0] + 9} L ${axisX} ${this.pad[0]} L ${axisX + 5} ${this.pad[0] + 9}`,
          class: 'viz__axis',
          fill: 'none',
        }),
      );
    }

    if (labels) {
      for (const value of xTickValues) {
        if (value === 0) continue;
        const px = this.sx(value);
        g.append(
          el('line', {
            x1: px,
            y1: axisY - 3,
            x2: px,
            y2: axisY + 3,
            class: 'viz__tick',
          }),
        );
        const tickLabel = el('text', {
          x: px,
          y: axisY + 18,
          'text-anchor': 'middle',
          class: 'viz__tick-label',
        });
        tickLabel.textContent = labelOf(value);
        g.append(tickLabel);
      }
      for (const value of yTickValues) {
        if (value === 0) continue;
        const py = this.sy(value);
        g.append(
          el('line', {
            x1: axisX - 3,
            y1: py,
            x2: axisX + 3,
            y2: py,
            class: 'viz__tick',
          }),
        );
        const label = el('text', {
          x: axisX - 10,
          y: py + 4,
          'text-anchor': 'end',
          class: 'viz__tick-label',
        });
        label.textContent = labelOf(value);
        g.append(label);
      }

      if (xLabel) {
        const label = el('text', {
          x: this.w - this.pad[1],
          y: axisY + 38,
          'text-anchor': 'end',
          class: 'viz__axis-label',
        });
        label.textContent = xLabel;
        g.append(label);
      }
      if (yLabel) {
        const label = el('text', {
          x: axisX + 12,
          y: this.pad[0] + 4,
          'text-anchor': 'start',
          class: 'viz__axis-label',
        });
        label.textContent = yLabel;
        g.append(label);
      }
    }
  }

  /** 折线 / 曲线。传函数时按 from..to 采样 */
  curve(
    points: readonly Point[] | ((x: number) => number),
    options: StrokeOptions & { from?: number; to?: number; steps?: number } = {},
  ): SVGPathElement {
    const {
      color = 'var(--bm-chart-line)',
      width = 2.8,
      dash,
      opacity = 1,
      round = true,
      from = this.xDomain[0],
      to = this.xDomain[1],
      steps = 240,
    } = options;

    const samples: Point[] =
      typeof points === 'function'
        ? Array.from({ length: steps + 1 }, (_, i) => {
            const x = from + ((to - from) * i) / steps;
            return [x, points(x)] as const;
          })
        : [...points];

    const d = samples
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${this.sx(x).toFixed(2)} ${this.sy(y).toFixed(2)}`)
      .join(' ');

    const path = el('path', {
      d,
      fill: 'none',
      stroke: color,
      'stroke-width': width,
      'stroke-linecap': round ? 'round' : 'butt',
      'stroke-linejoin': 'round',
      opacity,
    });
    if (dash) path.setAttribute('stroke-dasharray', dash);
    this.layer().append(path);
    return path;
  }

  /** 曲线下的面积（或多边形填充） */
  area(
    points: readonly Point[] | ((x: number) => number),
    options: { fill?: string; opacity?: number; baseline?: number; from?: number; to?: number; steps?: number } = {},
  ): void {
    const {
      fill = 'var(--bm-chart-area)',
      opacity = 1,
      baseline = 0,
      from = this.xDomain[0],
      to = this.xDomain[1],
      steps = 200,
    } = options;

    const samples: Point[] =
      typeof points === 'function'
        ? Array.from({ length: steps + 1 }, (_, i) => {
            const x = from + ((to - from) * i) / steps;
            return [x, points(x)] as const;
          })
        : [...points];

    if (samples.length === 0) return;
    const d = [
      `M ${this.sx(samples[0][0])} ${this.sy(baseline)}`,
      ...samples.map(([x, y]) => `L ${this.sx(x)} ${this.sy(y)}`),
      `L ${this.sx(samples[samples.length - 1][0])} ${this.sy(baseline)}`,
      'Z',
    ].join(' ');

    this.layer().append(el('path', { d, fill, opacity }));
  }

  /** 线段 */
  segment(a: Point, b: Point, options: StrokeOptions = {}): void {
    const {
      color = 'var(--bm-chart-line)',
      width = 2,
      dash,
      opacity = 1,
      round = true,
    } = options;
    const line = el('line', {
      x1: this.sx(a[0]),
      y1: this.sy(a[1]),
      x2: this.sx(b[0]),
      y2: this.sy(b[1]),
      stroke: color,
      'stroke-width': width,
      'stroke-linecap': round ? 'round' : 'butt',
      opacity,
    });
    if (dash) line.setAttribute('stroke-dasharray', dash);
    this.layer().append(line);
  }

  /** 箭头（带实心箭头头部） */
  arrow(
    a: Point,
    b: Point,
    options: StrokeOptions & { head?: number; label?: string } = {},
  ): void {
    const {
      color = 'var(--bm-accent)',
      width = 2,
      dash,
      opacity = 1,
      head = 9,
    } = options;

    const x1 = this.sx(a[0]);
    const y1 = this.sy(a[1]);
    const x2 = this.sx(b[0]);
    const y2 = this.sy(b[1]);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const g = this.layer();

    const line = el('line', {
      x1,
      y1,
      x2: x2 - Math.cos(angle) * head * 0.7,
      y2: y2 - Math.sin(angle) * head * 0.7,
      stroke: color,
      'stroke-width': width,
      'stroke-linecap': 'round',
      opacity,
    });
    if (dash) line.setAttribute('stroke-dasharray', dash);
    g.append(line);

    const p1 = [x2 - Math.cos(angle - 0.42) * head, y2 - Math.sin(angle - 0.42) * head];
    const p2 = [x2 - Math.cos(angle + 0.42) * head, y2 - Math.sin(angle + 0.42) * head];
    g.append(
      el('polygon', {
        points: `${x2},${y2} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`,
        fill: color,
        opacity,
      }),
    );

    if (options.label) {
      const label = el('text', {
        x: x2 + Math.cos(angle) * 12,
        y: y2 + Math.sin(angle) * 12 + 4,
        'text-anchor': 'middle',
        class: 'kit-plot__label',
        fill: color,
      });
      label.textContent = options.label;
      paintText(label, color);
      g.append(label);
    }
  }

  /** 点 + 可选标签 */
  dot(
    x: number,
    y: number,
    options: {
      r?: number;
      fill?: string;
      stroke?: string;
      label?: string;
      labelAt?: 'top' | 'bottom' | 'left' | 'right';
      opacity?: number;
    } = {},
  ): void {
    const { r = 5, fill = 'var(--bm-chart-dot)', stroke, label, labelAt = 'top', opacity = 1 } = options;
    const g = this.layer();
    g.append(
      el('circle', {
        cx: this.sx(x),
        cy: this.sy(y),
        r,
        fill,
        opacity,
        ...(stroke ? { stroke, 'stroke-width': 2 } : {}),
      }),
    );

    if (label) {
      const px = this.sx(x);
      const py = this.sy(y);
      const offset = { top: [0, -12], bottom: [0, 18], left: [-12, 5], right: [12, 5] }[labelAt];
      const text = el('text', {
        x: px + offset[0],
        y: py + offset[1],
        'text-anchor': labelAt === 'left' ? 'end' : labelAt === 'right' ? 'start' : 'middle',
        class: 'kit-plot__label',
      });
      text.textContent = label;
      paintText(text, 'var(--bm-fg-default)');
      g.append(text);
    }
  }

  /** 世界坐标处的文字 */
  text(
    x: number,
    y: number,
    content: string,
    options: { anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string; italic?: boolean } = {},
  ): void {
    const { anchor = 'middle', size = 14, color = 'var(--bm-fg-default)', italic = false } = options;
    const node = el('text', {
      x: this.sx(x),
      y: this.sy(y),
      'text-anchor': anchor,
      class: 'kit-plot__text',
      'font-size': size,
      fill: color,
    });
    if (italic) node.setAttribute('font-style', 'italic');
    node.textContent = content;
    paintText(node, color);
    this.layer().append(node);
  }

  /** 屏幕像素处的文字（做角标、图例用） */
  textAt(
    px: number,
    py: number,
    content: string,
    options: { anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string; weight?: number } = {},
  ): void {
    const { anchor = 'start', size = 12, color = 'var(--bm-fg-muted)', weight = 500 } = options;
    const node = el('text', {
      x: px,
      y: py,
      'text-anchor': anchor,
      class: 'kit-plot__text',
      'font-size': size,
      'font-weight': weight,
      fill: color,
    });
    node.textContent = content;
    paintText(node, color);
    this.layer().append(node);
  }

  /** 矩形（世界坐标） */
  rect(
    x: number,
    y: number,
    width: number,
    height: number,
    options: { fill?: string; opacity?: number; stroke?: string; strokeWidth?: number; dash?: string; rx?: number } = {},
  ): void {
    const {
      fill = 'var(--bm-chart-fill)',
      opacity = 1,
      stroke,
      strokeWidth = 1.2,
      dash,
      rx = 2,
    } = options;
    const node = el('rect', {
      x: this.sx(x),
      y: this.sy(y + height),
      width: Math.abs(this.sx(x + width) - this.sx(x)),
      height: Math.abs(this.sy(y) - this.sy(y + height)),
      fill,
      opacity,
      rx,
    });
    if (stroke) {
      node.setAttribute('stroke', stroke);
      node.setAttribute('stroke-width', String(strokeWidth));
    }
    if (dash) node.setAttribute('stroke-dasharray', dash);
    this.layer().append(node);
  }

  /** 圆（屏幕像素半径） */
  circle(
    x: number,
    y: number,
    radius: number,
    options: { fill?: string; stroke?: string; width?: number; opacity?: number; dash?: string } = {},
  ): void {
    const { fill = 'none', stroke = 'var(--bm-accent)', width = 2, opacity = 1, dash } = options;
    const node = el('circle', {
      cx: this.sx(x),
      cy: this.sy(y),
      r: radius,
      fill,
      stroke,
      'stroke-width': width,
      opacity,
    });
    if (dash) node.setAttribute('stroke-dasharray', dash);
    this.layer().append(node);
  }

  /** 给整幅图套一个平移（全部图层一起动，避免错位） */
  translate(dx: number, dy: number): void {
    this.root.setAttribute('transform', `translate(${dx} ${dy})`);
  }
}
