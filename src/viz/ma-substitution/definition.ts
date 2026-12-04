/**
 * 换元与分部积分
 *
 * 一句话：换元是坐标拉伸（宽度变了、高度就反过来变，面积守住）；
 * 分部积分是把一个矩形沿曲线切一刀，再移项。
 *
 * 第一节：左图是 ∫₀^{1.2} 2x·cos(x²) dx 的面积，右图是换成 u = x² 之后
 * 同一块面积的记录方式。八条小条逐条高亮 —— 每条的宽变了、高变了，
 * 面积分毫不差。
 * 第二节：矩形 a·ln a 被 y = ln x 切成两块：曲线下那块是 ∫ln x dx，
 * 曲线左那块是 ∫e^y dy，两块拼起来正好是矩形。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  U_LIMIT,
  X_LIMIT,
  exactArea,
  expArea,
  f,
  g,
  logArea,
  rectangleArea,
  splitResidual,
  strips,
} from './math';

const SECONDS = [3.0, 5.0, 3.6] as const;
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

/** 切成几条 —— 条数固定，读者看的是「对应」，不是「越来越细」 */
const COUNT = 8;

export function createViz() {
  // ── 第一节：两块坐标系里的同一块面积 ────────────────────
  let left: Plot | null = null;
  let right: Plot | null = null;
  let leftRead: ReturnType<typeof readout> | null = null;
  let rightRead: ReturnType<typeof readout> | null = null;

  const drawStrips = (t: number): void => {
    const lp = left;
    const rp = right;
    if (!lp || !rp) return;

    const { index, local } = phaseOf(t, ENDS);
    const segs = strips(X_LIMIT, COUNT);
    // 逐条高亮：幕 1 里从第 0 条走到第 7 条
    const focus = index === 1 ? Math.min(COUNT - 1, Math.floor(smoothstep(0, 1, local) * COUNT)) : -1;

    // ── 左：x 坐标下的面积 ──
    lp.clear();
    lp.axes({ xLabel: 'x', yLabel: 'f(x)', xTicks: 4, yTicks: 4 });
    lp.area(f, { from: 0, to: X_LIMIT, fill: 'var(--bm-chart-area)', baseline: 0 });

    for (let i = 0; i < segs.length; i += 1) {
      const s = segs[i];
      const on = focus === i;
      lp.rect(s.x0, 0, s.x1 - s.x0, s.hLeft, {
        fill: 'var(--bm-chart-fill)',
        opacity: focus < 0 ? 0.7 : on ? 0.95 : 0.2,
        ...(on ? { stroke: 'var(--bm-chart-line)', strokeWidth: 1.6 } : {}),
      });
    }
    lp.curve(f, { from: 0.0001, to: X_LIMIT, color: 'var(--bm-chart-line)', width: 2.6 });

    // ── 右：u = x² 坐标下的同一块面积 ──
    rp.clear();
    rp.axes({ xLabel: 'u', yLabel: 'g(u)', xTicks: 4, yTicks: 4 });

    // 幕 0 先让它淡淡地露出来，提示「换个坐标也能记这块面积」
    const appear = index === 0 ? 0.32 : index === 1 ? smoothstep(0.02, 0.18, local) : 1;
    rp.area(g, { from: 0, to: U_LIMIT, fill: 'var(--bm-chart-area)', baseline: 0, opacity: appear });
    if (index >= 1) {
      for (let i = 0; i < segs.length; i += 1) {
        const s = segs[i];
        const on = focus === i;
        rp.rect(s.u0, 0, s.u1 - s.u0, s.hRight, {
          fill: 'var(--bm-chart-fill)',
          opacity: focus < 0 ? 0.7 : on ? 0.95 : 0.2,
          ...(on ? { stroke: 'var(--bm-chart-line)', strokeWidth: 1.6 } : {}),
        });
      }
    }
    rp.curve(g, { from: 0, to: U_LIMIT, color: 'var(--bm-chart-line)', width: 2.6, opacity: appear });

    // 幕 2：两边各写一个数，相等
    const labA = index >= 2 ? smoothstep(0.05, 0.45, local) : 0;
    if (labA > 0.01) {
      const value = exactArea(X_LIMIT).toFixed(3);
      lp.text(0.06, 1.36, `面积 = ${value}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      rp.text(0.06, 1.03, `面积 = ${value}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    leftRead?.set(exactArea(X_LIMIT).toFixed(3));
    rightRead?.set(exactArea(X_LIMIT).toFixed(3));
  };

  // ── 第二节：矩形被曲线切开 ──────────────────────────────
  let young: Plot | null = null;
  let youngReads: {
    rect: ReturnType<typeof readout>;
    a: ReturnType<typeof readout>;
    b: ReturnType<typeof readout>;
    res: ReturnType<typeof readout>;
  } | null = null;
  let lastT = 0;
  const params = { a: 2 };

  const drawYoung = (t: number): void => {
    const p = young;
    if (!p) return;

    const { index, local } = phaseOf(t, ENDS);
    const a = params.a;
    const lnA = Math.log(a);

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: 5, yTicks: 4 });

    // 矩形：虚线框，靠它标出「总块头」
    const rectAlpha = index === 0 ? smoothstep(0.1, 0.6, local) : 1;
    p.rect(0, 0, a, lnA, {
      fill: 'none',
      stroke: 'var(--bm-chart-outline)',
      strokeWidth: 1.6,
      dash: '6 4',
      opacity: rectAlpha,
    });

    // 曲线下那块 A = ∫₁^a ln x dx
    const alphaA = index === 0 ? 0 : index === 1 ? smoothstep(0.06, 0.44, local) : 1;
    if (alphaA > 0.01) {
      p.area(Math.log, {
        from: 1,
        to: a,
        baseline: 0,
        fill: 'var(--bm-chart-fill)',
        opacity: alphaA,
      });
    }

    // 曲线左那块 B = ∫₀^{ln a} e^y dy
    const alphaB = index === 0 ? 0 : index === 1 ? smoothstep(0.5, 0.9, local) : 1;
    if (alphaB > 0.01) {
      const pts: Array<[number, number]> = [
        [0, 0],
        [0, lnA],
      ];
      for (let i = 0; i <= 80; i += 1) {
        const x = a + (1 - a) * (i / 80);
        pts.push([x, Math.log(x)]);
      }
      pts.push([1, 0]);
      p.area(pts, { baseline: 0, fill: 'var(--bm-chart-area)', opacity: alphaB });
    }

    // 曲线最后画：它是两块之间的分界，不能被填充盖住
    p.curve(Math.log, { from: 0.14, to: 2.5, color: 'var(--bm-chart-line)', width: 2.8 });

    // 幕 2：把三块面积写在图上
    const labAlpha = index >= 2 ? smoothstep(0.05, 0.45, local) : 0;
    if (labAlpha > 0.01) {
      const ax = a - (a - 1) * 0.5;
      p.text(ax, Math.log(ax) * 0.42, `A = ${logArea(a).toFixed(3)}`, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      p.text(0.2, lnA * 0.55, `B = ${expArea(a).toFixed(3)}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      p.text(a - 0.05, lnA + 0.075, `a·ln a = ${rectangleArea(a).toFixed(3)}`, {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    youngReads?.rect.set(rectangleArea(a).toFixed(3));
    youngReads?.a.set(logArea(a).toFixed(3));
    youngReads?.b.set(expArea(a).toFixed(3));
    const res = splitResidual(a);
    youngReads?.res.set(Math.abs(res) < 1e-12 ? '≈ 0' : res.toExponential(1));
  };

  return lesson(
    {
      title: '换元：把坐标拉一拉',
      intro:
        '同一块面积，可以按 x 记账，也可以按 u = x² 记账 —— 换元就是换一本账本。',
      seconds: SECONDS,
      captions: [
        '这块面积是 $\\int_0^{1.2} 2x\\cos(x^2)\\,dx$，直接积并不顺手。',
        '令 $u=x^2$：一条条的宽被拉成 $2x$ 倍，高就压成 $1/(2x)$ 倍，面积不变。',
        '两边加起来都是 0.991 —— 换元只是把同一块面积换了个坐标记。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        const wrap = document.createElement('div');
        wrap.style.display = 'grid';
        wrap.style.gridTemplateColumns = 'repeat(auto-fit, minmax(220px, 1fr))';
        wrap.style.gap = 'var(--bm-space-4)';
        wrap.style.alignItems = 'start';

        const leftHost = document.createElement('div');
        const rightHost = document.createElement('div');
        wrap.append(leftHost, rightHost);
        host.append(wrap);

        left = new Plot(leftHost, {
          width: 360,
          height: 360,
          xDomain: [0, 1.32],
          yDomain: [0, 1.5],
        });
        right = new Plot(rightHost, {
          width: 360,
          height: 360,
          xDomain: [0, 1.58],
          yDomain: [0, 1.18],
        });
        drawStrips(0);
      },
      mountPanel(host) {
        card(host, {
          title: '换元公式',
          body: '左边按 $x$ 记账，右边按 $u=\\varphi(x)$ 记账。',
          formula: '\\int f(x)\\,dx=\\int f(\\varphi(u))\\,\\varphi\'(u)\\,du',
        });
        leftRead = readout(host, { label: '左侧面积 ∫f(x)dx' });
        rightRead = readout(host, { label: '右侧面积 ∫g(u)du' });
        hint(host, '$u=x^2$ 时每条的宽变成 $2x$ 倍、高变成 $\\frac{1}{2x}$ 倍，乘积不变。');
        drawStrips(0);
      },
      update(t) {
        drawStrips(t);
      },
    },
    {
      title: '分部积分：切一刀',
      intro: '矩形 a·ln a 被 y = ln x 切成两块，两块面积之和就是矩形。',
      seconds: SECONDS,
      captions: [
        '先立一个矩形：宽 $a$、高 $\\ln a$，面积 $a\\ln a$。',
        '曲线 $y=\\ln x$ 把它切成两块：曲线下、曲线左。',
        '两块拼起来正好是矩形，移项就得到 $\\int\\ln x\\,dx=x\\ln x-x+C$。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        young = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [0, 2.55],
          yDomain: [0, 1.02],
        });
        drawYoung(0);
      },
      mountPanel(host, ctx) {
        youngReads = {
          rect: readout(host, { label: '矩形 a·ln a' }),
          a: readout(host, { label: 'A = ∫₁^a ln x dx' }),
          b: readout(host, { label: 'B = ∫₀^{ln a} e^y dy' }),
          res: readout(host, { label: 'A + B − 矩形' }),
        };

        slider(host, {
          label: '矩形宽 a',
          min: 1.25,
          max: 2.4,
          step: 0.01,
          value: params.a,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            params.a = value;
            drawYoung(lastT);
            // 还没演到「切分」那一幕时，把进度推过去，别让读者以为滑杆坏了
            if (ctx.progress < ENDS[0]) {
              ctx.setProgress(ENDS[1] - 0.02);
            }
          },
        });

        card(host, {
          title: '分部积分',
          body: '$u$、$v$ 是两块面积的边，移项就是分部积分。',
          formula: '\\int u\\,dv=uv-\\int v\\,du',
        });
        hint(host, 'A 是曲线下那块，B 是曲线左那块；曲线把矩形切得严丝合缝。');
        drawYoung(0);
      },
      update(t) {
        lastT = t;
        drawYoung(t);
      },
    },
  );
}