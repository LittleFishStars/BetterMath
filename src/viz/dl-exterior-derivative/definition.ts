/**
 * 外微分
 *
 * 一句话：d 把「函数」变成「1-形式」，把「1-形式」变成「2-形式」，
 * 而 d(d·) 恒等于零 —— 因为混合偏导可以交换顺序。
 *
 * 第一节（d 的坐标公式）：f = ½xy + x + ½y 画成等高线族（以 (−1,−2) 为心的双曲线）。
 *   在 P = (1,2) 处 d 给出梯度 (f_x, f_y) = (2, 1)：它垂直于 f = 3 那条等高线；
 *   偏导是它在两个坐标轴方向上的投影，df(v) 是沿方向 v 的增量率。
 * 第二节（不变性）：换一张坐标卡 B（p = x，q = y + c·x²），网格被「掰弯」，
 *   同一条等高线的斜率从 dy/dx = −2 变成 dq/dp = 2c − 2 —— 读数全在变；
 *   可同一个方向 v 上 df(v) 的值两张卡完全一样：d 与坐标无关。
 *   面板里还有一个独立的数值验证：在 B 卡里用中心差分重算一遍 df(v)。
 * 第三节（d² = 0）：1-形式 ω = P dx + Q dy 画成「箭头场」（横箭头长 P、竖箭头长 Q）。
 *   dω 的系数是 Q_x − P_y：一般 ω 在 P 处是 4 − 1 = 3 ≠ 0；
 *   换成 ω = df，系数变成 f_yx − f_xy = ½ − ½ = 0。
 *   最后一幕绕一个矩形走一圈：df 的四段积分首尾相接、总和恰为 0。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import { el } from '../svg';
import {
  DF_P,
  DF_Q,
  F,
  F_X,
  F_XY,
  F_Y,
  F_YX,
  NUM_H,
  OMEGA_P,
  OMEGA_Q,
  PROBE,
  TINY_H,
  VEC_B,
  coefLevelSegments,
  dfvByIncrement,
  dfvInB,
  dirOf,
  levelSegments,
  mixedDifference,
  parabolaSegments,
  rectIntegral,
  type V2,
} from './math';

/* ── 时间轴 ─────────────────────────────────────────────── */

const D_SECONDS = [3.2, 3.6, 3.4];
const D_TIMER = timing(D_SECONDS);
const D_ENDS = D_TIMER.ends;

const I_SECONDS = [3.4, 3.8, 3.6];
const I_TIMER = timing(I_SECONDS);
const I_ENDS = I_TIMER.ends;

const S_SECONDS = [3.4, 3.8, 3.6];
const S_TIMER = timing(S_SECONDS);
const S_ENDS = S_TIMER.ends;

/** 滑杆生效位置（落在第二幕开头之后一点） */
const T_ACT_D = D_ENDS[0] + 0.004;
const T_ACT_I = I_ENDS[0] + 0.004;
const T_ACT_S = S_ENDS[0] + 0.004;

/* ── 画布参数 ───────────────────────────────────────────── */

/**
 * 绘图区（世界坐标）。
 *
 * `Plot` 的 equal 选项会把两个世界坐标轴调成等比，这样「梯度垂直于等高线」
 * 在屏幕上才真的垂直。x/y 的跨度必须与 viewBox 的宽高比匹配（1.32 : 1），
 * 否则 equal 会把范围撑大、图元就变小了。
 */
const X_MIN = -3.3;
const X_MAX = 3.3;
const Y_MIN = -2.5;
const Y_MAX = 2.5;

const PLOT_W = 720;
const PLOT_H = 560;
const PLOT_PAD: readonly [number, number, number, number] = [22, 30, 46, 42];

/**
 * SVG 里的字号。
 *
 * `kit-plot` 的类把字号写死在 CSS 里（13/14），而 CSS 会盖掉 SVG 的
 * font-size 属性 —— 想改字号只能自己加一条更具体的规则。
 * 这里用挂在 SVG 内部的 <style>，选择器带上本页专用的类名，不动共享样式表。
 */
