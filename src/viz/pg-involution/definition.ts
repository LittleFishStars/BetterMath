/**
 * 对合变换 · 两点列间的对合
 *
 * 目标读者：学过一点射影几何、但被定义绕晕的学生。
 * 因果链（第一节四幕，同一条数轴）：
 *   0 问题    平移连做两次回不到起点（C − A 越拉越远）—— 一般变换就是这样
 *   1 机制    换一族变换 f(t) = (4t − 12)/(t − 4)：箭头必然成对返回
 *   2 判据    为什么必然返回：M² = (a² + b) I，平方是单位阵的倍数
 *   3 边界    a² + b < 0 时无实不动点；= 0 时两个不动点重合（抛物型）
 * 第二节：拖动起点与参数 a、b，亲眼看 f(f(t) = t 与判别式。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import type { VizContext } from '../types';
import { apply, fixedPoints, involution, returnError, translation, type Mobius } from './math';

/** 数轴视窗 */
const X_MIN = -4.5;
const X_MAX = 4.5;
/** 演示起点 */
const A0 = -2;
/** 演示对合：a = 4，b = −12（极点 t = 4 在视窗右缘外，不动点 2、6） */
const DEF_A = 4;
const DEF_B = -12;

/** 幕内插值：两端缓入缓出 */
const ramp = (a: number, b: number, p: number): number => smoothstep(a, b, p);

/** 画数轴（刻度 + ℓ 标签） */
function axis(plot: Plot): void {
  plot.segment([X_MIN + 0.3, 0], [X_MAX - 0.3, 0], { color: 'var(--bm-chart-axis)', width: 1.6 });
  for (let v = -4; v <= 4; v += 1) {
    plot.segment([v, -0.06], [v, 0.06], { color: 'var(--bm-chart-tick)', width: 1 });
    plot.text(v, -0.28, String(v), { size: 11, color: 'var(--bm-fg-muted)' });
  }
  plot.text(X_MIN + 0.35, 0.4, 'ℓ', { anchor: 'start', size: 14, color: 'var(--bm-fg-muted)' });
}

/** 画一个弧箭头：from → to，height 为弧高（负值向下） */
function arc(plot: Plot, from: number, to: number, height: number, color: string, opacity = 1): void {
  const steps = 36;
  const at = (s: number): [number, number] => [
    from + (to - from) * s,
    height * Math.sin(Math.PI * s),
  ];
  const points: [number, number][] = Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
  plot.curve(points, { color, width: 2.2, opacity });
  if (Math.abs(to - from) > 0.12) {
    plot.arrow(at(0.84), at(0.98), { color, width: 2, head: 8, opacity });
  }
}

/** 画数轴上的点 */
function point(plot: Plot, x: number, label: string, strong = false, opacity = 1): void {
  plot.dot(x, 0, {
    r: strong ? 6 : 5,
    fill: strong ? 'var(--bm-accent)' : 'var(--bm-chart-dot)',
    ...(label ? { label, labelAt: 'top' as const } : {}),
    opacity,
  });
}

/** 不动点标记：虚线圆圈 */
function fixedMark(plot: Plot, x: number, opacity = 1): void {
  plot.circle(x, 0, 8, {
    stroke: 'var(--bm-chart-outline)',
    width: 1.8,
    dash: '4 3',
    opacity,
  });
}

