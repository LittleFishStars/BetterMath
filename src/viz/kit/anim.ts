/**
 * 可视化工具包 · 插值与节奏
 *
 * 只放纯函数，不碰 DOM。所有页面共用同一套缓动与「秒数 → 进度」换算，
 * 节奏才不会一页一个样。
 */
import type { VizSegment } from '../timeline';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const clamp01 = (value: number): number => clamp(value, 0, 1);

export const lerp = (from: number, to: number, p: number): number => from + (to - from) * p;

export const invLerp = (from: number, to: number, value: number): number =>
  from === to ? (value >= to ? 1 : 0) : clamp01((value - from) / (to - from));

/** 平滑插值：两端导数为 0 */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  const p = invLerp(edge0, edge1, value);
  return p * p * (3 - 2 * p);
}

export const easeInOutCubic = (p: number): number =>
  p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;

export const easeOutCubic = (p: number): number => 1 - (1 - p) ** 3;

export const easeInCubic = (p: number): number => p * p * p;

/**
 * 多幕参数的连续推进器：把 [lo, hi] 均匀分给 segs 幕。
 *
 * 给定幕序号 index 与该幕内进度 local ∈ [0,1]，返回这一刻的参数值。
 * 幕与幕的边界处首尾相接，不会出现跳变或静止段 —— 声明式探索页共用它，
 * 免得每页各写一遍同样的函数。
 */
export function sweep(lo: number, hi: number, segs: number) {
  return (index: number, local: number): number =>
    lo + (hi - lo) * Math.min(1, (index + smoothstep(0, 1, local)) / segs);
}

/** 0 → 1 → 0 的钟形曲线，用来做「闪一下」的高亮 */
export function bell(p: number): number {
  const x = clamp01(p);
  return Math.sin(Math.PI * x) ** 2;
}

/**
 * 确定性伪随机（LCG）。
 *
 * 拖动进度条时每帧都会重算，用 Math.random 会让图形抖动。
 * 需要「随机但可复现」的采样一律用它。
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export interface Timing {
  /** 传给 VizPart 的分段 */
  segments: readonly VizSegment[];
  /** 每一段的结束进度（keyframes 直接用） */
  ends: readonly number[];
  /** 每一段的起点 */
  starts: readonly number[];
  /** 总秒数 */
  total: number;
  /** 把「第几秒」换算成内部进度 */
  tOf(seconds: number): number;
}

/**
 * 只写每幕秒数，边界自动推。
 *
 * 手写 tFrom/tTo 与秒数是两套数，改节奏忘改一处就会「进度条宽度和节奏对不上」。
 */
export function timing(seconds: readonly number[]): Timing {
  const total = seconds.reduce((sum, s) => sum + s, 0) || 1;
  let acc = 0;
  const segments: VizSegment[] = seconds.map((sec) => {
    const tFrom = acc / total;
    acc += sec;
    return { tFrom, tTo: acc / total, seconds: sec };
  });
  return {
    segments,
    ends: segments.map((s) => s.tTo),
    starts: segments.map((s) => s.tFrom),
    total,
    tOf: (sec: number) => clamp01(sec / total),
  };
}

export interface Phase {
  /** 第几幕（0 起） */
  index: number;
  /** 幕内进度 0..1 */
  local: number;
}

/**
 * 当前进度落在第几幕、幕内走了多少。
 *
 * 边界归前一幕：t 正好等于段边界时，index 仍是上一幕 ——
 * caption 与画面在这一刻才是一致的。
 */
export function phaseOf(t: number, ends: readonly number[]): Phase {
  for (let i = 0; i < ends.length; i += 1) {
    if (t <= ends[i] + 1e-9) {
      const start = i === 0 ? 0 : ends[i - 1];
      const span = ends[i] - start || 1;
      return { index: i, local: clamp01((t - start) / span) };
    }
  }
  return { index: Math.max(0, ends.length - 1), local: 1 };
}

/** 在 [a, b] 内按幕内进度插值 */
export function within(a: number, b: number, local: number): number {
  return lerp(a, b, clamp01(local));
}

/** 把数字格式化成固定小数位，去掉多余的 0 */
export function fmt(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  const text = value.toFixed(digits);
  return text.includes('.') ? text.replace(/\.?0+$/, '') || '0' : text;
}

/** 角度制，用于显示 */
export const deg = (rad: number): number => (rad * 180) / Math.PI;
