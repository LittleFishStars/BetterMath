/**
 * 外微分式的积分与 Stokes 公式
 *
 * 一句话：1-形式在**链**上积分、2-形式在**区域**上积分，
 * 而外微分 d 与边界算子 ∂ 互为对偶，所以这两个积分永远相等。
 *
 * 具体到 ℝ² 上：
 *   ω = ½[x²(1+y) − y²] dx + ½(x² + y³) dy
 *   dω = (∂ₓQ − ∂_yP) dx ∧ dy = (x − x²/2 + y) dx ∧ dy
 *   c = [0, 2.4] × [0, 1.4]，逆时针定向
 *
 * 第一节（链上的积分）：把 ∂c 切碎，每段贡献 ω(中点)·(pᵢ₊₁ − pᵢ)，
 *   累加逼近 ∫_{∂c} ω。拖滑杆看细分越多、误差越小。
 * 第二节（区域上的积分）：把 c 分格，每格贡献密度 × 面积，
 *   累加逼近 ∫_c dω。拖滑杆看同一件事的另一面。
 * 第三节（对偶）：两个精确值并排 —— 3.158400 与 3.158400，差 0.000000。
 *
 * 选这组 ω 的理由：底边与顶边的密度不互为平移（顶边多了 x²y/4），
 * 所以「切碎再求和」是真的在逼近，误差不会被对消掉。
 */
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, legend, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { preloadMath, renderMathText } from '../math-text';
import {
  D_OMEGA,
  OMEGA,
  areaSum,
  cellGrid,
  chainSum,
  edgeIntegrals,
  exactAreaIntegral,
  exactBoundaryIntegral,
  maxDensity,
  rectChain,
  subdivideChain,
  type Cell,
  type ChainPiece,
} from './math';

/** 区域 c = [0, W] × [0, H] */
const W = 2.4;
const H = 1.4;

/** 三幕：链上的积分 → 区域上的积分 → 对偶 */
const TIMER = timing([4.6, 4.6, 4.4]);
const ENDS = TIMER.ends;

/** 细分档位 */
const CHAIN_MIN = 4;
const CHAIN_MAX = 128;
const GRID_MIN = 2;
const GRID_MAX = 20;

/** 默认档位：故意取得粗 —— 一上来就能看见「差得远」 */
const CHAIN_DEFAULT = 8;
const GRID_DEFAULT = 6;

const DEN = maxDensity(W, H, D_OMEGA);

/**
 * 第一、二幕的坐标域。
 *
 * Plot 的 equal 模式要求 x/y 的宽高比与绘图区一致，否则它会单方向撑开
 * 坐标域、把图形挤到一边。这里的取值让宽高比恰好等于 678:388，
 * 于是两轴单位等长（几何上严格），图形也正好居中。
 *
 * 上下各留 0.25 的余量：下面给坐标轴与「底边」标注，上面给「顶边」标注。
 */
const DOM_X: readonly [number, number] = [-0.5, 2.906];
const DOM_Y: readonly [number, number] = [-0.25, 1.7];

/** 第三幕的坐标域：两块示意图并排，同样保持等比例 */
const DUAL_X: readonly [number, number] = [-3.1, 3.1];
const DUAL_Y: readonly [number, number] = [-1.0, 2.548];

/** 第三幕：左块（链）与右块（网格）的摆放，中间留出放等号的位置 */
const LEFT_MAP = (x: number, y: number): [number, number] => [-3.0 + x, y];
const RIGHT_MAP = (x: number, y: number): [number, number] => [0.6 + x, y];

/** 固定 6 位小数 —— 两边要能一眼看出「相等」 */
const fixed = (value: number): string => value.toFixed(6);

/** 误差用科学计数，小到 1e-4 也能看清 */
const sci = (value: number): string => {
  if (value === 0) return '0';
  if (Math.abs(value) < 1e-3 || Math.abs(value) >= 1e4) return value.toExponential(2);
  return value.toFixed(6);
};