const PLOT_STYLE = `
.viz-dl-ed .kit-plot__text { font-size: 14px; }
.viz-dl-ed .kit-plot__label { font-size: 16px; }
.viz-dl-ed .kit-plot__tick-label { font-size: 12px; }
.viz-dl-ed .viz__tick-label { font-size: 12px; }
.viz-dl-ed .viz__axis-label { font-size: 14px; }
@media (max-width: 40rem) {
  .viz-dl-ed .kit-plot__text { font-size: 24px; }
  .viz-dl-ed .kit-plot__label { font-size: 26px; }
  .viz-dl-ed .kit-plot__tick-label { font-size: 24px; }
  .viz-dl-ed .viz__tick-label { font-size: 24px; }
  .viz-dl-ed .viz__axis-label { font-size: 24px; }
}
`;

/** 等高线的层：f = −1（鞍点）到 f = 3.5 */
const LEVELS = [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];

/** 鞍点（f 的临界点） */
const SADDLE: V2 = [-1, -2];

/** 第一幕里等高线族的「扫过」范围 */
const SWEEP_MIN = -1;
const SWEEP_MAX = 3.5;

/** 第三节箭头场的网格步长与箭头缩放 */
const ARROW_GRID = 0.62;
const ARROW_SCALE = 0.17;
const ARROW_ROWS = [-2, -1, 0, 1, 2];

/** 第三节第三幕的矩形（以 P 为中心） */
const CELL_H = 0.7;

/* ── 数值格式 ───────────────────────────────────────────── */

/** 固定两位小数，负号用真正的减号 */
const fmt = (value: number): string => value.toFixed(2).replace('-', '−');

/**
 * 给 SVG 挂上本页专用的类名与一段 <style>。
 *
 * `kit-plot` 把字号写死在共享样式表里（13/14），CSS 会盖掉 SVG 的 font-size 属性；
 * 想把图里的字放大只能自己加一条更具体的规则。这里不动共享样式表，
 * 而是把 <style> 挂在 SVG 内部并用本页专用的类名限定作用域。
 */
function stylePlot(svg: SVGSVGElement): void {
  svg.classList.add('viz-dl-ed');
  svg.insertBefore(el('style', {}), svg.firstChild);
  const style = svg.firstChild as SVGStyleElement;
  style.textContent = PLOT_STYLE;
}

