/**
 * 第一节：矩阵与向量相乘
 *
 * 拖动两个基向量（它们就是 A 的两列），整张网格随之被拉成一套新网格；
 * 向量 v 被送到 A v。右侧是这条乘法式子，随拖动同步。
 *
 * 画法在 canvas.ts 里，这里只管状态、面板与那两条说明层
 * （新网格里的一格平行四边形、从 v 弯到 v′ 的弧）。
 */
import { h } from '../svg';
import { preloadMath, renderMathBlock, renderMathText } from '../math-text';
import type { VizContext, VizPart } from '../types';
import {
  applyMatrix,
  determinant,
  matFromColumns,
  tex2,
  type Mat2,
  type Vec2,
} from './math';
import {
  arcBetween,
  createCanvas,
  type Canvas,
  type CanvasOptions,
  type OverlayCtx,
  type OverlayPath,
} from './canvas';
import { placeColumnLabels } from './panel-labels';
import { fitFormula } from './fit-formula';

/** 三个端点各自的可拖范围（分量） */
const V_LIMIT = 2.4;
const B_LIMIT = 2.2;
/** |det A| 低于它就算两个基向量几乎共线 */
const DET_MIN = 0.08;

const DEFAULT_V: Vec2 = { x: 1.7, y: 0.35 };
const DEFAULT_B1: Vec2 = { x: 0.9, y: 0.55 };
const DEFAULT_B2: Vec2 = { x: -0.75, y: 0.85 };

const HINT_TEXT = '拖动圆点改变向量与基向量；圆点聚焦后也能用方向键微调。';

