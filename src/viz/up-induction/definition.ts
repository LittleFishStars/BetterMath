/**
 * 电磁感应与 Faraday 定律 · 可视化本体
 *
 * 两节：
 *   1. 磁通量：匀强磁场里转动线圈，Φ=BAcosθ；滑块调 θ，读数与余弦曲线同源。
 *   2. 楞次定律：磁铁靠近/远离线圈，Φ 增或减；感应电流方向用暖色（仅此处）反转。
 *
 * 数学在 math.ts。暖色只表达「感应方向」，符合站点规范。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { ReadoutHandle, SliderHandle } from '../kit/panel';
import { emf, flux, fluxSeries, lenzSign, magnetField } from './math';
import type { VizContext } from '../types';

const TIMER_A = [3.2, 4.4, 3.6];
const TIMER_B = [3.0, 4.6, 3.8];

const B_FIELD = 1.2;

export function createViz() {
  // ── 第一节：磁通量 ───────────────────────────────────────
  let plotA: Plot | null = null;
  let theta = 1.25;
  let sliderA: SliderHandle | null = null;
  const readPhi = { node: null as ReadoutHandle | null };
  const readCos = { node: null as ReadoutHandle | null };

  const totalA = TIMER_A.reduce((s, x) => s + x, 0);
  const bA0 = TIMER_A[0] / totalA;
  const bA1 = (TIMER_A[0] + TIMER_A[1]) / totalA;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    plot.clear();

    const bgAlpha = smoothstep(0.02, 0.6, Math.min(1, t / bA0));
    // 匀强磁场：水平向右的箭头阵列
    for (let gy = -2; gy <= 2; gy += 1) {
      for (let gx = -3; gx <= 2; gx += 1) {
        plot.arrow([gx * 0.95, gy * 0.7], [gx * 0.95 + 0.5, gy * 0.7], {
          color: 'var(--bm-chart-line)', width: 1.4, opacity: bgAlpha * 0.4, head: 6,
        });
      }
    }
    plot.text(-3, 1.9, 'B', { anchor: 'start', size: 14, color: 'var(--bm-fg-muted)' });

    // θ 在第三幕起由滑块接管；前两幕按 t 从 0 转到 ~1.2
    const live = t < bA1;
    const useTheta = live ? 0.05 + Math.min(1, (t - bA0) / (bA1 - bA0)) * 1.2 : theta;
    const coilAlpha = t < bA0 ? 0 : smoothstep(0, 0.55, Math.min(1, (t - bA0) / (bA1 - bA0)));

    // 线圈（侧视）：长度沿 x 投影 = L cosθ
    const L = 1.7;
    const dx = L * Math.cos(useTheta);
    const dy = L * Math.sin(useTheta);
    if (coilAlpha > 0.02) {
      plot.segment([-dx / 2, -dy / 2], [dx / 2, dy / 2], {
        color: 'var(--bm-accent)', width: 4, opacity: coilAlpha,
      });
      // 法向 n（与线圈垂直）
      const nx = -Math.sin(useTheta);
      const ny = Math.cos(useTheta);
      plot.arrow([0, 0], [1.1 * nx, 1.1 * ny], {
        color: 'var(--bm-chart-dot)', width: 2, opacity: coilAlpha, head: 8, label: 'n',
      });
      // θ 弧：从 +x 到 n
      const arc: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 30; i += 1) {
        const a = (useTheta * i) / 30;
        arc.push([0.55 * Math.cos(a), 0.55 * Math.sin(a)]);
      }
      const g = plot.layer().lastElementChild;
      if (g) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        node.setAttribute('d', arc.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${plot.sx(x).toFixed(2)} ${plot.sy(y).toFixed(2)}`).join(' '));
        node.setAttribute('fill', 'none');
        node.setAttribute('stroke', 'var(--bm-fg-muted)');
        node.setAttribute('stroke-width', '1.4');
        node.setAttribute('opacity', String(coilAlpha));
        g.append(node);
      }
      plot.text(0.8, 0.3, 'θ', { anchor: 'start', size: 13, color: 'var(--bm-fg-muted)' });
    }

    const phi = flux(B_FIELD, useTheta);
    readPhi.node?.set(phi.toFixed(3));
    readCos.node?.set(Math.cos(useTheta).toFixed(3));

    // 第三幕：右下角摆一条 Φ(θ) 曲线，并标当前点
    if (t >= bA1) {
      const series = fluxSeries(B_FIELD, 0, Math.PI);
      const ox = 1.4;
      const oy = -1.95;
      const scaleX = 1.5 / Math.PI;
      const scaleY = 0.42;
      const pts = series.map(([a, v]) => [ox + a * scaleX, oy + v * scaleY] as const);
      const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${plot.sx(x).toFixed(2)} ${plot.sy(y).toFixed(2)}`).join(' ');
      const g = plot.layer().lastElementChild;
      if (g) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        node.setAttribute('d', d);
        node.setAttribute('fill', 'none');
        node.setAttribute('stroke', 'var(--bm-accent)');
        node.setAttribute('stroke-width', '2');
        g.append(node);
      }
      plot.dot(ox + useTheta * scaleX, oy + phi * scaleY, { r: 5, fill: 'var(--bm-chart-dot)' });
      plot.text(ox, oy - 0.6, 'Φ(θ)', { anchor: 'start', size: 12, color: 'var(--bm-fg-muted)' });
    }
  };

  // ── 第二节：楞次定律 ─────────────────────────────────────
  let plotB: Plot | null = null;
  let magnetD = 0.4;
  let sliderB: SliderHandle | null = null;
  const readB = { node: null as ReadoutHandle | null };
  const readPhiB = { node: null as ReadoutHandle | null };
  const readE = { node: null as ReadoutHandle | null };
  const readDir = { node: null as ReadoutHandle | null };
  /** 上一次绘制时的磁铁距离，用来得到真实的 dΦ 符号（靠近/远离） */
  let lastD: number | null = null;

  const totalB = TIMER_B.reduce((s, x) => s + x, 0);
  const bB0 = TIMER_B[0] / totalB;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    plot.clear();

    // 距离：第一幕固定远处，第二幕磁铁靠近，第三幕由滑块接管
    const d = t < bB0 ? 2.8 : t < bB0 + (1 - bB0) * 0.55
      ? 2.8 - (2.8 - 0.4) * ((t - bB0) / ((1 - bB0) * 0.55))
      : magnetD;

    // 线圈：画成竖直椭圆（正视），圆心在右侧
    const cx = 1.1;
    plot.circle(cx, 0, 1.05, { stroke: 'var(--bm-accent)', width: 3 });
    plot.circle(cx, 0, 0.92, { stroke: 'var(--bm-chart-outline)', width: 1.2, opacity: 0.6 });

    // 磁铁：随 d 从远处靠近线圈
    const mx = cx - 1.05 - d * 0.62;
    plot.rect(mx - 1.0, -0.42, 1.0, 0.84, { fill: 'var(--bm-chart-fill)', rx: 3 });
    plot.text(mx - 0.5, 0.06, 'N', { anchor: 'middle', size: 15, color: 'var(--bm-fg-strong)' });
    plot.text(mx - 0.5, -0.22, 'S', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });

    // 磁感线：从磁铁指向线圈，强度随 d 增大（蓝色深浅）
    const B = magnetField(d);
    for (let k = -2; k <= 2; k += 1) {
      plot.arrow([mx + 0.05, k * 0.32], [cx - 1.15, k * 0.16], {
        color: 'var(--bm-chart-line)', width: 1.6, opacity: 0.25 + 0.45 * Math.min(1, B / 2), head: 7,
      });
    }

    // 磁通变化率：与上一次绘制的距离作差，自动播放与用户拖滑块同源
    const dPrev = lastD ?? d;
    lastD = d;
    const phiPrev = flux(magnetField(dPrev), 0);
    const phiNow = flux(magnetField(d), 0);
    const dPhi = phiNow - phiPrev;
    const moving = Math.abs(dPhi) > 1e-5;
    const dir = lenzSign(dPhi);
    const e = emf(phiPrev, phiNow, 0.12);

    // 感应电流方向：暖色弧 + 箭头（只在此处用暖色）
    if (moving && t > bB0 * 0.8) {
      const sign = dir > 0 ? 1 : -1;
      const arc: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 48; i += 1) {
        const a = -Math.PI * 0.75 + sign * (Math.PI * 1.45 * i) / 48;
        arc.push([cx + 1.22 * Math.cos(a), 1.22 * Math.sin(a)]);
      }
      const g = plot.layer().lastElementChild;
      if (g) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        node.setAttribute('d', arc.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${plot.sx(x).toFixed(2)} ${plot.sy(y).toFixed(2)}`).join(' '));
        node.setAttribute('fill', 'none');
        node.setAttribute('stroke', 'var(--bm-status-warning)');
        node.setAttribute('stroke-width', '2.6');
        g.append(node);
      }
      const tip = arc[arc.length - 1];
      const prev = arc[arc.length - 3];
      plot.arrow([prev[0], prev[1]], [tip[0], tip[1]], {
        color: 'var(--bm-status-warning)', width: 2.6, opacity: 1, head: 9,
      });
    }

    readB.node?.set(B.toFixed(3));
    readPhiB.node?.set(flux(B, 0).toFixed(3));
    readE.node?.set(e.toFixed(3));
    readDir.node?.set(!moving ? '静止' : dir > 0 ? '同向' : '反向');
  };

  return lesson(
    {
      title: '多少磁感线穿过线圈',
      intro: '磁场里放一个线圈，转动它，穿过线圈的磁感线会多还是少？',
      seconds: [...TIMER_A],
      captions: [
        '匀强磁场向右，先放一个线圈进去。',
        '线圈法向与磁场夹角 $\\theta$，磁通 $\\Phi=BA\\cos\\theta$。',
        '转到 $\\pi/2$ 时磁通为零：$\\Phi$ 随 $\\cos\\theta$ 变化。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotA = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.3, 3.3], yDomain: [-2.6, 2.4],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawA(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderA = slider(host, {
          label: '夹角 θ', min: 0, max: Math.PI, step: 0.02, value: theta,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(v) {
            theta = v;
            sliderA?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bA1 + (1 - bA1) * 0.4));
          },
        });
        readPhi.node = readout(host, { label: '磁通量 Φ' });
        readCos.node = readout(host, { label: 'cos θ' });
        hint(host, '线圈侧对磁场时 $\\theta=90°$，没有磁感线穿过，$\\Phi=0$。');
        card(host, {
          title: '磁通量',
          body: '只看穿过线圈的那部分磁场。',
          formula: '\\Phi=B A\\cos\\theta',
        });
      },
      update(t) { drawA(t); },
    },
    {
      title: '楞次定律',
      intro: '磁铁靠近线圈，磁通变大 —— 感应电流会帮它还是挡它？',
      seconds: [...TIMER_B],
      captions: [
        '磁铁在线圈外，磁通稳定，没有感应电流。',
        '靠近时磁通增大：' + '感应电流反向，阻碍增大。',
        '拉开磁铁，磁通减小，感应电流方向跟着翻转。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotB = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.6, 3.2], yDomain: [-2.4, 2.4],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawB(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderB = slider(host, {
          label: '磁铁距离 d', min: 0.3, max: 2.8, step: 0.05, value: magnetD,
          format: (v) => v.toFixed(2),
          onInput(v) {
            magnetD = v;
            sliderB?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bB0 + (1 - bB0) * 0.8));
          },
        });
        readB.node = readout(host, { label: '线圈处 B' });
        readPhiB.node = readout(host, { label: '磁通 Φ' });
        readE.node = readout(host, { label: '电动势 ε' });
        readDir.node = readout(host, { label: '感应场方向' });
        hint(host, '暖色箭头是感应电流：增大则反抗、减小则补偿。');
        card(host, {
          title: 'Faraday + 楞次',
          body: '负号表示感应电动势总反抗磁通的变化。',
          formula: '\\varepsilon=-\\frac{d\\Phi}{dt}',
        });
      },
      update(t) { drawB(t); },
    },
  );
}
