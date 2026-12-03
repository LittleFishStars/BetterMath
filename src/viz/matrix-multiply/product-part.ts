/**
 * 第二节：矩阵与矩阵相乘
 *
 * 两组可以拖的基向量：A 的两列（a₁ a₂）与 B 的两列（b₁ b₂）。
 * 乘积 AB 的两列就是「A 作用在 B 的两列上」：
 *
 *     c₁ = A b₁,  c₂ = A b₂
 *
 * 图上用两道虚线弧把 bᵢ 的末端连到 cᵢ 的末端，说的就是这件事；
 * 底下一层浅浅的新网格是 A 作用在整张网格上的样子，给这两道弧一点参照。
 *
 * 配色按角色分：A 的列是品牌蓝、B 的列浅一档、乘出来的结果是最深的蓝。
 * 右侧给出符号式子、两列各自的数值算式、det(AB)=det A·det B，以及重置。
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
  type OverlayPath,
} from './canvas';
import { placeColumnLabels } from './panel-labels';

/** 四个端点的可拖范围（分量） */
const LIMIT = 2.2;

const DEFAULT_A1: Vec2 = { x: 1.0, y: 0.35 };
const DEFAULT_A2: Vec2 = { x: -0.45, y: 0.95 };
const DEFAULT_B1: Vec2 = { x: 0.8, y: -0.55 };
const DEFAULT_B2: Vec2 = { x: 0.35, y: 0.9 };

const HINT_TEXT = '拖动四个圆点改变两个矩阵；虚线弧表示 $A$ 把 $B$ 的每一列送到哪里。';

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
  let hintEl: HTMLElement | null = null;
  let labelObserver: ResizeObserver | null = null;
  const legendItems: Array<{ label: HTMLElement; text: string }> = [];

  const matrixA = (): Mat2 => matFromColumns(a1, a2);
  const matrixB = (): Mat2 => matFromColumns(b1, b2);
  /** C = AB 的两列：A 分别作用在 B 的两列上 */
  const colC1 = (): Vec2 => applyMatrix(matrixA(), b1);
  const colC2 = (): Vec2 => applyMatrix(matrixA(), b2);

  /* ══ 右栏 ══════════════════════════════════════════════ */

  /** 乘积矩阵本身：两列拼起来 */
  const productTex = (): string => {
    const c1 = colC1();
    const c2 = colC2();
    return `AB=\\begin{bmatrix}${tex2(c1.x)}&${tex2(c2.x)}\\\\${tex2(c1.y)}&${tex2(c2.y)}\\end{bmatrix}`;
  };

  const placeColLabels = (): void => {
    if (!formulaB) return;
    placeColumnLabels(formulaB, [
      { text: 'c₁', cls: 'mm__col-label--result', table: 0, column: 0 },
      { text: 'c₂', cls: 'mm__col-label--result', table: 0, column: 1 },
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

  const syncPanel = (): void => {
    if (!formulaB || !detRow) return;
    const key = [a1, a2, b1, b2].map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join('|');
    if (key === lastMathKey) return;
    lastMathKey = key;
    formulaB.innerHTML = renderMathBlock(productTex());
    detRow.innerHTML = detMarkup();
    placeColLabels();
    watchContent();
  };

  const watchContent = (): void => {
    if (!labelObserver || !formulaB) return;
    labelObserver.disconnect();
    const content = formulaB.querySelector('.katex-html');
    if (content) labelObserver.observe(content);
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
      '矩阵与矩阵相乘：矩阵 A 的两列 a₁ a₂、矩阵 B 的两列 b₁ b₂，以及乘积 AB 的两列 c₁ c₂',
    arrows: () => [
      { id: 'a1', label: 'a₁', tone: 'basis', get: () => a1, set: (p) => { a1 = p; }, limit: LIMIT, gap: 34 },
      { id: 'a2', label: 'a₂', tone: 'basis', get: () => a2, set: (p) => { a2 = p; }, limit: LIMIT, gap: 34 },
      { id: 'b1', label: 'b₁', tone: 'basis2', get: () => b1, set: (p) => { b1 = p; }, limit: LIMIT, gap: 30 },
      { id: 'b2', label: 'b₂', tone: 'basis2', get: () => b2, set: (p) => { b2 = p; }, limit: LIMIT, gap: 30 },
      { id: 'c1', label: 'c₁', tone: 'result', get: colC1, gap: 22 },
      { id: 'c2', label: 'c₂', tone: 'result', get: colC2, gap: 22 },
    ],
    overlay: (ctx): readonly OverlayPath[] => {
      const arc1 = arcBetween(ctx, b1, colC1());
      const arc2 = arcBetween(ctx, b2, colC2());
      return [
        { d: arc1.d, cls: 'mm__arc', arrow: true, visible: arc1.visible },
        { d: arc2.d, cls: 'mm__arc', arrow: true, visible: arc2.visible },
      ];
    },
    onChange: () => scheduleMath(),
    // 这一节的向量都在 1 个单位上下，视野下限调小等于把镜头拉近
    minExtent: 2.2,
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
        ['mm__swatch--basis', '$A$ 的两列 $\\mathbf a_1,\\mathbf a_2$'],
        ['mm__swatch--basis2', '$B$ 的两列 $\\mathbf b_1,\\mathbf b_2$'],
        ['mm__swatch--result', '$AB$ 的两列 $\\mathbf c_1,\\mathbf c_2$'],
        ['mm__swatch--arc', '虚线弧：$A$ 把 $\\mathbf b_i$ 送到 $\\mathbf c_i$'],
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
        labelObserver = new ResizeObserver(() => placeColLabels());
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
      ctx.setPanelColumns(1);

      const panel = h('div', { class: 'mm__panel' });
      // 公式每拖一帧就重排，不能让读屏软件跟着念数字
      panel.setAttribute('aria-live', 'off');

      // ① 式子
      const blockA = h('div', { class: 'mm__block' });
      const labelA = h('p', { class: 'mm__label' });
      labelA.textContent = '式子';
      const formulaA = h('div', { class: 'mm__formula' });
      const noteA = h('p', { class: 'mm__note' });
      blockA.append(labelA, formulaA, noteA);

      // ② 两列分别算
      const blockB = h('div', { class: 'mm__block' });
      const labelB = h('p', { class: 'mm__label' });
      labelB.textContent = '乘积的两列';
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

      const TEX_MAIN = 'AB=\\begin{bmatrix}A\\mathbf b_1&A\\mathbf b_2\\end{bmatrix}';
      const NOTE_A = '乘积的第 $i$ 列，就是 $A$ 乘以 $B$ 的第 $i$ 列：$\\mathbf c_i=A\\mathbf b_i$。';
      const NOTE_KEY =
        '先做 $B$ 再做 $A$：$AB\\mathbf x=A(B\\mathbf x)$。两次变换的先后写死在乘法里，所以一般 $AB\\ne BA$。';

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
    },

    caption(): string {
      return '拖动四个圆点：$A$、$B$ 各自的两列。乘积 $AB$ 的两列，就是 $A$ 作用在 $B$ 的两列上的结果。';
    },
  };
}