export function createViz() {
  /* ── 第一节：d 的坐标公式（等高线族 → 梯度） ──────────── */

  let plotD: Plot | null = null;
  let lastD = 0;
  let userTheta = Math.PI / 4;
  let gradRead: ReturnType<typeof readout> | null = null;
  let partialRead: ReturnType<typeof readout> | null = null;
  let dfvRead: ReturnType<typeof readout> | null = null;
  let numDfRead: ReturnType<typeof readout> | null = null;

  const drawD = (t: number): void => {
    const plot = plotD;
    if (!plot) return;
    lastD = t;

    const { index, local } = phaseOf(t, D_ENDS);
    // 第 0 幕：等高线族自下而上扫过；后两幕：停在最上面一层
    const sweep =
      index === 0
        ? SWEEP_MIN + (SWEEP_MAX - SWEEP_MIN) * smoothstep(0.05, 0.92, local)
        : SWEEP_MAX;

    const v = dirOf(userTheta);
    const [px, py] = PROBE;

    const fx = F_X(px, py);
    const fy = F_Y(px, py);
    const gLen = Math.hypot(fx, fy);
    const gDir: V2 = gLen > 1e-9 ? [fx / gLen, fy / gLen] : [1, 0];

    plot.clear();

    /* 等高线族：越新的一层越深 */
    for (const level of LEVELS) {
      if (level > sweep + 1e-6) continue;
      const fresh = clamp(1 - (sweep - level) / 1.1, 0.12, 1);
      for (const seg of levelSegments(level, X_MIN, X_MAX, Y_MIN, Y_MAX)) {
        plot.curve(seg, {
          color: 'var(--bm-chart-outline)',
          width: 1.4,
          opacity: 0.22 + 0.48 * fresh,
        });
      }
    }

    /* 坐标轴 */
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    /* 鞍点 */
    plot.dot(SADDLE[0], SADDLE[1], {
      r: 3.2,
      fill: 'var(--bm-fg-muted)',
      label: '鞍点',
      labelAt: 'left',
    });

    /* P 点所在的等高线加粗 —— d 就是「垂直于等高线」 */
    const pLevel = F(px, py);
    for (const seg of levelSegments(pLevel, X_MIN, X_MAX, Y_MIN, Y_MAX)) {
      plot.curve(seg, { color: 'var(--bm-chart-line)', width: 3 });
    }

    /* P 点 */
    plot.dot(px, py, { r: 5, fill: 'var(--bm-chart-dot)', label: 'P', labelAt: 'right' });

    /* 梯度箭头 */
    const gLenDraw = 0.85;
    plot.arrow(
      [px, py],
      [px + gDir[0] * gLenDraw, py + gDir[1] * gLenDraw],
      { color: 'var(--bm-accent)', width: 2.8 },
    );
    plot.text(px + gDir[0] * (gLenDraw + 0.14), py + gDir[1] * (gLenDraw + 0.14) + 0.1, '∇f', {
      size: 14,
      color: 'var(--bm-accent)',
    });

    /* 坐标轴方向上的两个偏导（虚线投影） */
    const projLen = 0.85;
    plot.segment([px, py], [px + projLen, py], {
      color: 'var(--bm-fg-muted)',
      width: 1.6,
      dash: '4 4',
    });
    plot.segment([px, py], [px, py + projLen], {
      color: 'var(--bm-fg-muted)',
      width: 1.6,
      dash: '4 4',
    });
    plot.text(px + projLen * 0.55, py - 0.16, 'f_x', {
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
    plot.text(px - 0.2, py + projLen * 0.62, 'f_y', {
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    /* 用户选的方向 v */
    plot.arrow([px, py], [px + v[0] * 1.05, py + v[1] * 1.05], {
      color: 'var(--bm-fg-strong)',
      width: 2.2,
      opacity: 0.85,
    });
    plot.text(px + v[0] * 1.2, py + v[1] * 1.2 + 0.08, 'v', {
      size: 14,
      color: 'var(--bm-fg-strong)',
    });

    /* 沿 v 走一小步：df(v) 就是这一步里 f 的增量率 */
    const h = 0.55;
    const q: V2 = [px + h * v[0], py + h * v[1]];
    plot.segment([px, py], q, {
      color: 'var(--bm-fg-strong)',
      width: 1.8,
      opacity: 0.45,
    });
    plot.dot(q[0], q[1], { r: 3, fill: 'var(--bm-fg-strong)', opacity: 0.7 });

    gradRead?.set(fmt(gLen));
    partialRead?.set(`${fmt(fx)} , ${fmt(fy)}`);
    dfvRead?.set(fmt(fx * v[0] + fy * v[1]));
    // 独立的数值验证：沿 v 走一小步，f 的相对增量率
    numDfRead?.set(`≈ ${dfvByIncrement(PROBE, v, TINY_H).toFixed(2)}`);
  };

  /* ── 第二节：换一张坐标卡，d 不变 ───────────────────────── */

  let plotI: Plot | null = null;
  let lastI = 0;
  let userC = 0.5;
  let invRead: ReturnType<typeof readout> | null = null;
  let coefRead: ReturnType<typeof readout> | null = null;
  let slopeRead: ReturnType<typeof readout> | null = null;
  let numInvRead: ReturnType<typeof readout> | null = null;

  const drawI = (t: number): void => {
    const plot = plotI;
    if (!plot) return;
    lastI = t;

    const { index, local } = phaseOf(t, I_ENDS);
    // 第 0 幕：c 从 0 长到 userC（网格被掰弯）；后两幕：用滑杆的 c
    const c = index === 0 ? userC * smoothstep(0.05, 0.92, local) : userC;

    const [px, py] = PROBE;
    const v: V2 = [1, 1];

    /* A 卡：df = f_x dx + f_y dy，v 的分量是 (1, 1) */
    const ax = F_X(px, py);
    const ay = F_Y(px, py);
    const dfA = ax * v[0] + ay * v[1];

    /* B 卡：df = f_p dp + f_q dq，v 的分量变了 */
    const bp = DF_P(px, py, c);
    const bq = DF_Q(px, py);
    const vb = VEC_B(v[0], v[1], px, c);
    const dfB = bp * vb[0] + bq * vb[1];

    /* 同一条等高线在两张卡里的斜率 */
    const slopeA = -ax / ay;
    const slopeB = 2 * c * px - ax / ay;

    /* 独立的数值验证：在 B 卡里用中心差分重算一遍 df(v) */
    const qP = py + c * px * px;
    const dfBNum = dfvInB(px, qP, c, v, TINY_H);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    /* 等高线族（A 卡的读数没变，只是被 B 卡「掰弯」了） */
    for (const level of LEVELS) {
      for (const seg of levelSegments(level, X_MIN, X_MAX, Y_MIN, Y_MAX)) {
        plot.curve(seg, {
          color: 'var(--bm-chart-outline)',
          width: 1.2,
          opacity: 0.4,
        });
      }
    }

    /* B 卡里 q = const 的那些线：y = q − c·x²，被掰弯的抛物线 */
    const qLevels = [qP - 1, qP, qP + 1];
    for (const q of qLevels) {
      for (const seg of parabolaSegments(q, c, X_MIN, X_MAX, Y_MIN, Y_MAX)) {
        plot.curve(seg, {
          color: 'var(--bm-chart-line)',
          width: 1.6,
          dash: '6 4',
          opacity: 0.85,
        });
      }
    }

    /* P 点 */
    plot.dot(px, py, { r: 5, fill: 'var(--bm-chart-dot)', label: 'P', labelAt: 'right' });

    /* 同一条等高线在 P 处的切线（物理方向与 c 无关） */
    const tanDir: V2 = [1, slopeA];
    const tanLen = Math.hypot(tanDir[0], tanDir[1]);
    const tx = tanDir[0] / tanLen;
    const ty = tanDir[1] / tanLen;
    plot.segment(
      [px - tx * 1.05, py - ty * 1.05],
      [px + tx * 1.05, py + ty * 1.05],
      { color: 'var(--bm-accent)', width: 2.4, opacity: 0.9 },
    );

    /* 固定的向量 v：两卡下读数不同 */
    plot.arrow([px, py], [px + v[0] * 1.05, py + v[1] * 1.05], {
      color: 'var(--bm-fg-muted)',
      width: 2,
      dash: '4 4',
    });
    plot.text(px + v[0] * 1.16, py + v[1] * 1.16 + 0.08, 'v', {
      size: 12,
      color: 'var(--bm-fg-muted)',
    });

    /* 角标：两条斜率的读数 */
    plot.textAt(20, 24, 'B 卡：p = x, q = y + c·x²', {
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
    plot.textAt(20, 44, `斜率 dy/dx = ${fmt(slopeA)}`, {
      size: 12,
      color: 'var(--bm-fg-default)',
    });
    plot.textAt(20, 62, `斜率 dq/dp = ${fmt(slopeB)}`, {
      size: 12,
      color: 'var(--bm-accent)',
    });

    invRead?.set(`${fmt(dfA)} = ${fmt(dfB)}`);
    coefRead?.set(`(${fmt(ax)} , ${fmt(ay)}) → (${fmt(bp)} , ${fmt(bq)})`);
    slopeRead?.set(`${fmt(slopeA)} → ${fmt(slopeB)}`);
    numInvRead?.set(`${fmt(dfBNum)}（差分）`);
  };

  /* ── 第三节：d² = 0 ────────────────────────────────────── */

  let plotS: Plot | null = null;
  let lastS = 0;
  let zeroRead: ReturnType<typeof readout> | null = null;
  let numRead: ReturnType<typeof readout> | null = null;
  let circRead: ReturnType<typeof readout> | null = null;
  let formToggle: ReturnType<typeof toggle> | null = null;
  /** 面板上的开关状态：null = 跟随时间轴，true = 一般 ω，false = df */
  let userForm: boolean | null = null;

  /**
   * 第三节的画面：一条 1-形式 ω = P dx + Q dy 画成「小箭头场」——
   * 每个格点画一对箭头，横的长 P、竖的长 Q，合起来就是 ω 在那点的值。
   *
   * 幕 0（一般 ω）：箭头场明显不匀，dω 的系数场 y² − x² 处处不同，零线是对角线。
   * 幕 1（换成 df）：两个变化率一样，系数整片归零，箭头场变得「处处均匀」。
   * 幕 2（绕一圈）：在 P 附近画一个矩形，df 的四段积分首尾相接、总和恰为 0。
   */
  const drawS = (t: number): void => {
    const plot = plotS;
    if (!plot) return;
    lastS = t;

    const { index, local } = phaseOf(t, S_ENDS);
    // m = 1 全是一般 ω；m = 0 完全是 df。第 1 幕把 m 从 1 抹到 0。
    const scripted = index === 0 ? 1 : index === 1 ? 1 - smoothstep(0.12, 0.88, local) : 0;
    // 用户在面板上手动切换时，以用户的选择为准
    const m = userForm === null ? scripted : userForm ? 1 : 0;

    const [px, py] = PROBE;

    /* ω 的两个系数：在一般 ω 与 df 之间连续过渡 */
    const P = (x: number, y: number): number =>
      (1 - m) * F_X(x, y) + m * OMEGA_P(x, y);
    const Q = (x: number, y: number): number =>
      (1 - m) * F_Y(x, y) + m * OMEGA_Q(x, y);
    /** dω 的系数 Q_x − P_y */
    const coef = (x: number, y: number): number =>
      (1 - m) * (F_YX - F_XY) + m * (y * y - x * x);

    plot.clear();
    plot.axes({ xLabel: 'x', yLabel: 'y' });

    /* 系数场的等值线：dω = (Q_x − P_y) dx∧dy，它在哪些地方为零 */
    if (m > 0.02) {
      for (const k of [-3, 0, 3]) {
        for (const seg of coefLevelSegments(k, X_MIN, X_MAX, Y_MIN, Y_MAX)) {
          plot.curve(seg, {
            color: 'var(--bm-chart-outline)',
            width: k === 0 ? 1.8 : 1.2,
            dash: k === 0 ? '4 4' : '2 5',
            opacity: (k === 0 ? 0.9 : 0.55) * m,
          });
        }
      }
    }

    /* 箭头场：每点一对箭头，长度分别是 P（横）与 Q（竖） */
    for (const iy of ARROW_ROWS) {
      for (const ix of ARROW_ROWS) {
        const x = px + ix * ARROW_GRID;
        const y = py + iy * ARROW_GRID;
        plot.arrow([x, y], [x + P(x, y) * ARROW_SCALE, y], {
          color: 'var(--bm-chart-line)',
          width: 1.7,
          opacity: 0.85,
          head: 6,
        });
        plot.arrow([x, y], [x, y + Q(x, y) * ARROW_SCALE], {
          color: 'var(--bm-accent)',
          width: 1.7,
          opacity: 0.85,
          head: 6,
        });
      }
    }

    /* P 点 */
    plot.dot(px, py, { r: 4.5, fill: 'var(--bm-chart-dot)', label: 'P', labelAt: 'right' });

    /* 第三幕：绕矩形一圈 —— 四段积分首尾相接，总和为零 */
    if (index === 2) {
      const hh = CELL_H;
      const corners: V2[] = [
        [px - hh, py - hh],
        [px + hh, py - hh],
        [px + hh, py + hh],
        [px - hh, py + hh],
      ];
      plot.curve(corners, {
        color: 'var(--bm-fg-strong)',
        width: 1.8,
        dash: '5 4',
        opacity: 0.85,
      });

      /* 四段各自贡献的箭头：长度正比于该段的积分 */
      const seg = rectIntegral(P, Q, px - hh, px + hh, py - hh, py + hh, 120);
      const segScale = 0.055;
      /* 底边：沿 +x */
      plot.arrow(
        [px - hh, py - hh],
        [px - hh + seg.bottom * segScale, py - hh],
        { color: 'var(--bm-chart-line)', width: 2.4, head: 7 },
      );
      /* 右边：沿 +y */
      plot.arrow(
        [px + hh, py - hh],
        [px + hh, py - hh + seg.right * segScale],
        { color: 'var(--bm-accent)', width: 2.4, head: 7 },
      );
      /* 顶边：沿 −x */
      plot.arrow(
        [px + hh, py + hh],
        [px + hh + seg.top * segScale, py + hh],
        { color: 'var(--bm-chart-line)', width: 2.4, head: 7 },
      );
      /* 左边：沿 −y */
      plot.arrow(
        [px - hh, py + hh],
        [px - hh, py + hh + seg.left * segScale],
        { color: 'var(--bm-accent)', width: 2.4, head: 7 },
      );

      plot.textAt(20, 24, `∮ω = ${fmt(seg.bottom)} + ${fmt(seg.right)} + ${fmt(seg.top)} + ${fmt(seg.left)}`, {
        size: 12,
        color: 'var(--bm-fg-default)',
      });
      plot.textAt(20, 44, `= ${fmt(seg.sum)}`, {
        size: 12,
        color: 'var(--bm-accent)',
      });
      circRead?.set(fmt(seg.sum));
    }

    zeroRead?.set(fmt(coef(px, py)));
    numRead?.set(`≈ ${mixedDifference(F, px, py, NUM_H).toFixed(2)}`);
    // 开关状态与画面同源（AGENTS 8.3）
    formToggle?.set(m > 0.5);
  };

  return lesson(
    {
      title: 'd 的坐标公式：梯度垂直于等高线',
      intro:
        '把一张地形图交给 d，它吐出每一处的坡度；同一个 d，换一张地图读，坡度数字会变，但「往哪边升」这件事不会变。',
      seconds: D_SECONDS,
      captions: [
        '等高线一层层扫过平面：$f=\\tfrac12xy+x+\\tfrac12y$ 的等值线是一族以 $(−1,−2)$ 为心的双曲线。',
        '在 $P=(1,2)$ 处，$d$ 给出梯度 $(f_x,f_y)=(2,1)$ —— 它垂直于 $f=3$ 那条等高线。',
        '沿方向 $v$ 走一小步，$df(v)$ 就是 $f$ 的增量率：$df(v)=f_xv_x+f_yv_y$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotD = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          xDomain: [X_MIN, X_MAX],
          yDomain: [Y_MIN, Y_MAX],
          equal: true,
          padding: PLOT_PAD,
        });
        stylePlot(plotD.svg);
        drawD(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: 'd 的坐标公式',
          body: '$0$-形式 $f$ 的外微分是 $df=f_x\\,dx+f_y\\,dy$；系数就是偏导。',
          formula: 'df=f_x\\,dx+f_y\\,dy',
        });
        gradRead = readout(host, {
          label: '|∇f| 在 P 处',
          hint: '垂直于等高线，长度 = 最陡上升率',
        });
        partialRead = readout(host, {
          label: '(f_x, f_y) 在 P 处',
          hint: '两个坐标轴方向上的偏导',
        });
        dfvRead = readout(host, {
          label: 'df(v)（解析）',
          hint: '沿方向 v 的增量率，与坐标无关',
        });
        numDfRead = readout(host, {
          label: 'df(v)（数值增量）',
          hint: '沿 v 走一小步量出来的同一个数',
        });
        slider(host, {
          label: '方向 v 的方位角 θ',
          min: -Math.PI,
          max: Math.PI,
          step: 0.01,
          value: userTheta,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            userTheta = value;
            if (ctx.progress <= T_ACT_D) ctx.setProgress(T_ACT_D);
            drawD(lastD);
          },
        });
        hint(host, '虚线是坐标轴方向上的两个投影；实心箭头是梯度。');
        drawD(0);
      },
      update(t) {
        drawD(t);
      },
    },
    {
      title: '换一张坐标卡：d 不变',
      intro:
        '同一片曲面，换一张网格去读，坡度的数字全变了；可「沿某个方向升高多少」这个数，谁去读都一样。',
      seconds: I_SECONDS,
      captions: [
        '坐标卡 $B$：$p=x$，$q=y+cx^{2}$。虚线是 $q=\\mathrm{const}$ 的抛物线 —— 网格被掰弯了。',
        '同一条等高线，$A$ 卡读出 $dy/dx=-2$，$B$ 卡读出 $dq/dp=2c-2$：斜率全在变。',
        '可 $df(v)$ 在两张卡上算出的是同一个数：$d$ 与坐标无关。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotI = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          xDomain: [X_MIN, X_MAX],
          yDomain: [Y_MIN, Y_MAX],
          equal: true,
          padding: PLOT_PAD,
        });
        stylePlot(plotI.svg);
        drawI(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '不变性',
          body: '链式法则把 $f_p$、$f_q$ 与 $f_x$、$f_y$ 联系起来，两边的 $df(v)$ 抵消成同一个数。',
          formula:
            'f_p=f_x-2cp\\,f_y,\\quad f_q=f_y,\\qquad df(v)=f_xv_x+f_yv_y',
        });
        invRead = readout(host, {
          label: 'df(v)：A 卡 = B 卡',
          hint: '两个数相等 = d 与坐标无关',
        });
        coefRead = readout(host, {
          label: 'df 的分量（A 卡 → B 卡）',
          hint: '分量变了，作用在 v 上却不变',
        });
        slopeRead = readout(host, {
          label: '等高线斜率（A 卡 → B 卡）',
          hint: '同一条曲线，两种坐标里读数不同',
        });
        numInvRead = readout(host, {
          label: 'B 卡里的数值差分',
          hint: '在 B 卡里重算一遍 df(v)，与解析值相同',
        });
        slider(host, {
          label: '坐标卡的弯曲参数 c',
          min: -0.9,
          max: 0.9,
          step: 0.01,
          value: userC,
          onInput(value) {
            userC = value;
            if (ctx.progress <= T_ACT_I) ctx.setProgress(T_ACT_I);
            drawI(lastI);
          },
        });
        hint(host, '拖 c：网格弯得越厉害，读数差得越远，但 $df(v)$ 一步不动。');
        drawI(0);
      },
      update(t) {
        drawI(t);
      },
    },
    {
      title: 'd² = 0：两次 d 什么也不剩',
      intro:
        '1-形式 ω = P dx + Q dy 画成一对箭头：横箭头长 P、竖箭头长 Q。dω 的系数是 Q_x − P_y —— 两个「长度变化率」之差。',
      seconds: S_SECONDS,
      captions: [
        '一般的 $\\omega=x^{2}y\\,dx+xy^{2}\\,dy$：$Q_x=y^{2}=4$，$P_y=x^{2}=1$，$d\\omega$ 的系数是 $3$。',
        '换成 $\\omega=df$：$Q_x=f_{yx}=\\tfrac12$，$P_y=f_{xy}=\\tfrac12$ —— 两个变化率一样，差为 $0$。',
        '绕矩形走一圈：四段积分首尾相接，总和恰为 $0$ —— 这就是 $d^{2}=0$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotS = new Plot(host, {
          width: PLOT_W,
          height: PLOT_H,
          xDomain: [X_MIN, X_MAX],
          yDomain: [Y_MIN, Y_MAX],
          equal: true,
          padding: PLOT_PAD,
        });
        stylePlot(plotS.svg);
        drawS(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: 'd 的平方',
          body: '混合偏导相等，于是 $d(df)=0$。这条性质只对「来自函数的」1-形式成立。',
          formula: 'd^{2}=0,\\qquad d(df)=(f_{yx}-f_{xy})\\,dx\\wedge dy=0',
        });
        zeroRead = readout(host, {
          label: 'dω 的系数（在 P 处）',
          hint: '一般 ω 是 3.00；换成 df 就归零',
        });
        circRead = readout(host, {
          label: '绕矩形一圈的 ∮ω',
          hint: 'df 的四段首尾相接，总和为 0.00',
        });
        numRead = readout(host, {
          label: '数值差分算出的 f_xy',
          hint: '四点差商，逼近解析值 0.50',
        });
        formToggle = toggle(host, {
          label: '用一般的 ω',
          value: true,
          onChange(next) {
            userForm = next;
            // 反向驱动进度：推到能把结论看完的地方
            if (ctx.progress <= T_ACT_S) ctx.setProgress(T_ACT_S);
            drawS(lastS);
          },
        });
        hint(host, '点开关可以在「一般的 ω」与「ω = df」之间来回切换。');
        hint(host, '切到 $\\omega=df$，看系数场归零。');
        drawS(0);
      },
      update(t) {
        drawS(t);
      },
    },
  );
}