export function createViz() {
  let stage: Plot | null = null;
  let lab: Plot | null = null;
  let ctxRef: VizContext | null = null;
  let tRead: ReturnType<typeof readout> | null = null;
  let fRead: ReturnType<typeof readout> | null = null;
  let backRead: ReturnType<typeof readout> | null = null;
  let discRead: ReturnType<typeof readout> | null = null;

  // ── 第二节状态：滑杆、读数、图形三处同源 ──────────────────
  let userT = -2;
  let userA = DEF_A;
  let userB = DEF_B;

  const drawLab = (): void => {
    const plot = lab;
    if (!plot) return;
    const f: Mobius = involution(userA, userB);
    const b = apply(f, userT);
    const err = returnError(f, userT);
    const fixed = fixedPoints(userA, userB);
    const disc = userA * userA + userB;

    plot.clear();
    axis(plot);

    // 不动点（判别式 ≥ 0 才有）
    if (fixed) {
      for (const x of fixed) if (x >= X_MIN && x <= X_MAX) fixedMark(plot, x);
    }
    point(plot, userT, 't', true);
    if (b !== null && b >= X_MIN && b <= X_MAX) {
      point(plot, b, 'f(t)');
      arc(plot, userT, b, 0.72, 'var(--bm-accent)');
      // 往返：f(t) 再作用一次回到 t（对合的标志）
      arc(plot, b, userT, -0.72, 'var(--bm-chart-outline)', 0.85);
    }

    // 读数与滑杆同源
    tRead?.set(userT.toFixed(2));
    fRead?.set(b === null ? '∞' : b.toFixed(2));
    backRead?.set(Number.isNaN(err) ? '—' : `≈ ${err.toExponential(0)}`);
    discRead?.set(disc >= 0 ? `${disc.toFixed(1)}（有不动点）` : `${disc.toFixed(1)}（无实不动点）`);
  };

  // ── 第一节：四幕动画 ────────────────────────────────────

  /** 幕 0：平移连做两次回不到起点 —— 一般变换就是这样 */
  function phase0(plot: Plot, local: number): void {
    const m = translation(1.5);
    const b = apply(m, A0) ?? A0;
    const c = apply(m, b) ?? b;
    point(plot, A0, 'A', true);
    if (local > 0.25) {
      const k = ramp(0.25, 0.5, local);
      point(plot, b, 'B', false, k);
      arc(plot, A0, b, 0.5, 'var(--bm-chart-line)', k);
    }
    if (local > 0.6) {
      const k = ramp(0.6, 0.85, local);
      point(plot, c, 'C', false, k);
      arc(plot, b, c, 0.5, 'var(--bm-chart-outline)', k);
      // 误差段：C 与 A 的距离（暖色 = 回不到起点）
      plot.segment([A0, -0.62], [c, -0.62], {
        color: 'var(--bm-chart-gap)',
        width: 4,
        opacity: k,
      });
      plot.text((A0 + c) / 2, -0.95, `C − A = ${(c - A0).toFixed(1)}`, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
    }
  }

  /** 幕 1：对合族 —— 箭头必然成对返回 */
  function phase1(plot: Plot, local: number): void {
    const f = involution(DEF_A, DEF_B);
    const b = apply(f, A0) ?? A0;
    point(plot, A0, 'A', true);
    const k1 = ramp(0, 0.35, local);
    point(plot, b, 'B', false, k1);
    arc(plot, A0, b, 0.62, 'var(--bm-accent)', k1);
    // 返程：B 再作用一次回到 A（对合的标志，虚线弧）
    if (local > 0.45) {
      const k2 = ramp(0.45, 0.8, local);
      arc(plot, b, A0, -0.62, 'var(--bm-chart-outline)', k2);
      if (k2 > 0.6) {
        plot.text((A0 + b) / 2, -0.95, 'f(f(A) = A', {
          anchor: 'middle',
          size: 12,
          color: 'var(--bm-fg-strong)',
        });
      }
    }
    // 不动点：t = 2、6（6 在视窗外，只标 2）
    const fixed = fixedPoints(DEF_A, DEF_B);
    if (fixed && local > 0.7) {
      const k3 = ramp(0.7, 0.95, local);
      for (const x of fixed) if (x >= X_MIN && x <= X_MAX) fixedMark(plot, x, k3);
      plot.text(2, 0.62, '不动点 t = 2', { anchor: 'middle', size: 12, color: 'var(--bm-fg-strong)' });
    }
  }

  /** 幕 2：判据 —— M² = (a² + b) I，平方是单位阵的倍数 */
  function phase2(plot: Plot, local: number): void {
    const f = involution(DEF_A, DEF_B);
    const disc = DEF_A * DEF_A + DEF_B;
    // 三个起点的往返弧同时演示：每对箭头都成对返回
    const starts = [-3, -1, 0.5];
    const k = ramp(0.05, 0.5, local);
    for (let i = 0; i < starts.length; i += 1) {
      const t = starts[i];
      const b = apply(f, t);
      if (b === null || b < X_MIN || b > X_MAX) continue;
      const ki = ramp(0.05 + i * 0.12, 0.4 + i * 0.12, local);
      point(plot, t, i === 0 ? 't' : '', false, ki);
      arc(plot, t, b, 0.5, 'var(--bm-accent)', ki);
      if (local > 0.5 + i * 0.1) {
        arc(plot, b, t, -0.5, 'var(--bm-chart-outline)', ramp(0.5 + i * 0.1, 0.8 + i * 0.1, local));
      }
    }
    // 判据文字：M² = (a²+b) I
    if (k > 0.6) {
      plot.text(0, 1.05, `M² = (a² + b) I = ${disc} I`, {
        anchor: 'middle',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
      plot.text(0, -1.1, '平方是单位阵的倍数 ⇒ 作用两次必回到原点', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }
  }

  /** 幕 3：边界 —— 判别式 a² + b 决定不动点的有无与个数 */
  function phase3(plot: Plot, local: number): void {
    // 三个参数位置连续切换：b = −12（两个不动点）→ b = −16（一个）→ b = −20（无）
    // 用 smoothstep 在三个状态间插值，任意 t 都画合法画面
    const bNow = DEF_B + (-8) * smoothstep(0.1, 0.9, local); // −12 → −20
    const f = involution(DEF_A, bNow);
    const fixed = fixedPoints(DEF_A, bNow);
    const disc = DEF_A * DEF_A + bNow;

    // 起点 t = 0 的往返弧（对合性质不依赖 b 的符号）
    const b0 = apply(f, 0);
    if (b0 !== null && b0 >= X_MIN && b0 <= X_MAX) {
      point(plot, 0, 't', true);
      point(plot, b0, 'f(t)', false, ramp(0.05, 0.3, local));
      arc(plot, 0, b0, 0.55, 'var(--bm-accent)', ramp(0.05, 0.35, local));
      arc(plot, b0, 0, -0.55, 'var(--bm-chart-outline)', ramp(0.35, 0.65, local));
    }

    // 不动点随 b 变化：两个 → 重合 → 消失（连续插值，无特例）
    if (fixed) {
      const k = ramp(0.3, 0.7, local);
      for (const x of fixed) {
        if (x < X_MIN || x > X_MAX) continue;
        // 两个不动点靠近时画成一个：距离 < 0.2 就只画一个
        fixedMark(plot, x, k);
      }
      if (fixed[1] - fixed[0] < 0.25 && local > 0.6) {
        plot.text((fixed[0] + fixed[1]) / 2, 0.62, '重合（抛物型）', {
          anchor: 'middle',
          size: 11,
          color: 'var(--bm-fg-strong)',
        });
      }
    } else if (local > 0.75) {
      // 无实不动点：暖色提示「没有不动点」
      plot.text(0, 0.9, 'a² + b < 0：无实不动点', {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-status-warning)',
      });
    }

    // 判别式读数（图上数字，与第二节的读数同一公式）
    plot.text(0, -1.15, `判别式 a² + b = ${disc.toFixed(1)}`, {
      anchor: 'middle',
      size: 12,
      color: 'var(--bm-fg-muted)',
    });
  }

  /** 第一节总绘制：按幕分发（每帧都合法） */
  function drawStage(phase: Phase): void {
    const plot = stage;
    if (!plot) return;
    plot.clear();
    axis(plot);
    if (phase.index === 0) phase0(plot, phase.local);
    else if (phase.index === 1) phase1(plot, phase.local);
    else if (phase.index === 2) phase2(plot, phase.local);
    else phase3(plot, phase.local);
  }

  return lesson(
    {
      title: '一、为什么「作用两次」会回到原点',
      intro: '一般变换连做两次越跑越远；有一类例外，作用两次必然回到出发点 —— 它叫对合。',
      seconds: [4.0, 4.4, 4.2, 4.0],
      captions: [
        '平移连做两次：$A$ 到 $B$ 再到 $C$，离起点越来越远。',
        '对合 $f(t)=\\frac{4t-12}{t-4}$：箭头成对返回，$f(f(A)=A$。',
        '判据：$M^2=(a^2+b)I$，平方是单位阵的倍数。',
        '判别式 $a^2+b$ 决定不动点：两个、重合、或没有。',
      ],
      pauseAtSegments: [1],
      mountFigure(host) {
        stage = new Plot(host, {
          width: 760,
          height: 320,
          xDomain: [X_MIN, X_MAX],
          yDomain: [-1.4, 1.4],
          padding: [30, 34, 42, 48],
        });
        drawStage({ index: 0, local: 0 });
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        card(host, {
          title: '判据',
          body: '矩阵平方与单位阵成比例，即 $M^2=(a^2+b)I$；对合 ⇔ 作用两次是恒等。',
          formula: 'f(f(t)=t',
        });
        hint(host, '第一幕先看平移的误差段（暖色）：它回不来。');
      },
      update(_t, phase) {
        drawStage(phase);
      },
    },
    {
      title: '二、自己找一次往返',
      intro: '拖动起点与参数 a、b：像点再作用一次必回到原处，判别式决定有没有不动点。',
      captions: ['拖动 $t$ 与参数 $a$、$b$：往返误差恒为 0；判别式 ≥ 0 才有不动点。'],
      mountFigure(host) {
        lab = new Plot(host, {
          width: 760,
          height: 320,
          xDomain: [X_MIN, X_MAX],
          yDomain: [-1.4, 1.4],
          padding: [30, 34, 42, 48],
        });
        drawLab();
      },
      mountPanel(host, ctx) {
        ctxRef = ctx;
        slider(host, {
          label: '起点 t',
          min: -3,
          max: 3,
          step: 0.05,
          value: userT,
          onInput(value) {
            userT = value;
            drawLab();
            if (ctxRef && ctxRef.progress < 0.2) ctxRef.setProgress(0.2);
          },
        });
        slider(host, {
          label: '参数 a',
          min: 2,
          max: 5,
          step: 0.1,
          value: userA,
          onInput(value) {
            userA = value;
            drawLab();
          },
        });
        slider(host, {
          label: '参数 b',
          min: -20,
          max: 20,
          step: 0.5,
          value: userB,
          onInput(value) {
            userB = value;
            drawLab();
          },
        });
        tRead = readout(host, { label: '起点 t' });
        fRead = readout(host, { label: '像点 f(t)' });
        backRead = readout(host, { label: '往返误差', hint: '对合应恒为 0' });
        discRead = readout(host, { label: '判别式 a²+b', hint: '≥ 0 才有实不动点' });
        hint(host, '把 b 拖到 −16 以下：不动点消失；拖回 −12：又出现两个。');
        drawLab();
      },
    },
  );
}