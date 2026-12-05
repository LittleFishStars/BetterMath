/**
 * 等差数列与求和
 *
 * 两节：
 *   一、拖 n 与 d：通项 a_n = a_1+(n-1)d 落在一条直线上，斜率就是公差（无时间轴，交互）。
 *   二、前 n 项和：把 a_1…a_n 排开，倒序叠上去，每一列高都是 a_1+a_n，
 *       拼成 n(a_1+a_n) 的矩形，取一半就是 S_n（三幕时间轴）。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { arithmeticSum, arithmeticTerm, interceptOf, slopeOf } from './math';

const N_MAX = 8;
const A1 = 1;
const D = 2; // 第二节的公差

/** 通项随 n 铺开时，y 轴取当前 d 下的合理范围 */
function yDomainFor(a1: number, d: number): [number, number] {
  const vals: number[] = [];
  for (let i = 1; i <= N_MAX; i += 1) vals.push(arithmeticTerm(i, a1, d));
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const pad = Math.max(1.5, (max - min) * 0.18);
  return [min - pad, max + pad];
}

export function createViz() {
  // ── 第一节：通项公式 ─────────────────────────────
  let plotOne: Plot | null = null;
  let n1 = 2;
  let d1 = 2;
  let outTerm: ReturnType<typeof readout> | null = null;
  let outSlope: ReturnType<typeof readout> | null = null;
  let outSum: ReturnType<typeof readout> | null = null;

  const drawOne = (): void => {
    const p = plotOne;
    if (!p) return;
    p.setDomain([1, N_MAX], yDomainFor(A1, d1));
    p.clear();
    p.axes({ xLabel: 'n', yLabel: 'a_n' });
    // 通项直线：a_n = d·n + (a_1 - d)
    p.curve((x) => interceptOf(A1, d1) + slopeOf(d1) * x, {
      from: 1,
      to: N_MAX,
      color: 'var(--bm-chart-outline)',
      width: 1.6,
      dash: '6 5',
    });
    for (let i = 1; i <= n1; i += 1) {
      p.dot(i, arithmeticTerm(i, A1, d1), {
        r: i === n1 ? 6 : 4,
        fill: i === n1 ? 'var(--bm-chart-dot)' : 'var(--bm-brand-a18)',
        label: String(i),
        labelAt: i % 2 === 0 ? 'right' : 'left',
      });
    }
    const yTop = yDomainFor(A1, d1)[1];
    p.text(1, yTop - 0.05, `a_n = a_1+(n-1)d，a_1=${A1}，d=${fmt(d1, 0)}`, {
      size: 13,
      color: 'var(--bm-fg-strong)',
      anchor: 'start',
    });
    outTerm?.set(fmt(arithmeticTerm(n1, A1, d1), 1));
    outSlope?.set(fmt(d1, 1));
    outSum?.set(fmt(arithmeticSum(n1, A1, d1), 1));
  };

  // ── 第二节：前 n 项和（三幕） ─────────────────────
  const SEG = [3.0, 3.4, 3.2];
  const timer = timing(SEG);
  let plotTwo: Plot | null = null;
  let n2 = 6;
  let lastT2 = 0;
  let outArea: ReturnType<typeof readout> | null = null;

  const drawTwo = (t: number): void => {
    const p = plotTwo;
    if (!p) return;
    lastT2 = t;
    const { index, local } = phaseOf(t, timer.ends);
    const an = arithmeticTerm(n2, A1, D);
    const colHeight = A1 + an; // 每一列拼出的固定高度
    const yMax = colHeight + 1.6;
    p.setDomain([0, n2 + 0.5], [0, yMax]);
    p.clear();
    p.axes({ xLabel: 'n', yLabel: 'a' });

    const barW = 0.56;
    const scale = index >= 1 ? smoothstep(0, 1, local) : 0;

    for (let i = 0; i < n2; i += 1) {
      const bx = i + 0.22;
      const bottom = arithmeticTerm(i + 1, A1, D);
      const topTerm = arithmeticTerm(n2 - i, A1, D);
      p.rect(bx, 0, barW, bottom, { fill: 'var(--bm-chart-fill)' });
      // 倒序叠上去的那一层：只在第二幕之后出现
      if (index >= 1 && topTerm * scale > 0.01) {
        p.rect(bx, bottom, barW, topTerm * scale, { fill: 'var(--bm-brand-a18)' });
      }
    }

    // 第三幕：矩形面积，取一半就是和
    if (index >= 2) {
      const opacity = smoothstep(0, 1, local);
      p.rect(0, 0, n2, colHeight, { fill: 'var(--bm-brand-a07)', opacity });
      p.segment([0, colHeight], [n2, colHeight], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '6 5',
        opacity,
      });
    }

    p.text(0, yMax - 0.18, `S_${n2} = n(a_1+a_n)/2 = ${fmt(arithmeticSum(n2, A1, D), 1)}`, {
      size: 13,
      color: 'var(--bm-fg-strong)',
      anchor: 'start',
    });
    outArea?.set(fmt(arithmeticSum(n2, A1, D), 1));
  };

  return lesson(
    {
      title: '一、通项落在一条直线上',
      intro: 'a_n = a_1 + (n-1)d：公差 d 就是 a_n 对 n 的斜率，一项一项排开，总在一条线上。',
      captions: ['拖 n 与 d：项落在一条直线上，斜率就是公差。'],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, { width: 720, height: 440 });
        drawOne();
      },
      mountPanel(host) {
        slider(host, {
          label: '取到第 n 项',
          min: 1,
          max: N_MAX,
          step: 1,
          value: n1,
          format: (v) => String(v),
          onInput: (v) => {
            n1 = v;
            drawOne();
          },
        });
        slider(host, {
          label: '公差 d',
          min: -3,
          max: 5,
          step: 1,
          value: d1,
          format: (v) => String(v),
          onInput: (v) => {
            d1 = v;
            drawOne();
          },
        });
        outTerm = readout(host, { label: '第 n 项 a_n' });
        outSlope = readout(host, { label: '斜率 d' });
        outSum = readout(host, { label: '前 n 项和 S_n' });
        hint(host, '直线上的点就是 a_1, a_2, …，n 越大点越密。');
        drawOne();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
    {
      title: '二、倒序相加拼成矩形',
      intro: '把 a_1…a_n 排成一列，再倒过次序叠在上方：每列之和都是 a_1+a_n，拼出的矩形取一半就是和。',
      seconds: SEG,
      captions: [
        '先把 a_1 到 a_n 依次排开，每一列的高度就是它本身。',
        '倒过次序叠上去，每一列的总和都变成 a_1+a_n。',
        '拼成的矩形面积是 n(a_1+a_n)，取一半就是 S_n。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotTwo = new Plot(host, { width: 720, height: 440 });
        drawTwo(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '项数 n',
          min: 2,
          max: 8,
          step: 1,
          value: n2,
          format: (v) => String(v),
          onInput: (v) => {
            n2 = v;
            drawTwo(lastT2);
          },
        });
        outArea = readout(host, { label: 'S_n' });
        hint(host, '$S_n = \\dfrac{n(a_1+a_n)}{2}$；矩形面积是它的两倍。');
        drawTwo(0);
      },
      update(t) {
        drawTwo(t);
      },
    },
  );
}