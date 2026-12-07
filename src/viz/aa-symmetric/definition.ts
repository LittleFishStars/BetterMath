/**
 * 置换群与交错群
 *
 * 第一节用动画把一个置换拆成不相交轮换；
 * 第二节交给读者切换分解方式，看对换个数的奇偶始终不变。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider, toggle } from '../kit/panel';
import { el } from '../svg';
import {
  allPerms,
  altTranspositions,
  cycleText,
  sign,
  toCycles,
  transText,
  transpositions,
  type Perm,
} from './math';

const SIGMA: Perm = [2, 3, 1, 5, 4]; // (1 2 3)(4 5)
const CYCLES = toCycles(SIGMA);
const SECONDS = [2.6, 3.2, 2.8, 2.6];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const W = 720;
const H = 430;

function txt(
  parent: SVGElement,
  x: number,
  y: number,
  content: string,
  size = 20,
  color = 'var(--bm-fg-strong)',
  anchor: 'start' | 'middle' | 'end' = 'middle',
  opacity = 1,
): void {
  const node = el('text', {
    x,
    y,
    'text-anchor': anchor,
    'font-size': size,
    fill: color,
    opacity,
  });
  node.textContent = content;
  parent.append(node);
}

function edge(
  parent: SVGElement,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  opacity: number,
  width = 2.6,
): void {
  if (opacity <= 0.002) return;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = 11;
  const ex = x2 - Math.cos(angle) * head * 0.8;
  const ey = y2 - Math.sin(angle) * head * 0.8;
  parent.append(
    el('line', {
      x1,
      y1,
      x2: ex,
      y2: ey,
      stroke: color,
      'stroke-width': width,
      'stroke-linecap': 'round',
      opacity,
    }),
  );
  const a = [x2 - Math.cos(angle - 0.42) * head, y2 - Math.sin(angle - 0.42) * head];
  const b = [x2 - Math.cos(angle + 0.42) * head, y2 - Math.sin(angle + 0.42) * head];
  parent.append(
    el('polygon', {
      points: `${x2},${y2} ${a[0]},${a[1]} ${b[0]},${b[1]}`,
      fill: color,
      opacity,
    }),
  );
}

function dot(parent: SVGElement, cx: number, cy: number, label: string, active: number): void {
  parent.append(
    el('circle', {
      cx,
      cy,
      r: 23,
      fill: active > 0.5 ? 'var(--bm-accent)' : 'var(--bm-brand-a08)',
      opacity: 0.95,
    }),
  );
  txt(parent, cx, cy + 7, label, 20, active > 0.5 ? '#ffffff' : 'var(--bm-fg-strong)');
}

export function createViz() {
  let svg: SVGSVGElement | null = null;

  const drawDecomposition = (t: number): void => {
    const root = svg;
    if (!root) return;
    const { index, local } = phaseOf(t, ENDS);
    root.replaceChildren();

    const tableAlpha = index === 0 ? smoothstep(0, 0.35, local) : 0.55;
    txt(root, 36, 42, 'σ 把每个数送到哪里？', 20, 'var(--bm-fg-default)', 'start', tableAlpha);
    for (let i = 0; i < 5; i += 1) {
      const x = 118 + i * 112;
      const hot = (index === 1 && i < 3) || (index === 2 && i >= 3);
      const fill = hot ? 'var(--bm-brand-a18)' : 'var(--bm-brand-a05)';
      root.append(el('rect', { x: x - 27, y: 62, width: 54, height: 48, rx: 14, fill, opacity: tableAlpha }));
      root.append(el('rect', { x: x - 27, y: 126, width: 54, height: 48, rx: 14, fill, opacity: tableAlpha }));
      txt(root, x, 94, String(i + 1), 20, 'var(--bm-fg-strong)', 'middle', tableAlpha);
      txt(root, x, 158, String(SIGMA[i] ?? 0), 20, 'var(--bm-fg-strong)', 'middle', tableAlpha);
      if (tableAlpha > 0.1) {
        const path = el('path', {
          d: `M ${x} 114 C ${x} 118, ${x} 122, ${x} 126`,
          fill: 'none',
          stroke: 'var(--bm-accent)',
          'stroke-width': 1.6,
          opacity: tableAlpha * 0.7,
        });
        root.append(path);
      }
    }

    if (index >= 1) {
      const a1 = smoothstep(0.02, 0.28, local);
      const a2 = smoothstep(0.26, 0.52, local);
      const a3 = smoothstep(0.5, 0.78, local);
      const p = [
        [214, 292],
        [360, 248],
        [506, 292],
      ];
      if (index === 1) {
        txt(root, 36, 218, '从 1 出发：1 → 2 → 3 → 1', 14, 'var(--bm-fg-muted)', 'start', a1);
        dot(root, p[0]?.[0] ?? 0, p[0]?.[1] ?? 0, '1', a1);
        dot(root, p[1]?.[0] ?? 0, p[1]?.[1] ?? 0, '2', a2);
        dot(root, p[2]?.[0] ?? 0, p[2]?.[1] ?? 0, '3', a3);
        edge(root, p[0]?.[0] ?? 0, p[0]?.[1] ?? 0, p[1]?.[0] ?? 0, p[1]?.[1] ?? 0, 'var(--bm-accent)', a2);
        edge(root, p[1]?.[0] ?? 0, p[1]?.[1] ?? 0, p[2]?.[0] ?? 0, p[2]?.[1] ?? 0, 'var(--bm-accent)', a3);
        if (index === 1 && local > 0.78) {
          edge(root, p[2]?.[0] ?? 0, p[2]?.[1] ?? 0, p[0]?.[0] ?? 0, p[0]?.[1] ?? 0, 'var(--bm-accent)', smoothstep(0.78, 0.98, local));
        }
      } else {
        // 第一幕的轮换完整留下，接着画第二个
        dot(root, p[0]?.[0] ?? 0, p[0]?.[1] ?? 0, '1', 1);
        dot(root, p[1]?.[0] ?? 0, p[1]?.[1] ?? 0, '2', 1);
        dot(root, p[2]?.[0] ?? 0, p[2]?.[1] ?? 0, '3', 1);
        edge(root, p[0]?.[0] ?? 0, p[0]?.[1] ?? 0, p[1]?.[0] ?? 0, p[1]?.[1] ?? 0, 'var(--bm-brand-a30)', 1);
        edge(root, p[1]?.[0] ?? 0, p[1]?.[1] ?? 0, p[2]?.[0] ?? 0, p[2]?.[1] ?? 0, 'var(--bm-brand-a30)', 1);
        edge(root, p[2]?.[0] ?? 0, p[2]?.[1] ?? 0, p[0]?.[0] ?? 0, p[0]?.[1] ?? 0, 'var(--bm-brand-a30)', 1);
        const b = [
          [300, 382],
          [420, 382],
        ];
        const q1 = smoothstep(0.04, 0.34, local);
        const q2 = smoothstep(0.32, 0.68, local);
        txt(root, 36, 218, '剩下 4 与 5 互换，再成一个轮换', 14, 'var(--bm-fg-muted)', 'start', q1);
        dot(root, b[0]?.[0] ?? 0, b[0]?.[1] ?? 0, '4', q1);
        dot(root, b[1]?.[0] ?? 0, b[1]?.[1] ?? 0, '5', q2);
        edge(root, b[0]?.[0] ?? 0, b[0]?.[1] ?? 0, b[1]?.[0] ?? 0, b[1]?.[1] ?? 0, 'var(--bm-accent)', q2);
        if (local > 0.7) {
          edge(root, b[1]?.[0] ?? 0, b[1]?.[1] ?? 0, b[0]?.[0] ?? 0, b[0]?.[1] ?? 0, 'var(--bm-accent)', smoothstep(0.7, 0.96, local));
        }
      }
    }

    if (index === 3) {
      const a = smoothstep(0.12, 0.68, local);
      root.append(
        el('rect', {
          x: 120,
          y: 250,
          width: 480,
          height: 108,
          rx: 20,
          fill: 'var(--bm-brand-a05)',
          opacity: a,
        }),
      );
      txt(root, 360, 300, `σ = ${cycleText(CYCLES)}`, 28, 'var(--bm-accent)', 'middle', a);
      txt(root, 360, 338, '不相交轮换，顺序无关，分解唯一', 14, 'var(--bm-fg-muted)', 'middle', a);
    }
  };

  // ── 第二节：奇偶性与对换个数 ─────────────────────────────
  let svg2: SVGSVGElement | null = null;
  let idx = 0;
  let alt = false;
  let parityRead: ReturnType<typeof readout> | null = null;
  let countRead: ReturnType<typeof readout> | null = null;
  const PERMS4 = allPerms(4);

  const drawParity = (): void => {
    const root = svg2;
    if (!root) return;
    root.replaceChildren();
    const p = PERMS4[idx] ?? PERMS4[0] ?? [1, 2, 3, 4];
    const c = toCycles(p);
    const ts = alt ? altTranspositions(p) : transpositions(p);
    const s = sign(p);

    txt(root, 40, 46, '一个置换，可以写成好几种对换的乘积', 20, 'var(--bm-fg-default)', 'start');
    txt(root, 40, 96, `轮换分解　${cycleText(c)}`, 20, 'var(--bm-accent)', 'start');
    txt(root, 40, 152, alt ? '第二种拆法' : '第一种拆法', 14, 'var(--bm-fg-muted)', 'start');
    const perRow = 4;
    ts.forEach((item, i) => {
      const x = 52 + (i % perRow) * 158;
      const y = 188 + Math.floor(i / perRow) * 76;
      root.append(
        el('rect', {
          x,
          y,
          width: 132,
          height: 58,
          rx: 16,
          fill: 'var(--bm-brand-a05)',
        }),
      );
      txt(root, x + 66, y + 39, `(${item[0]} ${item[1]})`, 20, 'var(--bm-fg-strong)');
    });
    root.append(
      el('rect', {
        x: 40,
        y: 350,
        width: 640,
        height: 58,
        rx: 18,
        fill: s === 1 ? 'var(--bm-brand-a08)' : 'var(--bm-brand-a05)',
      }),
    );
    txt(
      root,
      360,
      389,
      `${transText(ts)}　共 ${ts.length} 个对换　→　${s === 1 ? '偶置换' : '奇置换'}`,
      14,
      'var(--bm-fg-strong)',
    );
    parityRead?.set(s === 1 ? '偶  +1' : '奇  −1');
    countRead?.set(String(ts.length));
  };

  return lesson(
    {
      title: '拆成轮换',
      intro: '两行写法只告诉你每个数去哪，结构藏在箭头里。',
      seconds: SECONDS,
      captions: [
        '这是置换 σ 的两行写法：只看出每个数去哪，看不出结构。',
        '从 1 追下去：$1\\to2\\to3\\to1$，首尾接成一个轮换。',
        '剩下的 $4$ 与 $5$ 互换，再成一个轮换。',
        '$\\sigma=(1\\,2\\,3)(4\\,5)$：不相交轮换唯一，顺序不计。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '置换的轮换分解过程',
        });
        host.append(svg);
        drawDecomposition(0);
      },
      mountPanel(host) {
        card(host, {
          title: '轮换分解',
          body: '从任意元素出发反复作用，回到起点就得到一个轮换；不相交的轮换彼此独立。',
          formula: '\\sigma=(1\\,2\\,3)(4\\,5)',
        });
        hint(host, '看箭头首尾相接处，就是一条轮换；不动点通常省略。');
      },
      update(t) {
        drawDecomposition(t);
      },
    },
    {
      title: '奇偶性不变',
      captions: ['换一种拆法，对换个数的奇偶性不会变。'],
      columns: 1,
      mountFigure(host) {
        svg2 = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '置换的对换分解与奇偶性',
        });
        host.append(svg2);
        drawParity();
      },
      mountPanel(host) {
        card(host, {
          title: '奇偶由对换个数定',
          body: '同一个置换的不同分解，对换个数的奇偶性相同：符号是良定义的同态。',
          formula: '\\operatorname{sgn}(\\sigma)=(-1)^{\\text{对换个数}}',
        });
        toggle(host, {
          label: '换一种分解',
          value: alt,
          onChange(value) {
            alt = value;
            drawParity();
          },
        });
        slider(host, {
          label: 'S₄ 中的置换',
          min: 0,
          max: PERMS4.length - 1,
          step: 1,
          value: idx,
          format: (v) => `第 ${Math.round(v) + 1} 个`,
          onInput(value) {
            idx = Math.round(value);
            drawParity();
          },
        });
        parityRead = readout(host, { label: '奇偶' });
        countRead = readout(host, { label: '对换个数' });
        hint(host, '点开关换拆法，拖滑杆换置换，看对换个数的奇偶变不变。');
        drawParity();
      },
    },
  );
}
