/**
 * 群的定义（抽象代数）
 *
 * 用 S3（等边三角形的 6 个对称操作）讲群的四条公理。
 * 三幕（播放型 + 点击交互）：
 *   0 问题   —— 三角形有两个操作，复合它们会得到「新」操作吗？
 *   1 构造   —— Cayley 表一格一格填：任意两个复合，结果都还在这 6 个里（闭包）。
 *   2 结论   —— 完整表是拉丁方；单位元行/列、逆元成对；这就是一个群。
 *
 * 交互：点击 Cayley 表任一格，高亮它所在的行与列，读出 a·b = c。
 */
import { el } from '../svg';
import { part } from '../kit/lesson';
import { readout, hint } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { clamp01 } from '../kit/anim';
import type { VizDefinition } from '../types';
import { VERTICES, NAMES, CAYLEY, IDENTITY_INDEX } from './math';

const W = 720;
const H = 540;

// 三角形布局（幕 0 的主角）
const TRI_CX = 360;
const TRI_CY = 96;
const TRI_SCALE = 52;

// Cayley 表布局
const CELL = 84;
const CELL_H = 40;
const TABLE_X0 = 360 - (CELL * 7) / 2; // 居中，7 列（含表头行/列）
const TABLE_Y0 = 200;
const CELL_FONT = 14;
const HEAD_FONT = 12;

