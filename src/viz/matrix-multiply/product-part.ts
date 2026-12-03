/**
 * 第二节：矩阵与矩阵相乘
 *
 * 两组可以拖的基向量：A 的两列（a₁ a₂）与 B 的两列（b₁ b₂）。
 * 图上同时叠着三套坐标系 —— B 的、A 的、以及两者复合出来的 AB 的：
 *
 *     AB 的两列：c₁ = A b₁，c₂ = A b₂
 *
 * 也就是「把 B 的网格再按 A 拉一遍」。右边的数值式子是老老实实的
 * [A][B] = [AB]，三个矩阵下面按列标出 a、b、c，和图上三色箭头对得上。
 *
 * 配色按角色分：A 的品牌蓝、B 浅一档、AB 最深；三套网格用同样的色阶，深浅递减。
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
import { createCanvas, type Canvas, type CanvasOptions } from './canvas';
import { placeColumnLabels } from './panel-labels';
import { fitFormula } from './fit-formula';

/** 四个端点的可拖范围（分量） */
const LIMIT = 2.2;

const DEFAULT_A1: Vec2 = { x: 1.0, y: 0.35 };
const DEFAULT_A2: Vec2 = { x: -0.45, y: 0.95 };
const DEFAULT_B1: Vec2 = { x: 0.8, y: -0.55 };
const DEFAULT_B2: Vec2 = { x: 0.35, y: 0.9 };

const HINT_TEXT =
  '拖动四个圆点改变两个矩阵；三套网格分别是 $B$、$A$ 与复合出来的 $AB$ 的坐标系。';

