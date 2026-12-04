/**
 * 可视化外壳
 *
 * 负责所有可视化共有的部分：
 *   · 返回链接、舞台布局（绘图区 + 右侧面板）
 *   · 每个部分各自的导入语、进度条与说明文字
 *   · 部分之间的切换（「深入」按钮）
 *
 * 一个可视化可以只有一个部分，也可以有多个。多部分时**每个部分各有
 * 一条进度条**，默认只显示第一个 —— 看完点按钮才切到下一个，时间轴
 * 不共享。这样「前半段讲完了」这件事在进度条上是看得见的：
 * 它走到底了，而不是走到某个分割点。
 *
 * 关于渲染后端：外壳**不假设**用什么画。绘图区就是一个空 div，
 * 实现可以往里放 SVG（当前两个可视化的做法）、Canvas 2D（元素极多时）、
 * 甚至 WebGL 画布（三维曲面、向量场）。外壳只提供尺寸与挂载时机。
 */
import { h } from './svg';
import { preloadMath, renderMathText } from './math-text';
import { Timeline } from './timeline';
import { partsOf, type PanelWidth, type VizContext, type VizDefinition, type VizPart } from './types';

/** 导入语淡出、说明文字淡入的统一时序（各部分共用，保证节奏一致） */
const T_INTRO_OUT_START = 0.04;
const T_INTRO_OUT_END = 0.16;
const T_CAPTION_IN_START = 0.1;
const T_CAPTION_IN_END = 0.22;

/**
 * 进度到这里才算「这一部分讲完了」，「深入」按钮开始淡入。
 *
 * 取 0.985 而不是 1：播放到最后几帧时按钮已在淡入，视觉上与「播完」同步；
 * 拖动条停在末尾附近也该出现，不必精确到小数点后三位。
 */
const T_NEXT_SHOW = 0.985;

