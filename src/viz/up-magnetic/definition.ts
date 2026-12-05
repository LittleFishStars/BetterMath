/**
 * 磁场与 Lorentz 力 · 可视化本体
 *
 * 两节：
 *   1. 力的方向：滑块调速度方向与电荷正负，F=qv×B 始终垂直于 v（不做功）。
 *   2. 回旋运动：粒子沿圆轨道走，半径 r=mv/qB；滑块调速度看半径变大。
 *
 * 磁场用 ⊙ / ⊗ 点阵表示出/入纸面（画成圈+点或叉，纯蓝色系）。
 * 暖色只留给「误差/感应方向」，这里不用。
 */
import { smoothstep } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import type { ReadoutHandle, SliderHandle } from '../kit/panel';
import { lorentz, orbit, orbitPath, period, radius } from './math';
import type { VizContext } from '../types';

const TIMER_A = [3.0, 4.6, 3.4];
const TIMER_B = [3.2, 4.4, 3.6];

const Q = 1;
const M = 1;
const BZ = 1;

/** 在网格点画磁场符号：圈 + 点（出纸面）或叉（入纸面） */
function fieldMark(plot: Plot, x: number, y: number, out: boolean, opacity: number): void {
  plot.circle(x, y, 0.11, { stroke: 'var(--bm-chart-outline)', width: 1.2, opacity: opacity * 0.8 });
  if (out) {
    plot.dot(x, y, { r: 2.2, fill: 'var(--bm-chart-outline)', opacity });
  } else {
    plot.segment([x - 0.08, y - 0.08], [x + 0.08, y + 0.08], {
      color: 'var(--bm-chart-outline)', width: 1.2, opacity,
    });
    plot.segment([x - 0.08, y + 0.08], [x + 0.08, y - 0.08], {
      color: 'var(--bm-chart-outline)', width: 1.2, opacity,
    });
  }
}

function fieldBackground(plot: Plot, opacity: number, out: boolean): void {
  for (let gx = -3; gx <= 3; gx += 1) {
    for (let gy = -2; gy <= 2; gy += 1) {
      fieldMark(plot, gx * 0.85 + 0.4, gy * 0.85, out, opacity);
    }
  }
}

