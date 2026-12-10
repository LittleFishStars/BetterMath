/**
 * 关系及其闭包
 *
 * 一句话：关系只补最少几条边，就变成自反 / 对称 / 传递。
 *
 * 第一节（无时间轴，交互）：3×3 邻接矩阵，点格子切换关系边，
 *   右侧立刻显示三条性质（自反 / 对称 / 传递）各缺什么，
 *   并给出对应闭包应补哪些边。
 * 第二节（播放，3 幕）：传递闭包 = 一步步求可达矩阵。
 *   0 原关系走一步；
 *   1 R²（两步可达）里出现了新的边；
 *   2 取 I ∪ R ∪ R² ∪ R³，就是传递闭包（可达到达矩阵）。
 */
import { el } from '../svg';
import { part, lesson } from '../kit/lesson';
import { card, hint } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import {
  reflexiveClosure,
  symmetricClosure,
  isReflexive,
  isSymmetric,
  isTransitive,
  reachabilityClosure,
  type Matrix,
} from './math';

const W = 720;
const N = 3;
const CELL = 64;
const M_GAP = 10;

function text(x: number, y: number, content: string, attrs: Record<string, string | number> = {}): SVGTextElement {
  const node = el('text', { x, y, 'text-anchor': 'middle', ...attrs });
  node.textContent = content;
  return node;
}

/** 画一个 3×3 布尔矩阵，返回格子元素引用（供点击） */
function drawMatrix(root: SVGGElement, mat: Matrix, ox: number, oy: number, editable = false): SVGGElement {
  const g = el('g', {});
  for (let i = 0; i < N; i += 1) {
    for (let j = 0; j < N; j += 1) {
      const v = mat[i][j];
      const x = ox + j * (CELL + M_GAP);
      const y = oy + i * (CELL + M_GAP);
      const cell = el('rect', {
        x, y, width: CELL, height: CELL, rx: 10,
        fill: editable
          ? v
            ? PALETTE.accent
            : PALETTE.surface
          : v
            ? PALETTE.accent
            : 'transparent',
        opacity: v ? 0.85 : 0.5,
      });
      if (editable) cell.style.cursor = 'pointer';
      g.append(cell);
      g.append(
        text(x + CELL / 2, y + CELL / 2 + 6, v ? '1' : '0', {
          'font-size': 14, fill: v ? '#fff' : PALETTE.muted, 'font-weight': 700,
        }),
      );
    }
  }
  root.append(g);
  return g;
}

function matrixLabel(ox: number, oy: number, current: SVGGElement, content: string): void {
  const x = ox + (CELL * N + M_GAP * (N - 1)) / 2;
  current.append(
    text(x, oy - 18, content, { 'font-size': 12, fill: PALETTE.muted, 'font-weight': 600 }),
  );
}