/** 读数的标签里也有公式：自己补一次 KaTeX 渲染 */
function mathLabel(handle: ReturnType<typeof readout>, tex: string): void {
  const label = handle.root.querySelector<HTMLElement>('.kit-readout__label');
  if (!label) return;
  label.innerHTML = renderMathText(tex);
  void preloadMath().then(() => {
    label.innerHTML = renderMathText(tex);
  });
}

/** 多边形（世界坐标 → 屏幕坐标由调用方给） */
function polygonOf(points: readonly [number, number][], fill: string, opacity: number): SVGPolygonElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  node.setAttribute('points', points.map(([x, y]) => `${x},${y}`).join(' '));
  node.setAttribute('fill', fill);
  node.setAttribute('opacity', String(opacity));
  return node;
}

export function createViz() {
  // ── 状态：链段数与网格密度（图形、读数都从这两个值派生） ──
  let userN = CHAIN_DEFAULT;
  let userGrid = GRID_DEFAULT;
  let lastT = 0;

  // 细分结果按档位缓存，避免每帧重算
  let cachedN = -1;
  let cachedPieces: ChainPiece[] = [];
  const piecesFor = (n: number): ChainPiece[] => {
    if (n !== cachedN) {
      cachedPieces = subdivideChain(rectChain(W, H), n, OMEGA);
      cachedN = n;
    }
    return cachedPieces;
  };

  let cachedGrid = -1;
  let cachedCells: Cell[] = [];
  const cellsFor = (n: number): Cell[] => {
    if (n !== cachedGrid) {
      cachedCells = cellGrid(W, H, n, n, D_OMEGA);
      cachedGrid = n;
    }
    return cachedCells;
  };

  // ── 画图工具 ────────────────────────────────────────────
  let plot: Plot | null = null;

  /** 区域 c 本身（淡底衬） */
  const drawRegion = (map: (x: number, y: number) => [number, number], opacity: number): void => {
    const view = plot;
    if (!view) return;
    const corners: [number, number][] = [
      map(0, 0),
      map(W, 0),
      map(W, H),
      map(0, H),
    ];
    view.layer().append(polygonOf(corners.map(([x, y]) => [view.sx(x), view.sy(y)]), 'var(--bm-chart-area)', opacity));
  };

  /** 边界链：已累加的段用主线色，未累加的用淡描边 */
  const drawChain = (
    map: (x: number, y: number) => [number, number],
    pieces: readonly ChainPiece[],
    done: number,
    showLabels: boolean,
    showEdgeNames: boolean,
    showArrows: boolean,
  ): void => {
    const view = plot;
    if (!view) return;

    pieces.forEach((piece, index) => {
      const on = index < done;
      const from = map(piece.from[0], piece.from[1]);
      const to = map(piece.to[0], piece.to[1]);
      view.segment(from, to, {
        color: on ? 'var(--bm-chart-line)' : 'var(--bm-chart-outline)',
        width: on ? 2.4 : 1.2,
        opacity: on ? 1 : 0.4,
      });
      if (on) {
        const mid = map(piece.mid[0], piece.mid[1]);
        view.dot(mid[0], mid[1], { r: 2.2, fill: 'var(--bm-chart-dot)' });
      }
    });

    // 链是**有向**的：每条边标一个箭头，指明积分方向（逆时针）
    if (showArrows) {
      for (const edge of rectChain(W, H)) {
        const mx = (edge.from[0] + edge.to[0]) / 2;
        const my = (edge.from[1] + edge.to[1]) / 2;
        const from = map(mx, my);
        const to = map(
          mx + (edge.to[0] - edge.from[0]) * 0.2,
          my + (edge.to[1] - edge.from[1]) * 0.2,
        );
        view.arrow(from, to, {
          color: 'var(--bm-chart-line)',
          width: 2,
          head: 8,
          opacity: 0.9,
        });
      }
    }

    // 四条边的名字标在边外侧（第三幕两块并排时省略，免得标到画布外）
    if (showEdgeNames) {
      const names: [string, number, number, 'left' | 'right' | 'top' | 'bottom'][] = [
        ['底边', W / 2, 0, 'bottom'],
        ['右边', W, H / 2, 'right'],
        ['顶边', W / 2, H, 'top'],
        ['左边', 0, H / 2, 'left'],
      ];
      for (const [text, x, y, side] of names) {
        const at = map(x, y);
        const dx = side === 'left' ? -0.1 : side === 'right' ? 0.1 : 0;
        const dy = side === 'bottom' ? -0.14 : side === 'top' ? 0.2 : 0;
        view.text(at[0] + dx, at[1] + dy, text, {
          anchor: side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle',
          size: 12,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    // 段数不多时，标出每段的贡献（多了就读不出来了）
    if (showLabels && pieces.length <= 12) {
      pieces.slice(0, done).forEach((piece) => {
        const mid = map(piece.mid[0], piece.mid[1]);
        view.text(mid[0], mid[1] + 0.2, piece.value.toFixed(2), {
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      });
    }
  };

  /** 区域分格：按密度深浅上色，逐格累加 */
  const drawGrid = (
    map: (x: number, y: number) => [number, number],
    cells: readonly Cell[],
    done: number,
  ): void => {
    const view = plot;
    if (!view) return;

    cells.forEach((cell, index) => {
      const on = index < done;
      const tone = Math.max(0, Math.min(1, cell.density / DEN));
      const a = map(cell.x0, cell.y0);
      const b = map(cell.x1, cell.y1);
      const x0 = Math.min(a[0], b[0]);
      const y0 = Math.min(a[1], b[1]);
      view.rect(x0, y0, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), {
        fill: 'var(--bm-chart-fill)',
        opacity: on ? 0.12 + 0.44 * tone : 0.04,
        stroke: 'var(--bm-chart-fill)',
        strokeWidth: 0.8,
        rx: 1,
      });
    });
  };

  /** 第一、二幕的坐标域 */
  const setSingleDomain = (): void => {
    plot?.setDomain(DOM_X, DOM_Y);
  };

  /** 第一节：链上的积分 */
  const drawChainAct = (t: number): void => {
    const view = plot;
    if (!view) return;
    const { local } = phaseOf(t, ENDS);

    const pieces = piecesFor(userN);
    const done = Math.round(local * pieces.length);
    const sum = chainSum(pieces, done);
    const exact = exactBoundaryIntegral(W, H);

    setSingleDomain();
    view.clear();
    view.svg.setAttribute('aria-label', '一维形式沿闭合边界链的积分：链被切碎成小段并逐段累加');

    drawRegion((x, y) => [x, y], 0.32);
    view.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 3 });
    drawChain((x, y) => [x, y], pieces, done, true, true, true);

    // 累加游标：走到哪儿了 —— 一颗深色的点 + 它刚才那段的贡献
    if (done > 0 && done < pieces.length) {
      const piece = pieces[done - 1];
      const mid = [piece.mid[0], piece.mid[1]];
      view.dot(mid[0], mid[1], { r: 5.2, fill: 'var(--bm-accent)' });
      view.text(mid[0], mid[1] + 0.28, `+${piece.value.toFixed(3)}`, {
        size: 12,
        color: 'var(--bm-accent)',
      });
    }

    // 左上角（区域上方）：累加值 → 精确值
    view.textAt(56, 26, `累加 ${fixed(sum)}`, {
      anchor: 'start',
      size: 13,
      weight: 600,
      color: 'var(--bm-fg-strong)',
    });
    view.textAt(56, 44, `精确 ${fixed(exact)}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
  };

  /** 第二节：区域上的积分 */
  const drawGridAct = (t: number): void => {
    const view = plot;
    if (!view) return;
    const { local } = phaseOf(t, ENDS);

    const cells = cellsFor(userGrid);
    const done = Math.round(local * cells.length);
    const sum = areaSum(cells, done);
    const exact = exactAreaIntegral(W, H);

    setSingleDomain();
    view.clear();
    view.svg.setAttribute('aria-label', '二阶形式在矩形区域上的积分：区域被分成小格并逐格累加');

    drawRegion((x, y) => [x, y], 0.24);
    view.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 3 });
    drawGrid((x, y) => [x, y], cells, done);

    // 累加游标：当前正在累加的那一格
    if (done > 0 && done < cells.length) {
      const cell = cells[done - 1];
      view.dot(cell.cx, cell.cy, { r: 3.4, fill: 'var(--bm-accent)' });
      view.text(cell.cx, cell.cy + 0.16, `+${(cell.density * cell.area).toFixed(3)}`, {
        size: 12,
        color: 'var(--bm-accent)',
      });
    }

    view.textAt(56, 26, `累加 ${fixed(sum)}`, {
      anchor: 'start',
      size: 13,
      weight: 600,
      color: 'var(--bm-fg-strong)',
    });
    view.textAt(56, 44, `精确 ${fixed(exact)}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
  };

  /** 第三节：左右对照，两个数相等 */
  const drawDualAct = (): void => {
    const view = plot;
    if (!view) return;

    view.setDomain(DUAL_X, DUAL_Y);
    view.clear();
    view.svg.setAttribute('aria-label', 'Stokes 公式：边界链上的积分与区域上的积分相等');

    // 左侧：链（只示意）
    const chainPieces = piecesFor(24);
    drawRegion(LEFT_MAP, 0.32);
    drawChain(LEFT_MAP, chainPieces, chainPieces.length, false, false, true);

    // 右侧：网格
    const gridCells = cellsFor(10);
    drawRegion(RIGHT_MAP, 0.24);
    drawGrid(RIGHT_MAP, gridCells, gridCells.length);

    // 中间的等号与两个数字
    const mid = view.sx(0);
    const numY = view.sy(1.95);
    const labelY = view.sy(1.62);
    const leftNum = view.sx(-1.8);
    const rightNum = view.sx(1.8);

    view.textAt(mid, numY, '=', { anchor: 'middle', size: 30, color: 'var(--bm-fg-strong)' });

    view.textAt(leftNum, numY, fixed(exactBoundaryIntegral(W, H)), {
      anchor: 'middle',
      size: 24,
      weight: 600,
      color: 'var(--bm-fg-strong)',
    });
    view.textAt(rightNum, numY, fixed(exactAreaIntegral(W, H)), {
      anchor: 'middle',
      size: 24,
      weight: 600,
      color: 'var(--bm-fg-strong)',
    });

    view.textAt(leftNum, labelY, '沿边界链 ∂c 累加', {
      anchor: 'middle',
      size: 13,
      color: 'var(--bm-fg-muted)',
    });
    view.textAt(rightNum, labelY, '在区域 c 上累加', {
      anchor: 'middle',
      size: 13,
      color: 'var(--bm-fg-muted)',
    });

    // 底部：差值
    view.textAt(mid, view.sy(-0.5), '两者之差 = 0.000000', {
      anchor: 'middle',
      size: 14,
      weight: 600,
      color: 'var(--bm-accent)',
    });
  };

  const redraw = (t: number): void => {
    lastT = t;
    const { index } = phaseOf(t, ENDS);
    if (index === 0) drawChainAct(t);
    else if (index === 1) drawGridAct(t);
    else drawDualAct();
  };

  // ── 面板 ────────────────────────────────────────────────
  let chainBox: HTMLElement | null = null;
  let gridBox: HTMLElement | null = null;
  let dualBox: HTMLElement | null = null;

  let chainCount: ReturnType<typeof readout> | null = null;
  let chainSumRead: ReturnType<typeof readout> | null = null;
  let chainExactRead: ReturnType<typeof readout> | null = null;
  let chainErrRead: ReturnType<typeof readout> | null = null;

  let gridCount: ReturnType<typeof readout> | null = null;
  let gridSumRead: ReturnType<typeof readout> | null = null;
  let gridExactRead: ReturnType<typeof readout> | null = null;
  let gridErrRead: ReturnType<typeof readout> | null = null;

  let dualBoundary: ReturnType<typeof readout> | null = null;
  let dualArea: ReturnType<typeof readout> | null = null;
  let dualDiff: ReturnType<typeof readout> | null = null;
  let dualNote: HTMLElement | null = null;

  const setBox = (box: HTMLElement | null, visible: boolean): void => {
    if (!box) return;
    box.style.display = visible ? 'block' : 'none';
  };

  /**
   * 把当前幕的读数刷新一遍。
   *
   * 图形、读数、滑杆三处必须由同一个函数驱动（AGENTS.md 8.3）：
   * update(t) 与滑杆 onInput 都调它，所以不会出现「图上 96 段、
   * 读数还是 8 段」这种不一致。
   */
  const refreshReads = (t: number): void => {
    const { index, local } = phaseOf(t, ENDS);

    if (index === 0) {
      const pieces = piecesFor(userN);
      const done = Math.round(local * pieces.length);
      const sum = chainSum(pieces, done);
      const exact = exactBoundaryIntegral(W, H);
      chainCount?.set(`${done} / ${pieces.length}`);
      chainSumRead?.set(fixed(sum));
      chainExactRead?.set(fixed(exact));
      chainErrRead?.set(sci(sum - exact));
    } else if (index === 1) {
      const cells = cellsFor(userGrid);
      const done = Math.round(local * cells.length);
      const sum = areaSum(cells, done);
      const exact = exactAreaIntegral(W, H);
      gridCount?.set(`${done} / ${cells.length}`);
      gridSumRead?.set(fixed(sum));
      gridExactRead?.set(fixed(exact));
      gridErrRead?.set(sci(sum - exact));
    } else {
      const pieces = piecesFor(userN);
      const cells = cellsFor(userGrid);
      const chainApprox = chainSum(pieces);
      const areaApprox = areaSum(cells);
      dualBoundary?.set(fixed(exactBoundaryIntegral(W, H)));
      dualArea?.set(fixed(exactAreaIntegral(W, H)));
      dualDiff?.set('0.000000');
      if (dualNote) {
        dualNote.textContent = `当前细分：链 ${pieces.length} 段 / 网格 ${userGrid}×${userGrid}；两侧逼近之差 ${sci(
          chainApprox - areaApprox,
        )}，细分即趋于 0。`;
      }
    }
  };
  return lesson({
    title: '边界上的积分 = 区域上的积分',
    intro: '同一个数，既可以沿边界链算出来，也可以在区域里算出来 —— 这就是 Stokes 公式。',
    seconds: [4.6, 4.6, 4.4],
    captions: [
      '1-形式在链上的积分：把 $\\partial c$ 切碎，逐段累加 $\\omega(p)\\cdot(p_{i+1}-p_i)$。',
      '2-形式在区域上的积分：把 $c$ 分格，累加密度乘面积；这里算的正是 $d\\omega$。',
      '两个数永远相等：$\\int_{\\partial c}\\omega=\\int_c d\\omega$ —— 外微分 $d$ 与边界算子 $\\partial$ 互为对偶。',
    ],
    pauseAtSegments: [0, 1],
    columns: 1,

    mountFigure(host) {
      plot = new Plot(host, {
        width: 760,
        height: 460,
        xDomain: DOM_X,
        yDomain: DOM_Y,
        equal: true,
        padding: [26, 34, 46, 48],
      });
      redraw(0);
    },

    mountPanel(host, ctx) {
      // ── 第一节的面板 ──
      chainBox = document.createElement('div');
      host.append(chainBox);

      chainCount = readout(chainBox, { label: '已累加的链段' });
      chainSumRead = readout(chainBox, { label: '沿链累加和' });
      chainExactRead = readout(chainBox, { label: '精确值' });
      chainErrRead = readout(chainBox, { label: '与精确值之差' });
      mathLabel(chainExactRead, '精确值 $\\int_{\\partial c}\\omega$');

      slider(chainBox, {
        label: '链细分档位 n',
        min: CHAIN_MIN,
        max: CHAIN_MAX,
        step: 1,
        value: userN,
        onInput(value) {
          userN = Math.round(value);
          // 细分改完要看得见效果：把进度推到这一幕的末尾，
          // 否则进度还停在幕首，图上只有空壳（AGENTS.md 8.2）。
          if (ctx.progress < ENDS[0]) ctx.setProgress(ENDS[0]);
          refreshReads(lastT);
          redraw(lastT);
        },
      });

      card(chainBox, {
        title: '链上的积分',
        body: '1-形式在链上的积分就是把每一段的贡献加起来：贡献是 $\\omega$ 在该段切向量上的读数。',
        formula: '\\int_c \\omega=\\sum_i \\omega(p_i)\\cdot(p_{i+1}-p_i)',
      });

      const edges = edgeIntegrals(W, H);
      hint(
        chainBox,
        `逐边拆开：底边 ${edges[0].toFixed(4)}，右边 ${edges[1].toFixed(
          4,
        )}，顶边 ${edges[2].toFixed(4)}，左边 ${edges[3].toFixed(4)}；合计 ${exactBoundaryIntegral(
          W,
          H,
        ).toFixed(6)}。`,
      );

      legend(chainBox, [
        { color: 'var(--bm-chart-line)', label: '已累加的段' },
        { color: 'var(--bm-chart-outline)', label: '还没走的段' },
      ]);

      // ── 第二节的面板 ──
      gridBox = document.createElement('div');
      host.append(gridBox);

      gridCount = readout(gridBox, { label: '已累加的格子' });
      gridSumRead = readout(gridBox, { label: '区域累加和' });
      gridExactRead = readout(gridBox, { label: '精确值' });
      gridErrRead = readout(gridBox, { label: '与精确值之差' });
      mathLabel(gridExactRead, '精确值 $\\int_c d\\omega$');

      slider(gridBox, {
        label: '网格密度 n × n',
        min: GRID_MIN,
        max: GRID_MAX,
        step: 1,
        value: userGrid,
        onInput(value) {
          userGrid = Math.round(value);
          if (ctx.progress < ENDS[1]) ctx.setProgress(ENDS[1]);
          refreshReads(lastT);
          redraw(lastT);
        },
      });

      card(gridBox, {
        title: '区域上的积分',
        body: '2-形式在区域上的积分就是「密度 × 面积」的累加。这里的密度正是 $d\\omega$ 的系数。',
        formula: 'd\\omega=\\left(\\partial_x Q-\\partial_y P\\right)dx\\wedge dy',
      });

      legend(gridBox, [
        { color: 'var(--bm-chart-fill)', label: '密度越大越深' },
        { color: 'var(--bm-chart-outline)', label: '还没累加的格子' },
      ]);

      // ── 第三节的面板 ──
      dualBox = document.createElement('div');
      host.append(dualBox);

      dualBoundary = readout(dualBox, { label: '边界项' });
      dualArea = readout(dualBox, { label: '区域项' });
      dualDiff = readout(dualBox, { label: '两者之差' });
      mathLabel(dualBoundary, '边界项 $\\int_{\\partial c}\\omega$');
      mathLabel(dualArea, '区域项 $\\int_c d\\omega$');

      card(dualBox, {
        title: 'Stokes 公式',
        body: '把链切碎、把区域分格只是两种算法；定理说它们给出同一个数。$d$ 把 $k$-形式送到 $k+1$-形式，$\\partial$ 送回来 —— 一对对偶算子。',
        formula: '\\int_{\\partial c}\\omega=\\int_c d\\omega',
      });

      dualNote = document.createElement('p');
      dualNote.className = 'kit-hint';
      dualBox.append(dualNote);

      hint(
        dualBox,
        '这条等式在任意维数都成立：$\\mathbb{R}^n$ 上它是广义 Stokes 定理，平面情形就是 Green 公式。',
      );

      redraw(0);
    },

    update(t) {
      lastT = t;
      const { index } = phaseOf(t, ENDS);

      setBox(chainBox, index === 0);
      setBox(gridBox, index === 1);
      setBox(dualBox, index === 2);

      refreshReads(t);

      redraw(t);
    },
  });
}
