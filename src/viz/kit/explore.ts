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
import { lesson, type PartConfig } from './lesson';
import { Plot, type Point } from './plot';
import { card, hint, legend, readout, slider, type ReadoutHandle, type SliderHandle } from './panel';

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
  fn: (x: number) => number;
  from: number;
  to: number;
  baseline?: number;
  color?: string;
  opacity?: number;
}

/** 一帧画面：给定滑杆值 u，返回这一刻要画的东西 */
export interface ExploreFrame {
  curves?: ExploreCurve[];
  dots?: ExploreDot[];
  segments?: ExploreSegment[];
  areas?: ExploreArea[];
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

  const currentU = (index: number, local: number): number => {
    if (uUser !== null) return uUser;
    return spec.auto ? (spec.auto(index, local) ?? spec.param.value) : spec.param.value;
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

  return {
    ...(spec.title ? { title: spec.title } : {}),
    intro: spec.intro,
    ...(spec.seconds?.length ? { seconds: spec.seconds } : {}),
    ...(spec.captions?.length ? { captions: spec.captions } : {}),
    ...(spec.pauseAtSegments?.length ? { pauseAtSegments: spec.pauseAtSegments } : {}),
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
      void t;
      if (t <= 1e-9 && spec.auto) uUser = null;
      const u = currentU(phase.index, phase.local);
      render(u);
    },
  };
}

/** 组合多个声明式节为一个 VizDefinition */
export function exploreLesson(parts: readonly ExplorePart[]): VizDefinition {
  return lesson(...parts.map(toPart));
}
