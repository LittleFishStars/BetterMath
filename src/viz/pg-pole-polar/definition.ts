/**
 * 极点与极线 · 配极关系
 *
 * 目标读者：学过一点射影几何、但被定义绕晕的学生。
 * 因果链（第一节四幕，同一张椭圆图）：
 *   0 问题    过椭圆外一点 P 作两条切线，切点连成一条「切点弦」—— 它是什么？
 *   1 机制    切点弦就是 P 的极线；焦点的极线恰是准线（具体例子）
 *   2 互反    两个残差是同一个双线性型 —— 为什么「在极线上」互相成立
 *   3 边界    P 落到椭圆上：两条切线重合，极线退化为切线
 * 第二节：拖动 P、Q 与对合参数，亲手验证互反、退化与判别式。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import type { VizContext } from '../types';
import {
  ELLIPSE,
  bilinear,
  chordOf,
  clipLine,
  ellipsePoints,
  focus,
  onLine,
  polar,
  polarGrad,
  tangentChord,
  type Line,
  type Vec2,
} from './math';

const CURVE = ellipsePoints(ELLIPSE);
/** 视窗（clipLine 用） */
const VIEW: [number, number, number, number] = [-4.4, 4.4, -2.7, 2.7];
/** 演示用的椭圆外一点（第一节动画主角） */
const P0: Vec2 = { x: 3.6, y: 0.9 };
const FOCUS = focus(ELLIPSE);
/** 准线 x = a²/c（焦点的极线） */
const DIRECTRIX = (ELLIPSE.a * ELLIPSE.a) / FOCUS;
/** 幕 2 里 Q 的终点：落在 P0 的极线上（数值验证过残差为 0） */
const Q_END: Vec2 = { x: 2.0, y: -0.38 };
/** 幕 2 里 Q 的起点：极线外侧 */
const Q_START: Vec2 = { x: 1.9, y: 1.6 };
/** 幕 3 里 P 滑向的椭圆上的点（参数角 0.9） */
const P_ON: Vec2 = { x: ELLIPSE.a * Math.cos(0.9), y: ELLIPSE.b * Math.sin(0.9) };

/** 幕内插值：两端缓入缓出 */
const ramp = (a: number, b: number, p: number): number => smoothstep(a, b, p);

/** 残差格式化：小于阈值显示 0，否则科学计数 */
function fmtRes(v: number): string {
  return Math.abs(v) < 5e-7 ? '0' : v.toExponential(1);
}

/** 两点连线的直线方程（未归一化） */
function lineThrough(a: Vec2, b: Vec2): Line {
  return { A: b.y - a.y, B: a.x - b.x, C: a.x * b.y - a.y * b.x };
}

