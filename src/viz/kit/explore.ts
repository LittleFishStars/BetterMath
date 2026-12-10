/**
 * 可视化工具包 · 声明式「探索页」工厂
 *
 * 给一批知识点（概率论、多元微积分）统一的骨架：
 *   · 每节一张二维图 + 一个滑杆 + 若干读数 + 一张公式卡片
 *   · 数学全部放在各页自己的 math.ts；这里只负责接线
 *
 * 用法（definition.ts）：
 *   import { exploreLesson } from '../kit/explore';
 *   import { partA, partB } from './math';   // 各自返回 ExplorePart 的描述
 *   export const createViz = () => exploreLesson([partA, partB]);
 */
import type { VizDefinition } from '../types';
import { lesson, type PartCheckpoint, type PartConfig } from './lesson';
import { Plot, type Point } from './plot';
import { card, hint, legend, readout, slider, type ReadoutHandle, type SliderHandle } from './panel';
import { smoothstep } from './anim';

/** 一条曲线 */
export interface ExploreCurve {
  /** 取值为函数时按 from..to 采样 */
  fn: ((x: number) => number) | Point[];
  from?: number;
  to?: number;
  color?: string;
  width?: number;
  dash?: string;
  opacity?: number;
}

/** 一个点标记 */
export interface ExploreDot {
  x: number;
  y: number;
  label?: string;
  color?: string;
  r?: number;
}

/** 一条线段 */
export interface ExploreSegment {
  a: Point;
  b: Point;
  color?: string;
  width?: number;
  dash?: string;
}

/** 一段面积填充 */
export interface ExploreArea {
  /** 面积上沿的函数 */
  fn: ((x: number) => number) | Point[];
  from: number;
  to: number;
  baseline?: number;
  color?: string;
  opacity?: number;
}

/** 一根柱子：概率质量、计数、频数都靠它 */
export interface ExploreBar {
  x: number;
  /** 柱顶高度 */
  y: number;
  /** 柱宽，缺省 0.62 */
  w?: number;
  color?: string;
  opacity?: number;
}

/** 一个矩形：样本空间、事件区域、约束带 */
export interface ExploreRect {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  opacity?: number;
  /** 缺省只描边不填充 */
  fill?: boolean;
  dash?: string;
}

/** 一支箭头：向量、梯度、法向、流 */
export interface ExploreArrow {
  from: Point;
  to: Point;
  color?: string;
  width?: number;
}

/** 一帧画面：给定滑杆值 u，返回这一刻要画的东西 */
export interface ExploreFrame {
  curves?: ExploreCurve[];
  dots?: ExploreDot[];
  segments?: ExploreSegment[];
  areas?: ExploreArea[];
  bars?: ExploreBar[];
  rects?: ExploreRect[];
  arrows?: ExploreArrow[];
  /** 图上文字（世界坐标） */
  notes?: Array<{ x: number; y: number; text: string; color?: string; anchor?: 'start' | 'middle' | 'end' }>;
  /** 读数：与滑杆同源，避免「图上/读数错峰」 */
  values?: Record<string, string>;
}

export interface ExplorePart {
  /** 节标题 */
  title: string;
  intro: string;
  /** 每幕秒数，与 captions 等长；无时间轴时留空 */
  seconds?: readonly number[];
  captions?: readonly string[];
  pauseAtSegments?: readonly number[];
  /** 「先猜再看」：播到指定幕结尾时停下提问（见 lesson 的 PartCheckpoint） */
  checkpoints?: readonly PartCheckpoint[];
  /** 图的坐标范围 */
  xDomain: readonly [number, number];
  yDomain: readonly [number, number];
  xLabel?: string;
  yLabel?: string;
  /** 滑杆 */
  param: {
    label: string;
    min: number;
    max: number;
    step: number;
    value: number;
    format?: (v: number) => string;
  };
  /** 给定滑杆值 u，产出这一帧 */
  frame: (u: number) => ExploreFrame;
  /** 公式卡片 */
  card: { title: string; formula?: string; body?: string };
  /** 操作提示 */
  hint: string;
  /** 图例 */
  legend?: Array<{ color: string; label: string }>;
  /** 幕内自动推进：给定幕序号与进度 [0,1]，返回滑杆值；不传则固定初值 */
  auto?: (index: number, local: number) => number | null;
}