export function createProductPart(): VizPart {
  let a1: Vec2 = { ...DEFAULT_A1 };
  let a2: Vec2 = { ...DEFAULT_A2 };
  let b1: Vec2 = { ...DEFAULT_B1 };
  let b2: Vec2 = { ...DEFAULT_B2 };

  let canvas: Canvas | null = null;
  let formulaB: HTMLElement | null = null;
  let detRow: HTMLElement | null = null;
  let mathFrame = 0;
  let lastMathKey = '';
  let labelObserver: ResizeObserver | null = null;
  /** 上次按多少宽度给式子定过字号：面板宽度变了才重算 */
  let fittedWidth = 0;
  let hintEl: HTMLElement | null = null;
  const legendItems: Array<{ label: HTMLElement; text: string }> = [];

  const matrixA = (): Mat2 => matFromColumns(a1, a2);
  const matrixB = (): Mat2 => matFromColumns(b1, b2);
  /** AB 的两列：A 分别作用在 B 的两列上 */
  const colC1 = (): Vec2 => applyMatrix(matrixA(), b1);
  const colC2 = (): Vec2 => applyMatrix(matrixA(), b2);
  const matrixAB = (): Mat2 => {
    const c1 = colC1();
    const c2 = colC2();
    return { a: c1.x, b: c1.y, c: c2.x, d: c2.y };
  };

  /* ══ 右栏 ══════════════════════════════════════════════ */

  // 三个矩阵并排：宽度由 fitFormula 按面板实际宽度缩放字号解决，
  // 所以这里老老实实用 bmatrix（smallmatrix 会把数字压到七成，
  // 和第一节的字号对不上）
  const matrixTex = (m: Mat2): string =>
    `\\begin{bmatrix}${tex2(m.a)}&${tex2(m.c)}\\\\${tex2(m.b)}&${tex2(m.d)}\\end{bmatrix}`;

  const equationTex = (): string =>
    `${matrixTex(matrixA())}${matrixTex(matrixB())}=${matrixTex(matrixAB())}`;

  const placeColLabels = (): void => {
    if (!formulaB) return;
    placeColumnLabels(formulaB, [
      { text: 'a₁', cls: 'mm__col-label--basis', table: 0, column: 0 },
      { text: 'a₂', cls: 'mm__col-label--basis', table: 0, column: 1 },
      { text: 'b₁', cls: 'mm__col-label--basis2', table: 1, column: 0 },
      { text: 'b₂', cls: 'mm__col-label--basis2', table: 1, column: 1 },
      { text: 'c₁', cls: 'mm__col-label--result', table: 2, column: 0 },
      { text: 'c₂', cls: 'mm__col-label--result', table: 2, column: 1 },
    ]);
  };

  const detMarkup = (): string => {
    const detA = determinant(matrixA());
    const detB = determinant(matrixB());
    const detC = detA * detB;
    const tex = `\\det(AB)=\\det A\\cdot\\det B=${tex2(detA)}\\times${tex2(detB)}=${tex2(detC)}`;
    const note =
      Math.abs(detC) < 0.08
        ? '乘积把平面压扁了：两个矩阵里至少有一个不可逆'
        : `面积倍率相乘：${Math.abs(detA).toFixed(2)} × ${Math.abs(detB).toFixed(2)} = ${Math.abs(detC).toFixed(2)}`;
    return (
      `<span class="mm__det-tex">${renderMathText(`$${tex}$`)}</span>` +
      `<span class="mm__det-note">${renderMathText(note)}</span>`
    );
  };

  const watchContent = (): void => {
    if (!labelObserver || !formulaB) return;
    labelObserver.disconnect();
    const content = formulaB.querySelector('.katex-html');
    if (content) labelObserver.observe(content);
  };

  const syncPanel = (): void => {
    if (!formulaB || !detRow) return;
    const key = [a1, a2, b1, b2].map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join('|');
    if (key === lastMathKey) return;
    lastMathKey = key;
    formulaB.innerHTML = renderMathBlock(equationTex());
    detRow.innerHTML = detMarkup();
    fitFormula(formulaB);
    placeColLabels();
    watchContent();
  };

  const scheduleMath = (): void => {
    if (mathFrame) return;
    mathFrame = requestAnimationFrame(() => {
      mathFrame = 0;
      syncPanel();
    });
  };

  const options: CanvasOptions = {
    ariaLabel:
      '矩阵与矩阵相乘：A 的基向量 a₁ a₂、B 的基向量 b₁ b₂，以及复合出来的 AB 的基向量 c₁ c₂，三套坐标系叠在同一张网格上',
    arrows: () => [
      { id: 'a1', label: 'a₁', tone: 'basis', get: () => a1, set: (p) => { a1 = p; }, limit: LIMIT, gap: 34 },
      { id: 'a2', label: 'a₂', tone: 'basis', get: () => a2, set: (p) => { a2 = p; }, limit: LIMIT, gap: 34 },
      { id: 'b1', label: 'b₁', tone: 'basis2', get: () => b1, set: (p) => { b1 = p; }, limit: LIMIT, gap: 30 },
      { id: 'b2', label: 'b₂', tone: 'basis2', get: () => b2, set: (p) => { b2 = p; }, limit: LIMIT, gap: 30 },
      { id: 'c1', label: 'c₁', tone: 'result', get: colC1, gap: 22 },
      { id: 'c2', label: 'c₂', tone: 'result', get: colC2, gap: 22 },
    ],
    // 叠三套坐标系：B 最浅、A 中间、AB 最深（AB 是 A 把 B 的网格再拉一遍的结果）
    grids: () => [
      // 两套输入的网格只画原点附近几根：叠满整张卡会糊成一片斜线
      { matrix: matrixB(), cls: 'b' },
      { matrix: matrixA(), cls: 'a' },
      { matrix: matrixAB(), cls: 'ab' },
    ],
    onChange: () => scheduleMath(),
    minExtent: 2.6,
  };

  return {
    title: '矩阵与矩阵相乘',
    segments: [],
    keyframes: [],

    mountFigure(host: HTMLElement, _ctx: VizContext): () => void {
      const root = h('div', { class: 'mm' });

      const hint = h('p', { class: 'mm__hint' });
      hint.innerHTML = renderMathText(HINT_TEXT);
      hintEl = hint;

      canvas = createCanvas(options);

      const legend = h('div', { class: 'mm__legend' });
      const legendText: Array<[string, string]> = [
        ['mm__swatch--grid', '原网格'],
        ['mm__swatch--basis', '$A$ 的网格与 $\\mathbf a_1,\\mathbf a_2$'],
        ['mm__swatch--basis2', '$B$ 的网格与 $\\mathbf b_1,\\mathbf b_2$'],
        ['mm__swatch--result', '$AB$ 的网格与 $\\mathbf c_1,\\mathbf c_2$'],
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
          fitFormula(formulaB);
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
      // 面板里要摆一整条「矩阵 × 矩阵 = 矩阵」，默认 238px 只够缩字号，
      // 所以这里把这一栏要宽一点：字号才能放大到 1rem 上下
      ctx.setPanelColumns(1, { min: 330, flex: 0.95 });

      const panel = h('div', { class: 'mm__panel' });
      // 公式每拖一帧就重排，不能让读屏软件跟着念数字
      panel.setAttribute('aria-live', 'off');

      // ① 式子（复合的定义，只渲染一次）
      const blockA = h('div', { class: 'mm__block' });
      const labelA = h('p', { class: 'mm__label' });
      labelA.textContent = '式子';
      const formulaA = h('div', { class: 'mm__formula' });
      const noteA = h('p', { class: 'mm__note' });
      blockA.append(labelA, formulaA, noteA);

      // ② 三个矩阵相乘，随拖动更新
      const blockB = h('div', { class: 'mm__block' });
      const labelB = h('p', { class: 'mm__label' });
      labelB.textContent = '代入当前的图';
      const formula = h('div', { class: 'mm__formula mm__formula--labeled' });
      blockB.append(labelB, formula);

      // ③ 要点、行列式、重置
      const keyNote = h('p', { class: 'mm__note mm__note--key' });
      const det = h('div', { class: 'mm__det' });
      const reset = h('button', { class: 'mm__reset', type: 'button' });
      reset.textContent = '重置';

      panel.append(blockA, blockB, keyNote, det, reset);
      host.append(panel);
      formulaB = formula;
      detRow = det;

      const TEX_MAIN = '(AB)\\mathbf{x}=A(B\\mathbf{x})';
      const NOTE_A = '先做 $B$ 再做 $A$ —— 矩阵乘法就是「复合」这两个变换。';
      const NOTE_KEY =
        '$AB$ 的两列就是 $A$ 作用在 $B$ 的两列上：$\\mathbf c_i=A\\mathbf b_i$。图上的三套网格也是这么套起来的。';

      formulaA.innerHTML = renderMathBlock(TEX_MAIN);
      noteA.innerHTML = renderMathText(NOTE_A);
      keyNote.innerHTML = renderMathText(NOTE_KEY);

      reset.addEventListener('click', () => {
        a1 = { ...DEFAULT_A1 };
        a2 = { ...DEFAULT_A2 };
        b1 = { ...DEFAULT_B1 };
        b2 = { ...DEFAULT_B2 };
        lastMathKey = '';
        canvas?.render();
        syncPanel();
      });

      void preloadMath().then(() => {
        formulaA.innerHTML = renderMathBlock(TEX_MAIN);
        noteA.innerHTML = renderMathText(NOTE_A);
        keyNote.innerHTML = renderMathText(NOTE_KEY);
        if (hintEl) hintEl.innerHTML = renderMathText(HINT_TEXT);
        for (const item of legendItems) item.label.innerHTML = renderMathText(item.text);
        lastMathKey = '';
        syncPanel();
      });

      syncPanel();
    },

    update(_t: number): void {
      canvas?.render();
      // 挂载时这一幕还是 display:none，量不到宽度、字号只能退回兜底值；
      // 切到这一幕之后在这里补一次（面板宽度没变就不重复量）
      const host = formulaB;
      const width = host?.clientWidth ?? 0;
      if (host && width > 0 && width !== fittedWidth) {
        fittedWidth = width;
        fitFormula(host);
        placeColLabels();
      }
    },

    caption(): string {
      return '拖动四个圆点：$A$、$B$ 各自的两列。第三套网格与基向量是两者复合出来的 $AB$。';
    },
  };
}
