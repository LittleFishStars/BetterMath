/**
 * 拉回映射
 *
 * 讲清楚一件事：形式住在目标空间里，怎么拿到源空间去用？
 *
 * 答案只有一条路：把向量先送过去，在那边量完再带回来 —— (f*ω)(W) = ω(df W)。
 * 四幕按这条因果链走：
 *
 *   0 问题   ω = x dy 在目标空间是一族水平的核曲线；沿它们读 0，竖直方向读数最大。
 *   1 定义   把 W 推到 f(p)，在那边用 ω 量 —— 这个迂回就是拉回。
 *   2 代公式 f*ω = u²v du + u³ dv；零读数曲线 uv = 常数正是像里水平线的拉回。
 *   3 交换性 d(f*ω) 与 f*(dω) 两条路算下来逐位相同；面积元按 det df 放大。
 */
import { el, smoothstep } from '../svg';
import { phaseOf, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizContext, VizDefinition } from '../types';
import {
  areaCommuteCheck,
  areaFigure,
  clipLine,
  dfdu,
  dfdv,
  fmt,
  jacobian,
  kernelCurves,
  mapPoint,
  omegaXdy,
  pullback,
  pullbackValue,
  push,
  type Box,
  type V2,
} from './math';

// ── 时间轴：只写秒数，边界自动推 ─────────────────────────
const SEGMENT_SECONDS = [3.0, 4.2, 4.4, 4.4];
const TIMER = timing(SEGMENT_SECONDS);

// ── 舞台几何（SVG viewBox 单位）──────────────────────────
const WIDTH = 840;
const HEIGHT = 430;
const PLOT_W = 330;
const PLOT_H = 372;
const LEFT_X = 44;
const RIGHT_X = WIDTH - PLOT_W - 44;
const PLOT_Y = 34;
const GAP_L = LEFT_X + PLOT_W;
const GAP_R = RIGHT_X;
const GAP_MID = (GAP_L + GAP_R) / 2;

// ── 数学参数 ─────────────────────────────────────────────
/** 源空间里的测试点 p = (1.1, 0.6) */
const PU = 1.1;
const PV = 0.6;
/** 要量的向量 W = 0.8 du + 0.5 dv */
const W_VEC: V2 = [0.8, 0.5];

const SOURCE_DOMAIN: readonly [number, number] = [-1.9, 1.9];
const TARGET_DOMAIN: readonly [number, number] = [-1.5, 3.3];
const T_TOP = 2.8;
const T_BOTTOM = -1.3;

const sourceBox: Box = { x0: -1.8, x1: 1.8, y0: -1.8, y1: 1.8 };
const targetBox: Box = { x0: -1.4, x1: 3.2, y0: T_BOTTOM, y1: T_TOP };

/**
 * 两边用同一组水平值，这样「目标空间的 y = c ↔ 源空间的 uv = c」
 * 一眼就能对上 —— f 把 y = uv，所以目标的水平线拉回来就是 uv = c。
 */
const LEVELS = [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5];

/** 第四幕铺满的网格点 */
const GRID_U = [-1.5, -1.1, -0.7, -0.3, 0.3, 0.7, 1.1, 1.5];
const GRID_V = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];

