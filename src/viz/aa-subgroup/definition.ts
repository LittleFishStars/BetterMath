/**
 * 子群与陪集（抽象代数）
 *
 * 取 G = Z_12，子群 H = ⟨4⟩ = {0,4,8}。
 * 三幕（播放型 + 滑块交互）：
 *   0 问题   —— 12 个元素围成一圈，先认出 3 阶子群 H。
 *   1 划分   —— 用 g 平移 H，得到 4 个陪集，把整圈切成 4 块、每块 3 个。
 *   2 结论   —— Lagrange：|G| = |H| · [G:H]，即 12 = 3 × 4。
 *
 * 交互：拖动滑块选陪集代表 c ∈ {0,1,2,3}，高亮 c + H。
 */
import { el } from '../svg';
import { part } from '../kit/lesson';
import { slider, readout, hint } from '../kit/panel';
import { PALETTE, shade } from '../kit/tokens';
import type { VizDefinition } from '../types';
import { G, H, COSETS, INDEX, cosetRepresentative } from './math';

const W = 720;
const VIEW_H = 500;
const CX = 360;
const CY = 250;
const R = 178;

// 4 个陪集的填充色（蓝色深浅，靠 shade 拉开层次）
const COSET_FILL = [0, 1, 2, 3].map((c) => shade(PALETTE.accent, (c - 1.5) * 0.28));

function pos(g: number): [number, number] {
  const angle = (g / G.length) * Math.PI * 2 - Math.PI / 2;
  return [CX + R * Math.cos(angle), CY + R * Math.sin(angle)];
}

export function createViz(): VizDefinition {
  let figLayer: SVGGElement;
  let selected = 0; // 当前选中的陪集代表
  let selRead: ReturnType<typeof readout>;
  let lastPhase = 0;

  function draw(phase: number, local: number): void {
    figLayer.replaceChildren();
    // 幕 0：只标 H；幕 1：逐陪集点亮；幕 2：全部
    const activeCosetCount = phase === 0 ? 0 : phase === 1 ? Math.floor(local * INDEX) : INDEX;

    for (let g = 0; g < G.length; g += 1) {
      const c = cosetRepresentative(g);
      const inSubH = H.includes(g);
      const [x, y] = pos(g);
      const cosetActive = c < activeCosetCount;
      const isSelected = selected === c && cosetActive;

      // 陪集底色圆盘
      let r = 26;
      let fill = 'transparent';
      if (cosetActive) {
        fill = COSET_FILL[c];
        if (isSelected) r = 30;
      }
      figLayer.append(
        el('circle', {
          cx: x,
          cy: y,
          r,
          fill,
          opacity: cosetActive ? (isSelected ? 1 : 0.55) : 0,
        }),
      );
      // 元素小圆点
      figLayer.append(
        el('circle', {
          cx: x,
          cy: y,
          r: inSubH ? 9 : 6,
          fill: inSubH ? PALETTE.accent : PALETTE.muted,
          opacity: inSubH || cosetActive ? 1 : 0.5,
        }),
      );
      // 标签
      const t = el('text', {
        x,
        y: y + 5,
        'text-anchor': 'middle',
        'font-size': 14,
        fill: inSubH ? '#ffffff' : PALETTE.default,
        'font-weight': inSubH ? 700 : 500,
        opacity: inSubH || cosetActive ? 1 : 0.55,
      });
      t.textContent = String(g);
      figLayer.append(t);
    }

    // 中心读数：|G| = |H| · [G:H]
    if (phase >= 1) {
      const mid = el('text', {
        x: CX,
        y: CY + 4,
        'text-anchor': 'middle',
        'font-size': 16,
        fill: PALETTE.strong,
        'font-weight': 600,
      });
      mid.textContent = phase >= 2 ? '12 = 3 × 4' : '|G| = 12';
      figLayer.append(mid);
    }
  }

  return part({
    title: '子群与陪集',
    intro: '一个 3 阶子群，怎么把 12 个元素整齐地切成 4 块？',
    seconds: [2.8, 5.0, 3.4],
    captions: [
      '12 个元素围成一圈；蓝点 $H=\\langle4\\rangle=\\{0,4,8\\}$ 是一个 3 元子群。',
      '每个 g 平移 H 得到一个陪集，4 个陪集把整圈分成等大的 4 块。',
      'Lagrange 定理：$|G|=|H|\\cdot[G:H]$，这里 $12=3\\times4$。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,

    mountFigure(host) {
      const svg = el('svg', {
        viewBox: `0 0 ${W} ${VIEW_H}`,
        role: 'img',
        'aria-label': 'Z12 的陪集划分',
      });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      figLayer = el('g', {});
      svg.append(figLayer);
      host.append(svg);
    },

    mountPanel(host) {
      hint(host, '拖动滑块，选中一个陪集 $c+H$ 高亮。');
      slider(host, {
        label: '陪集代表 c',
        min: 0,
        max: INDEX - 1,
        step: 1,
        value: 0,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          selected = Math.round(v);
          updateReadout();
          draw(lastPhase, 1);
        },
      });
      selRead = readout(host, { label: '选中的陪集' });
      updateReadout();
    },

    update(_t, phase) {
      lastPhase = phase.index;
      draw(phase.index, phase.local);
    },
  });

  function updateReadout(): void {
    const c = COSETS[selected];
    selRead.set(`{${c.join(', ')}}`);
  }
}
