/**
 * 三角函数与图像变换
 *
 * 两节：
 *   一、拖 A / ω / φ 三个滑杆，直观看 y = A sin(ωx + φ)
 *       相对 y = sin x 的伸缩与平移（无时间轴，全程交互）。
 *   二、播放三步：先拉振幅、再压周期、最后左右平移，
 *       把「变换」拆成一条因果链。
 */
import { fmt, lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { describe, periodOf, sinValue } from './math';

const X_DOMAIN: [number, number] = [-4.4, 4.4];
const Y_DOMAIN: [number, number] = [-2.6, 2.6];

/** 一条正弦曲线的全部参数 */
interface Sine {
  A: number;
  omega: number;
  phi: number;
}

const BASE: Sine = { A: 1, omega: 1, phi: 0 };
/** 第二节的目标：振幅 1.6、周期 2（ω=π）、左移 φ=1.2 */
const TARGET: Sine = { A: 1.6, omega: Math.PI, phi: 1.2 };

/** 在 Plot 上画 y = A sin(ωx + φ)。opts 里的可选字段按需传入 */
function drawCurve(
  plot: Plot,
  s: Sine,
  opts: { from?: number; to?: number; color?: string; width?: number; dash?: string } = {},
): void {
  const from = opts.from ?? X_DOMAIN[0];
  const to = opts.to ?? X_DOMAIN[1];
  plot.curve((x) => sinValue(s.A, s.omega, s.phi, x), {
    from,
    to,
    ...(opts.color !== undefined ? { color: opts.color } : {}),
    ...(opts.width !== undefined ? { width: opts.width } : {}),
    ...(opts.dash !== undefined ? { dash: opts.dash } : {}),
  });
}

export function createViz() {
  // ── 第一节：三滑杆交互 ─────────────────────────────
  const state: Sine = { A: 1.4, omega: 1.4, phi: 0.9 };

  let plotOne: Plot | null = null;
  let outAmp: ReturnType<typeof readout> | null = null;
  let outPeriod: ReturnType<typeof readout> | null = null;
  let outPhi: ReturnType<typeof readout> | null = null;

  const drawOne = (): void => {
    const p = plotOne;
    if (!p) return;
    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });
    drawCurve(p, BASE, { color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 5' });
    drawCurve(p, state, {});

    // 振幅主线：从原点竖起，标出 |A|
    p.segment([0, 0], [0, state.A], { color: 'var(--bm-chart-fill)', width: 1.6, dash: '3 3' });
    p.text(0.28, state.A / 2 + (state.A >= 0 ? 0.16 : -0.16), `振幅 ${fmt(Math.abs(state.A), 2)}`, {
      size: 12,
      color: 'var(--bm-fg-muted)',
      anchor: 'start',
    });

    const T = periodOf(state.omega);
    p.text(X_DOMAIN[0], 2.4, `y = ${describe(state.A, state.omega, state.phi)}`, {
      size: 14,
      color: 'var(--bm-fg-strong)',
      anchor: 'start',
    });

    outAmp?.set(fmt(Math.abs(state.A), 2));
    outPeriod?.set(`${fmt(T, 2)} = 2π/${fmt(state.omega, 2)}`);
    outPhi?.set(`${fmt(state.phi, 2)} rad`);
  };

  // ── 第二节：三步变换（时间轴） ─────────────────────
  const SEG = [3.0, 3.4, 3.2];
  const timer = timing(SEG);
  let plotTwo: Plot | null = null;
  let outTwo: ReturnType<typeof readout> | null = null;

  const drawTwo = (t: number): void => {
    const p = plotTwo;
    if (!p) return;
    const { index, local } = phaseOf(t, timer.ends);

    let A = 1;
    let omega = 1;
    let phi = 0;
    if (index === 0) A = lerp(1, TARGET.A, smoothstep(0, 1, local));
    else if (index >= 1) A = TARGET.A;
    if (index === 1) omega = lerp(1, TARGET.omega, smoothstep(0, 1, local));
    else if (index >= 2) omega = TARGET.omega;
    if (index === 2) phi = lerp(0, TARGET.phi, smoothstep(0, 1, local));

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });
    drawCurve(p, BASE, { color: 'var(--bm-chart-outline)', width: 1.4, dash: '5 5' });
    drawCurve(p, { A, omega, phi }, {});

    const stepLabel = ['① 拉振幅 A → 1.6', '② 压周期 ω → π', '③ 左移 φ → 1.2'][index];
    p.text(X_DOMAIN[0], 2.4, stepLabel, { size: 14, color: 'var(--bm-fg-strong)', anchor: 'start' });
    const T = periodOf(omega);
    p.text(X_DOMAIN[1], 2.4, `T=${fmt(T, 2)}`, { size: 12, color: 'var(--bm-fg-muted)', anchor: 'end' });
    outTwo?.set(`y = ${describe(A, omega, phi)}`);
  };

  return lesson(
    {
      title: '一、三个旋钮改一幅图',
      intro: '以 $y=\\sin x$ 为基准：$A$ 拉高、$\\omega$ 压窄、$\\varphi$ 平移，各改一件事。',
      captions: ['拖三个滑杆：振幅、周期、相角各管一件事，互不干扰。'],
      columns: 1,
      mountFigure(host) {
        plotOne = new Plot(host, { width: 720, height: 440, xDomain: X_DOMAIN, yDomain: Y_DOMAIN });
        drawOne();
      },
      mountPanel(host) {
        slider(host, {
          label: '振幅 A',
          min: 0.3,
          max: 2.4,
          step: 0.05,
          value: state.A,
          format: (v) => v.toFixed(2),
          onInput: (v) => {
            state.A = v;
            drawOne();
          },
        });
        slider(host, {
          label: '角频率 ω',
          min: 0.4,
          max: 3.4,
          step: 0.05,
          value: state.omega,
          format: (v) => v.toFixed(2),
          onInput: (v) => {
            state.omega = v;
            drawOne();
          },
        });
        slider(host, {
          label: '初相 φ',
          min: -3.2,
          max: 3.2,
          step: 0.05,
          value: state.phi,
          format: (v) => `${v.toFixed(2)} rad`,
          onInput: (v) => {
            state.phi = v;
            drawOne();
          },
        });
        outAmp = readout(host, { label: '振幅 |A|' });
        outPeriod = readout(host, { label: '周期 T = 2π/|ω|' });
        outPhi = readout(host, { label: '初相 φ' });
        hint(host, '拿虚线 $y=\\sin x$ 当基准，比实线怎么变。');
        drawOne();
      },
      update() {
        // 无时间轴：滑杆驱动
      },
    },
    {
      title: '二、三步拼出目标函数',
      intro: '把 y = sin x 变成 y = 1.6 sin(πx + 1.2)：每一步只动一个参数。',
      seconds: SEG,
      captions: [
        '先拉振幅：整条波形上下拉伸，形状和周期都不变。',
        '再压周期：ω 从 1 增到 π，波长缩到原来的 1/π。',
        '最后左移：φ=1.2 让波形整体平移，波形本身不动。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        plotTwo = new Plot(host, { width: 720, height: 440, xDomain: X_DOMAIN, yDomain: Y_DOMAIN });
        drawTwo(0);
      },
      mountPanel(host) {
        outTwo = readout(host, { label: '当前函数式' });
        hint(host, '看每一步：实线相对虚线发生了什么。');
        drawTwo(0);
      },
      update(t) {
        drawTwo(t);
      },
    },
  );
}