/** 把一帧画到 Plot 上 */
function drawFrame(p: Plot, f: ExploreFrame): void {
  p.clear();
  for (const a of f.areas ?? []) {
    p.area(a.fn, {
      from: a.from,
      to: a.to,
      baseline: a.baseline ?? 0,
      ...(a.color ? { fill: a.color } : {}),
      ...(a.opacity === undefined ? {} : { opacity: a.opacity }),
    });
  }
  for (const c of f.curves ?? []) {
    const opts = {
      ...(c.color ? { color: c.color } : {}),
      ...(c.width === undefined ? {} : { width: c.width }),
      ...(c.dash ? { dash: c.dash } : {}),
      ...(c.opacity === undefined ? {} : { opacity: c.opacity }),
    };
    if (typeof c.fn === 'function') {
      p.curve(c.fn, { ...opts, ...(c.from === undefined ? {} : { from: c.from }), ...(c.to === undefined ? {} : { to: c.to }) });
    } else {
      p.curve(c.fn, opts);
    }
  }
  for (const s of f.segments ?? []) {
    p.segment(s.a, s.b, {
      ...(s.color ? { color: s.color } : {}),
      ...(s.width === undefined ? {} : { width: s.width }),
      ...(s.dash ? { dash: s.dash } : {}),
    });
  }
  // 矩形：样本空间、事件区域、约束带。先画填充再画描边，
  // 顺序固定，免得半透明块盖住后面的线。
  for (const r of f.rects ?? []) {
    const pts: Point[] = [
      [r.x, r.y],
      [r.x + r.w, r.y],
      [r.x + r.w, r.y + r.h],
      [r.x, r.y + r.h],
      [r.x, r.y],
    ];
    if (r.fill !== false) {
      p.area(pts, {
        ...(r.color ? { fill: r.color } : {}),
        ...(r.opacity === undefined ? {} : { opacity: r.opacity }),
        baseline: r.y,
        from: r.x,
        to: r.x + r.w,
      });
    }
    p.curve(pts, {
      ...(r.color ? { color: r.color } : {}),
      width: 1.4,
      ...(r.dash ? { dash: r.dash } : {}),
      opacity: r.fill === false ? 1 : 0.75,
    });
  }
  // 柱子：概率质量、计数。用细矩形堆出来，顶端不封口。
  for (const b of f.bars ?? []) {
    const w = b.w ?? 0.62;
    const pts: Point[] = [
      [b.x - w / 2, 0],
      [b.x - w / 2, b.y],
      [b.x + w / 2, b.y],
      [b.x + w / 2, 0],
    ];
    p.area(pts, {
      ...(b.color ? { fill: b.color } : {}),
      ...(b.opacity === undefined ? {} : { opacity: b.opacity }),
      baseline: 0,
      from: b.x - w / 2,
      to: b.x + w / 2,
    });
    p.curve([pts[0], pts[1], pts[2], pts[3]], {
      ...(b.color ? { color: b.color } : {}),
      width: 1.2,
      opacity: 0.8,
    });
  }
  // 箭头：向量、梯度、法向。Plot.arrow 已带箭头头。
  for (const a of f.arrows ?? []) {
    p.arrow(a.from, a.to, {
      ...(a.color ? { color: a.color } : {}),
      ...(a.width === undefined ? {} : { width: a.width }),
    });
  }
  for (const d of f.dots ?? []) {
    p.dot(d.x, d.y, {
      ...(d.label ? { label: d.label } : {}),
      ...(d.color ? { fill: d.color } : {}),
      ...(d.r === undefined ? {} : { r: d.r }),
    });
  }
  for (const n of f.notes ?? []) {
    p.text(n.x, n.y, n.text, {
      size: 12,
      ...(n.color ? { color: n.color } : {}),
      ...(n.anchor ? { anchor: n.anchor } : {}),
    });
  }
}

