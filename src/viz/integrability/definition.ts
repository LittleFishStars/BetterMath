/**
 * 可积性：这是「定积分与黎曼和」的**第二部分**，不是独立页面。
 *
 * riemann/definition.ts 把它放进 parts 数组，外壳会为它单独建一条进度条。
 * 所以这里的一切都按「独立的一节」来写：自己的分段、自己的导入语、
 * 从 0 开始淡入 —— 用户点「深入」进来时看到的是全新的开头。
 *
 * 承接第一部分：那边把面积逼近出来了，这里追问
 * ——「黎曼和收敛」到底是什么意思？是不是所有函数都行？
 *
 * 五幕：
 *   0  问题    黎曼和逼近出一个数，但「收敛」需要一个可检验的判据
 *   1  判据    达布判据：上和与下和的夹层能压到任意小 → 可积
 *   2  反例一  狄利克雷函数：任何区间里都有有理点和无理点，
 *              夹层恒等于区间长度，怎么分都不变小
 *   3  反例二  1/√x 在 0 附近无界：上和根本不是有限数，
 *              黎曼和的定义要求 f 有界
 *   4  结论    有界 + 间断点集零测 ⟺ 黎曼可积；
 *              Thomae 函数间断点无穷多却可积，说明关键在「测度」而非「个数」
 *
 * 渲染用四个独立的 <g> 场景，按进度交叉淡化 —— 三个例子的函数不同，
 * 没法挤在同一套坐标里连续变形，分开画反而更清楚。
 */
import { el, h, scale, smoothstep } from '../svg';
import type { VizContext, VizPart } from '../types';
import type { VizSegment } from '../timeline';
import {
  DIRICHLET_GAP,
  DIRICHLET_LOWER,
  DIRICHLET_UPPER,
  GOOD_SPAN,
  GOOD_Y_MAX,
  fmt,
  good,
  goodBounds,
  goodLower,
  goodUpper,
  fmtBound,
  minNForGap,
  unbounded,
  unboundedFirstEdge,
  unboundedLowerSum,
} from './math';

/**
 * 绘图区在 viewBox 里的边界（与黎曼和保持一致，换页时图形位置不跳）。
 * 画布宽度同样由「左右留白相等」反推，坐标系在栏里水平居中。
 */
const PLOT = { left: 74, right: 700, top: 58, bottom: 348 } as const;
const VIEW_W = PLOT.right + PLOT.left; // 774
const VIEW_H = 420;

/** 场景一：好函数的坐标映射 */
const aX = scale([0, GOOD_SPAN], [PLOT.left, PLOT.right]);
const aY = scale([0, GOOD_Y_MAX], [PLOT.bottom, PLOT.top]);

/** 场景二：狄利克雷在 [0, 1] 上，y 只有 0 和 1 两个值 */
const bX = scale([0, 1], [PLOT.left, PLOT.right]);
const bY = scale([0, 1.35], [PLOT.bottom, PLOT.top]);

/** 场景三：1/√x 在 (0, 1] 上，y 画到 3 为止，再往上用箭头示意 */
const cX = scale([0, 1], [PLOT.left, PLOT.right]);
// 场景三的 y 轴不是固定的：它随分割数 n 自适应（见 buildUnbounded），
// 所以这里不设常量，免得有人顺手拿来用。

// ── 分段与关键帧 ──

/**
 * 每一幕的**播放秒数**。t 边界由它按比例推出来，不要手写。
 *
 * 早先 tFrom/tTo 是字面量，和 seconds 两套数各自维护 ——
 * 改一处忘了另一处，进度条上每段的物理宽度就和播放节奏对不上了。
 * 现在只改这个数组，边界与关键帧都会跟着走。
 */
const SEGMENT_SECONDS = [
  5.0, // 0 问题：好函数切细就收敛（原来是两幕合并，8.6 秒太拖）
  5.0, // 1 反例一
  4.2, // 2 反例二
  4.6, // 3 结论
] as const;

const SEGMENTS: readonly VizSegment[] = (() => {
  const total = SEGMENT_SECONDS.reduce((sum, s) => sum + s, 0);
  let acc = 0;
  return SEGMENT_SECONDS.map((seconds) => {
    const tFrom = acc / total;
    acc += seconds;
    return { tFrom, tTo: acc / total, seconds };
  });
})();

/** 段边界 + 首尾：0, 每段的 tTo */
const KEYFRAMES: readonly number[] = [0, ...SEGMENTS.map((s) => s.tTo)];

/**
 * 每一幕的**结尾**时刻（= 段边界），全部从 SEGMENTS 推出来。
 *
 * 这是「这一幕演完了」的唯一真源：
 *   · 暂停点直接读它 —— 要停，就停在段边界上
 *   · 交叉淡化也读它 —— 但那是淡化自己的排期（它必须等这一幕演完才开始）
 * 两者各取所需，谁也不定义谁。之前把暂停点写成「淡化起点」，
 * 才会出现「进度条没走满、画面却已经到结论」的毛病。
 */
const SEG_END = SEGMENTS.map((s) => s.tTo); // [0.266, 0.532, 0.755, 1]

const T_END_PROBLEM = SEG_END[0]; //   0.266  问题讲完（好函数切细到满足 ε）
const T_END_CASE1 = SEG_END[1]; //     0.532  反例一讲完
const T_END_CASE2 = SEG_END[2]; //     0.755  反例二讲完

/** 场景一淡入：只留一句导入语、图完全空着，点第一帧会以为没加载 */
const T_A_IN_START = 0.02;
const T_A_IN_END = 0.12;

// ── 场景切换 ──
//
// 淡化排在「这一幕演完」之后：起点是该幕的段边界，终点在它之后 CROSSFADE 处。
// 为什么不是「边界前开始、边界处完成」：那样暂停时画面已经淡成一半，
// 进度条那一段也只走了 (边界 − CROSSFADE) 的比例，看起来像「没演完就停」。
// 时长 0.05 不足一段的 1/10，播放时感觉是瞬时切换。
const CROSSFADE = 0.05;

const T_AB_START = T_END_PROBLEM;
const T_AB_END = T_END_PROBLEM + CROSSFADE;

const T_BC_START = T_END_CASE1;
const T_BC_END = T_END_CASE1 + CROSSFADE;

const T_CD_START = T_END_CASE2;
const T_CD_END = T_END_CASE2 + CROSSFADE;

