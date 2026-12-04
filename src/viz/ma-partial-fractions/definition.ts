/**
 * 有理函数积分
 *
 * 一句话：真分式在极点处爆破，把它拆成「每个极点一项」之后，
 * 每一项的积分只剩一个对数。
 *
 * 第一节：先看 (3x+1)/((x−1)(x+2)) 这条曲线，两根竖直渐近线就是极点；
 * 再把它拆成 4/3·1/(x−1) + 5/3·1/(x+2)，两项各守一根极点、相加复原原式；
 * 最后逐项积分，得到一条只能在极点之间生长的对数曲线。
 * 第二节：极点位置与分子系数都交给读者，拆解系数与残差实时重算。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import {
  antiderivativeAt,
  maxSplitError,
  residues,
  sampleBranches,
  termAt,
  valueAt,
  type Rational,
} from './math';

const SECONDS = [3.0, 4.4, 3.6] as const;
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const X_FROM = -3.6;
const X_TO = 3.2;
const Y_CLIP = 6.2;

/** 第一节的样本分式：(3x+1)/((x−1)(x+2)) = 4/3/(x−1) + 5/3/(x+2) */
const R: Rational = { a: 3, b: 1, p: 1, q: -2 };

export function createViz() {
  let plot: Plot | null = null;

  const draw = (t: number): void => {
    if (!plot) return;
    const p = plot;
    const { index, local } = phaseOf(t, ENDS);
    const { A, B } = residues(R);

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: 7, yTicks: 6 });

    // 两根极点的竖线：曲线在这里跑到无穷
    for (const pole of [R.p, R.q]) {
      p.segment([pole, -Y_CLIP], [pole, Y_CLIP], {
        color: 'var(--bm-chart-divider)',
        width: 1.2,
        dash: '4 5',
        opacity: 0.55,
      });
      p.text(pole + 0.12, -5.5, `x = ${pole}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    // 原分式：幕 1 里退到背景，让拆出来的两项站出来
    const rAlpha =
      index === 0 ? smoothstep(0.05, 0.35, local) : index === 1 ? 1 - 0.72 * smoothstep(0, 0.45, local) : 0.24;
    for (const seg of sampleBranches((x) => valueAt(R, x), X_FROM, X_TO, [R.p, R.q], 260, Y_CLIP)) {
      p.curve(seg, { color: 'var(--bm-chart-line)', width: 2.6, opacity: rAlpha });
    }

    // 拆出来的两项
    const termAlpha = index === 1 ? smoothstep(0.12, 0.6, local) : index >= 2 ? 0 : 0;
    if (termAlpha > 0.01) {
      // 守 x = 1 的那项：深色实线
      for (const seg of sampleBranches((x) => termAt(R, 0, x), X_FROM, X_TO, [R.p], 260, Y_CLIP)) {
        p.curve(seg, { color: 'var(--bm-chart-dot)', width: 2, opacity: termAlpha });
      }
      // 守 x = −2 的那项：同色系虚线
      for (const seg of sampleBranches((x) => termAt(R, 1, x), X_FROM, X_TO, [R.q], 260, Y_CLIP)) {
        p.curve(seg, {
          color: 'var(--bm-chart-line)',
          width: 2,
          dash: '7 4',
          opacity: termAlpha,
        });
      }

      p.text(1.12, 4.55, `A/(x−1)，A = ${A.toFixed(2)}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
      p.text(-2.88, 4.55, `B/(x+2)，B = ${B.toFixed(2)}`, {
        anchor: 'start',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }

    // 逐项积分：每个极点长出一个对数
    const fAlpha = index >= 2 ? smoothstep(0.05, 0.5, local) : 0;
    if (fAlpha > 0.01) {
      for (const seg of sampleBranches(
        (x) => antiderivativeAt(R, x),
        X_FROM,
        X_TO,
        [R.p, R.q],
        260,
        Y_CLIP,
      )) {
        p.curve(seg, { color: 'var(--bm-chart-dot)', width: 2.4, opacity: fAlpha });
      }
      p.text(2.05, 3.6, 'F = A ln|x−1| + B ln|x+2|', {
        anchor: 'end',
        size: 12,
        color: 'var(--bm-fg-strong)',
      });
    }
  };

  // ── 第二节：自己拆一个 ──────────────────────────────────
  let live: Plot | null = null;
  const params: Rational = { a: 3, b: 1, p: 1, q: -2 };
  let liveReads: {
    A: ReturnType<typeof readout>;
    B: ReturnType<typeof readout>;
    err: ReturnType<typeof readout>;
  } | null = null;

  const drawLive = (): void => {
    const p = live;
    if (!p) return;
    const { A, B } = residues(params);

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: 7, yTicks: 6 });

    for (const pole of [params.p, params.q]) {
      p.segment([pole, -Y_CLIP], [pole, Y_CLIP], {
        color: 'var(--bm-chart-divider)',
        width: 1.2,
        dash: '4 5',
        opacity: 0.5,
      });
    }

    // 原分式（淡）与拆出来的两项（实），三者叠在一起应当严丝合缝
    for (const seg of sampleBranches((x) => valueAt(params, x), X_FROM, X_TO, [params.p, params.q])) {
      p.curve(seg, { color: 'var(--bm-chart-line)', width: 3.4, opacity: 0.28 });
    }
    for (const seg of sampleBranches((x) => termAt(params, 0, x), X_FROM, X_TO, [params.p])) {
      p.curve(seg, { color: 'var(--bm-chart-dot)', width: 1.8 });
    }
    for (const seg of sampleBranches((x) => termAt(params, 1, x), X_FROM, X_TO, [params.q])) {
      p.curve(seg, { color: 'var(--bm-chart-line)', width: 1.8, dash: '7 4' });
    }

    p.text(params.p + 0.14, 4.9, `A = ${A.toFixed(2)}`, {
      anchor: 'start',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });
    p.text(params.q - 0.14, 4.9, `B = ${B.toFixed(2)}`, {
      anchor: 'end',
      size: 12,
      color: 'var(--bm-fg-strong)',
    });

    liveReads?.A.set(A.toFixed(3));
    liveReads?.B.set(B.toFixed(3));
    const err = maxSplitError(params, X_FROM, X_TO);
    liveReads?.err.set(err < 1e-12 ? '0（精确）' : err.toExponential(1));
  };

  return lesson(
    {
      title: '拆成两项',
      intro:
        '这条曲线在两根竖线处跑到无穷 —— 极点就是它唯一的「毛病」，拆开之后每一项各自只剩一根。',
      seconds: SECONDS,
      captions: [
        '两根竖直渐近线就是极点：$x=1$ 与 $x=-2$，曲线在这里没定义。',
        '把它拆成两项：每项只守一根极点，两项相加复原原式。',
        '逐项积分：每个极点长出一个对数，$F$ 在极点处各立一道墙。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plot = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [X_FROM, X_TO],
          yDomain: [-Y_CLIP, Y_CLIP],
        });
        draw(0);
      },
      mountPanel(host) {
        const { A, B } = residues(R);
        readout(host, { label: 'A（守 x = 1）', value: A.toFixed(3) });
        readout(host, { label: 'B（守 x = -2）', value: B.toFixed(3) });
        card(host, {
          title: '拆解',
          body: '分母的两个零点，各配一个系数。',
          formula:
            '\\frac{3x+1}{(x-1)(x+2)}=\\frac{4/3}{x-1}+\\frac{5/3}{x+2}',
        });
        hint(host, '每一项积分只多一个对数：$\\int\\frac{A}{x-x_i}dx=A\\ln|x-x_i|+C$。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '极点自己定',
      captions: ['换极点、换分子：两项相加始终精确复原原函数，残差是浮点误差。'],
      columns: 1,
      mountFigure(host) {
        live = new Plot(host, {
          width: 760,
          height: 460,
          xDomain: [X_FROM, X_TO],
          yDomain: [-Y_CLIP, Y_CLIP],
        });
        drawLive();
      },
      mountPanel(host) {
        liveReads = {
          A: readout(host, { label: 'A = (ap+b)/(p−q)' }),
          B: readout(host, { label: 'B = (aq+b)/(q−p)' }),
          err: readout(host, { label: '两项和与原式的最大相对偏差' }),
        };

        slider(host, {
          label: '极点 p（右侧）',
          min: 0.4,
          max: 2,
          step: 0.01,
          value: params.p,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            params.p = value;
            drawLive();
          },
        });
        slider(host, {
          label: '极点 q（左侧）',
          min: -2.4,
          max: -0.4,
          step: 0.01,
          value: params.q,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            params.q = value;
            drawLive();
          },
        });
        slider(host, {
          label: '分子一次项 a',
          min: 0.6,
          max: 4,
          step: 0.05,
          value: params.a,
          format: (v) => v.toFixed(2),
          onInput: (value) => {
            params.a = value;
            drawLive();
          },
        });

        card(host, {
          title: '拆完就能积',
          body: '每个极点一项，积分后各得一个对数。',
          formula: '\\int\\frac{ax+b}{(x-p)(x-q)}\\,dx=A\\ln|x-p|+B\\ln|x-q|+C',
        });
        hint(host, '把 p 拖到 0.4、q 拖到 -0.4：两个极点靠近，两项都变得又高又陡。');
        drawLive();
      },
    },
  );
}