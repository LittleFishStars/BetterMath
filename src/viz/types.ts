/**
 * 可视化的统一契约
 *
 * 一个可视化由一到多个「部分」组成。每个部分有自己的进度条、图形、
 * 面板和说明文字 —— 它们互不相干，不共用时间轴。
 *
 *   单部分  → 直接实现 VizPart 的那几个字段
 *   多部分  → { parts: [...] }，外壳为每个部分各建一条进度条，
 *             默认只显示第一个，靠 VizPart.next 声明的按钮往后切
 */
import type { VizSegment } from './timeline';

/**
 * 外壳提供给实现的上下文。
 *
 * 实现偶尔需要反向驱动进度 —— 比如用户拖了滑动条，
 * 但当前停在还没画出分割的那一幕，就得先把进度推过去。
 */
export interface VizContext {
  /** 当前进度 0..1 */
  readonly progress: number;
  /** 请求跳到某个进度（会触发一次完整重绘） */
  setProgress(t: number): void;

  /**
   * 右侧面板占几栏。
   *
   *   · 0 —— 不要面板，图占满整幅（结论幕那种「只有一排卡片」的画面）
   *   · 1 —— 常规一栏（默认）
   *   · N —— 多栏，面板区内部均分成 N 列，part 在 mountPanel 里
   *          按栏 append 多个容器即可
   *
   * 外壳据此设置 .viz__stage 的 grid-template-columns 与面板的显隐。
   * 幂等，可以每帧调 —— 内部只在栏数真的变了才碰 DOM。
   *
   * 为什么是 part 主动声明、而不是外壳按内容猜：栏数取决于叙事
   * （这一屏要不要读数字），只有写那一幕的人知道。
   *
   * opts 用来微调**每栏**的宽度：有些页面的面板里要摆一整条矩阵式子，
   * 默认的 238px 塞不下（只能缩字号，而缩过头就读不清了）。
   * 只影响宽屏的两列布局 —— 窄屏仍然由样式表折成单列。
   */
  setPanelColumns(count: number, opts?: PanelWidth): void;
}

/**
 * 面板每栏的宽度。两个值都是「一栏」的，多栏时外壳按栏数相乘。
 *
 * 缺省 238px / 0.7fr —— 只摆读数和滑杆时够用。
 */
export interface PanelWidth {
  /** 每栏的最小宽度（px）。面板里有宽式子时调大一点 */
  min?: number;
  /** 每栏的弹性系数（fr） */
  flex?: number;
}

/**
 * 一个「先猜、再看」的检查点。
 *
 * 自动播放走到 `at` 会停下，先问一个问题让读者押一个答案，再揭晓、继续演。
 * 这是参考 Mathigon 的分步揭示和「guess before reveal」：
 * 先押注，后面的动画才有「验证」的意味，读者不是被动看完，而是在等自己的答案被证实。
 *
 * 位置必须落在**段边界**（某一幕演完的那一刻）：问题针对的是刚看完的那一幕，
 * 揭晓则交给下一幕的画面去回答。写在幕中间会变成「演到一半被打断」。
 *
 * 只拦自动播放：拖动进度条、点关键帧、按 End 都不受影响，也不会重复追问。
 */
export interface VizCheckpoint {
  /** 内部进度（0..1），取某一幕的结尾 */
  at: number;
  /** 问题，一行，支持 $...$ */
  prompt: string;
  /** 2–3 个选项，越短越好（面板一栏放得下） */
  options: readonly string[];
  /** 正确项的下标 */
  answer: number;
  /** 揭晓后的一句话解释：为什么是它 */
  explain: string;
}

/**
 * 一个部分：自己一套进度、图形、面板与说明文字。
 */
export interface VizPart {
  /**
   * 这一节的标题，显示在返回链接下面。
   *
   * 多部分的可视化里，每一节各说一件事（比如「矩阵与向量相乘」
   * 「矩阵与矩阵相乘」），没有标题就分不清自己在哪一节。
   */
  title?: string;

  /**
   * 分段：决定本部分进度条各段宽度与播放节奏。
   *
   * 传**空数组**表示这个可视化没有时间轴：外壳不建进度条与播放控件，
   * 挂载后只渲染一次，之后由实现自己响应交互（滑动条、拖拽等）。
   * 说明文字在这种场景下常显，不做淡入。
   */
  segments: readonly VizSegment[];
  /** 关键帧的内部进度（0..1），决定圆点位置与「下一节」的跳点 */
  keyframes: readonly number[];

  /** 本部分的开场导入语；不写就不显示 */
  intro?: string;

  /**
   * 挂载绘图区。host 是一个空的容器，实现自己往里放 SVG / canvas。
   * 返回的函数会在销毁时调用，用来停 rAF、断监听。
   */
  mountFigure(host: HTMLElement, ctx: VizContext): (() => void) | void;

  /** 挂载右侧面板（滑动条、数值、图例等）。不写就是没有面板 */
  mountPanel?(host: HTMLElement, ctx: VizContext): void;

  /**
   * 每帧更新。t 是本部分内部的进度 0..1。
   *
   * 无时间轴的场景不会每帧被调用 —— 外壳只会在挂载后调一次 t=0，
   * 之后的状态变化由实现自己驱动重绘。
   */
  update(t: number): void;

  /** 当前这一幕的说明文字 */
  caption(t: number): string;

  /**
   * 播放到这里自动停下，等用户手动继续。
   *
   * 用在「这一幕要你自己动手调一调」的地方：进度走到该幕起点就暂停，
   * 控制权交回用户。拖动进度条、点关键帧不受影响，只有自动播放会被拦。
   */
  pauseAt?: readonly number[];

  /**
   * 「先猜再看」的检查点，见 VizCheckpoint。
   *
   * 与 pauseAt 同时落在一点时，先提问；答完继续播放才轮到暂停。
   */
  checkpoints?: readonly VizCheckpoint[];

  /**
   * 下一节的按钮文案。外壳统一渲染「上一节 / 下一节」，
   * 这一项只用来覆盖「下一节」四个字（比如黎曼和那页写成「深入：可积是什么意思」）。
   */
  next?: {
    /** 「下一节」按钮的文字，缺省「下一节」 */
    label?: string;
  };

  /** 进入本部分时是否把焦点放到播放键（默认 true） */
  autofocus?: boolean;
}

/**
 * 多部分可视化：几个互不相干的部分放在同一条内容条目下。
 *
 * 「定积分与黎曼和」就是这种：前半段讲矩形逼近，后半段讲可积性。
 * 两者共用一条路由，但各有各的进度条 —— 看完前半段点「下一节」才进入后半段。
 */
export interface MultiPartViz {
  parts: readonly VizPart[];
  autofocus?: boolean;
}

/** 单部分就直接写那几个字段；多部分用 { parts: [...] } */
export type VizDefinition = VizPart | MultiPartViz;

/** 类型收窄：判断是不是多部分 */
export function isMultiPart(def: VizDefinition): def is MultiPartViz {
  return 'parts' in def;
}

/** 统一取出部分数组 */
export function partsOf(def: VizDefinition): readonly VizPart[] {
  return isMultiPart(def) ? def.parts : [def];
}