/**
 * 反例二 → 结论：几乎硬切。
 *
 * 若照常交叉淡化，两幕会叠将近一秒 —— 卡片渐显时背后全是反例二的
 * 点阵、曲线和 ∞，整屏糊成一团，看着不像「结论幕在出现」。
 * 结论幕本来就不依赖上一幕的图形，所以让场景 C 在 0.005（约 0.16 秒）
 * 内退干净，D 再从 0.86 一路显到 0.91：过渡过程基本就是
 * 「干净背景上的卡片渐显」。
 *
 * 不能再靠缩到 0 来做「完全硬切」：0.86 是暂停点，那一帧 C 必须还是完整的，
 * 所以只能在 t 略大于 0.86 之后再退，留一个极短但非零的窗口。
 */
const T_C_OUT_END = T_CD_START + 0.005;

/**
 * ε 的取值范围。
 *
 * 用对数刻度：从 0.5 拖到 0.005，滑块的等长位移对应 ε 的等比例缩小 ——
 * 线性刻度下前 90% 的行程都在「差一点点」，感受不到量级变化。
 */
const EPS_MAX = 0.5;
const EPS_MIN = 0.005;
const EPS_SLIDER_STEPS = 1000;

/** 图形上最多画这么多段；计算允许更大，超出的只在文字里报数 */
const A_N_DRAW_CAP = 128;

// 滑块往右 = ε 更小 = 要求更严。方向反过来的话，读者会以为拖到头就「更宽松」。
const sliderToEps = (value: number): number =>
  EPS_MAX * (EPS_MIN / EPS_MAX) ** (value / EPS_SLIDER_STEPS);

const epsToSlider = (eps: number): number =>
  Math.round(
    (Math.log(eps / EPS_MAX) / Math.log(EPS_MIN / EPS_MAX)) * EPS_SLIDER_STEPS,
  );

/** ε 的显示：太小的小数用科学计数不好读，统一保留三位有效数字 */
function fmtEps(eps: number): string {
  if (eps >= 0.1) return eps.toFixed(3);
  if (eps >= 0.01) return eps.toFixed(4);
  return eps.toFixed(4);
}

/** 场景二固定用 6 段 —— 要能看清每段里「上下两排点都在」 */
const B_N = 6;

/**
 * 反例一幕里用户能把 n 拖到多大。
 *
 * 上限不是技术限制（画得下），是**可读性**：段再窄，
 * 「每段里上下两排点都在」就退化成一团阴影，看不出想表达的东西。
 */
const DIRICHLET_MAX_N = 32;

/** 反例二（1/√x）默认切成几段。比 6 稍细，一上来就能看出第一段贴着 y 轴 */
const C_N = 8;

/** 反例一的引导语：先鼓励调大，调到顶就点破「再大也没用」 */
function hintForDirichlet(n: number): string {
  if (n >= DIRICHLET_MAX_N) return '已经切到最细，差还是 1。每段里两种点都还在。';
  if (n <= B_N) return '把 n 往右拖大，看看差会不会变小。';
  return '差没变。区间再小，两种点也都还在。';
}

/**
 * 反例二的引导语。
 *
 * 要点是让用户发现方向搞反了：调大 n 是让第一段**变窄**，
 * 但 1/√x 在段左端点冲向无穷，所以上确界一点没降 ——
 * 反而是「右端点」那个数字在涨。细化的直觉在这里第一次失效。
 */
function hintForUnbounded(n: number): string {
  if (n >= DIRICHLET_MAX_N) return '段已经切到最细 —— 第 1 段更窄，M₁ 却还是 ∞。';
  if (n <= C_N) return '把 n 往右拖大，看看第 1 段的上确界会不会变小。';
  return '第 1 段变窄了，可它右端点的值反而在变大。';
}

const INTRO =
  '黎曼和逼近出一个数，但「收敛」需要一条能动手检验的判据。' +
  '这一节看这条判据，以及两种让它彻底失效的函数。';

// ── 路径构造 ──

/** 场景一的曲线 */
function goodCurvePath(): string {
  const points: string[] = [];
  const steps = 220;
  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * GOOD_SPAN;
    points.push(`${i === 0 ? 'M' : 'L'}${aX(x).toFixed(2)},${aY(good(x)).toFixed(2)}`);
  }
  return points.join(' ');
}

/** 场景一某个小区间上「上和与下和之间的夹层」 */
function gapPath(x0: number, x1: number, min: number, max: number): string {
  return [
    `M${aX(x0).toFixed(2)},${aY(min).toFixed(2)}`,
    `L${aX(x1).toFixed(2)},${aY(min).toFixed(2)}`,
    `L${aX(x1).toFixed(2)},${aY(max).toFixed(2)}`,
    `L${aX(x0).toFixed(2)},${aY(max).toFixed(2)}`,
    'Z',
  ].join(' ');
}

/**
 * 场景三的曲线：只画 y ≤ yMax 的那截。
 *
 * yMax 随 n 变化（见 buildUnbounded），所以这里不能写死 3 ——
 * 写死的话 n 一大，曲线刚出图顶就没了，右侧只剩一条水平线。
 */
function unboundedCurvePathFor(yMax: number): string {
  const yTo = scale([0, yMax], [PLOT.bottom, PLOT.top]);
  const points: string[] = [];
  const xStart = Math.min(1, 1 / (yMax * yMax)); // y = yMax 时对应的 x
  const steps = 160;
  for (let i = 0; i <= steps; i += 1) {
    const x = xStart + ((1 - xStart) * i) / steps;
    points.push(`${i === 0 ? 'M' : 'L'}${cX(x).toFixed(2)},${yTo(unbounded(x)).toFixed(2)}`);
  }
  return points.join(' ');
}

/** 刻度步长：按上限挑一个 1/2/5×10^k，让图上落 4 格左右，别挤成一片 */
function niceStep(yMax: number): number {
  const raw = yMax / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow;
  const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return mult * pow;
}