// ── 第一节：可点编辑的关系矩阵 + 性质检查（交互，无时间轴） ──
function matrixSection() {
  let layer: SVGGElement | null = null;
  // 初始关系：R = {(0,1),(1,1),(1,2),(2,0)}，自反/对称/传递均不成立
  let r: Matrix = [
    [false, true, false],
    [false, true, true],
    [true, false, false],
  ];

  const draw = (): void => {
    if (!layer) return;
    layer.replaceChildren();
    const root = layer;

    // 左侧：可编辑矩阵
    drawMatrix(root, r, 60, 70, true);
    matrixLabel(60, 70, root, '点格子编辑 R');

    // 右侧：三个性质
    const propX = 400;
    const reflex = isReflexive(r);
    const sym = isSymmetric(r);
    const trans = isTransitive(r);

    root.append(text(propX, 60, '性质检查', { 'font-size': 14, fill: PALETTE.muted, 'font-weight': 600 }));
    const rows = [
      { name: '自反', ok: reflex, desc: '每个 i 都有 iRi' },
      { name: '对称', ok: sym, desc: 'iRj ⇔ jRi' },
      { name: '传递', ok: trans, desc: 'iRj 且 jRk ⇒ iRk' },
    ];
    rows.forEach((row, idx) => {
      const y = 90 + idx * 66;
      root.append(
        el('circle', { cx: propX + 10, cy: y + 8, r: 12, fill: row.ok ? PALETTE.accent : PALETTE.warm }),
      );
      root.append(text(propX + 10, y + 14, row.ok ? '✓' : '✗', { 'font-size': 12, fill: '#fff', 'font-weight': 700 }));
      root.append(text(propX + 36, y + 6, row.name, { 'font-size': 14, fill: PALETTE.strong, 'font-weight': 600 }));
      root.append(text(propX + 36, y + 24, row.desc, { 'font-size': 12, fill: PALETTE.muted }));
    });

    // 下方：三个闭包该补哪些边
    root.append(text(W / 2, 330, '闭包：补上最少边，使性质成立', { 'font-size': 14, fill: PALETTE.muted, 'font-weight': 600 }));

    const ref = reflexiveClosure(r);
    const symCl = symmetricClosure(r);
    const transCl = reachabilityClosure(r);

    root.append(text(160, 370, '自反闭包', { 'font-size': 12, fill: PALETTE.muted }));
    root.append(text(390, 370, '对称闭包', { 'font-size': 12, fill: PALETTE.muted }));
    root.append(text(620, 370, '传递闭包', { 'font-size': 12, fill: PALETTE.muted }));
    drawMatrix(root, ref, 80, 395, false);
    drawMatrix(root, symCl, 310, 395, false);
    drawMatrix(root, transCl, 540, 395, false);
  };

  return part({
    title: '点格子编辑关系',
    intro: '补最少几条边，一个关系就能变成自反 / 对称 / 传递。',
    seconds: [],
    captions: ['点左边 3×3 矩阵的格子切换关系边。盯住对角线三格：全亮才自反；右下半与左上半对称才对称；右边三个闭包小矩阵告诉你各补了哪些边。'],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 560`, role: 'img', 'aria-label': '关系的邻接矩阵与闭包' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      layer = el('g', {});
      // 可编辑区点击
      const clickZone = el('rect', { x: 60, y: 70, width: CELL * N + M_GAP * (N - 1), height: CELL * N + M_GAP * (N - 1), fill: 'transparent' });
      clickZone.addEventListener('click', (e) => {
        const rect = svg.getBoundingClientRect();
        const scaleX = W / rect.width;
        const scaleY = 560 / rect.height;
        const gx = (e.clientX - rect.left) * scaleX;
        const gy = (e.clientY - rect.top) * scaleY;
        const col = Math.floor((gx - 60) / (CELL + M_GAP));
        const row = Math.floor((gy - 70) / (CELL + M_GAP));
        if (row >= 0 && row < N && col >= 0 && col < N) {
          r[row][col] = !r[row][col];
          draw();
        }
      });
      svg.append(clickZone, layer);
      host.append(svg);
      draw();
    },
    mountPanel(host) {
      hint(host, '点格子切换边。盯住对角线三格是否全亮（自反），再对比下方三个闭包矩阵补了什么。');
      card(host, {
        title: '三种闭包',
        body: '自反：补满对角线；对称：补上反向边；传递：补上多步可达边。',
      });
    },
    update() {
      draw();
    },
  });
}

// ── 第二节：传递闭包 = 可达矩阵（播放，3 幕） ─────────
function transitiveSection() {
  let fig: SVGGElement | null = null;

  const base: Matrix = [
    [false, true, false],
    [false, false, true],
    [true, false, false],
  ];

  const draw = (local: number) => {
    if (!fig) return;
    fig.replaceChildren();
    const root = fig;

    root.append(text(W / 2, 60, '求 R 的传递闭包：加一步、两步…直到可达', {
      'font-size': 20, fill: PALETTE.strong, 'font-weight': 600,
    }));

    // 三幕：R → R∪R²（新边暖色）→ I∪R∪R²（新边暖色）
    const n = N;
    const mul = (a: Matrix, b: Matrix): Matrix => {
      const out: Matrix = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
      for (let i = 0; i < n; i += 1)
        for (let j = 0; j < n; j += 1)
          for (let k = 0; k < n; k += 1)
            if (a[i][k] && b[k][j]) { out[i][j] = true; break; }
      return out;
    };
    const orM = (a: Matrix, b: Matrix): Matrix => a.map((row, i) => row.map((v, j) => v || b[i][j]));
    const r2 = mul(base, base);
    const stage1M = orM(base, r2); // R ∪ R²
    const stage2M = reachabilityClosure(base); // I ∪ R ∪ R² ∪ …

    if (local < 0.35) {
      matrixLabel(60, 150, root, 'R');
      drawMatrix(root, base, 60, 170, false);
    } else if (local < 0.7) {
      matrixLabel(60, 150, root, 'R ∪ R²');
      drawMatrixDiff(root, base, 60, 170, stage1M, false);
    } else {
      matrixLabel(60, 150, root, 'I ∪ R ∪ R²');
      drawMatrixDiff(root, base, 60, 170, stage2M, false);
    }
  };

  /** 画闭包矩阵，并把相对原关系新增的边用深色标出 */
  function drawMatrixDiff(g: SVGGElement, left: Matrix, ox: number, oy: number, right: Matrix, _editable: boolean): void {
    for (let i = 0; i < N; i += 1) {
      for (let j = 0; j < N; j += 1) {
        const a = left[i][j];
        const b = right[i][j];
        const x = ox + j * (CELL + M_GAP);
        const y = oy + i * (CELL + M_GAP);
        const isNew = !a && b;
        g.append(el('rect', {
          x, y, width: CELL, height: CELL, rx: 10,
          fill: b ? (isNew ? PALETTE.accent : PALETTE.accentSoft) : PALETTE.surface,
          opacity: b ? 0.9 : 0.4,
        }));
        g.append(text(x + CELL / 2, y + CELL / 2 + 6, b ? '1' : '0', {
          'font-size': 14, fill: b ? '#fff' : PALETTE.muted, 'font-weight': 700,
        }));
      }
    }
  }

  return part({
    title: '传递闭包',
    intro: '一次走一步，直到不再产生新边——就是传递闭包。',
    seconds: [2.4, 3.0, 3.4],
    captions: [
      '原关系 R：1→2、2→3、3→1 三条边，对角线全空。',
      '走两步：1→3、2→1、3→2 出现新边，补进矩阵。',
      '再走没有新边：对角线补满，I∪R∪R² 就是传递闭包。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 520`, role: 'img', 'aria-label': '关系的传递闭包' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      fig = el('g', {});
      svg.append(fig);
      host.append(svg);
      draw(0);
    },
    mountPanel(host) {
      hint(host, '传递闭包 = 原关系 + 所有多步可达的边。');
    },
    update(_t, phase) {
      draw(phase.local);
    },
  });
}

export function createViz() {
  return lesson(matrixSection(), transitiveSection());
}
