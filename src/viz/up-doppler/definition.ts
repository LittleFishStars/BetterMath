/**
 * 多普勒效应
 *
 * 第一节（交互）：拖声源/观察者速度与时间，看波面间距和接收频率如何变化。
 * 第二节（播放）：声源掠过观察者，接收频率由 f/(1-β) 突降到 f/(1+β)。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { VizDefinition } from '../types';
import {
  EXAMPLE,
  SOUND_SPEED,
  SOURCE_FREQ,
  observedFrequency,
  observerPosition,
  sourcePosition,
  wavefronts,
  wavelengthAhead,
} from './math';

export function createViz(): VizDefinition {
  // ── 第一节：可调的靠近 / 远离 ──
  let plotMove: Plot | null = null;
  let betaS: number = EXAMPLE.betaS;
  let betaO: number = EXAMPLE.betaO;
  let timeT: number = EXAMPLE.time;
  let playing = false;
  let raf = 0;
  let lastFrame = 0;
  let outF: ReturnType<typeof readout> | null = null;
  let outLambda: ReturnType<typeof readout> | null = null;
  let outState: ReturnType<typeof readout> | null = null;

  const drawMove = (): void => {
    const p = plotMove;
    if (!p) return;
    const xs = sourcePosition(1, betaS, timeT);
    const xo = observerPosition(7, betaO, timeT);
    const frames = wavefronts(1, betaS, timeT);

    p.setDomain([0, 10], [-1, 1]);
    p.clear();
    p.axes({ xLabel: '位置（声速 × 秒）', yLabel: '波面', grid: false, labels: false });

    for (const x of frames) {
      if (x < 0 || x > 10) continue;
      p.segment([x, -0.55], [x, 0.55], { color: 'var(--bm-chart-line)', width: 2, opacity: 0.6 });
    }

    // 波面扫过观察者的瞬间，给一个淡蓝脉冲
    let near = Infinity;
    for (const x of frames) near = Math.min(near, Math.abs(x - xo));
    const pulse = Math.max(0, 1 - near / 0.2);
    if (pulse > 0) {
      p.circle(xo, 0, 9 + 10 * (1 - pulse), { stroke: 'var(--bm-accent)', width: 2, opacity: pulse });
    }

    p.dot(xs, 0, { r: 7, fill: 'var(--bm-accent)', label: '声源', labelAt: 'bottom' });
    p.dot(xo, 0, { r: 7, fill: 'var(--bm-chart-dot)', label: '观察者', labelAt: 'top' });
    if (Math.abs(betaS) > 0.01) {
      p.arrow([xs, -0.82], [xs + betaS * 0.9, -0.82], { label: 'v_s', width: 2 });
    }
    if (Math.abs(betaO) > 0.01) {
      p.arrow([xo, 0.82], [xo - betaO * 0.9, 0.82], { label: 'v_o', width: 2 });
    }

    const f2 = observedFrequency(SOURCE_FREQ, SOUND_SPEED, betaS * SOUND_SPEED, betaO * SOUND_SPEED);
    const lambda = wavelengthAhead(SOURCE_FREQ, SOUND_SPEED, betaS * SOUND_SPEED);
    outF?.set(`${fmt(f2, 0)} Hz`);
    outLambda?.set(`${fmt(lambda, 2)} m`);
    outState?.set(betaS + betaO > 0.01 ? '靠近 · 升高' : betaS + betaO < -0.01 ? '远离 · 降低' : '静止 · 440 Hz');
  };

  const tick = (now: number): void => {
    if (!playing) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lastFrame > 0 && !reduce) {
      timeT = (timeT + ((now - lastFrame) / 1000) * 0.7) % 4.5;
    }
    lastFrame = now;
    drawMove();
    raf = requestAnimationFrame(tick);
  };

  // ── 第二节：掠过瞬间 ──
  let plotPass: Plot | null = null;
  let betaPass: number = EXAMPLE.passBeta;
  let lastPassT = 0;
  let outNow: ReturnType<typeof readout> | null = null;

  const drawPass = (t: number): void => {
    const p = plotPass;
    if (!p) return;
    const tau = 6 * t;
    const x0 = 5 - 3 * betaPass;
    const xs = sourcePosition(x0, betaPass, tau);
    const frames = wavefronts(x0, betaPass, tau);

    p.setDomain([0, 10], [-1, 1]);
    p.clear();
    p.axes({ xLabel: '位置（声速 × 秒）', yLabel: '波面', grid: false, labels: false });

    for (const x of frames) {
      if (x < 0 || x > 10) continue;
      p.segment([x, -0.55], [x, 0.55], { color: 'var(--bm-chart-line)', width: 2, opacity: 0.6 });
    }

    p.dot(xs, 0, { r: 7, fill: 'var(--bm-accent)', label: '声源', labelAt: 'bottom' });
    p.dot(5, 0, { r: 7, fill: 'var(--bm-chart-dot)', label: '观察者', labelAt: 'top' });
    p.arrow([xs, -0.82], [xs + 0.9, -0.82], { label: 'v_s', width: 2 });

    const passed = xs >= 5;
    const fNow = passed ? SOURCE_FREQ / (1 + betaPass) : SOURCE_FREQ / (1 - betaPass);
    outNow?.set(`${fmt(fNow, 0)} Hz`);
    p.text(5, 0.9, passed ? '远离' : '靠近', { size: 14, color: 'var(--bm-fg-strong)' });
  };

  return lesson(
    {
      title: '一、靠近与远离',
      intro: '波面被前方声源挤密，观察者迎着波面走：两种效应叠在一起。',
      columns: 1,
      mountFigure(host) {
        plotMove = new Plot(host, { width: 760, height: 460, xDomain: [0, 10], yDomain: [-1, 1] });
        drawMove();
        return () => {
          playing = false;
          cancelAnimationFrame(raf);
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '声源速度 v_s / v',
          min: -0.7,
          max: 0.7,
          step: 0.01,
          value: betaS,
          format: (v) => fmt(v, 2),
          onInput: (value) => {
            betaS = value;
            drawMove();
          },
        });
        slider(host, {
          label: '观察者速度 v_o / v',
          min: -0.7,
          max: 0.7,
          step: 0.01,
          value: betaO,
          format: (v) => fmt(v, 2),
          onInput: (value) => {
            betaO = value;
            drawMove();
          },
        });
        slider(host, {
          label: '时间（示意）',
          min: 0,
          max: 4.5,
          step: 0.02,
          value: timeT,
          format: (v) => `${fmt(v, 2)} v·s`,
          onInput: (value) => {
            timeT = value;
            drawMove();
          },
        });
        toggle(host, {
          label: '自动播放波面',
          value: playing,
          onChange: (value) => {
            playing = value;
            cancelAnimationFrame(raf);
            lastFrame = 0;
            if (playing) raf = requestAnimationFrame(tick);
          },
        });
        outF = readout(host, { label: '接收频率 f′' });
        outLambda = readout(host, { label: '前方波长 λ′' });
        outState = readout(host, { label: '频移方向' });
        hint(host, 'v_s/v=0.3、v_o/v=0.2 时 f′≈1.71f；负速度表示背离。');
        card(host, { title: '多普勒公式', formula: "f'=f\\frac{v+v_o}{v-v_s}" });
      },
      update() {
        // 无时间轴：由滑杆与自动播放驱动
      },
      captions: ["$f'=f\\frac{v+v_o}{v-v_s}$：靠近时接收频率升高。"],
    },
    {
      title: '二、掠过之后骤降',
      intro: '声源经过观察者的一瞬间，波面从压缩变成拉伸，音调突然降低。',
      seconds: [2.6, 3.0, 2.6],
      captions: [
        "靠近时 $f'=\\frac{f}{1-v_s/v}$，波面被挤密。",
        '掠过的瞬间，前方压缩变成后方拉伸。',
        "远离后 $f'=\\frac{f}{1+v_s/v}$，频率突降。",
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        plotPass = new Plot(host, { width: 760, height: 460, xDomain: [0, 10], yDomain: [-1, 1] });
        drawPass(0);
      },
      mountPanel(host) {
        slider(host, {
          label: '声源速度 v_s / v',
          min: 0.1,
          max: 0.7,
          step: 0.01,
          value: betaPass,
          format: (v) => fmt(v, 2),
          onInput: (value) => {
            betaPass = value;
            drawPass(lastPassT);
          },
        });
        outNow = readout(host, { label: '此刻接收频率' });
        hint(host, '440 Hz 的声源以 0.35v 掠过：靠近≈677 Hz，远离≈326 Hz。');
        card(host, {
          title: '静止观察者',
          formula: "f'_{\\rm 近}=\\frac{f}{1-\\beta},\\qquad f'_{\\rm 远}=\\frac{f}{1+\\beta}",
        });
      },
      update(t) {
        lastPassT = t;
        drawPass(t);
      },
    },
  );
}