function smoothstep(a: number, b: number, x: number): number {
  if (b <= a) return x >= b ? 1 : 0;
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** 单栏面板的最小宽度与弹性系数：一栏 238px / 0.7fr，两栏就翻倍 */
const PANEL_COL_MIN = 238;
const PANEL_COL_FR = 0.7;

export class VizShell {
  readonly root: HTMLElement;

  private readonly parts: readonly VizPart[];

  /** 每个部分的绘图容器 */
  private readonly figureHosts: HTMLElement[] = [];
  /** 每个部分的面板容器 */
  private readonly panelHosts: HTMLElement[] = [];
  /**
   * 每个部分各自的进度条。null 表示这个部分没有时间轴 ——
   * 不建 Timeline，也没有播放控件，只渲染一次。
   */
  private readonly timelines: (Timeline | null)[] = [];
  /** 每个部分的导入语节点 */
  private readonly intros: HTMLElement[] = [];
  /** 各部分的挂载清理函数 */
  private readonly cleanups: (() => void)[] = [];

  private currentPart = 0;

  /** 舞台与右侧面板：栏数变化时要直接改这两个 */
  private readonly stage: HTMLElement;
  private readonly panel: HTMLElement;

  /** 当前已应用的栏数，-1 表示未知（下次调用强制重算） */
  private panelCols = -1;
  /** 当前已应用的每栏宽度，与栏数一起作废 */
  private panelMin = PANEL_COL_MIN;
  private panelFlex = PANEL_COL_FR;
  /**
   * 每个部分**声明过**的面板宽度。
   *
   * mountPanel 只在构造时调一次，切部分不会再调 —— 所以一个部分在挂载时
   * 声明「我这栏要 300px」，切走再切回来必须由外壳按这份记录重新应用，
   * 否则会退回缺省的 238px（表现就是「切一节回来，式子突然变小了」）。
   */
  private panelDecl: Array<{ cols: number; opts?: PanelWidth } | null> = [];

  private readonly figure: HTMLElement;
  private readonly panelSlot: HTMLElement;
  private readonly caption: HTMLElement;
  private readonly captionText: HTMLElement;
  private readonly timelineHost: HTMLElement;

  /** 上一节 / 下一节；只有一个部分时不建 */
  private readonly navWrap: HTMLElement | null = null;
  private readonly prevBtn: HTMLButtonElement | null = null;
  private readonly navNextBtn: HTMLButtonElement | null = null;
  /** 返回链接下面的节标题 */
  private readonly titleEl: HTMLElement;

  /** 上一次渲染的说明文字原文，用来避免每帧重算 KaTeX */
  private lastCaption = '';

  constructor(def: VizDefinition, onBack: () => void) {
    this.parts = partsOf(def);

    this.root = h('div', { class: 'viz' });
    this.root.innerHTML = `
      <div class="viz__head">
        <button class="viz__back" type="button">
          <span aria-hidden="true">←</span> <span class="viz__back-label"></span>
        </button>
        <h1 class="viz__title"></h1>
      </div>

      <div class="viz__stage">
        <div class="viz__figure"></div>
        <aside class="viz__panel" aria-live="polite">
          <p class="viz__caption"><span class="viz__caption-text"></span></p>
          <div class="viz__panel-slot"></div>
        </aside>
      </div>

      <div class="viz__timelines"></div>
    `;

    const q = <T extends Element>(sel: string): T => this.root.querySelector(sel) as T;
    this.stage = q<HTMLElement>('.viz__stage');
    this.panel = q<HTMLElement>('.viz__panel');
    this.figure = q<HTMLElement>('.viz__figure');
    this.panelSlot = q<HTMLElement>('.viz__panel-slot');
    this.caption = q<HTMLElement>('.viz__caption');
    this.captionText = q<HTMLElement>('.viz__caption-text');
    this.timelineHost = q<HTMLElement>('.viz__timelines');

    q<HTMLButtonElement>('.viz__back').addEventListener('click', onBack);
    this.titleEl = q<HTMLElement>('.viz__title');

    // 上一节 / 下一节只建一组，位置固定在进度条上方 ——
    // 各部分的进度条会互相切换，按钮不必跟着重建。
    //
    // 导航放进时间轴容器里：容器是定位上下文，按钮绝对定位居中后，
    // 有进度条就叠在它上方，没有进度条就正好落在进度条的位置。
    // 没有时间轴的节（segments 为空）永远到不了「播完」，
    // 所以它一挂上就把导航显示出来；有时间轴的节仍按老规矩，
    // 播到本段末尾再出现。
    if (this.parts.length > 1) {
      const nav = h('div', { class: 'viz__nav' });
      this.prevBtn = h('button', { class: 'viz__nav-btn viz__nav-btn--prev', type: 'button' });
      this.prevBtn.textContent = '← 上一节';
      this.prevBtn.addEventListener('click', () => this.switchTo(this.currentPart - 1));

      this.navNextBtn = h('button', { class: 'viz__nav-btn viz__nav-btn--next', type: 'button' });
      this.navNextBtn.textContent = '下一节 →';
      this.navNextBtn.addEventListener('click', () => this.switchTo(this.currentPart + 1));

      nav.append(this.prevBtn, this.navNextBtn);
      this.navWrap = nav;
      // 放进时间轴容器：按钮相对容器绝对定位，叠在进度条上方居中
      this.timelineHost.append(nav);
    }

    // 逐个部分建容器、面板与进度条
    this.parts.forEach((part, index) => {
      const figureHost = h('div', { class: 'viz__part' });
      this.figure.append(figureHost);
      this.figureHosts.push(figureHost);

      const panelHost = h('div', { class: 'viz__part-panel' });
      this.panelSlot.append(panelHost);
      this.panelHosts.push(panelHost);

      // 没写分段 = 无时间轴：不建进度条，挂载后由实现自己响应交互
      if (part.segments.length === 0) {
        this.timelines.push(null);
      } else {
        const timeline = new Timeline({
          segments: part.segments,
          keyframes: part.keyframes,
          pauseAt: part.pauseAt,
          // 每个部分只更新自己那一份，切走的那个不碰 DOM
          onProgress: (t) => this.render(index, t),
        });
        this.timelineHost.append(timeline.root);
        this.timelines.push(timeline);
      }
    });

    // 先定下当前部分，再挂载 —— 挂载时实现可能就要反向驱动进度
    this.currentPart = 0;

    const self = this;
    this.parts.forEach((part, index) => {
      const ctx: VizContext = {
        get progress() {
          return self.timelines[index]?.progress ?? 0;
        },
        setProgress: (t) => self.timelines[index]?.setT(t),
        setPanelColumns: (cols, opts) => {
          self.panelDecl[index] = { cols, ...(opts ? { opts } : {}) };
          self.applyPanelColumns(cols, opts);
        },
      };

      const cleanup = part.mountFigure(this.figureHosts[index], ctx);
      if (cleanup) this.cleanups.push(cleanup);

      // 导入语盖在绘图区上。文本里的 $...$ 由 KaTeX 渲染，
      // 没加载完时先显示等宽的原文（见 math-text.ts）。
      if (part.intro) {
        const intro = h('div', { class: 'viz__intro' });
        intro.innerHTML = `<p class="viz__intro-text">${renderMathText(part.intro)}</p>`;
        this.figureHosts[index].append(intro);
        this.intros[index] = intro;
      }

      part.mountPanel?.(this.panelHosts[index], ctx);
    });

    // 所有 part 挂载时都会调 setPanelColumns，后挂的会盖掉先挂的。
    // 挂载完成后按当前 part 重新落一次，否则「结论幕 0 栏」会串到第一节。
    this.panelCols = -1;
    const firstDecl = this.panelDecl[0];
    this.applyPanelColumns(firstDecl?.cols ?? 1, firstDecl?.opts);

    this.applyPartVisibility();
    this.render(0, 0);

    // 公式按需加载。到货后把导入语与说明文字重渲染一遍，
    // 把之前兜底的等宽文本换成排版好的公式。
    void preloadMath().then(() => {
      this.parts.forEach((part, index) => {
        const intro = this.intros[index];
        if (intro && part.intro) {
          intro.innerHTML = `<p class="viz__intro-text">${renderMathText(part.intro)}</p>`;
        }
      });
      this.lastCaption = ''; // 强制下一帧重算
      this.render(this.currentPart, this.timelines[this.currentPart]?.progress ?? 0);
    });
  }

  /** 设置返回按钮上的文字（通常是内容条目名） */
  setTitle(text: string): void {
    const label = this.root.querySelector('.viz__back-label');
    if (label) label.textContent = text;
  }

  /** 是否把焦点放到播放键 */
  get autofocus(): boolean {
    return this.parts[this.currentPart]?.autofocus !== false;
  }

  /** 切到第 index 个部分：换容器、换进度条，并回到该部分开头 */
  private switchTo(index: number): void {
    if (index < 0 || index >= this.parts.length || index === this.currentPart) return;

    this.timelines.forEach((timeline) => timeline?.stop());
    this.currentPart = index;
    // 换部分后栏数可能完全不同（0 栏 / 1 栏 / 多栏）。
    // 先作废旧值再落到这一部分自己声明过的宽度（没声明就是缺省的一栏）：
    // 上一个 part 留下的 0 栏或 300px 状态必须清掉，否则会串到这一幕。
    this.panelCols = -1;
    this.panelMin = PANEL_COL_MIN;
    this.panelFlex = PANEL_COL_FR;
    const decl = this.panelDecl[index];
    this.applyPanelColumns(decl?.cols ?? 1, decl?.opts);
    this.applyPartVisibility();

    this.lastCaption = '';
    const timeline = this.timelines[index];
    if (timeline) timeline.setT(0);
    this.render(index, 0);
    this.focus();
  }

  /**
   * 设置右侧面板占几栏。
   *
   * 取代了早先「面板 opacity 到 0 就手动收列宽」的补丁 ——
   * 那种写法要求列宽瞬间切成 0，中间态里说明文字会退化成
   * 每行一个字，把整页撑高、进度条挤出屏幕。
   * 现在由各部分主动声明栏数，外壳只负责换算成网格。
   *
   *   0 栏 → 图占满，面板整块 display:none
   *   N 栏 → 图 2.15fr + N 个 0.7fr 的栏
   */
  private applyPanelColumns(count: number, opts?: PanelWidth): void {
    const cols = Math.max(0, Math.floor(count));
    // 没给就回到缺省：切到别的一幕时不会把这一幕的加宽带过去
    const min = Math.max(PANEL_COL_MIN, Math.floor(opts?.min ?? PANEL_COL_MIN));
    const flex = Math.max(0.2, opts?.flex ?? PANEL_COL_FR);
    if (cols === this.panelCols && min === this.panelMin && flex === this.panelFlex) return;
    this.panelCols = cols;
    this.panelMin = min;
    this.panelFlex = flex;

    // 注意：舞台只分两列（图 + 面板区），面板区**整体**随栏数变宽，
    // 再由 .viz__part-panel 内部均分成 N 栏。
    // 若这里直接给 N 列、panel 内部再分 N 份，同一块宽度会被切两次，
    // 两栏时每栏只剩一百来像素。
    //
    // 这里只写 CSS 变量，**不写内联 grid-template-columns**：布局归样式表，
    // 窄屏媒体查询才能把舞台改成上下两行。早先写内联样式时，内联优先级
    // 盖过媒体查询，手机上仍是左右两栏 —— 右栏的 238px 最小宽是硬性的，
    // 356px 的容器只剩 99px 给图，导入语退化成每行一两个字。
    const lanes = Math.max(1, cols);
    this.stage.dataset.panelCols = String(cols);
    this.stage.style.setProperty('--viz-panel-min', `${min * lanes}px`);
    this.stage.style.setProperty('--viz-panel-flex', `${flex * lanes}fr`);

    // 0 栏时整块移出布局，而不是把宽度压到 0 —— 宽度为 0 会让里面的
    // 说明文字逐字换行，高度暴涨
    this.panel.style.display = cols === 0 ? 'none' : '';
    this.panel.style.setProperty('--viz-panel-cols', String(lanes));
  }

  /** 只让当前部分的容器、面板与进度条可见 */
  private applyPartVisibility(): void {
    this.figureHosts.forEach((el, i) => el.classList.toggle('is-active', i === this.currentPart));
    this.panelHosts.forEach((el, i) => el.classList.toggle('is-active', i === this.currentPart));
    this.timelines.forEach((tl, i) => tl?.root.classList.toggle('is-hidden', i !== this.currentPart));
  }

  /** 一次完整刷新：画面 + 说明文字 + 导入语 + 节标题 + 导航 */
  private render(index: number, t: number): void {
    // 非当前部分的回调一律丢弃：切走之后它可能还会被播放循环推一帧
    if (index !== this.currentPart) return;

    const part = this.parts[index];
    part.update(t);

    // 说明文字可能含 $...$ 公式。只在原文变化时重算 ——
    // 每帧都跑一遍 KaTeX 太浪费。
    const text = part.caption(t);
    if (text !== this.lastCaption) {
      this.lastCaption = text;
      this.captionText.innerHTML = renderMathText(text);
    }

    const intro = this.intros[index];
    if (intro) {
      if (this.timelines[index]) {
        const introOpacity = 1 - smoothstep(T_INTRO_OUT_START, T_INTRO_OUT_END, t);
        intro.style.opacity = String(introOpacity);
      } else {
        // 无时间轴的节没有「淡出」这一刻：导入语会一直盖在图上。
        // 它的信息由常显的说明文字承担，这里直接藏起来。
        intro.style.opacity = '0';
        intro.style.visibility = 'hidden';
      }
      intro.style.pointerEvents = 'none';
    }

    // 无时间轴的场景没有「这一幕」可言，说明文字常显
    const captionOpacity = this.timelines[index]
      ? smoothstep(T_CAPTION_IN_START, T_CAPTION_IN_END, t)
      : 1;
    this.caption.style.opacity = String(captionOpacity);

    // 节标题跟着当前部分走
    this.titleEl.textContent = part.title ?? '';

    // 没有时间轴的节内容比视口矮：别让舞台撑满整屏，
    // 否则「上一节 / 下一节」会被顶到页面最底下，和图上隔着一大片空白
    this.root.classList.toggle('viz--flow', this.timelines[index] === null);

    // 导航：没有时间轴的节一进去就能看见；有时间轴的节播到末尾才出现
    if (this.navWrap && this.prevBtn && this.navNextBtn) {
      const untimed = this.timelines[index] === null;
      const shown = untimed || t >= T_NEXT_SHOW;
      this.navWrap.classList.toggle('is-shown', shown);
      this.prevBtn.disabled = index === 0;
      this.navNextBtn.disabled = index + 1 >= this.parts.length;
      this.navNextBtn.textContent = `${part.next?.label ?? '下一节'} →`;
    }
  }

  setProgress(t: number): void {
    this.timelines[this.currentPart]?.setT(t);
  }

  play(): void {
    this.timelines[this.currentPart]?.play();
  }

  stop(): void {
    this.timelines[this.currentPart]?.stop();
  }

  focus(): void {
    this.timelines[this.currentPart]?.root
      .querySelector<HTMLElement>('.viz__play')
      ?.focus();
  }

  destroy(): void {
    this.timelines.forEach((timeline) => timeline?.destroy());
    this.cleanups.forEach((cleanup) => cleanup());
  }
}
