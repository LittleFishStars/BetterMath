/**
 * 群同态与第一同构定理（抽象代数）
 *
 * 取同态 φ : Z_12 → Z_3，φ(n) = n mod 3。
 *   · ker φ = {0,3,6,9}（映到 0 的 4 个），im φ = Z_3
 *   · 每一条纤维 = 核的一个陪集 = {n, n+3, n+6, n+9}
 * 第一同构定理：Z_12 / ker φ ≅ im φ，且 12 = 4 × 3。
 *
 * 三幕（播放型 + 滑块交互）：
 *   0 问题   —— 12 个元素被 φ 送进只有 3 个元素的 Z_3，谁挤在一起？
 *   1 核     —— 映到 0 的那 4 个就是核 ker φ，是正规子群。
 *   2 结论   —— 每条纤维是一个陪集；商掉核 = 像：Z_12/ker ≅ Z_3，12 = 4×3。
 */
import { el } from '../svg';
import { part } from '../kit/lesson';
import { slider, readout, hint } from '../kit/panel';
import { PALETTE, shade } from '../kit/tokens';
import { clamp01 } from '../kit/anim';
import type { VizDefinition } from '../types';
import { KERNEL, phi, FIBERS } from './math';

const W = 720;
const H = 500;

// 左侧：Z_12 的 12 个元素围成圈
const L_CX = 250;
const CY = 250;
const R = 176;
// 右侧：Z_3 的 3 个元素竖排
const R_X = 560;
const R_Y = [120, 250, 380];

const FIBER_FILL = [0, 1, 2].map((y) => shade(PALETTE.accent, (y - 1) * 0.3));

function lpos(n: number): [number, number] {
  const angle = (n / 12) * Math.PI * 2 - Math.PI / 2;
  return [L_CX + R * Math.cos(angle), CY + R * Math.sin(angle)];
}

export function createViz(): VizDefinition {
  let figLayer: SVGGElement;
  let selected = 0; // 当前选中的 n
  let selRead: ReturnType<typeof readout>;
  let lastPhase = 0;

  function draw(phase: number, local: number): void {
    figLayer.replaceChildren();
    const showKernel = phase >= 1;

    // 标题
    const title = el('text', {
      x: 30,
      y: 40,
      'text-anchor': 'start',
      'font-size': 18,
      fill: PALETTE.strong,
      'font-weight': 600,
    });
    title.textContent = 'φ : Z₁₂ → Z₃';
    figLayer.append(title);

    // 左圆：Z_12
    for (let n = 0; n < 12; n += 1) {
      const y = phi(n);
      const [x, py] = lpos(n);
      const isKernel = KERNEL.includes(n);
      const isSel = selected === n;
      const inSelFiber = phi(n) === phi(selected) && showKernel;

      // 纤维底色
      let fill = 'transparent';
      if (showKernel && (isKernel || inSelFiber)) fill = FIBER_FILL[y];
      figLayer.append(
        el('circle', {
          cx: x,
          cy: py,
          r: 26,
          fill,
          opacity: fill === 'transparent' ? 0 : isSel ? 1 : 0.55,
        }),
      );
      // 元素点
      figLayer.append(
        el('circle', {
          cx: x,
          cy: py,
          r: isKernel ? 9 : 6,
          fill: isKernel ? PALETTE.accent : PALETTE.muted,
          opacity: showKernel || !isKernel ? 1 : 0.6,
        }),
      );
      const t = el('text', {
        x,
        y: py + 5,
        'text-anchor': 'middle',
        'font-size': 15,
        fill: isKernel ? '#ffffff' : PALETTE.default,
        'font-weight': isKernel ? 700 : 500,
      });
      t.textContent = String(n);
      figLayer.append(t);
    }

    // 右侧：Z_3
    for (let y = 0; y < 3; y += 1) {
      const py = R_Y[y];
      figLayer.append(
        el('circle', {
          cx: R_X,
          cy: py,
          r: 30,
          fill: FIBER_FILL[y],
          opacity: showKernel ? 0.7 : 0,
        }),
      );
      figLayer.append(
        el('circle', {
          cx: R_X,
          cy: py,
          r: 10,
          fill: y === 0 ? PALETTE.accent : PALETTE.muted,
        }),
      );
      const t = el('text', {
        x: R_X,
        y: py + 5,
        'text-anchor': 'middle',
        'font-size': 16,
        fill: PALETTE.strong,
        'font-weight': 700,
      });
      t.textContent = String(y);
      figLayer.append(t);
    }

    // 映射箭头（选中的 n → φ(n)，及纤维各元素 → 各自像）
    if (showKernel) {
      const fiber = FIBERS[phi(selected)];
      for (const n of fiber) {
        const [x1, y1] = lpos(n);
        const y2 = R_Y[phi(n)];
        // 从圆右侧边缘指向右侧圆
        const dx = R_X - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const sx = x1 + (dx / len) * 24;
        const sy = y1 + (dy / len) * 20;
        const ex = R_X - 32;
        const ey = y2;
        const isSelFiber = n === selected;
        figLayer.append(
          el('line', {
            x1: sx,
            y1: sy,
            x2: ex,
            y2: ey,
            stroke: isSelFiber ? PALETTE.accent : PALETTE.line,
            'stroke-width': isSelFiber ? 2.8 : 1.6,
            opacity: clamp01(0.25 + local * 0.75),
          }),
        );
      }
    }

    // 结论幕：底部公式
    if (phase >= 2) {
      const t = el('text', {
        x: W / 2,
        y: H - 18,
        'text-anchor': 'middle',
        'font-size': 17,
        fill: PALETTE.strong,
        'font-weight': 600,
      });
      t.textContent = 'G / ker φ ≅ im φ    ·    12 = 4 × 3';
      figLayer.append(t);
    }
  }

  function updateReadout(): void {
    selRead.set(`φ(${selected}) = ${phi(selected)}`);
  }

  return part({
    title: '群同态与同构定理',
    intro: '12 个元素被送进只有 3 个元素的群里，谁和谁挤在了一起？',
    seconds: [2.8, 4.6, 4.2],
    captions: [
      '同态 $\\varphi(n)=n\\bmod3$ 把 $Z_{12}$ 送进 $Z_3$，每个像都接住 4 个原像。',
      '映到 $0$ 的 4 个元素就是核 $\\ker\\varphi=\\{0,3,6,9\\}$，一个正规子群。',
      '每条纤维是核的一个陪集；第一同构定理：$Z_{12}/\\ker\\varphi\\cong\\operatorname{im}\\varphi$。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,

    mountFigure(host) {
      const svg = el('svg', {
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': '同态 φ: Z12 → Z3 的核与像',
      });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      figLayer = el('g', {});
      svg.append(figLayer);
      host.append(svg);
    },

    mountPanel(host) {
      hint(host, '拖 n 看它映到哪个元素、整条纤维一起亮。');
      slider(host, {
        label: '原像 n',
        min: 0,
        max: 11,
        step: 1,
        value: 0,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          selected = Math.round(v);
          updateReadout();
          draw(lastPhase, 1);
        },
      });
      selRead = readout(host, { label: 'φ(n)' });
      updateReadout();
      readout(host, { label: '核 ker φ', value: '{0, 3, 6, 9}' });
    },

    update(_t, phase) {
      lastPhase = phase.index;
      draw(phase.index, phase.local);
    },
  });
}