/** 刻度数字：整数不带小数点，半格保留一位 */
function fmtTick(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

export function createIntegrabilityViz(): VizPart {
  // ── 场景容器 ──
  let sceneA: SVGGElement;
  let sceneB: SVGGElement;
  let sceneC: SVGGElement;
  let sceneD: SVGGElement;

  // ── 共用坐标轴 ──
  let axesLayer: SVGGElement;

  // ── 场景一子层 ──
  let aCurve: SVGGElement;
  let aLower: SVGGElement;
  let aUpper: SVGGElement;
  let aGap: SVGGElement;

  // ── 面板 ──
  let panelEl: HTMLElement;
  let upperValue: HTMLElement;
  let lowerValue: HTMLElement;
  let gapValue: HTMLElement;
  let metricLabel: HTMLElement;
  let metricNote: HTMLElement;

  let drawnN = -1;

  /** 用户当前设定的 ε（允许的上下和差距） */
  let eps = 0.1;
  let epsRange: HTMLInputElement;
  let epsValue: HTMLElement;
  let nValue: HTMLElement;

  /**
   * 反例一幕里**用户自己试**的分割数。
   *
   * 好函数那一幕的 n 是系统反解出来的（给定 ε 报一个 n），用户只需看；
   * 到了 狄利克雷这里反过来 —— 没有正确答案可报，
   * 所以把 n 交给用户拖，让他亲眼看到「切得再细，差还是 1」。
   * 这就是「自己找，然后发现找不到」。
   */
  let userN = B_N;

  /** 反例二里用户自己试的分割数。和 userN 分开记：两个反例各拖各的 */
  let userC = C_N;

  /**
   * n 滑块当前服务的是哪一幕。
   *
   * 两个反例共用同一个滑块（面板里放不下两个），但值要分开存，
   * 所以得知道「此刻拖的是谁」。null = 不在任何反例幕，滑块隐藏。
   */
  let nMode: 'dirichlet' | 'unbounded' | null = null;

  /**
   * 外壳给的上下文。update() 的签名里没有它，所以在 mountPanel 存一份 ——
   * 结论幕要声明「这一屏不要面板」，得通过它告诉外壳。
   */
  let ctxRef: VizContext | null = null;

  let nBlock: HTMLElement;
  let nRange: HTMLInputElement;
  let nOut: HTMLElement;
  let nHint: HTMLElement;

  /**
   * 场景一当前该画多少段。
   *
   * 目标值由 ε 决定（用户拖滑块，n 跟着变 —— 这就是「无论要多小，
   * 总能报出一个 n」的操作版）。第一幕期间从 1 平滑长到这个目标：
   * 播完时画面正好停在「判据」的起点，不会从 1 个矩形突然跳成几十个。
   */
  const nForDisplay = (t: number): number => {
    const target = Math.min(A_N_DRAW_CAP, minNForGap(eps) ?? A_N_DRAW_CAP);
    if (t < T_END_PROBLEM) {
      const p = smoothstep(0, T_END_PROBLEM, t);
      return Math.max(1, Math.round(1 + (target - 1) * p));
    }
    return target;
  };

  /** 重画场景一的矩形与夹层 */
  const redrawA = (n: number): void => {
    drawnN = n;
    const bounds = goodBounds(n);
    const lower = document.createDocumentFragment();
    const upper = document.createDocumentFragment();
    const gaps = document.createDocumentFragment();

    for (const { x0, x1, min, max } of bounds) {
      const left = aX(x0);
      const width = Math.max(0, aX(x1) - left);

      lower.append(
        el('rect', {
          x: left.toFixed(2),
          y: aY(min).toFixed(2),
          width: width.toFixed(2),
          height: Math.max(0, aY(0) - aY(min)).toFixed(2),
          class: 'viz__rect viz__rect--lower',
        }),
      );

      gaps.append(el('path', { d: gapPath(x0, x1, min, max), class: 'viz__gap-area' }));

      upper.append(
        el('rect', {
          x: left.toFixed(2),
          y: aY(max).toFixed(2),
          width: width.toFixed(2),
          height: Math.max(0, aY(0) - aY(max)).toFixed(2),
          class: 'viz__rect viz__rect--upper',
        }),
      );
    }

    aLower.replaceChildren(lower);
    aGap.replaceChildren(gaps);
    aUpper.replaceChildren(upper);
  };

  // 说明文字里的 $...$ 由 KaTeX 渲染（见 math-text.ts）
  const captionFor = (t: number): string => {
    // 用 T_AB_END（0.50）而不是段边界 0.45：A→B 的淡化从 0.45 才开始，
    // 停在 0.45 那一帧画面上还是场景 A，文案不能先跳成反例。
    if (t < T_AB_END) return '黎曼和给了一个数。但要称它「积分」，得先说明什么时候它真的收敛。';
    // 这一幕演完直接进反例。原来中间还有一幕专门讲达布条件
    // （「上和和的夹层能压到任意小」），和上一幕的黎曼和演示重复，已删。
    if (t < T_BC_END) {
      return (
        '狄利克雷函数：有理点取 1、无理点取 0。' +
        '任何区间里两种点都稠密，所以 $U-L\\equiv 1$。'
      );
    }
    if (t < T_CD_END) {
      return '换成 $1/\\sqrt{x}$：它在 0 附近无界，上和 $M_i$ 根本没有有限值。';
    }
    // 结论幕：判据已经印在图上的标题里（「有界 + 间断点集零测 ⇔ 黎曼可积」），
    // 右侧再说一遍就是重复，而且那时面板已经淡出、旁边只剩这一句更显孤零。
    // 留空，让三张对比卡片单独成为这一屏的焦点。
    return '';
  };

  return {
    segments: SEGMENTS,
    keyframes: KEYFRAMES,
    intro: INTRO,

    /**
     * 暂停点：**段边界**，与交叉淡化没有关系。
     *
     * 只在需要停下来消化/动手的几幕结尾停 —— **不是每一幕都停**：
     *   · 0.45 判据讲完：这一部分的核心是「自己动手调 ε 感受一下」，
     *     自动播过去等于白讲，用户还没来得及拖滑块画面就切走了
     *   · 0.68 / 0.86 两个反例讲完：各自的结论（差恒为 1 / 上和不存在）
     *     要停留几秒才看得清
     * 第一幕（0.18）不停：开场只交代问题，停了反而打断节奏；
     * 最后一幕也不用停 —— 播到 1 本来就是终点。
     *
     * 这三个值取自 SEG_END（SEGMENTS 的 tTo），不是 T_AB_START 那类淡化常量。
     * 淡化只是**恰好**也从段边界起步（它必须排在暂停之后），
     * 哪天要调淡化，不该连带把暂停点挪走。
     */
    pauseAt: [T_END_PROBLEM, T_END_CASE1, T_END_CASE2],

    mountFigure(host: HTMLElement): void {
      const svg = el('svg', {
        class: 'viz__plot',
        viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
        role: 'img',
        'aria-label': '可积判据、狄利克雷函数与无界函数的对比示意',
      });

      // ── 共用坐标轴（只有场景一、三用得上，画一次就够）──
      const axes = el('g', { class: 'viz__grid' });
      axesLayer = axes;
      axes.append(
        el('line', {
          x1: PLOT.left,
          y1: PLOT.bottom,
          x2: PLOT.right,
          y2: PLOT.bottom,
          class: 'viz__axis',
        }),
        el('line', {
          x1: PLOT.left,
          y1: PLOT.top,
          x2: PLOT.left,
          y2: PLOT.bottom,
          class: 'viz__axis',
        }),
      );

      // ── 场景一：好函数 ──
      sceneA = el('g', { class: 'viz__scene viz__scene--a' });
      aLower = el('g', { class: 'viz__lower' });
      aGap = el('g', { class: 'viz__gap' });
      aUpper = el('g', { class: 'viz__upper' });
      aCurve = el('g', { class: 'viz__curve-layer' });
      aCurve.append(
        el('path', { d: goodCurvePath(), class: 'viz__curve' }),
        (() => {
          const label = el('text', {
            // 挂在曲线右端的内侧上方：摆到外侧（x > PLOT.right）会被 viewBox 裁掉
            x: aX(GOOD_SPAN) - 6,
            y: aY(good(GOOD_SPAN)) - 12,
            'text-anchor': 'end',
            class: 'viz__curve-label',
          });
          label.textContent = 'f(x)';
          return label;
        })(),
      );
      sceneA.append(aLower, aGap, aUpper, aCurve);

      // ── 场景二：狄利克雷 ──
      sceneB = el('g', { class: 'viz__scene viz__scene--b' });
      sceneB.append(buildDirichlet(B_N));

      // ── 场景三：无界函数 ──
      sceneC = el('g', { class: 'viz__scene viz__scene--c' });
      sceneC.append(buildUnbounded(userC));

      // ── 场景四：三例对比 ──
      sceneD = el('g', { class: 'viz__scene viz__scene--d' });
      sceneD.append(buildSummary());

      svg.append(axes, sceneA, sceneB, sceneC, sceneD);
      host.append(svg);
    },

    mountPanel(host: HTMLElement, ctx: VizContext): void {
      ctxRef = ctx;
      panelEl = h('div', { class: 'viz__panel-a' });
      panelEl.innerHTML = `
        <label class="viz__n-label" for="viz-eps">允许的差距 ε</label>
        <div class="viz__n-row">
          <input class="viz__n-range" id="viz-eps" type="range"
                 min="0" max="${EPS_SLIDER_STEPS}" step="1" value="${epsToSlider(eps)}">
          <output class="viz__eps-value" for="viz-eps">${fmtEps(eps)}</output>
        </div>

        <!-- id 必须和黎曼和那一部分的 viz-n 区分开：
             两个 part 同时在 DOM 里，重名会让 label 关联到错误的滑块 -->
        <div class="viz__n-block" data-n-block hidden>
          <label class="viz__n-label" for="viz-dn">分割数 n</label>
          <div class="viz__n-row">
            <input class="viz__n-range" id="viz-dn" type="range"
                   min="1" max="${DIRICHLET_MAX_N}" step="1" value="${userN}">
            <output class="viz__n-value" for="viz-dn">${userN}</output>
          </div>
          <p class="viz__n-hint" data-n-hint></p>
        </div>

        <p class="viz__metric-label">需要分割数 n</p>
        <p class="viz__metric-value" data-metric="n">—</p>
        <p class="viz__metric-note" data-metric="note"></p>

        <dl class="viz__sums">
          <div class="viz__sum viz__sum--upper">
            <dt>上和</dt><dd class="viz__sum-value" data-sum="upper">—</dd>
          </div>
          <div class="viz__sum viz__sum--lower">
            <dt>下和</dt><dd class="viz__sum-value" data-sum="lower">—</dd>
          </div>
          <div class="viz__sum viz__sum--exact">
            <dt>差</dt><dd class="viz__sum-value" data-sum="gap">—</dd>
          </div>
        </dl>
      `;
      host.append(panelEl);

      epsRange = panelEl.querySelector('#viz-eps') as HTMLInputElement;
      epsValue = panelEl.querySelector('.viz__eps-value') as HTMLElement;
      nValue = panelEl.querySelector('[data-metric="n"]') as HTMLElement;
      nBlock = panelEl.querySelector('[data-n-block]') as HTMLElement;
      nRange = panelEl.querySelector('#viz-dn') as HTMLInputElement;
      nOut = panelEl.querySelector('.viz__n-value') as HTMLElement;
      nHint = panelEl.querySelector('[data-n-hint]') as HTMLElement;
      metricLabel = panelEl.querySelector('.viz__metric-label') as HTMLElement;
      metricNote = panelEl.querySelector('[data-metric="note"]') as HTMLElement;
      upperValue = panelEl.querySelector('[data-sum="upper"]') as HTMLElement;
      lowerValue = panelEl.querySelector('[data-sum="lower"]') as HTMLElement;
      gapValue = panelEl.querySelector('[data-sum="gap"]') as HTMLElement;

      // 用户自己拖 n：重画当前那一幕，读数由 update 跟着刷新。
      // 两个反例共用这个滑块，值分开记（userN / userC）。
      nRange.addEventListener('input', () => {
        const v = Number(nRange.value);
        nOut.textContent = String(v);
        if (nMode === 'unbounded') {
          userC = v;
          nHint.textContent = hintForUnbounded(v);
          sceneC.replaceChildren(buildUnbounded(v));
        } else {
          userN = v;
          nHint.textContent = hintForDirichlet(v);
          sceneB.replaceChildren(buildDirichlet(v));
        }
        ctx.setProgress(ctx.progress);
      });
      nHint.textContent = hintForDirichlet(userN);

      epsRange.addEventListener('input', () => {
        eps = sliderToEps(Number(epsRange.value));
        epsValue.textContent = fmtEps(eps);
        // n 会变，图必须重画；用当前进度原地刷一帧即可
        drawnN = -1;
        ctx.setProgress(ctx.progress);
      });
    },

    update(t: number): void {
      // ── 场景一 ──
      const n = nForDisplay(t);
      if (n !== drawnN) redrawA(n);

      const aOpacity =
        smoothstep(T_A_IN_START, T_A_IN_END, t) * (1 - smoothstep(T_AB_START, T_AB_END, t));
      sceneA.style.opacity = String(aOpacity);

      // 夹层随分割加细而变薄，所以上和的虚线也要一起淡 ——
      // 分段太多时虚线框会糊成一片纹理。
      const denseFade = 1 - smoothstep(0.32, 0.4, t) * 0.55;
      aUpper.style.opacity = String(denseFade);

      // ── 场景二 ──
      const bOpacity =
        smoothstep(T_AB_START, T_AB_END, t) * (1 - smoothstep(T_BC_START, T_BC_END, t));
      sceneB.style.opacity = String(bOpacity);

      // ── 场景三 ──
      const cOpacity =
        smoothstep(T_BC_START, T_BC_END, t) * (1 - smoothstep(T_CD_START, T_C_OUT_END, t));
      sceneC.style.opacity = String(cOpacity);

      // ── 场景四 ──
      const dOpacity = smoothstep(T_CD_START, T_CD_END, t);
      sceneD.style.opacity = String(dOpacity);

      // 坐标轴只属于场景一（f 的曲线）和场景三（1/√x）。
      // 狄利克雷那幕没有坐标概念、结论幕是三张卡片 ——
      // 留着那对 L 形轴线和卡片抢视线，所以跟着淡出。
      axesLayer.style.opacity = String(Math.max(aOpacity, cOpacity));

      // ── 面板：ε 滑块始终在，下面的读数随场景变 ──
      //
      // 结论幕是一排对比卡片，右侧的 ε、判据、上和/下和在那里都没有对应物，
      // 所以整块不要 —— 直接跟外壳说「这一屏 0 栏」，图会顺势占满整幅。
      //
      // 用严格大于 T_CD_START：
      //   · t == 0.86（反例二的暂停点）仍是 1 栏 —— 那一刻画面还是场景 C，
      //     用户要拖 ε 和 n，面板必须在
      //   · 一按播放 t 就大于 0.86，立刻 0 栏，卡片从第一帧起就是居中位置
      ctxRef?.setPanelColumns(t > T_CD_START ? 0 : 1);

      const panelOpacity = smoothstep(0.06, 0.18, t);
      panelEl.style.opacity = String(panelOpacity);
      // 滑块要能拖，不能像纯展示面板那样关掉 pointer-events
      panelEl.style.pointerEvents = panelOpacity < 0.5 ? 'none' : 'auto';
      epsValue.textContent = fmtEps(eps);

      // n 滑块在两个反例幕都露面：那是要用户自己动手去「找」的两幕。
      // 判断条件用淡化完成点，保证场景完全可见时滑块才可用。
      const nModeNow: 'dirichlet' | 'unbounded' | null =
        t >= T_AB_END && t < T_BC_END
          ? 'dirichlet'
          : t >= T_BC_END && t < T_CD_END
            ? 'unbounded'
            : null;

      // 只在「换幕」那一刻同步滑块，不能每帧写 value ——
      // 那会把用户正拖着的把手弹回去。
      if (nMode !== nModeNow) {
        nMode = nModeNow;
        if (nModeNow !== null) {
          const v = nModeNow === 'dirichlet' ? userN : userC;
          nRange.value = String(v);
          nOut.textContent = String(v);
          nHint.textContent =
            nModeNow === 'dirichlet' ? hintForDirichlet(v) : hintForUnbounded(v);
        }
      }

      const showNRange = nModeNow !== null;
      if (nBlock.hidden === showNRange) nBlock.hidden = !showNRange;

      if (t < T_AB_END) {
        // 场景一：能积。给定 ε，报出需要的 n —— 这就是「总能达到」
        const need = minNForGap(eps);
        // 数字按**真实需要的 n** 算，不是图上画的那 128 段 ——
        // 否则会出现「n = 804 但实际差 0.031 > ε」这种自相矛盾的读数
        const calcN = need ?? A_N_DRAW_CAP;
        const lower = goodLower(calcN);
        const upper = goodUpper(calcN);
        metricLabel.textContent = '需要分割数 n';
        nValue.textContent = need === null ? '找不到' : String(need);
        metricNote.textContent =
          need === null
            ? 'ε 太小，n 到上限仍不满足'
            : t < T_END_PROBLEM
              ? `正在细分到 ${need} 段`
              : calcN > A_N_DRAW_CAP
                ? `实际差 ${fmtEps(upper - lower)} ≤ ε ✓（图上按 ${A_N_DRAW_CAP} 段画）`
                : `实际差 ${fmtEps(upper - lower)} ≤ ε ✓`;
        upperValue.textContent = fmt(upper);
        lowerValue.textContent = fmt(lower);
        gapValue.textContent = fmtEps(upper - lower);
      } else if (t < T_BC_END) {
        // 场景二：处处不连续的那个反例 —— 差恒为 1，ε 再大也没用。
        // 大数字报「找不到」是结论；note 交代用户试到哪儿，让他看见「n 变了、差没变」。
        metricLabel.textContent = '满足 ε 的 n';
        nValue.textContent = '找不到';
        metricNote.textContent = `n = ${userN}，差 1.000 仍大于 ε = ${fmtEps(eps)} ✗`;
        upperValue.textContent = fmt(DIRICHLET_UPPER);
        lowerValue.textContent = fmt(DIRICHLET_LOWER);
        gapValue.textContent = fmt(DIRICHLET_GAP);
      } else if (t < T_CD_END) {
        // 场景三：无界 —— 上和那一条根本没有有限值，下和却好好存在着。
        // 两个数摆在一起，用户才看得出卡住的是哪一边。
        const edge = unboundedFirstEdge(userC);
        metricLabel.textContent = '第 1 段的上确界';
        nValue.textContent = '∞';
        metricNote.textContent =
          `n = ${userC}：第 1 段只剩 1/${userC} 宽，右端点已经涨到 ${fmtBound(edge)}，` +
          '可上确界看的是更靠左的那一端 —— 那里是 ∞';
        upperValue.textContent = '∞';
        lowerValue.textContent = fmt(unboundedLowerSum(userC));
        gapValue.textContent = '∞';
      } else {
        // 场景四：判据
        metricLabel.textContent = '可积的判据';
        nValue.textContent = '有界 + 零测';
        metricNote.textContent = '间断点集的测度必须为 0';
        upperValue.textContent = '—';
        lowerValue.textContent = '—';
        gapValue.textContent = '—';
      }
    },

    caption: captionFor,
  };
}

/**
 * 场景二：狄利克雷函数的点阵
 *
 * 每个小区间里画两排点：上排代表有理点（值 1）、下排代表无理点（值 0）。
 * 两排点在**每一段**里都出现 —— 这正是它不可积的原因，
 * 不是「画得不够密」，而是任何尺度下两种点都还在。
 */
function buildDirichlet(n: number): SVGGElement {
  const g = el('g', { class: 'viz__dirichlet' });
  const step = 1 / n;

  // 每段之间的竖直分隔线。
  // 早先这里画的是「上和矩形」的虚线框 —— 它的上下边正好和 D=1 / D=0
  // 两排点重合，看上去只是一组竖线，反而让人以为是分隔线。
  // 现在只留真正的分隔线，夹层高度改由右侧的双箭头标注。
  for (let i = 1; i < n; i += 1) {
    const x = bX(i * step);
    g.append(
      el('line', {
        x1: x.toFixed(2),
        y1: bY(1).toFixed(2),
        x2: x.toFixed(2),
        y2: bY(0).toFixed(2),
        class: 'viz__guide',
      }),
    );
  }

  // 每一段里的两排点。
  // 段数一多，固定 9 个点会挤成一条线，总点数也会涨到上千 ——
  // 按总量摊（每排约 54 个）让疏密始终可读。
  const dotsPerSegment = Math.max(1, Math.round(54 / n));
  for (let i = 0; i < n; i += 1) {
    const x0 = i * step;
    for (let k = 0; k < dotsPerSegment; k += 1) {
      const x = x0 + (step * (k + 0.5)) / dotsPerSegment;
      g.append(
        el('circle', { cx: bX(x).toFixed(2), cy: bY(1).toFixed(2), r: 2.1, class: 'viz__dot-rational' }),
        el('circle', { cx: bX(x).toFixed(2), cy: bY(0).toFixed(2), r: 2.1, class: 'viz__dot-irrational' }),
      );
    }
  }

  // 两条水平参考线
  g.append(
    el('line', {
      x1: PLOT.left,
      y1: bY(1),
      x2: PLOT.right,
      y2: bY(1),
      class: 'viz__guide',
    }),
    el('line', {
      x1: PLOT.left,
      y1: bY(0),
      x2: PLOT.right,
      y2: bY(0),
      class: 'viz__guide',
    }),
  );

  // 标注挂在 y 轴左侧：右侧只剩 20px，文字会被 viewBox 裁掉半截
  const top = el('text', {
    x: PLOT.left - 12,
    y: bY(1) + 4,
    'text-anchor': 'end',
    class: 'viz__curve-label',
  });
  top.textContent = 'D=1';
  const bottom = el('text', {
    x: PLOT.left - 12,
    y: bY(0) + 4,
    'text-anchor': 'end',
    class: 'viz__curve-label',
  });
  bottom.textContent = 'D=0';
  g.append(top, bottom);

  // 两句话就是这一幕的整个论证：
  //   稠密 → 每段的 sup 恒为 1、inf 恒为 0 → 上和/下和不随 n 变化。
  // 分别贴在上排点上方与下排点下方，离它解释的那排点最近。
  const upperNote = el('text', {
    x: PLOT.left + 12,
    y: bY(1) - 16,
    class: 'viz__scene-tag',
  });
  upperNote.textContent = '无论区间多小，都有有理点 → 上和 = 1';

  const lowerNote = el('text', {
    x: PLOT.left + 12,
    y: bY(0) + 26,
    class: 'viz__scene-tag',
  });
  lowerNote.textContent = '无论区间多小，都有无理点 → 下和 = 0';

  g.append(upperNote, lowerNote);

  // 夹层高度：一段竖直双箭头，标「差 = 1」。
  // 这比画矩形更贴切 —— 这里的上下和之差就是这两排点之间的整段距离。
  const arrowX = bX(0.5);
  const topY = bY(1) + 6;
  const bottomY = bY(0) - 6;
  g.append(
    el('line', { x1: arrowX, y1: topY, x2: arrowX, y2: bottomY, class: 'viz__gap-arrow' }),
    el('path', {
      d: `M${arrowX - 4},${topY + 8} L${arrowX},${topY + 1} L${arrowX + 4},${topY + 8}`,
      class: 'viz__gap-arrow',
    }),
    el('path', {
      d: `M${arrowX - 4},${bottomY - 8} L${arrowX},${bottomY - 1} L${arrowX + 4},${bottomY - 8}`,
      class: 'viz__gap-arrow',
    }),
  );
  const gapLabel = el('text', {
    x: arrowX + 12,
    y: bY(0.5) + 4,
    class: 'viz__gap-label',
  });
  gapLabel.textContent = '差 = 1';
  g.append(gapLabel);

  return g;
}

/**
 * 场景三：1/√x 冲向无穷。
 *
 * 画法与黎曼和一致：下和是实心矩形、上和是虚线框，两者的夹缝用暖色标出来 ——
 * 那道缝就是「和的误差」。差别只在一个地方：
 * 第一段 [0, 1/n] 的上确界是 **∞**（左端点贴 0），
 * 它不随 n 变矮，只随 n 变窄，所以那一段永远顶到图顶外，用 ∞ 标明。
 *
 * y 轴随 n 自适应：上限取第二段的上确界 √n 再留一点余量。
 * 固定视口（比如 [0,3]）时，n 一过 10，几乎每一段的上和都冲出去，
 * 整幅图只剩一条曲线和一堆竖线 —— 看不出「每段都有上和」。
 * 缩放之后第一段照样是 ∞，但其余各段都完整落在图里。
 */
function buildUnbounded(n: number): SVGGElement {
  const g = el('g', { class: 'viz__unbounded' });
  const step = 1 / n;

  // 第二段 [1/n, 2/n] 的上确界 = 1/√(1/n) = √n，是除第一段外最大的一个。
  // 留 25% 余量：第一段的 ∞ 只能画成「下和顶上到图顶」的一条带子，
  // 余量太小那条带子就薄得看不出来（1.12 倍时只有 0.4 个单位高）。
  const yMax = Math.sqrt(n) * 1.25;
  const yTo = scale([0, yMax], [PLOT.bottom, PLOT.top]);

  // 第 k 段（k 从 1 起）是 [x_{k-1}, x_k]。1/√x 递减，
  // 所以左端点给出该段的 sup、右端点给出 inf。
  const supOf = (k: number): number =>
    k === 1 ? Number.POSITIVE_INFINITY : 1 / Math.sqrt((k - 1) / n);
  const infOf = (k: number): number => 1 / Math.sqrt(k / n);

  const leftOf = (k: number): number => cX((k - 1) * step);
  const widthOf = (k: number): number => Math.max(0.5, cX(k * step) - leftOf(k));

  const bar = (k: number, height: number, cls: string): SVGGElement =>
    el('rect', {
      x: leftOf(k).toFixed(2),
      y: yTo(Math.min(height, yMax)).toFixed(2),
      width: widthOf(k).toFixed(2),
      height: (PLOT.bottom - yTo(Math.min(height, yMax))).toFixed(2),
      class: cls,
    });

  // 下和：每段都取右端点，全部有限 —— 这是「下和好好存在」的视觉证据
  for (let k = 1; k <= n; k += 1) g.append(bar(k, infOf(k), 'viz__rect viz__rect--lower'));

  // 误差缝：每段 sup 与 inf 之间那块。第一段上方是 ∞，画不出来，跳过。
  for (let k = 2; k <= n; k += 1) {
    const yTop = yTo(Math.min(supOf(k), yMax));
    const yBottom = yTo(Math.min(infOf(k), yMax));
    g.append(
      el('rect', {
        x: leftOf(k).toFixed(2),
        y: yTop.toFixed(2),
        width: widthOf(k).toFixed(2),
        height: Math.max(0, yBottom - yTop).toFixed(2),
        class: 'viz__gap-area',
      }),
    );
  }

  // 上和：第 2..n 段有限
  for (let k = 2; k <= n; k += 1) g.append(bar(k, supOf(k), 'viz__rect viz__rect--upper'));

  // 第一段的上和是 ∞：只画「下和顶上一直到图顶」那一段。
  // 整段涂满会把底下的下和矩形盖成一片棕褐色，反而看不出下和有多高。
  const yFirstInf = yTo(Math.min(infOf(1), yMax));
  g.append(
    el('rect', {
      x: cX(0).toFixed(2),
      y: PLOT.top,
      width: widthOf(1).toFixed(2),
      height: Math.max(0, yFirstInf - PLOT.top).toFixed(2),
      class: 'viz__rect viz__rect--upper viz__rect--runaway',
    }),
  );

  g.append(el('path', { d: unboundedCurvePathFor(yMax), class: 'viz__curve' }));

  // ── y 轴刻度 ──
  // 只画轴左侧的一小截短线加数字：横贯全图的网格线会和矩形、缝抢视线。
  const tickStep = niceStep(yMax);
  // 从 i = 1 起：0 那个位置留给 x 轴，两个 0 挤在一起读着别扭
  for (let i = 1; i * tickStep <= yMax + 1e-9; i += 1) {
    const v = i * tickStep;
    const y = yTo(v);
    g.append(
      el('line', {
        x1: (PLOT.left - 6).toFixed(2),
        y1: y.toFixed(2),
        x2: PLOT.left.toFixed(2),
        y2: y.toFixed(2),
        class: 'viz__tick',
      }),
    );
    const label = el('text', {
      x: (PLOT.left - 11).toFixed(2),
      y: (y + 4).toFixed(2),
      'text-anchor': 'end',
      class: 'viz__tick-label',
    });
    label.textContent = fmtTick(v);
    g.append(label);
  }

  // ── 第一段的 ∞ 标记 ──
  const arrowX = Math.max(cX(step * 0.5), PLOT.left + 10);
  g.append(
    el('line', {
      x1: arrowX,
      y1: PLOT.top + 26,
      x2: arrowX,
      y2: PLOT.top - 2,
      class: 'viz__runaway-arrow',
    }),
    el('path', {
      d: `M${arrowX - 5},${PLOT.top + 8} L${arrowX},${PLOT.top - 4} L${arrowX + 5},${PLOT.top + 8}`,
      class: 'viz__runaway-arrow',
    }),
  );
  const inf = el('text', { x: arrowX + 12, y: PLOT.top + 12, class: 'viz__runaway-label' });
  inf.textContent = '∞';
  g.append(inf);

  // ── x 轴两端 ──
  for (const [x, text] of [
    [cX(0), '0'],
    [cX(1), '1'],
  ] as const) {
    const label = el('text', {
      x: x.toFixed(2),
      y: PLOT.bottom + 24,
      class: 'viz__axis-label',
      'text-anchor': 'middle',
    });
    label.textContent = text;
    g.append(label);
  }

  return g;
}


/** 最大公约数：Thomae 缩略图只画最简分数，否则同一个点会被画好几次 */
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * 场景四：三个例子并排对比
 *
 * 每列：标题 → 缩略示意 → 判定。
 * 「不可积」用暖色（这是状态色，不是装饰色），可积用品牌蓝。
 */
/** 收尾三张卡片的数据。draw 只负责把缩略图画进给定矩形，摆在哪由布局决定 */
interface SummaryCard {
  title: string;
  verdict: string;
  tone: 'good' | 'bad';
  draw: (x: number, y: number, w: number, h: number) => DocumentFragment;
  why: string;
}

const SUMMARY_CARDS: readonly SummaryCard[] = [
  {
    title: '狄利克雷函数',
    verdict: '不可积',
    tone: 'bad' as const,
    draw: (x: number, y: number, w: number, h: number) => {
      // 密集点阵：上下两排一直并存
      const frag = document.createDocumentFragment();
      const rows = 5;
      const cols = 11;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const cx = x + 8 + ((w - 16) * c) / (cols - 1);
          const cy = y + 8 + ((h - 16) * r) / (rows - 1);
          const isTop = r % 2 === 0;
          frag.append(
            el('circle', {
              cx: cx.toFixed(1),
              cy: cy.toFixed(1),
              r: 1.7,
              class: isTop ? 'viz__dot-rational' : 'viz__dot-irrational',
            }),
          );
        }
      }
      return frag;
    },
    why: '差恒为 1',
  },
  {
    title: '1/√x 在 [0,1]',
    verdict: '不可积',
    tone: 'bad' as const,
    draw: (x: number, y: number, w: number, h: number) => {
      const frag = document.createDocumentFragment();
      // 1/√x 的缩略形状：左端冲向顶、往右逐渐摊平。
      //
      // 早先写的是 min(1, 1/(0.25+0.9t))：那个 min 把 t < 0.83 的部分全压成
      // 常数 1，画出来是一条贴着顶的水平线，只有末尾才折下去 ——
      // 完全不是 1/√x 的样子。现在直接按函数值归一化到卡片高度。
      const x0 = 0.05;                       // 不从 0 起：那里画到卡片外，交给 ∞ 标记
      const vTop = 1 / Math.sqrt(x0);        // ≈ 4.47
      const vBottom = 1;                     // x = 1 处的值
      const baseline = y + h - 12;
      const plotH = h - 24;
      const px0 = x + 10;
      const pw = w - 24;
      const points: string[] = [];
      // 取样按 t² 分布：左端变化最快，均匀取样会让陡降段只剩两三个点，看着像折线
      for (let i = 0; i <= 40; i += 1) {
        const t = i / 40;
        const xx = x0 + (1 - x0) * t;
        const value = 1 / Math.sqrt(xx);
        const px = px0 + pw * t;
        const py = baseline - ((value - vBottom) / (vTop - vBottom)) * plotH;
        points.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
      }
      frag.append(el('path', { d: points.join(' '), class: 'viz__curve' }));
      frag.append(
        el('line', {
          x1: x + 10,
          y1: y + 20,
          x2: x + 10,
          y2: y + 4,
          class: 'viz__runaway-arrow',
        }),
      );
      const inf = el('text', { x: x + 16, y: y + 12, class: 'viz__runaway-label' });
      inf.textContent = '∞';
      frag.append(inf);
      return frag;
    },
    why: '上和不存在',
  },
  {
    title: 'Thomae 函数',
    verdict: '可积',
    tone: 'good' as const,
    draw: (x: number, y: number, w: number, h: number) => {
      const frag = document.createDocumentFragment();
      // 只画最简分数 p/q（q ≤ 8）处的尖峰。
      // 早先是沿 x 均匀采样 —— 采样点恰好落在一串有理数上，
      // 高低相连就成了一个平滑的「山峰」，看起来像正态分布，完全误导。
      // 改成逐根柱子画，才是 Thomae 函数本来的样子：一堆孤立的尖峰。
      const baseline = y + h - 10;
      frag.append(
        el('line', { x1: x + 6, y1: baseline, x2: x + w - 6, y2: baseline, class: 'viz__guide' }),
      );
      for (let q = 2; q <= 8; q += 1) {
        for (let p = 1; p < q; p += 1) {
          if (gcd(p, q) !== 1) continue;
          const value = 1 / q;
          const px = x + 6 + (p / q) * (w - 12);
          const py = baseline - value * 2.3 * (h - 22);
          frag.append(
            el('line', {
              x1: px.toFixed(1),
              y1: baseline,
              x2: px.toFixed(1),
              y2: py.toFixed(1),
              class: 'viz__spike',
            }),
            el('circle', {
              cx: px.toFixed(1),
              cy: py.toFixed(1),
              r: 1.5,
              class: 'viz__dot-rational',
            }),
          );
        }
      }
      return frag;
    },
    why: '间断点零测',
  },
];