/** 把 ExplorePart 描述转成真正的 PartConfig */
function toPart(spec: ExplorePart): PartConfig {
  let plot: Plot | null = null;
  let uUser: number | null = null;
  const reads: Record<string, ReadoutHandle> = {};
  let sliderHandle: SliderHandle | null = null;

  /**
   * 播放时滑杆值从哪来。三条规则，按优先级：
   *   1. 用户拖过滑杆 → 完全听用户的，自动推进立刻让位（否则把手会被弹回去）；
   *   2. 页自己写了 auto → 用它，每节各推各的；
   *   3. 没写 auto → 工厂自动插值：从 param.value 平滑扫到另一端。
   *
   * 第 3 条是关键：早先没写 auto 的节直接返回固定初值，进度条走满而画面不动 ——
   * 用户看到的就是「一段很长的静止画面」。现在只要这一节有时间轴，参数就一定在变。
   */
  const autoU = (index: number, local: number): number => {
    if (spec.auto) return spec.auto(index, local) ?? spec.param.value;
    const { min, max, value } = spec.param;
    // 从页面自己给的初值出发，扫向**更远的那一端**再回来。
    // 早先写成「从 min 开始」，结果第一帧永远是 min ——
    // 页面精心设的初值（比如重叠 0.12）根本没机会露出来。
    const distLo = value - min;
    const distHi = max - value;
    const target = distLo <= distHi ? max : min;
    const eased = smoothstep(0.06, 0.94, local);
    return eased * (target - value) + value;
  };

  const currentU = (index: number, local: number): number => {
    if (uUser !== null) return uUser;
    return autoU(index, local);
  };

  const render = (u: number): void => {
    if (!plot) return;
    const f = spec.frame(u);
    drawFrame(plot, f);
    for (const [key, value] of Object.entries(f.values ?? {})) {
      reads[key]?.set(value);
    }
    sliderHandle?.set(u);
  };

  const valueKeys = Object.keys(spec.frame(spec.param.value).values ?? {});

  /**
   * 这一节是「自动演示」还是「用户自己动手」？
   *
   * 判据只看一件事：参数会不会随时间变。页写了 auto、或工厂在自动插值，
   * 就算自动演示；否则（无时间轴）就是纯交互页。
   *
   * 交互页的处理：**不建时间轴**，直接停在可操作态 —— 进度条空转
   * 比没有进度条更糟，用户会以为动画卡住了。
   */
  const timed = (spec.seconds?.length ?? 0) > 0;

  return {
    ...(spec.title ? { title: spec.title } : {}),
    intro: spec.intro,
    ...(timed ? { seconds: spec.seconds } : {}),
    ...(timed && spec.captions?.length ? { captions: spec.captions } : {}),
    ...(timed && spec.pauseAtSegments?.length ? { pauseAtSegments: spec.pauseAtSegments } : {}),
    ...(timed && spec.checkpoints?.length ? { checkpoints: spec.checkpoints } : {}),
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        xDomain: spec.xDomain,
        yDomain: spec.yDomain,
        width: 660,
        height: 420,
      });
      plot.axes({
        ...(spec.xLabel ? { xLabel: spec.xLabel } : {}),
        ...(spec.yLabel ? { yLabel: spec.yLabel } : {}),
      });
      render(spec.param.value);
    },
    mountPanel(host) {
      for (const key of valueKeys) {
        reads[key] = readout(host, { label: key, value: '—' });
      }
      sliderHandle = slider(host, {
        label: spec.param.label,
        min: spec.param.min,
        max: spec.param.max,
        step: spec.param.step,
        value: spec.param.value,
        ...(spec.param.format ? { format: spec.param.format } : {}),
        onInput(value) {
          uUser = value;
          render(value);
        },
      });
      card(host, spec.card);
      hint(host, spec.hint);
      if (spec.legend?.length) legend(host, spec.legend);
    },
    update(t, phase) {
      // 回到起点 = 重新开始播放：把用户的滑杆接管交还给自动推进，
      // 否则拖过一次之后，重播永远停在他上次拖到的位置。
      if (t <= 1e-9) uUser = null;
      const u = currentU(phase.index, phase.local);
      render(u);
    },
  };
}

/** 组合多个声明式节为一个 VizDefinition */
export function exploreLesson(parts: readonly ExplorePart[]): VizDefinition {
  return lesson(...parts.map(toPart));
}
