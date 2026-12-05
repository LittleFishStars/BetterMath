/**
 * 正规子群与商群（抽象代数）
 *
 * 在 S3 里对比两个子群：
 *   · N = A3 = {e, r, r²} —— 正规：任意 g 共轭都把它映回自己
 *   · K = ⟨s⟩ = {e, s} —— 非正规：存在 g 使 gKg⁻¹ 跑出 K
 * 正规性 = 「共轭不变」；只有正规子群的陪集才能再组成商群 S3/N（2 阶循环）。
 *
 * 三幕（播放型 + 滑块/开关交互）：
 *   0 问题   —— 认出子群 N，问：用任意 g 去「共轭」它，会散架吗？
 *   1 不变   —— 拖 g 扫过 6 个元素，N 的每个 x 经 gxg⁻¹ 都回到 N。
 *   2 结论   —— 换到非正规 K，共轭会跑出去；正规才配拥有商群 S3/N。
 */
import { el } from '../svg';
import { part } from '../kit/lesson';
import { slider, toggle, readout, hint } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { clamp01 } from '../kit/anim';
import type { VizDefinition } from '../types';
import {
  ELEMENTS,
  NAMES,
  NORMAL_SUBGROUP,
  NON_NORMAL_SUBGROUP,
  conjugate,
  indexOf,
} from './math';

const W = 720;
const H = 500;
const CX = 360;
const CY = 250;
const R = 172;

function pos(i: number): [number, number] {
  const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
  return [CX + R * Math.cos(angle), CY + R * Math.sin(angle)];
}

export function createViz(): VizDefinition {
  let figLayer: SVGGElement;
  let normalMode = true; // true = N（正规），false = K（非正规）
  let gIndex = 1; // 当前共轭用的 g（默认 r）
  let gRead: ReturnType<typeof readout>;
  let statRead: ReturnType<typeof readout>;
  let lastPhase = 0;

  const subgroup = (): readonly number[] => (normalMode ? NORMAL_SUBGROUP : NON_NORMAL_SUBGROUP);

  function draw(phase: number, local: number): void {
    figLayer.replaceChildren();
    const sub = subgroup();
    const subSet = new Set(sub);
    // 共轭结果（仅幕 1、2 展示箭头）
    const showConj = phase >= 1;
    const conjOf = (xi: number): number =>
      indexOf(conjugate(ELEMENTS[gIndex], ELEMENTS[xi]));
    // 是否有共轭跑出子群（非正规的反例）
    let escaped = false;
    if (showConj) {
      for (const xi of sub) if (!subSet.has(conjOf(xi))) escaped = true;
    }

    for (let i = 0; i < 6; i += 1) {
      const [x, y] = pos(i);
      const inSub = subSet.has(i);
      // 底色圆盘
      figLayer.append(
        el('circle', {
          cx: x,
          cy: y,
          r: 30,
          fill: inSub ? PALETTE.fill : 'transparent',
          opacity: inSub ? 0.7 : 0,
        }),
      );
      // 元素圆点
      figLayer.append(
        el('circle', {
          cx: x,
          cy: y,
          r: inSub ? 10 : 6,
          fill: inSub ? PALETTE.accent : PALETTE.muted,
        }),
      );
      const t = el('text', {
        x,
        y: y + 5,
        'text-anchor': 'middle',
        'font-size': 16,
        fill: inSub ? PALETTE.strong : PALETTE.default,
        'font-weight': inSub ? 700 : 500,
      });
      t.textContent = NAMES[i];
      figLayer.append(t);
    }

    // 共轭箭头：x → gxg⁻¹
    if (showConj) {
      for (const xi of sub) {
        const conjIdx = conjOf(xi);
        const [x1, y1] = pos(xi);
        const [x2, y2] = pos(conjIdx);
        const staysInside = subSet.has(conjIdx);
        const color = staysInside ? PALETTE.line : PALETTE.warm;
        // 箭头（指向共轭结果，略微内缩避免压住点）
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const sx = x1 + ux * 26;
        const sy = y1 + uy * 26;
        const ex = x2 - ux * 26;
        const ey = y2 - uy * 26;
        figLayer.append(
          el('line', {
            x1: sx,
            y1: sy,
            x2: ex,
            y2: ey,
            stroke: color,
            'stroke-width': 2.4,
            'stroke-dasharray': staysInside ? 'none' : '5 4',
            opacity: clamp01(0.35 + local * 0.65),
          }),
        );
      }
      // 逃出提示（暖色，只在非正规且确实逃出时）
      if (escaped && phase >= 2) {
        const t = el('text', {
          x: CX,
          y: H - 26,
          'text-anchor': 'middle',
          'font-size': 15,
          fill: PALETTE.warm,
          'font-weight': 600,
        });
        t.textContent = '共轭把 s 送出了 K —— 它不正规';
        figLayer.append(t);
      }
    }

    // 中心标注子群名
    const mid = el('text', {
      x: CX,
      y: CY + 4,
      'text-anchor': 'middle',
      'font-size': 16,
      fill: PALETTE.strong,
      'font-weight': 600,
    });
    mid.textContent = normalMode ? 'N = A3' : 'K = ⟨s⟩';
    figLayer.append(mid);
  }

  function updateReadout(): void {
    gRead.set(NAMES[gIndex]);
    statRead.set(normalMode ? '正规 ✓' : '不正规 ✗');
  }

  return part({
    title: '正规子群与商群',
    intro: '拿任意 g 去「共轭」一个子群，它会不会散架？',
    seconds: [2.8, 4.6, 4.2],
    captions: [
      '子群 $N=A_3$ 的每个元素，被 $g x g^{-1}$ 作用后都还在 $N$ 里。',
      '拖动 g 扫过 6 个元素，箭头始终不跑出 $N$ —— 这就是「共轭不变」。',
      '换到 $K=\\langle s\\rangle$，共轭会把 s 送出去；只有正规子群有商群 $S_3/N$。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,

    mountFigure(host) {
      const svg = el('svg', {
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': '正规子群的共轭不变性',
      });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      figLayer = el('g', {});
      svg.append(figLayer);
      host.append(svg);
    },

    mountPanel(host) {
      hint(host, '拖 g 看共轭 $g x g^{-1}$ 是否留在子群里。');
      slider(host, {
        label: '共轭元素 g',
        min: 0,
        max: 5,
        step: 1,
        value: gIndex,
        format: (v) => NAMES[Math.round(v)],
        onInput: (v) => {
          gIndex = Math.round(v);
          updateReadout();
          draw(lastPhase, 1);
        },
      });
      toggle(host, {
        label: '显示非正规反例 K',
        value: !normalMode,
        onChange: (v) => {
          normalMode = !v;
          updateReadout();
          draw(lastPhase, 1);
        },
      });
      gRead = readout(host, { label: '当前 g' });
      statRead = readout(host, { label: '正规性' });
      updateReadout();
    },

    update(_t, phase) {
      lastPhase = phase.index;
      draw(phase.index, phase.local);
    },
  });
}