export function createPullbackViz(): VizDefinition {
  let root: SVGGElement | null = null;
  let left: Plot | null = null;
  let right: Plot | null = null;
  let ctxRef: VizContext | null = null;
  let reads: {
    value?: ReturnType<typeof readout>;
    coeff?: ReturnType<typeof readout>;
    jac?: ReturnType<typeof readout>;
    commute?: ReturnType<typeof readout>;
  } = {};

  /** 幕内动画：0 → 1 的淡入与推进量 */
  const fade = (local: number, from: number, to: number): number =>
    smoothstep(from, to, local);

  const draw = (t: number): void => {
    if (!root || !left || !right) return;

    const { index, local } = phaseOf(t, TIMER.ends);

    // 每一幕各自淡入自己的东西（不透明度随幕内进度）
    const formIn = index === 0 ? fade(local, 0, 0.4) : 1;
    const pushIn = index >= 1 ? fade(local, 0.05, 0.55) : 0;
    const levelsIn = index >= 2 ? fade(local, 0.05, 0.5) : 0;
    const gridIn = index >= 3 ? fade(local, 0.05, 0.45) : 0;
    // 源平面上的向量从第一幕就在（它是主角）
    const vectorIn = index === 0 ? fade(local, 0.45, 0.95) : 1;

    // ── 读数：所有数字都由同一批公式算出（一个量只用一个定义）──
    const coeffs = pullback(omegaXdy, PU, PV);
    const direct = pullbackValue(omegaXdy, PU, PV, W_VEC);
    const byFormula = coeffs.alpha * W_VEC[0] + coeffs.beta * W_VEC[1];
    const pushed = push(PU, PV, W_VEC);
    const det = jacobian(PU, PV);
    const check = areaCommuteCheck(PU, PV);

    const [qx, qy] = mapPoint(PU, PV);

    // ── 左：源平面 (u, v) ─────────────────────────────────
    // Plot 的绘图组已经挂在主舞台的 <g transform> 里，这里只重画内容
    left.clear();
    left.axes({ xLabel: 'u', yLabel: 'v', grid: false, xTicks: 4, yTicks: 4 });

    // 第四幕：把「两边读数相等」铺成一片网格点
    if (gridIn > 0.02) {
      for (const u of GRID_U) {
        for (const v of GRID_V) {
          left.dot(u, v, { r: 2.2, fill: 'var(--bm-chart-outline)', opacity: 0.5 * gridIn });
        }
      }
    }

    // 退化集 u = 0：det df 在这条线上归零
    if (index >= 2) {
      left.segment([0, sourceBox.y0], [0, sourceBox.y1], {
        color: 'var(--bm-chart-divider)',
        width: 1.5,
        dash: '5 5',
        opacity: 0.5 * levelsIn,
      });
      left.text(0.08, sourceBox.y1 - 0.2, 'u = 0', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 第三幕：f*ω 的零读数曲线（uv = 常数）
    if (levelsIn > 0.02) {
      for (const c of LEVELS) {
        const curves = kernelCurves(c, sourceBox);
        const zero = Math.abs(c) < 1e-9;
        for (const curve of curves) {
          if (curve.length < 2) continue;
          left.curve(curve, {
            color: zero ? 'var(--bm-chart-divider)' : 'var(--bm-chart-outline)',
            width: zero ? 1.6 : 1,
            ...(zero ? {} : { dash: '4 5' }),
            opacity: (zero ? 0.75 : 0.4) * levelsIn,
          });
        }
      }
    }

    // 向量 W 与测试点 p
    if (vectorIn > 0.02) {
      left.arrow([PU, PV], [PU + W_VEC[0], PV + W_VEC[1]], {
        color: 'var(--bm-chart-line)',
        width: 2.6,
        head: 9,
        opacity: vectorIn,
      });
      left.text(PU + W_VEC[0] * 0.5 + 0.08, PV + W_VEC[1] * 0.5 - 0.22, 'W', {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
      left.dot(PU, PV, { r: 4, fill: 'var(--bm-chart-dot)', opacity: vectorIn });
      left.text(PU - 0.1, PV + 0.18, 'p', {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }

    // ── 右：目标平面 (x, y) ───────────────────────────────
    right.clear();
    right.axes({ xLabel: 'x', yLabel: 'y', grid: false, xTicks: 4, yTicks: 4 });

    // ω 的核曲线族：y = 常数（ω = x·dy 沿水平方向读 0）
    if (formIn > 0.02) {
      for (const k of LEVELS) {
        const seg = clipLine([0, k], [1, 0], targetBox);
        if (!seg) continue;
        const zero = Math.abs(k) < 1e-9;
        right.segment(seg.from, seg.to, {
          color: zero ? 'var(--bm-chart-divider)' : 'var(--bm-chart-outline)',
          width: zero ? 1.6 : 1,
          ...(zero ? {} : { dash: '5 5' }),
          opacity: (zero ? 0.75 : 0.34) * formIn,
        });
      }
      // 标一条：y = 0.66（f(p) 所在的那条）
      const tag = clipLine([0, qy], [1, 0], targetBox);
      if (tag) {
        right.text(tag.to[0] - 0.08, tag.to[1] + 0.16, 'y = 0.66', {
          anchor: 'end',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }
    }

    if (pushIn > 0.01) {
      // f(p) 所在的那条核曲线（y = 0.66）—— 拉回量的正是这把尺子
      const through = clipLine([0, qy], [1, 0], targetBox);
      if (through) {
        right.segment(through.from, through.to, {
          color: 'var(--bm-chart-divider)',
          width: 1.8,
          opacity: 0.45 * pushIn,
        });
      }

      // 像点处的两个坐标方向（df 的像）
      if (pushIn > 0.02) {
        const du = dfdu(PU, PV);
        const dv = dfdv(PU, PV);
        const k = 0.42;
        // ∂u 的像往右上，∂v 的像竖直向上（df/∂v = (0, u)）
        right.arrow([qx, qy], [qx + du[0] * k, qy + du[1] * k], {
          color: 'var(--bm-chart-outline)',
          width: 1.5,
          head: 7,
          opacity: 0.75 * pushIn,
        });
        right.arrow([qx, qy], [qx + dv[0] * k, qy + dv[1] * k], {
          color: 'var(--bm-chart-outline)',
          width: 1.5,
          head: 7,
          opacity: 0.75 * pushIn,
        });
        // 标注贴在箭头顶端、错开一点，不与 df(W) 的标注撞上
        right.text(qx + du[0] * k + 0.1, qy + du[1] * k + 0.1, '∂u', {
          anchor: 'start',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
        right.text(qx + dv[0] * k - 0.08, qy + dv[1] * k + 0.04, '∂v', {
          anchor: 'end',
          size: 11,
          color: 'var(--bm-fg-muted)',
        });
      }

      // 推前的向量 df_p W：在那边量的就是它
      if (pushIn > 0.02) {
        right.arrow([qx, qy], [qx + pushed[0], qy + pushed[1]], {
          color: 'var(--bm-chart-line)',
          width: 2.6,
          head: 9,
          opacity: pushIn,
        });
        // df(W) 是主角，标注贴在箭头外侧（右下），避开 ∂u 的标注
        right.text(qx + pushed[0] + 0.1, qy + pushed[1] - 0.06, 'df(W)', {
          anchor: 'start',
          size: 12,
          color: 'var(--bm-fg-strong)',
        });
      }

      right.dot(qx, qy, { r: 4, fill: 'var(--bm-chart-dot)', opacity: pushIn });
      right.text(qx - 0.12, qy - 0.16, 'f(p)', {
        anchor: 'end',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 第四幕：面积元的「源 / 像」对照 —— det df 正是面积放大倍数。
    // 放在两幅图都画完之后，避免被后一次 clear() 抹掉。
    if (gridIn > 0.02) {
      const area = areaFigure(PU, PV);
      left.curve([...area.source, area.source[0]], {
        color: 'var(--bm-chart-line)',
        width: 1.8,
        opacity: 0.85 * gridIn,
      });
      right.curve([...area.target, area.target[0]], {
        color: 'var(--bm-chart-line)',
        width: 1.8,
        opacity: 0.85 * gridIn,
      });
      left.text(PU + 0.24, PV + 0.46, 'du∧dv', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
      right.text(qx + 0.55, qy + 0.78, 'dx∧dy', {
        anchor: 'start',
        size: 11,
        color: 'var(--bm-fg-muted)',
      });
    }

    // ── 读数 ────────────────────────────────────────────
    // 两个读数必须相等（这是拉回的定义），并排写出来一眼能对上
    reads.value?.set(`${fmt(direct, 3)} = ${fmt(byFormula, 3)}`);
    reads.coeff?.set(`α = ${fmt(coeffs.alpha, 3)}，β = ${fmt(coeffs.beta, 3)}`);
    reads.jac?.set(
      index >= 3
        ? `${fmt(det, 3)}（面积放大 ${fmt(det, 2)} 倍）`
        : `${fmt(det, 3)}（= 2u²）`,
    );
    reads.commute?.set(check.gap < 1e-12 ? '0（逐位相同）' : fmt(check.gap, 6));

    // 第四幕只有一排卡片，右侧读数没有对应物
    ctxRef?.setPanelColumns(index >= 3 ? 0 : 1);
  };

  return lesson({
    title: '拉回：在源空间里量形式',
    intro:
      '形式住在目标空间里，可你想在 $(u,v)$ 平面上用它。唯一的办法：把向量送过去，在那边量完再带回来。',
    seconds: SEGMENT_SECONDS,
    captions: [
      '$\\omega=x\\,dy$ 在右边是一族水平的核曲线：沿它们读 0，垂直方向读数最大。',
      '把 $W$ 推到 $f(p)$，在那边用 $\\omega$ 量 —— 这个迂回正是拉回的定义。',
      '代进公式得 $f^*\\omega=u^2v\\,du+u^3\\,dv$；左边那族 $uv=\\text{常数}$ 正是右边核曲线的拉回。',
      '$d(f^*\\omega)$ 与 $f^*(d\\omega)$ 两条路算下来逐位相同；面积元则按 $\\det df=2u^2$ 放大。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,

    mountFigure(host, ctx) {
      ctxRef = ctx;
      const svg = el('svg', {
        class: 'viz__plot',
        viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
        role: 'img',
        'aria-label':
          '拉回映射：左边是源平面 (u,v)，右边是目标平面 (x,y)；一个向量从左边推过去再量，读数与左边代公式的结果相同',
      });
      root = el('g', {});
      svg.append(root);
      host.append(svg);

      // Plot 自带一个 svg；这里不要它进 DOM（它带 .viz__plot，会把宽度抽成 100%），
      // 只把它的绘图组拿过来，放进主舞台的 svg 里用平移定位 ——
      // 这样左右两格共用同一套坐标，比例完全一致。
      const detached = document.createElement('div');
      left = new Plot(detached, {
        width: PLOT_W,
        height: PLOT_H,
        padding: [24, 26, 40, 40],
        xDomain: SOURCE_DOMAIN,
        yDomain: SOURCE_DOMAIN,
        equal: true,
      });
      right = new Plot(detached, {
        width: PLOT_W,
        height: PLOT_H,
        padding: [24, 26, 40, 40],
        xDomain: TARGET_DOMAIN,
        yDomain: [T_BOTTOM, T_TOP],
      });
      // 把两个 Plot 的绘图组摆进主舞台：左格在 LEFT_X，右格在 RIGHT_X
      const mount = (plot: Plot, x: number, label: string): void => {
        const group = el('g', { transform: `translate(${x} ${PLOT_Y})` });
        const title = el('title', {});
        title.textContent = label;
        group.append(title, plot.root);
        root?.append(group);
      };
      mount(left, LEFT_X, '源平面 (u,v)：形式被拉回到这里');
      mount(right, RIGHT_X, '目标平面 (x,y)：形式原本住在这里');
      // 两格标题
      const titles = [
        { x: LEFT_X + PLOT_W / 2, text: '源平面 (u, v) —— 形式被拉回到这里' },
        { x: RIGHT_X + PLOT_W / 2, text: '目标平面 (x, y) —— 形式原本住在这里' },
      ];
      for (const item of titles) {
        const node = el('text', {
          x: item.x,
          y: 22,
          'text-anchor': 'middle',
          'font-size': 12,
          fill: 'var(--bm-fg-muted)',
        });
        node.textContent = item.text;
        root?.append(node);
      }

      // 中间那条「推过去」的走廊：一个向量从源平面推到目标平面再量
      const arcY = PLOT_Y + 96;
      const arc = el('path', {
        d: `M ${GAP_L + 8} ${arcY} C ${GAP_MID - 14} ${arcY - 26}, ${GAP_MID + 14} ${arcY - 26}, ${GAP_R - 8} ${arcY}`,
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1.4,
        'stroke-dasharray': '4 5',
      });
      root.append(arc);
      const arrowHead = el('path', {
        d: `M ${GAP_R - 18} ${arcY - 9} L ${GAP_R - 8} ${arcY} L ${GAP_R - 18} ${arcY + 4}`,
        fill: 'none',
        stroke: 'var(--bm-chart-outline)',
        'stroke-width': 1.4,
        'stroke-linecap': 'round',
      });
      root.append(arrowHead);
      const midLabel = el('text', {
        x: GAP_MID,
        y: arcY - 26,
        'text-anchor': 'middle',
        'font-size': 12,
        fill: 'var(--bm-fg-muted)',
      });
      midLabel.textContent = 'df';
      root.append(midLabel);

      draw(0);
      return () => {
        left = null;
        right = null;
        root = null;
      };
    },

    mountPanel(host, ctx) {
      ctxRef = ctx;
      // 读数块保持在 4 个：面板太高会把进度条顶出屏幕
      reads = {
        value: readout(host, { label: 'ω(df W) 与 (f*ω)(W)' }),
        coeff: readout(host, { label: 'f*ω 的系数（du, dv）' }),
        jac: readout(host, { label: 'det df（面积放大倍数）' }),
        commute: readout(host, { label: 'd 与 f* 两条路线的差' }),
      };
      hint(
        host,
        '同一个向量 $W=0.8\\,du+0.5\\,dv$：推到 $f(p)$ 再量得 $\\omega(df\\,W)$，在源空间代公式得 $(f^*\\omega)(W)$ —— 两者恒等，这就是拉回。',
      );
      card(host, {
        title: '拉回的定义',
        body: '形式只能量「当地」的向量。搬到源空间就先把向量推过去、再在那边量。因为 $f^*(dx)=2u\\,du$、$f^*(dy)=v\\,du+u\\,dv$，所以 $f^*\\omega=u^2v\\,du+u^3\\,dv$；外微分与拉回可交换。',
        formula: '(f^*\\omega)_p(W)=\\omega_{f(p)}(df_p\\,W),\\qquad d(f^*\\omega)=f^*(d\\omega)',
      });
    },

    update(t) {
      draw(t);
    },
  });
}