export function createViz() {
  // ── 第一节：力的方向 ─────────────────────────────────────
  let plotA: Plot | null = null;
  let angle = 0;
  let positive = true;
  let sliderAngle: SliderHandle | null = null;
  const readV = { node: null as ReadoutHandle | null };
  const readF = { node: null as ReadoutHandle | null };
  const readDot = { node: null as ReadoutHandle | null };

  const totalA = TIMER_A.reduce((s, x) => s + x, 0);
  const bA0 = TIMER_A[0] / totalA;

  const drawA = (t: number): void => {
    const plot = plotA;
    if (!plot) return;
    plot.clear();

    const bgAlpha = smoothstep(0.02, 0.6, Math.min(1, t / bA0));
    fieldBackground(plot, bgAlpha * 0.5, BZ > 0);

    const q = positive ? Q : -Q;
    const vx = Math.cos(angle);
    const vy = Math.sin(angle);
    const [fx, fy] = lorentz(vx, vy, q, BZ);

    // 速度：滑块到此幕起生效
    const vecAlpha = t < bA0 ? 0 : smoothstep(0, 0.6, Math.min(1, (t - bA0) / (1 - bA0)));
    if (vecAlpha > 0.02) {
      plot.arrow([0, 0], [1.25 * vx, 1.25 * vy], {
        color: 'var(--bm-chart-line)', width: 2.6, opacity: vecAlpha, head: 11, label: 'v',
      });
      const fLen = 1.1;
      plot.arrow([0, 0], [fLen * fx, fLen * fy], {
        color: 'var(--bm-accent)', width: 2.6, opacity: vecAlpha, head: 11, label: 'F',
      });
      // 直角标记：v 与 F 垂直
      const uvx = vx, uvy = vy, ufx = fx, ufy = fy;
      const s = 0.16;
      plot.segment([s * uvx, s * uvy], [s * uvx + s * ufx, s * uvy + s * ufy], {
        color: 'var(--bm-fg-muted)', width: 1.2, opacity: vecAlpha,
      });
      plot.segment([s * ufx, s * ufy], [s * ufx + s * uvx, s * ufy + s * uvy], {
        color: 'var(--bm-fg-muted)', width: 1.2, opacity: vecAlpha,
      });
      readV.node?.set(`(${vx.toFixed(2)}, ${vy.toFixed(2)})`);
      readF.node?.set(`(${fx.toFixed(2)}, ${fy.toFixed(2)})`);
      readDot.node?.set((vx * fx + vy * fy).toFixed(2));
    } else {
      readV.node?.set('—');
      readF.node?.set('—');
      readDot.node?.set('—');
    }

    plot.dot(0, 0, positive
      ? { r: 8, fill: 'var(--bm-chart-dot)', label: '+q', labelAt: 'bottom' }
      : { r: 8, fill: 'var(--bm-bg-canvas)', stroke: 'var(--bm-chart-dot)', label: '−q', labelAt: 'bottom' });
  };

  // ── 第二节：回旋运动 ─────────────────────────────────────
  let plotB: Plot | null = null;
  let speed = 1.8;
  let sliderSpeed: SliderHandle | null = null;
  const readR = { node: null as ReadoutHandle | null };
  const readT = { node: null as ReadoutHandle | null };
  const readPos = { node: null as ReadoutHandle | null };

  const totalB = TIMER_B.reduce((s, x) => s + x, 0);
  const bB0 = TIMER_B[0] / totalB;
  const bB1 = (TIMER_B[0] + TIMER_B[1]) / totalB;

  const drawB = (t: number): void => {
    const plot = plotB;
    if (!plot) return;
    plot.clear();

    const bgAlpha = smoothstep(0.02, 0.6, Math.min(1, t / bB0));
    fieldBackground(plot, bgAlpha * 0.42, BZ > 0);

    const r = radius(M, speed, Q, BZ);
    const sign = -Math.sign(Q * BZ); // qB>0 时顺时针

    // 轨道：第二幕起淡入
    const orbitAlpha = t < bB0 ? 0 : smoothstep(0, 0.6, Math.min(1, (t - bB0) / (bB1 - bB0)));
    if (orbitAlpha > 0.02) {
      const path = orbitPath(0, 0, r, sign);
      const d = path.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${plot.sx(x).toFixed(2)} ${plot.sy(y).toFixed(2)}`).join(' ');
      const g = plot.layer().lastElementChild;
      if (g) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        node.setAttribute('d', d);
        node.setAttribute('fill', 'none');
        node.setAttribute('stroke', 'var(--bm-chart-outline)');
        node.setAttribute('stroke-width', '2');
        node.setAttribute('stroke-dasharray', '5 5');
        node.setAttribute('opacity', String(orbitAlpha * 0.9));
        g.append(node);
      }
    }

    // 粒子沿轨道运动：相位随 t 连续推进
    const walk = t < bB0 ? 0 : Math.min(1, (t - bB0) / (1 - bB0));
    const phi = walk * Math.PI * 4;
    const [px, py] = orbit(0, 0, r, phi, sign);
    const [fx, fy] = lorentz(-Math.sin(phi) * speed, sign * Math.cos(phi) * speed, Q, BZ);
    const runAlpha = t < bB0 ? 0 : 1;

    if (runAlpha > 0) {
      // 向心力指向圆心：从粒子位置指向原点
      plot.arrow([px, py], [-px * 0.35, -py * 0.35], {
        color: 'var(--bm-accent)', width: 2, opacity: 0.9, head: 9, label: 'F',
      });
      plot.dot(px, py, { r: 8, fill: 'var(--bm-chart-dot)', label: '+q', labelAt: 'right' });
      void fx; void fy;
      readPos.node?.set(`(${px.toFixed(2)}, ${py.toFixed(2)})`);
    } else {
      plot.dot(0, 0, { r: 6, fill: 'var(--bm-chart-dot)', label: '+q', labelAt: 'right' });
      readPos.node?.set('—');
    }

    readR.node?.set(r.toFixed(2));
    readT.node?.set(period(Q, BZ, M).toFixed(2));
  };

  return lesson(
    {
      title: '力始终垂直于速度',
      intro: '磁场垂直纸面（⊙ 出、⊗ 入）。速度方向一变，力会指向哪里？',
      seconds: [...TIMER_A],
      captions: [
        '磁场用 ⊙ / ⊗ 表示：点阵朝向出纸面。',
        '拖动速度方向，$F=qv\\times B$ 始终与 $v$ 垂直。',
        '点积 $v\\cdot F=0$ —— 磁力不做功，只改变方向。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotA = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.2, 3.2], yDomain: [-2.4, 2.4],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawA(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderAngle = slider(host, {
          label: '速度方向 θ', min: 0, max: Math.PI * 2, step: 0.02, value: angle,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(v) {
            angle = v;
            sliderAngle?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bA0 + (1 - bA0) * 0.5));
          },
        });
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kit-toggle';
        const sync = (): void => {
          btn.textContent = positive ? '电荷 +q（点按切换 −q）' : '电荷 −q（点按切换 +q）';
          btn.setAttribute('aria-pressed', String(positive));
        };
        sync();
        btn.addEventListener('click', () => {
          positive = !positive;
          sync();
          ctx.setProgress(Math.max(ctx.progress, bA0 + (1 - bA0) * 0.5));
        });
        host.append(btn);
        readV.node = readout(host, { label: '速度 v' });
        readF.node = readout(host, { label: '磁力 F' });
        readDot.node = readout(host, { label: '点积 v·F' });
        hint(host, '换成正电荷，力方向整体翻转 —— 但始终垂直速度。');
        card(host, {
          title: '不做功',
          body: '力总与位移垂直，只拐弯、不加速。',
          formula: '\\mathbf{F}=q\\,\\mathbf{v}\\times\\mathbf{B}',
        });
      },
      update(t) { drawA(t); },
    },
    {
      title: '在磁场里转圈',
      intro: '既然力永远指向一侧，粒子会被掰成一个圆 —— 圆有多大？',
      seconds: [...TIMER_B],
      captions: [
        '磁场点阵填满画面，粒子带着速度入场。',
        '它沿圆轨道走：$r=mv/qB$，速度越大圈越大。',
        '半径与速度成正比、与磁场成反比，周期却不变。',
      ],
      columns: 1,
      mountFigure(host: HTMLElement): void {
        plotB = new Plot(host, {
          width: 660, height: 520, xDomain: [-3.2, 3.2], yDomain: [-2.4, 2.4],
          equal: true, padding: [20, 24, 40, 24],
        });
        drawB(0);
      },
      mountPanel(host: HTMLElement, ctx: VizContext): void {
        sliderSpeed = slider(host, {
          label: '速率 v', min: 0.5, max: 2.6, step: 0.05, value: speed,
          format: (v) => v.toFixed(2),
          onInput(v) {
            speed = v;
            sliderSpeed?.set(v);
            ctx.setProgress(Math.max(ctx.progress, bB1 + (1 - bB1) * 0.4));
          },
        });
        readR.node = readout(host, { label: '半径 r' });
        readT.node = readout(host, { label: '周期 T' });
        readPos.node = readout(host, { label: '粒子位置' });
        hint(host, '速率翻倍，半径也翻倍；周期 $T=2\\pi m/qB$ 与速率无关。');
        card(host, {
          title: '回旋半径',
          body: '向心力由磁力提供：$qvB=mv^2/r$。',
          formula: 'r=\\frac{mv}{qB}',
        });
      },
      update(t) { drawB(t); },
    },
  );
}
