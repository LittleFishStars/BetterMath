/**
 * 可视化工具包 · 一节的骨架
 *
 * 把 `VizPart` 里最容易写错的几件事包起来：
 *   · 只写秒数、边界自动推（不再手写 tFrom/tTo）
 *   · 说明文字按幕取，边界归前一幕
 *   · pauseAt 用「第几幕」声明，自动换算成段边界
 *   · 面板栏数在挂载时声明
 *
 * 一个知识点通常写 1~3 个 PartConfig，再用 `lesson()` 组合。
 */
import type { VizCheckpoint, VizContext, VizDefinition, VizPart } from '../types';
import { phaseOf, timing, type Phase } from './anim';

/**
 * 「先猜再看」的检查点：写「在第几幕结尾提问」，边界由 lesson 自动换算。
 *
 * 位置必须是某一幕的结尾 —— 问题针对刚看完的那一幕，答案交给下一幕去演。
 */
export interface PartCheckpoint {
  /** 在第几幕结束时提问（0 起的幕序号） */
  atSegment: number;
  /** 问题，一行，支持 $...$ */
  prompt: string;
  /** 2–3 个选项，越短越好 */
  options: readonly string[];
  /** 正确项下标 */
  answer: number;
  /** 揭晓后的一句话解释 */
  explain: string;
}

export interface PartConfig {
  /** 节标题（多节时显示在返回链接下面） */
  title?: string;
  intro?: string;
  /**
   * 每一幕的秒数。传空数组或不传 = 无时间轴：
   * 不建进度条与播放控件，由页面自己的交互驱动。
   */
  seconds?: readonly number[];
  /** 每一幕的说明文字，长度必须与 seconds 相同；无时间轴时只写一条 */
  captions?: readonly string[];
  /** 播到第几幕末尾自动暂停（0 起的幕序号），必须落在段边界 */
  pauseAtSegments?: readonly number[];
  /**
   * 「先猜再看」：播到指定幕结尾时停下提问，答完继续。
   *
   * 两种写法都收：写 `atSegment`（第几幕）由这里换算，或者直接给
   * `VizCheckpoint`（带 `at`）原样透传 —— 后者是给那些自己算边界的页用的。
   */
  checkpoints?: readonly (PartCheckpoint | VizCheckpoint)[];
  /** 面板栏数，缺省 1；结论幕传 0 */
  columns?: number | { count: number; min?: number; flex?: number };
  mountFigure: (host: HTMLElement, ctx: VizContext) => void | (() => void);
  mountPanel?: (host: HTMLElement, ctx: VizContext) => void;
  update?: (t: number, phase: Phase) => void;
  autofocus?: boolean;
}

export function part(config: PartConfig): VizPart {
  const seconds = config.seconds ?? [];
  const timed = seconds.length > 0;
  const timer = timed ? timing(seconds) : null;
  const captions = config.captions ?? [];

  const columns = config.columns;
  const columnCount = typeof columns === 'number' ? columns : columns?.count;
  const columnOpts = typeof columns === 'object' ? columns : undefined;

  return {
    ...(config.title ? { title: config.title } : {}),
    ...(config.intro ? { intro: config.intro } : {}),
    ...(config.autofocus === undefined ? {} : { autofocus: config.autofocus }),
    segments: timer?.segments ?? [],
    keyframes: timer?.ends ?? [],
    ...(config.pauseAtSegments && timer
      ? {
          pauseAt: config.pauseAtSegments
            .filter((index) => index >= 0 && index < timer.ends.length)
            .map((index) => timer.ends[index]),
        }
      : {}),

    // 检查点位置从幕边界推，作者只写「第几幕」——和秒数一样，只留一处真源
    ...(config.checkpoints && timer
      ? {
          checkpoints: config.checkpoints
            .map((cp) => ({
              cp,
              at: 'at' in cp ? cp.at : timer.ends[cp.atSegment],
            }))
            .filter(({ at }) => typeof at === 'number' && Number.isFinite(at))
            .map(({ cp, at }) => ({
              at: at as number,
              prompt: cp.prompt,
              options: cp.options,
              answer: cp.answer,
              explain: cp.explain,
            })),
        }
      : {}),

    mountFigure(host, ctx) {
      if (columnCount !== undefined) {
        ctx.setPanelColumns(
          columnCount,
          columnOpts
            ? {
                ...(columnOpts.min === undefined ? {} : { min: columnOpts.min }),
                ...(columnOpts.flex === undefined ? {} : { flex: columnOpts.flex }),
              }
            : undefined,
        );
      }
      return config.mountFigure(host, ctx);
    },

    ...(config.mountPanel ? { mountPanel: config.mountPanel } : {}),

    update(t: number) {
      if (!config.update) return;
      const phase = timer ? phaseOf(t, timer.ends) : { index: 0, local: t };
      config.update(t, phase);
    },

    caption(t: number): string {
      if (!timer) return captions[0] ?? '';
      const { index } = phaseOf(t, timer.ends);
      return captions[index] ?? captions[captions.length - 1] ?? '';
    },
  };
}

/** 组合多个节；只有一个节时直接返回它 */
export function lesson(...parts: PartConfig[]): VizDefinition {
  const built = parts.map(part);
  return built.length === 1 ? built[0] : { parts: built };
}
