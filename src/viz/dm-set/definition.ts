/**
 * 集合运算与容斥
 *
 * 一句话：并集的元素数不是两集合之和，因为交集被算了两次。
 *
 * 第一节（无时间轴，交互）：一张韦恩图（两圆相叠），
 *   用滑杆调 |A|、|B|、|A∩B|，并集的数字和图上高亮区域即时更新，
 *   直观看到「交集被算了两次，要减掉一次」。
 * 第二节（播放，3 幕）：从两集合推广到三集合。
 *   0 两集合容斥回顾；
 *   1 直接相加 |A|+|B|+|C| 会多算，各两两交叠；
 *   2 结论：三集合并集 = 和 − 两两交 + 三重交（A∩B∩C 加了又减，最后补一次）。
 */
import { el } from '../svg';
import { part, lesson } from '../kit/lesson';
import { card, hint, slider, readout } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { unionTwo, inclusionExclusionThree } from './math';

const W = 720;

function text(x: number, y: number, content: string, attrs: Record<string, string | number> = {}): SVGTextElement {
  const node = el('text', { x, y, 'text-anchor': 'middle', ...attrs });
  node.textContent = content;
  return node;
}

// ── 第一节：两集合韦恩图（交互，无时间轴） ──────────
function vennSection() {
  let layer: SVGGElement | null = null;
  let a = 7;
  let b = 5;
  let ab = 3; // |A∩B|

  const draw = (): void => {
    if (!layer) return;
    layer.replaceChildren();
    const root = layer;
    const cx1 = 290;
    const cx2 = 430;
    const cy = 160;
    const r = 120;

    // 两个圆：A 用深蓝，B 用浅蓝，交叠区用暖色（表达重复计算）
    root.append(el('circle', { cx: cx1, cy, r, fill: PALETTE.area, opacity: 0.9 }));
    root.append(el('circle', { cx: cx2, cy, r, fill: PALETTE.area, opacity: 0.7 }));
    root.append(el('line', { x1: cx1, y1: cy - 30, x2: cx1, y2: cy + 30, stroke: PALETTE.accent, 'stroke-width': 0 }));
    root.append(el('circle', { cx: cx1, cy, r, fill: 'none', stroke: PALETTE.line, 'stroke-width': 3 }));
    root.append(el('circle', { cx: cx2, cy, r, fill: 'none', stroke: PALETTE.accentSoft, 'stroke-width': 3 }));

    // 标签
    root.append(text(cx1 - 90, cy, 'A', { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));
    root.append(text(cx2 + 90, cy, 'B', { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));

    // 三个数字：仅 A、交集、仅 B
    const aOnly = a - ab;
    const bOnly = b - ab;
    root.append(text(cx1 - 60, cy, String(aOnly), { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));
    root.append(text((cx1 + cx2) / 2, cy, String(ab), { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));
    root.append(text(cx2 + 60, cy, String(bOnly), { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));

    // 下方读数字：|A| + |B| 与并集实际值
    // 并集数字由面板读数实时更新
    root.append(
      text(W / 2, 320, `|A|=${a}，|B|=${b}，|A∩B|=${ab}`, { 'font-size': 17, fill: PALETTE.muted, 'font-weight': 500 }),
    );
    root.append(
      text(W / 2, 356, `|A|+|B|=${a + b}　→　|A∪B|=${a + b - ab}  (减一次交集)`, {
        'font-size': 18, fill: PALETTE.strong, 'font-weight': 700,
      }),
    );
    // 并集读数在面板里由 readout 更新，图上不再重复
  };

  return part({
    title: '两集合的并集',
    intro: '并集元素数不是相加，多算的正是交集。',
    seconds: [],
    captions: ['拖动三个滑杆，看并集如何少算一次交集。'],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 400`, role: 'img', 'aria-label': '两集合韦恩图的并集' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      layer = el('g', {});
      svg.append(layer);
      host.append(svg);
      draw();
    },
    mountPanel(host) {
      hint(host, 'A、B 是集合的元素个数，A∩B 是它们共有的。');
      card(host, { title: '容斥原理', body: '$|A\\cup B|=|A|+|B|-|A\\cap B|$' });
      const unionRead = readout(host, { label: '|A∪B|', value: String(unionTwo(a, b, ab)) });
      const repaint = () => {
        draw();
        unionRead.set(String(unionTwo(a, b, ab)));
      };
      slider(host, {
        label: '|A|', min: 2, max: 12, step: 1, value: a,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          a = Math.round(v);
          ab = Math.min(ab, a, b);
          repaint();
        },
      });
      slider(host, {
        label: '|B|', min: 2, max: 12, step: 1, value: b,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          b = Math.round(v);
          ab = Math.min(ab, a, b);
          repaint();
        },
      });
      slider(host, {
        label: '|A∩B|', min: 0, max: 12, step: 1, value: ab,
        format: (v) => String(Math.round(v)),
        onInput: (v) => {
          ab = Math.max(0, Math.min(Math.round(v), a, b));
          repaint();
        },
      });
    },
    update() {
      draw();
    },
  });
}

// ── 第二节：三集合并集容斥（播放，3 幕） ─────────────
function threeSection() {
  let fig: SVGGElement | null = null;

  const terms = { a: 8, b: 7, c: 6, ab: 3, ac: 2, bc: 3, abc: 1 };

  const draw = (local: number) => {
    if (!fig) return;
    fig.replaceChildren();

    // 三圆韦恩图简化：三个圆 + 中间三重交
    const cx1 = 255;
    const cx2 = 465;
    const cx3 = 360;
    const cy1 = 170;
    const cy2 = 170;
    const cy3 = 290;
    const r = 118;

    // 舞台 0：先回顾两集合；往后 3 幕逐步加内容
    const showThird = local > 0.3;
    const showFormula = local > 0.65;

    fig.append(text(W / 2, 40, '三集合的容斥', { 'font-size': 20, fill: PALETTE.strong, 'font-weight': 600 }));

    // 三圆（青色底）
    const circles = [
      { cx: cx1, cy: cy1, fill: PALETTE.area, label: 'A' },
      { cx: cx2, cy: cy2, fill: PALETTE.area, label: 'B' },
      { cx: cx3, cy: cy3, fill: PALETTE.area, label: 'C' },
    ];
    for (const c of circles) {
      fig.append(el('circle', { cx: c.cx, cy: c.cy, r, fill: c.fill, opacity: 0.75 }));
    }
    fig.append(el('circle', { cx: cx1, cy: cy1, r, fill: 'none', stroke: PALETTE.line, 'stroke-width': 3 }));
    fig.append(el('circle', { cx: cx2, cy: cy2, r, fill: 'none', stroke: PALETTE.line, 'stroke-width': 3 }));
    if (showThird) {
      fig.append(el('circle', { cx: cx3, cy: cy3, r, fill: 'none', stroke: PALETTE.line, 'stroke-width': 3 }));
    }

    // 标数字：简单布局 —— A、B 上各一数，交叠处给 ab、bc、ac
    fig.append(text(cx1 - 78, cy1 - 10, String(terms.a), { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));
    fig.append(text(cx2 + 78, cy2 - 10, String(terms.b), { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));
    if (showThird) {
      fig.append(text(cx3 + 80, cy3 + 6, String(terms.c), { 'font-size': 22, fill: PALETTE.strong, 'font-weight': 700 }));
    }
    fig.append(text((cx1 + cx2) / 2, cy1 - 8, String(terms.ab), { 'font-size': 20, fill: PALETTE.muted, 'font-weight': 600 }));
    if (showThird) {
      fig.append(text((cx1 + cx3) / 2, (cy1 + cy3) / 2, String(terms.ac), { 'font-size': 20, fill: PALETTE.muted, 'font-weight': 600 }));
      fig.append(text((cx2 + cx3) / 2, (cy2 + cy3) / 2, String(terms.bc), { 'font-size': 20, fill: PALETTE.muted, 'font-weight': 600 }));
    }

    // 中三重交区域
    const abcX = (cx1 + cx2 + cx3) / 3;
    const abcY = (cy1 + cy2 + cy3) / 3;
    if (showThird) {
      fig.append(el('circle', { cx: abcX, cy: abcY, r: 26, fill: PALETTE.fill, opacity: 0.85 }));
      fig.append(text(abcX, abcY - 12, 'A∩B', { 'font-size': 13, fill: '#fff', 'font-weight': 600 }));
      fig.append(text(abcX, abcY + 8, '∩C', { 'font-size': 12, fill: '#fff', 'font-weight': 600 }));
    }

    // 结论式
    if (showFormula) {
      const res = inclusionExclusionThree(terms);
      fig.append(text(W / 2, 380, '|A∪B∪C| 的容斥公式：', { 'font-size': 17, fill: PALETTE.strong, 'font-weight': 700 }));
      fig.append(
        text(W / 2, 420, `= ${terms.a}+${terms.b}+${terms.c} − (${terms.ab}+${terms.ac}+${terms.bc}) + ${terms.abc} = ${res.total}`, {
          'font-size': 18, fill: PALETTE.strong, 'font-weight': 600,
        }),
      );
    }
  };

  return part({
    title: '三集合推广',
    intro: '多一个集合，容斥要多加回三重交集。',
    seconds: [2.2, 3.0, 3.6],
    captions: [
      '先把 A、B、C 的元素都加起来。',
      '两两交叠的部分被多算，要各减一次。',
      '三重交加了又减多减了一次，最后补回来。',
    ],
    pauseAtSegments: [1, 2],
    columns: 1,
    mountFigure(host) {
      const svg = el('svg', { viewBox: `0 0 ${W} 460`, role: 'img', 'aria-label': '三集合韦恩图的容斥' });
      svg.style.width = '100%';
      svg.style.height = 'auto';
      fig = el('g', {});
      svg.append(fig);
      host.append(svg);
      draw(0);
    },
    mountPanel(host) {
      hint(host, '三集合：加三次、减三次、再加回一次。');
    },
    update(_t, phase) {
      draw(phase.local);
    },
  });
}

export function createViz() {
  return lesson(vennSection(), threeSection());
}