/** 宽屏横排：三列并排 */
const ROW_CARD_W = 178;
const ROW_CARD_GAP = 26;
const ROW_CARD_H = 168;

function buildSummaryRow(cards: readonly SummaryCard[]): SVGGElement {
  const g = el('g', { class: 'viz__summary--row' });

  const totalW = ROW_CARD_W * cards.length + ROW_CARD_GAP * (cards.length - 1);
  const startX = (VIEW_W - totalW) / 2;
  // 卡片组整体在 viewBox 里垂直居中：
  // 组 = 一行判据 + 30px 间隔 + 卡片，把它当一块算中心，
  // 写死 top=92 时组中心落在 161，比 viewBox 中心（210）高了近 50px。
  const RULE_GAP = 30;
  const ruleY = (VIEW_H - (ROW_CARD_H + RULE_GAP)) / 2;
  const top = ruleY + RULE_GAP;

  cards.forEach((col, index) => {
    const x = startX + index * (ROW_CARD_W + ROW_CARD_GAP);

    // 卡片底（用填充色阶，不画边框）
    g.append(
      el('rect', {
        x,
        y: top,
        width: ROW_CARD_W,
        height: ROW_CARD_H,
        rx: 16,
        class: col.tone === 'bad' ? 'viz__card viz__card--bad' : 'viz__card',
      }),
    );

    // 标题
    const title = el('text', { x: x + ROW_CARD_W / 2, y: top + 26, class: 'viz__card-title' });
    title.textContent = col.title;
    title.setAttribute('text-anchor', 'middle');
    g.append(title);

    // 缩略图
    const plotY = top + 40;
    const plotH = 82;
    g.append(
      el('rect', {
        x: x + 12,
        y: plotY,
        width: ROW_CARD_W - 24,
        height: plotH,
        rx: 10,
        class: 'viz__card-plot',
      }),
    );
    g.append(col.draw(x + 12, plotY, ROW_CARD_W - 24, plotH));

    // 判定
    const verdict = el('text', {
      x: x + ROW_CARD_W / 2,
      y: top + 146,
      class: col.tone === 'bad' ? 'viz__card-verdict viz__card-verdict--bad' : 'viz__card-verdict',
    });
    verdict.textContent = col.verdict;
    verdict.setAttribute('text-anchor', 'middle');
    g.append(verdict);

    // 理由
    const why = el('text', {
      x: x + ROW_CARD_W / 2,
      y: top + 164,
      class: 'viz__card-why',
    });
    why.textContent = col.why;
    why.setAttribute('text-anchor', 'middle');
    g.append(why);
  });

  appendRule(g, ruleY);
  return g;
}