/** 画一次等边三角形（静态），返回后由 update 控制透明度 */
function buildTriangle(): SVGGElement {
  const g = el('g', {});
  const pts = VERTICES.map(
    ([x, y]) => [TRI_CX + x * TRI_SCALE, TRI_CY - y * TRI_SCALE] as const,
  );
  g.append(
    el('path', {
      d: `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]} L ${pts[2][0]} ${pts[2][1]} Z`,
      fill: 'none',
      stroke: PALETTE.line,
      'stroke-width': 2.5,
      'stroke-linejoin': 'round',
    }),
  );
  // 三条对称轴（虚线）
  const axes: readonly (readonly number[])[] = [
    [0, 1, 2],
    [1, 0, 2],
    [2, 0, 1],
  ];
  for (const [top, a, b] of axes) {
    const mid = [(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2];
    g.append(
      el('line', {
        x1: pts[top][0],
        y1: pts[top][1],
        x2: mid[0],
        y2: mid[1],
        stroke: PALETTE.muted,
        'stroke-width': 1.2,
        'stroke-dasharray': '3 4',
        opacity: 0.55,
      }),
    );
  }
  // 顶点
  pts.forEach(([x, y], i) => {
    g.append(el('circle', { cx: x, cy: y, r: 5, fill: PALETTE.accent }));
    const t = el('text', {
      x,
      y: y - 10,
      'text-anchor': 'middle',
      'font-size': 14,
      fill: PALETTE.strong,
      'font-weight': 600,
    });
    t.textContent = String(i + 1);
    g.append(t);
  });
  return g;
}

export function createViz(): VizDefinition {
  let triLayer: SVGGElement;
  let tableLayer: SVGGElement;
  let selected: { row: number; col: number } | null = null;
  let selRead: ReturnType<typeof readout>;
  let lastPhase = 0;

  const n = NAMES.length;

  function updateReadout(): void {
    if (!selected) {
      selRead.set('—');
      return;
    }
    const v = CAYLEY[selected.row][selected.col];
    selRead.set(`${NAMES[selected.row]} · ${NAMES[selected.col]} = ${NAMES[v]}`);
  }

  function drawTable(phase: number, local: number): void {
    tableLayer.replaceChildren();
    if (phase < 1) return; // 幕 0 还没有表
    const total = n * n;
    const filled = phase >= 2 ? total : Math.floor(local * total);

    // 表头（行/列名）
    for (let j = 0; j < n; j += 1) {
      const t = el('text', {
        x: TABLE_X0 + CELL * (j + 1) + CELL / 2,
        y: TABLE_Y0 + CELL_H / 2 + 6,
        'text-anchor': 'middle',
        'font-size': HEAD_FONT,
        fill: PALETTE.muted,
        'font-weight': 600,
      });
      t.textContent = NAMES[j];
      tableLayer.append(t);
    }
    for (let i = 0; i < n; i += 1) {
      const t = el('text', {
        x: TABLE_X0 + CELL / 2,
        y: TABLE_Y0 + CELL_H * (i + 1) + CELL_H / 2 + 6,
        'text-anchor': 'middle',
        'font-size': HEAD_FONT,
        fill: PALETTE.muted,
        'font-weight': 600,
      });
      t.textContent = NAMES[i];
      tableLayer.append(t);
    }

    // 单元格
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const idx = i * n + j;
        if (idx >= filled) continue;
        const value = CAYLEY[i][j];
        const cx = TABLE_X0 + CELL * (j + 1);
        const cy = TABLE_Y0 + CELL_H * (i + 1);
        const isSel = selected !== null && selected.row === i && selected.col === j;
        const isRow = selected !== null && selected.row === i;
        const isCol = selected !== null && selected.col === j;
        const isIdentity = value === IDENTITY_INDEX;

        let fill = 'transparent';
        if (isSel) fill = PALETTE.fill;
        else if (isRow || isCol) fill = PALETTE.area;
        else if (isIdentity) fill = PALETTE.surface;

        tableLayer.append(
          el('rect', {
            x: cx + 2,
            y: cy + 2,
            width: CELL - 4,
            height: CELL_H - 4,
            rx: 8,
            fill,
          }),
        );
        const t = el('text', {
          x: cx + CELL / 2,
          y: cy + CELL_H / 2 + 6,
          'text-anchor': 'middle',
          'font-size': CELL_FONT,
          fill: isIdentity ? PALETTE.accent : PALETTE.default,
          'font-weight': isIdentity ? 700 : 500,
        });
        t.textContent = NAMES[value];
        tableLayer.append(t);
      }
    }

    // 点击命中区（透明矩形，铺在单元格上）
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const hit = el('rect', {
          x: TABLE_X0 + CELL * (j + 1),
          y: TABLE_Y0 + CELL_H * (i + 1),
          width: CELL,
          height: CELL_H,
          fill: 'transparent',
          style: 'cursor:pointer',
        });
        hit.addEventListener('click', () => {
          selected =
            selected && selected.row === i && selected.col === j ? null : { row: i, col: j };
          updateReadout();
          drawTable(lastPhase, 1);
        });
        tableLayer.append(hit);
      }
    }
  }

  return part({
    title: '群的定义',
    intro: '几个对称操作放在一起，复合之后，结果还出得去吗？',
    seconds: [3.2, 5.6, 4.0],
    captions: [
      '这是等边三角形的 6 个对称操作；复合两个，结果还在这 6 个里吗？',
      '把任意两个操作复合，结果都填回这张表里——这就是闭包。',
      '每行每列每个元素恰出现一次，单位元、逆元都在，它构成一个群。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,

    mountFigure(host) {
      const svg = el('svg', {
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': 'S3 的 Cayley 乘法表',
      });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      triLayer = buildTriangle();
      tableLayer = el('g', {});
      svg.append(triLayer, tableLayer);
      host.append(svg);
    },

    mountPanel(host) {
      hint(host, '点击表里任意一格，看这一行与这一列的乘积落在哪。');
      selRead = readout(host, { label: '点击的乘积' });
      readout(host, { label: '群 G', value: 'S₃，|G|=6' });
    },

    update(_t, phase) {
      lastPhase = phase.index;
      const local = phase.local;
      // 幕 0 显示三角形，幕 1 起淡化、换成表
      const triOpacity = phase.index === 0 ? clamp01(1 - local * 0.6) : 0;
      triLayer.setAttribute('opacity', String(triOpacity));
      drawTable(phase.index, local);
    },
  });
}