export function createVectorPart(): VizPart {
  let v: Vec2 = { ...DEFAULT_V };
  let b1: Vec2 = { ...DEFAULT_B1 };
  let b2: Vec2 = { ...DEFAULT_B2 };

  let canvas: Canvas | null = null;
  let numFormula: HTMLElement | null = null;
  let detRow: HTMLElement | null = null;
  let mathFrame = 0;
  let lastMathKey = '';
  let labelObserver: ResizeObserver | null = null;
  /** 上次按多少宽度给式子定过字号：面板宽度变了才重算 */
  let fittedWidth = 0;
  let hintEl: HTMLElement | null = null;

  const legendItems: Array<{ label: HTMLElement; text: string }> = [];

  const matrix = (): Mat2 => matFromColumns(b1, b2);
  const image = (): Vec2 => applyMatrix(matrix(), v);

  /* ══ 说明层 ══════════════════════════════════════════ */

  /** 新网格里的那一格：O → x·b₁ → v′ ← y·b₂ ← O */
  const paraPath = (ctx: OverlayCtx): string => {
    const tip = image();
    const origin = ctx.pair({ x: 0, y: 0 });
    const c1 = ctx.pair({ x: b1.x * v.x, y: b1.y * v.x });
    const c2 = ctx.pair({ x: b2.x * v.y, y: b2.y * v.y });
    const vp = ctx.pair(tip);
    return `M${origin}L${c1}L${vp}M${origin}L${c2}L${vp}`;
  };

  /* ══ 右栏 ══════════════════════════════════════════════ */

  const numericTex = (m: Mat2, vp: Vec2): string =>
    `\\begin{bmatrix}${tex2(m.a)}&${tex2(m.c)}\\\\${tex2(m.b)}&${tex2(m.d)}\\end{bmatrix}` +
    `\\begin{bmatrix}${tex2(v.x)}\\\\${tex2(v.y)}\\end{bmatrix}` +
    '=' +
    `\\begin{bmatrix}${tex2(vp.x)}\\\\${tex2(vp.y)}\\end{bmatrix}`;

  const detMarkup = (det: number): string => {
    const flat = Math.abs(det) < DET_MIN;
    const tex = flat ? '\\det A \\approx 0' : `\\det A = ${tex2(det)}`;
    const note = flat
      ? '两个基向量几乎共线：新网格被压扁，$A$ 不可逆'
      : det < 0
        ? `格子面积放大 ≈${Math.abs(det).toFixed(2)} 倍，方向翻转`
        : `格子面积放大 ≈${det.toFixed(2)} 倍`;
    return (
      `<span class="mm__det-tex">${renderMathText(`$${tex}$`)}</span>` +
      `<span class="mm__det-note">${renderMathText(note)}</span>`
    );
  };

  /** 在数值式子下面标出每一列对应的向量 */
  const placeColLabels = (): void => {
    if (!numFormula) return;
    placeColumnLabels(numFormula, [
      { text: 'b₁', cls: 'mm__col-label--basis', table: 0, column: 0 },
      { text: 'b₂', cls: 'mm__col-label--basis', table: 0, column: 1 },
      { text: 'v', cls: 'mm__col-label--input', table: 1 },
      { text: 'v′', cls: 'mm__col-label--result', table: 2 },
    ]);
  };

  const watchContent = (): void => {
    if (!labelObserver || !numFormula) return;
    labelObserver.disconnect();
    const content = numFormula.querySelector('.katex-html');
    if (content) labelObserver.observe(content);
  };

  const syncPanel = (): void => {
    if (!numFormula || !detRow) return;
    const m = matrix();
    const vp = applyVector(m, v);
    const key = [m.a, m.b, m.c, m.d, v.x, v.y].map((n) => n.toFixed(2)).join('|');
    if (key === lastMathKey) return;
    lastMathKey = key;
    numFormula.innerHTML = renderMathBlock(numericTex(m, vp));
    detRow.innerHTML = detMarkup(determinant(m));
    fitFormula(numFormula);
    placeColLabels();
    watchContent();
  };

  /** 拖动时每帧最多重排一次公式：KaTeX 不便宜，而一帧里可能被推好几次 */
  const scheduleMath = (): void => {
    if (mathFrame || !numFormula) return;
    mathFrame = requestAnimationFrame(() => {
      mathFrame = 0;
      syncPanel();
    });
  };

  const options: CanvasOptions = {
    ariaLabel: '矩阵与向量相乘：原向量 v、两个基向量 b₁ 与 b₂、被 A 拉过的新网格，以及变换后的向量 v′',
    arrows: () => [
      { id: 'v', label: 'v', tone: 'input', get: () => v, set: (p) => { v = p; }, limit: V_LIMIT, gap: 34 },
      { id: 'b1', label: 'b₁', tone: 'basis', get: () => b1, set: (p) => { b1 = p; }, limit: B_LIMIT, gap: 34 },
      { id: 'b2', label: 'b₂', tone: 'basis', get: () => b2, set: (p) => { b2 = p; }, limit: B_LIMIT, gap: 34 },
      { id: 'vp', label: 'v′', tone: 'result', get: image, gap: 21 },
    ],
    grids: () => [{ matrix: matrix(), cls: 'new' }],
    overlay: (ctx): readonly OverlayPath[] => {
      const det = determinant(matrix());
      const arc = arcBetween(ctx, v, image());
      return [
        {
          d: Math.abs(det) < DET_MIN ? '' : paraPath(ctx),
          cls: 'mm__para',
        },
        { d: arc.d, cls: 'mm__arc', arrow: true, visible: arc.visible },
      ];
    },
    onChange: () => {
      scheduleMath();
    },
  };

  return {
    title: '矩阵与向量相乘',
    segments: [],
    keyframes: [],

    mountFigure(host: HTMLElement, _ctx: VizContext): () => void {
      const root = h('div', { class: 'mm' });

      const hint = h('p', { class: 'mm__hint' });
      hint.innerHTML = renderMathText(HINT_TEXT);
      hintEl = hint;

      canvas = createCanvas(options);

      // 图例：四种笔触各自代表什么，图上就不必再堆标注
      const legend = h('div', { class: 'mm__legend' });
      const legendText: Array<[string, string]> = [
        ['mm__swatch--grid', '原网格'],
        ['mm__swatch--newgrid', '新网格 $A\\cdot$（原网格）'],
        ['mm__swatch--basis', '基向量 $\\mathbf b_1,\\mathbf b_2$'],
        ['mm__swatch--vec', "原向量 $\\mathbf v$ → 变换后 $\\mathbf v'$"],
      ];
      for (const [cls, text] of legendText) {
        const item = h('span', { class: 'mm__legend-item' });
        const swatch = h('i', { class: `mm__swatch ${cls}` });
        const label = h('span');
        label.innerHTML = renderMathText(text);
        item.append(swatch, label);
        legend.append(item);
        legendItems.push({ label, text });
      }

      root.append(hint, canvas.svg, legend);
      host.append(root);

      if (typeof ResizeObserver !== 'undefined') {
        labelObserver = new ResizeObserver(() => {
          fitFormula(numFormula);
          placeColLabels();
        });
      }

      return () => {
        canvas?.destroy();
        canvas = null;
        if (mathFrame) cancelAnimationFrame(mathFrame);
        mathFrame = 0;
        labelObserver?.disconnect();
        labelObserver = null;
      };
    },

    mountPanel(host: HTMLElement, ctx: VizContext): void {
      // 第二栏 = 右侧面板：式子 + 解释。图占左侧大头
      // 面板里要摆一整条「矩阵 × 矩阵 = 矩阵」，默认 238px 只够缩字号，
      // 所以这里把这一栏要宽一点：字号才能放大到 1rem 上下
      ctx.setPanelColumns(1, { min: 330, flex: 0.95 });

      const panel = h('div', { class: 'mm__panel' });
      // 外壳给 .viz__panel 挂了 aria-live="polite"，而这里的公式每拖一帧就重排一次 ——
      // 不关掉的话读屏软件会一直念数字。要播报的是说明文字，那块仍然开着。
      panel.setAttribute('aria-live', 'off');

      // ① 式子（符号形式，只渲染一次）
      const blockA = h('div', { class: 'mm__block' });
      const labelA = h('p', { class: 'mm__label' });
      labelA.textContent = '式子';
      const formulaA = h('div', { class: 'mm__formula' });
      const noteA = h('p', { class: 'mm__note' });
      blockA.append(labelA, formulaA, noteA);

      // ② 把当前图形里的数代进去（随拖动更新）
      const blockB = h('div', { class: 'mm__block' });
      const labelB = h('p', { class: 'mm__label' });
      const labelBTex = "$\\mathbf v'$ 的当前数值";
      labelB.innerHTML = renderMathText(labelBTex);
      const formulaB = h('div', { class: 'mm__formula mm__formula--labeled' });
      blockB.append(labelB, formulaB);

      // ③ 要点、面积倍率、重置
      const keyNote = h('p', { class: 'mm__note mm__note--key' });
      const det = h('div', { class: 'mm__det' });
      const reset = h('button', { class: 'mm__reset', type: 'button' });
      reset.textContent = '重置';

      panel.append(blockA, blockB, keyNote, det, reset);
      host.append(panel);
      numFormula = formulaB;
      detRow = det;

      const TEX_MAIN = "\\mathbf v'=A\\mathbf v=x\\,\\mathbf b_1+y\\,\\mathbf b_2";
      const NOTE_A =
        '$A$ 的两列，就是两个基向量被送到的位置 —— 拖动 $\\mathbf b_1,\\mathbf b_2$ 就是在改 $A$。';
      const NOTE_KEY =
        "所以 $\\mathbf v'$ 在新网格里的坐标，仍然是 $(x,y)$：被 $A$ 拉过的是网格，不是坐标。";

      formulaA.innerHTML = renderMathBlock(TEX_MAIN);
      noteA.innerHTML = renderMathText(NOTE_A);
      keyNote.innerHTML = renderMathText(NOTE_KEY);

      reset.addEventListener('click', () => {
        v = { ...DEFAULT_V };
        b1 = { ...DEFAULT_B1 };
        b2 = { ...DEFAULT_B2 };
        lastMathKey = '';
        canvas?.render();
        syncPanel();
      });

      // KaTeX 是按需异步加载的：挂载这一刻通常还没到货，公式先显示等宽原文。
      // 到货后**只补渲染一次** —— 公式不随拖动变结构，变的只是下面那块同步的。
      void preloadMath().then(() => {
        formulaA.innerHTML = renderMathBlock(TEX_MAIN);
        noteA.innerHTML = renderMathText(NOTE_A);
        keyNote.innerHTML = renderMathText(NOTE_KEY);
        if (hintEl) hintEl.innerHTML = renderMathText(HINT_TEXT);
        labelB.innerHTML = renderMathText(labelBTex);
        for (const item of legendItems) item.label.innerHTML = renderMathText(item.text);
        lastMathKey = '';
        syncPanel();
      });

      syncPanel();
    },

    update(_t: number): void {
      // 没有时间轴：状态变化全部由拖拽与键盘驱动
      canvas?.render();
      // 挂载时这一幕还是 display:none，量不到宽度、字号只能退回兜底值；
      // 切到这一幕之后在这里补一次（面板宽度没变就不重复量）
      const host = numFormula;
      const width = host?.clientWidth ?? 0;
      if (host && width > 0 && width !== fittedWidth) {
        fittedWidth = width;
        fitFormula(host);
        placeColLabels();
      }
    },

    caption(): string {
      return '拖动三个圆点：两个基向量确定了矩阵 $A$，向量 $\\mathbf v$ 被送到 $A\\mathbf v$。';
    },
  };
}

/* 行内小工具：避免每处都写 applyMatrix(matrix(), v) */
function applyVector(m: Mat2, p: Vec2): Vec2 {
  return { x: m.a * p.x + m.c * p.y, y: m.b * p.x + m.d * p.y };
}