/**
 * 窄屏竖排：三张卡片列成一列。
 *
 * 手机上三列并排会把每张卡压到八十来像素，14px 的字缩成 6px 根本读不了。
 * 竖排把卡片撑到 560 宽、104 高，缩略图挪到左边、文字放右边，
 * 字号按 viewBox 单位放大到 26 / 20 —— 缩到 356px 时还有 12px / 9px。
 */
const STACK_CARD_W = 560;
const STACK_CARD_H = 104;
const STACK_CARD_GAP = 10;

function buildSummaryStack(cards: readonly SummaryCard[]): SVGGElement {
  const g = el('g', { class: 'viz__summary--stack' });

  const x = (VIEW_W - STACK_CARD_W) / 2;
  const RULE_GAP = 26;
  const stackH = STACK_CARD_H * cards.length + STACK_CARD_GAP * (cards.length - 1);
  const ruleY = (VIEW_H - (stackH + RULE_GAP)) / 2;
  const top = ruleY + RULE_GAP;

  cards.forEach((col, index) => {
    const y = top + index * (STACK_CARD_H + STACK_CARD_GAP);

    g.append(
      el('rect', {
        x,
        y,
        width: STACK_CARD_W,
        height: STACK_CARD_H,
        rx: 18,
        class: col.tone === 'bad' ? 'viz__card viz__card--bad' : 'viz__card',
      }),
    );

    // 缩略图在左
    const plotX = x + 16;
    const plotY = y + 14;
    const plotW = 118;
    const plotH = STACK_CARD_H - 28;
    g.append(
      el('rect', {
        x: plotX,
        y: plotY,
        width: plotW,
        height: plotH,
        rx: 10,
        class: 'viz__card-plot',
      }),
    );
    g.append(col.draw(plotX, plotY, plotW, plotH));

    // 文字在右，左对齐
    const textX = plotX + plotW + 20;

    const title = el('text', { x: textX, y: y + 38, class: 'viz__card-title' });
    title.textContent = col.title;

    const verdict = el('text', {
      x: textX,
      y: y + 72,
      class: col.tone === 'bad' ? 'viz__card-verdict viz__card-verdict--bad' : 'viz__card-verdict',
    });
    verdict.textContent = col.verdict;

    const why = el('text', { x: textX, y: y + 96, class: 'viz__card-why' });
    why.textContent = col.why;

    g.append(title, verdict, why);
  });

  appendRule(g, ruleY);
  return g;
}

/** 顶部判据：两种布局共用一句话，字号由 CSS 按布局区分 */
function appendRule(g: SVGGElement, y: number): void {
  const rule = el('text', { x: VIEW_W / 2, y, class: 'viz__scene-rule' });
  rule.textContent = '有界 + 间断点集测度为 0 ⟺ 黎曼可积';
  rule.setAttribute('text-anchor', 'middle');
  g.append(rule);
}

/**
 * 两套布局都放进 DOM，显示哪套交给 CSS 的媒体查询。
 *
 * 不用 JS 监听 resize：断点切换时不会闪一下，也没有监听器要收拾。
 * 多出来的那套是十几张卡片 / 一两百个图元，静态 SVG 里不构成负担。
 */
function buildSummary(): SVGGElement {
  const g = el('g', { class: 'viz__summary' });
  g.append(buildSummaryRow(SUMMARY_CARDS), buildSummaryStack(SUMMARY_CARDS));
  return g;
}