export function createViz() {
  let stage: Plot | null = null;
  let lab: Plot | null = null;
  let ctxRef: VizContext | null = null;
  let readQ: ReturnType<typeof readout> | null = null;
  let readR: ReturnType<typeof readout> | null = null;
  let readBi: ReturnType<typeof readout> | null = null;
  let readFixed: ReturnType<typeof readout> | null = null;

  // ── 第二节状态：滑杆、读数、图形三处同源的参数 ──────────
  let userP: Vec2 = { x: 3.6, y: 0.9 };
  let userQ: Vec2 = { x: 1.4, y: 1.2 };
  let userInv = { a: 4, b: -12 };

  /** 第二节图形：极线配对 + 残差 + 判别式（全部由 userP/userQ/userInv 驱动） */
  const drawLab = (): void => {
    const plot = lab;
    if (!plot) return;
    const p = userP;
    const q = userQ;
    const lp = polar(ELLIPSE, p);
    const lq = polar(ELLIPSE, q);

    plot.clear();
    drawBase(plot);

    // 两条极线（虚线）与两个点
    drawLine(plot, lp, 'var(--bm-accent)', '6 5');
    drawLine(plot, lq, 'var(--bm-chart-outline)', '6 5');
    drawDot(plot, p, 'P', true);
    drawDot(plot, q, 'Q');

    // 互反的两个残差：Q 到 P 的极线、P 到 Q 的极线
    const rQ = onLine(lp, q);
    const rP = onLine(lq, p);
    // 桥：rQ · |∇(P)| = B(P, Q) = rP · |∇(Q)|（互反的代数根源）
    const bi = bilinear(ELLIPSE, p, q);
    readQ?.set(fmtRes(rQ));
    readR?.set(fmtRes(rP));
    readBi?.set(fmtRes(bi));

    // 对合判别式：f(t) = (at + b)/(t − a) 的不动点满足 t² − 2at − b = 0
    const disc = userInv.a * userInv.a + userInv.b;
    readFixed?.set(disc >= 0 ? `${disc.toFixed(1)}（有不动点）` : `${disc.toFixed(1)}（无实不动点）`);

    // 退化：P 在椭圆上时，它的极线就是过 P 的切线（B(P,P) = 0 ⇔ P 在曲线上）
    if (Math.abs(bilinear(ELLIPSE, p, p)) < 5e-3) {
      plot.text(p.x + 0.2, p.y + 0.55, 'P 在椭圆上：极线 = 切线', {
        size: 11,
        color: 'var(--bm-fg-strong)',
        anchor: 'start',
      });
    }
  };

  // ── 绘图助手 ────────────────────────────────────────────

  /** 画裁剪到视窗内的直线 */
  function drawLine(plot: Plot, line: Line, color: string, dash?: string, opacity = 1, width = 2.2): void {
    const ends = clipLine(line, ...VIEW);
    if (!ends) return;
    plot.segment([ends[0].x, ends[0].y], [ends[1].x, ends[1].y], {
      color,
      width,
      ...(dash ? { dash } : {}),
      opacity,
    });
  }

  /** 画一个点与标签（label 为空串则不标） */
  function drawDot(plot: Plot, pt: Vec2, label: string, strong = false, opacity = 1): void {
    plot.dot(pt.x, pt.y, {
      r: strong ? 6 : 5,
      fill: strong ? 'var(--bm-accent)' : 'var(--bm-chart-dot)',
      ...(label ? { label, labelAt: 'top' as const } : {}),
      opacity,
    });
  }

  /** 椭圆与坐标轴（两节共用） */
  function drawBase(plot: Plot): void {
    plot.axes({ grid: false, xLabel: 'x', yLabel: 'y', labels: false });
    plot.curve(CURVE.map((pt) => [pt.x, pt.y] as [number, number]), {
      color: 'var(--bm-chart-line)',
      width: 2.8,
    });
  }

  // ── 第一节：四幕动画 ────────────────────────────────────
  // 每一幕都画合法画面：幕内参数全部由 local 连续插值，无中间态特例。

  /** 幕 0：过 P0 作两条切线，切点连成切点弦 —— 这条线是什么？ */
  function phase0(plot: Plot, local: number): void {
    const chord = tangentChord(ELLIPSE, P0);
    const k = ramp(0.08, 0.55, local);
    drawDot(plot, P0, 'P', true);
    if (!chord) return;
    const [ta, tb] = chord;
    // 两条切线：P→切点（淡入）
    plot.segment([P0.x, P0.y], [ta.x, ta.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '4 4',
      opacity: k,
    });
    plot.segment([P0.x, P0.y], [tb.x, tb.y], {
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '4 4',
      opacity: k,
    });
    drawDot(plot, ta, 'A', false, k);
    drawDot(plot, tb, 'B', false, k);
    // 切点弦：A、B 连线（主角，最后出现）
    const kLine = ramp(0.5, 0.9, local);
    plot.segment([ta.x, ta.y], [tb.x, tb.y], {
      color: 'var(--bm-accent)',
      width: 2.6,
      opacity: kLine,
    });
    if (kLine > 0.6) {
      plot.text((ta.x + tb.x) / 2 + 0.15, (ta.y + tb.y) / 2 + 0.35, '切点弦', {
        size: 12,
        color: 'var(--bm-accent)',
        anchor: 'start',
      });
    }
  }

  /** 幕 1：切点弦就是 P 的极线；焦点的极线恰是准线（具体例子） */
  function phase1(plot: Plot, local: number): void {
    const chord = tangentChord(ELLIPSE, P0);
    const lp = polar(ELLIPSE, P0);
    const k = ramp(0.05, 0.45, local);
    // 极线与切点弦重合：同一条线，两种身份
    drawLine(plot, lp, 'var(--bm-accent)', '6 5', k);
    drawDot(plot, P0, 'P', true);
    if (chord) {
      const [ta, tb] = chord;
      drawDot(plot, ta, 'A', false);
      drawDot(plot, tb, 'B', false);
    }
    if (k > 0.5) {
      plot.text(P0.x + 0.25, P0.y - 0.4, '切点弦 = P 的极线', {
        size: 12,
        color: 'var(--bm-accent)',
        anchor: 'start',
      });
    }
    // 后半段：焦点的极线 = 准线（另一个具体例子）
    if (local > 0.55) {
      const dk = ramp(0.55, 0.9, local);
      plot.segment([DIRECTRIX, -2.4], [DIRECTRIX, 2.4], {
        color: 'var(--bm-chart-dot)',
        width: 1.6,
        dash: '3 4',
        opacity: dk,
      });
      plot.dot(FOCUS, 0, { r: 4, fill: 'var(--bm-chart-dot)', label: '焦点', labelAt: 'bottom' });
      if (dk > 0.6) {
        plot.text(DIRECTRIX + 0.15, 2.35, '焦点的极线 = 准线', {
          size: 11,
          color: 'var(--bm-fg-muted)',
          anchor: 'start',
        });
      }
    }
  }

  /** 幕 2：互反机制 —— 两个残差是同一个双线性型 B(P, Q) */
  function phase2(plot: Plot, local: number): void {
    const lp = polar(ELLIPSE, P0);
    // Q 从极线外侧连续滑到极线上：残差同步缩小到 0
    const s = smoothstep(0.1, 0.8, local);
    const q: Vec2 = {
      x: Q_START.x + (Q_END.x - Q_START.x) * s,
      y: Q_START.y + (Q_END.y - Q_START.y) * s,
    };
    const lq = polar(ELLIPSE, q);
    const k = ramp(0.05, 0.4, local);
    drawLine(plot, lp, 'var(--bm-accent)', '6 5', k);
    drawLine(plot, lq, 'var(--bm-chart-outline)', '6 5', k);
    drawDot(plot, P0, 'P', true);
    drawDot(plot, q, 'Q', false, k);

    // 残差可视化：Q 沿 P 的极线法向投影回直线，投影段长 = 残差
    const g = polarGrad(ELLIPSE, P0);
    const gn = Math.hypot(g.x, g.y) || 1;
    const rQ = onLine(lp, q);
    const foot: Vec2 = { x: q.x - (g.x / gn) * rQ, y: q.y - (g.y / gn) * rQ };
    if (k > 0.5) {
      plot.segment([q.x, q.y], [foot.x, foot.y], {
        color: 'var(--bm-accent)',
        width: 3,
        opacity: k,
      });
      // 第二个残差：P 到 Q 的极线（同一个 B(P, Q)）
      const g2 = polarGrad(ELLIPSE, q);
      const gn2 = Math.hypot(g2.x, g2.y) || 1;
      const rP = onLine(lq, P0);
      const foot2: Vec2 = { x: P0.x - (g2.x / gn2) * rP, y: P0.y - (g2.y / gn2) * rP };
      plot.segment([P0.x, P0.y], [foot2.x, foot2.y], {
        color: 'var(--bm-chart-outline)',
        width: 3,
        dash: '4 3',
        opacity: k,
      });
      plot.text(q.x + 0.2, q.y + 0.45, 'B(P,Q) 同一个数', {
        size: 11,
        color: 'var(--bm-fg-muted)',
        anchor: 'start',
      });
    }
  }

  /** 幕 3：边界情形 —— P 落到椭圆上，两条切线重合，极线 = 切线 */
  function phase3(plot: Plot, local: number): void {
    const k = ramp(0.1, 0.75, local);
    // P0 沿直线滑向椭圆上的点 P_ON
    const p: Vec2 = {
      x: P0.x + (P_ON.x - P0.x) * k,
      y: P0.y + (P_ON.y - P0.y) * k,
    };
    const lp = polar(ELLIPSE, p);
    drawLine(plot, lp, 'var(--bm-accent)', '6 5');
    drawDot(plot, p, k > 0.9 ? 'P（在椭圆上）' : 'P', true);

    // 割线：方向固定，两端交点随 P 靠近椭圆而靠拢 → 退化为切线
    const ch = chordOf(ELLIPSE, p, 0.25);
    if (ch) {
      const [ca, cb] = ch;
      drawLine(plot, lineThrough(ca, cb), 'var(--bm-chart-outline)', undefined, 0.9, 1.6);
      drawDot(plot, ca, '', false);
      drawDot(plot, cb, '', false);
      const close = Math.hypot(ca.x - cb.x, ca.y - cb.y);
      if (close < 0.15 && k > 0.8) {
        plot.circle(P_ON.x, P_ON.y, 12, {
          stroke: 'var(--bm-chart-outline)',
          width: 1.8,
          dash: '4 3',
        });
        plot.text(P_ON.x + 0.2, P_ON.y + 0.5, '切点', {
          size: 12,
          color: 'var(--bm-fg-strong)',
          anchor: 'start',
        });
      }
    }
    if (k > 0.75) {
      plot.text(-4.2, 2.4, 'P 在曲线上：极线 = 切线', {
        size: 12,
        color: 'var(--bm-fg-strong)',
        anchor: 'start',
      });
    }
  }

  /** 第一节总绘制：按幕分发（每帧都合法） */
  function drawStage(phase: Phase): void {
    const plot = stage;
    if (!plot) return;
    plot.clear();
    drawBase(plot);
    if (phase.index === 0) phase0(plot, phase.local);
    else if (phase.index === 1) phase1(plot, phase.local);
    else if (phase.index === 2) phase2(plot, phase.local);
    else phase3(plot, phase.local);
  }

  return lesson(
    {
      title: '一、从一条切点弦开始',
      intro: '过椭圆外一点作两条切线，把切点连起来 —— 这条线是什么？答案就是极点与极线。',
      seconds: [4.2, 4.6, 4.2, 3.8],
      captions: [
        '过 $P(3.6, 0.9)$ 作两条切线，切点 $A$、$B$ 连成切点弦。',
        '切点弦就是 $P$ 的极线；焦点的极线恰是准线。',
        '两个残差是同一个 $B(P,Q)$：$Q$ 在 $p$ 上 ⇔ $P$ 在 $q$ 上。',
        '$P$ 落到椭圆上：两条切线重合，极线就是切线。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        stage = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-4.4, 4.4],
          yDomain: [-2.7, 2.7],
          padding: [28, 32, 40, 46],
          equal: true,
        });
        drawStage({ index: 0, local: 0 });
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        card(host, {
          title: '配极算子',
          body: '同一个矩阵 $C$ 把点送到线，也把线送回点；互反性来自 $C$ 的对称。',
          formula: 'p=C\\,P,\\quad P=C^{-1}p',
        });
        hint(host, '第一幕盯着切点弦：它和 P 的极线是同一条线。');
      },
      update(_t, phase) {
        drawStage(phase);
      },
    },
    {
      title: '二、互反与退化，亲手验',
      intro: '拖动 P、Q 与对合参数：残差同步变零，判别式决定有没有不动点。',
      captions: ['拖动任一滑杆：两个残差同步缩放，同时为零；判别式 ≥ 0 才有不动点。'],
      mountFigure(host) {
        lab = new Plot(host, {
          width: 760,
          height: 420,
          xDomain: [-4.4, 4.4],
          yDomain: [-2.7, 2.7],
          padding: [28, 32, 40, 46],
          equal: true,
        });
        drawLab();
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        // 点 P：x、y 两个滑杆（图形、读数、滑杆同源于 userP）
        slider(host, {
          label: 'P 的 x 坐标',
          min: -4,
          max: 4,
          step: 0.05,
          value: userP.x,
          onInput(value) {
            userP = { x: value, y: userP.y };
            drawLab();
            if (ctxRef && ctxRef.progress < 0.2) ctxRef.setProgress(0.2);
          },
        });
        slider(host, {
          label: 'P 的 y 坐标',
          min: -2.4,
          max: 2.4,
          step: 0.05,
          value: userP.y,
          onInput(value) {
            userP = { x: userP.x, y: value };
            drawLab();
          },
        });
        slider(host, {
          label: 'Q 的 x 坐标',
          min: -4,
          max: 4,
          step: 0.05,
          value: userQ.x,
          onInput(value) {
            userQ = { x: value, y: userQ.y };
            drawLab();
          },
        });
        slider(host, {
          label: 'Q 的 y 坐标',
          min: -2.4,
          max: 2.4,
          step: 0.05,
          value: userQ.y,
          onInput(value) {
            userQ = { x: userQ.x, y: value };
            drawLab();
          },
        });
        // 对合参数（与对合变换页同源：f(t) = (at + b)/(t − a)）
        slider(host, {
          label: '对合参数 a',
          min: 2,
          max: 5,
          step: 0.1,
          value: userInv.a,
          onInput(value) {
            userInv = { a: value, b: userInv.b };
            drawLab();
          },
        });
        slider(host, {
          label: '对合参数 b',
          min: -15,
          max: 20,
          step: 0.5,
          value: userInv.b,
          onInput(value) {
            userInv = { a: userInv.a, b: value };
            drawLab();
          },
        });
        readQ = readout(host, { label: 'Q 到 p 的残差', hint: '0 = Q 在 P 的极线上' });
        readR = readout(host, { label: 'P 到 q 的残差', hint: '与上一个同步变零' });
        readBi = readout(host, { label: '双线性型 B(P,Q)', hint: '两残差 ×|∇| 都等于它' });
        readFixed = readout(host, { label: '对合判别式', hint: 'a² + b ≥ 0 才有不动点' });
        hint(host, '把 P 拖到椭圆上：极线变成切线；把 Q 拖到极线上：两个残差一起掉到 0。');
        drawLab();
      },
    },
  );
}