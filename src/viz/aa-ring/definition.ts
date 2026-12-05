/**
 * 环与子环
 *
 * 第一节用方块阵列看分配律为什么成立；
 * 第二节切换模数，在乘法表里亲手找出零因子，区分环与整环。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, toggle } from '../kit/panel';
import { el } from '../svg';
import { distribute, hasZeroDivisor, mod, mulTable, zeroDivisors } from './math';

const SECONDS = [2.6, 3.2, 3.4];
const TIMER = timing(SECONDS);
const ENDS = TIMER.ends;

const W = 720;
const H = 420;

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

function cell(parent: SVGElement, x: number, y: number, size: number, fill: string, opacity = 1): void {
  parent.append(
    el('rect', {
      x,
      y,
      width: size,
      height: size,
      rx: 7,
      fill,
      opacity,
    }),
  );
}

export function createViz() {
  let svg: SVGSVGElement | null = null;

  // 分配律：2·(3+4) 的方块阵列，先合起来再拆开
  const A = 2;
  const B = 3;
  const C = 4;
  const CHECK = distribute(A, B, C, 100);

  const drawDistribute = (t: number): void => {
    const root = svg;
    if (!root) return;
    const { index, local } = phaseOf(t, ENDS);
    root.replaceChildren();

    txt(root, 36, 42, '乘法对加法有分配律', 22, 'var(--bm-fg-default)', 'start');
    txt(root, 36, 80, `${A} × (${B} + ${C}) = ${A} × ${B} + ${A} × ${C}`, 25, 'var(--bm-fg-strong)', 'start');

    const unit = 34;
    const gap = 6;
    const gx = 70;
    const gy = 160;
    const p1 = index === 0 ? smoothstep(0.05, 0.5, local) : 1;
    const p2 = index === 1 ? smoothstep(0.08, 0.62, local) : index === 0 ? 0 : 1;
    const p3 = index === 2 ? smoothstep(0.1, 0.76, local) : index <= 1 ? 0 : 1;

    // 左块：A × B
    for (let i = 0; i < A; i += 1) {
      for (let j = 0; j < B; j += 1) {
        cell(root, gx + j * (unit + gap), gy + i * (unit + gap), unit, 'var(--bm-brand-a24)', p1);
      }
    }
    // 右块：A × C，从 B 列之后开始
    const rightX = gx + (B + 1) * (unit + gap);
    for (let i = 0; i < A; i += 1) {
      for (let j = 0; j < C; j += 1) {
        cell(root, rightX + j * (unit + gap), gy + i * (unit + gap), unit, 'var(--bm-brand-a50)', p2);
      }
    }
    txt(root, gx + (B * (unit + gap)) / 2, gy + A * (unit + gap) + 34, `${A}×${B}=${A * B}`, 17, 'var(--bm-fg-muted)', 'middle', p1);
    txt(root, rightX + (C * (unit + gap)) / 2, gy + A * (unit + gap) + 34, `${A}×${C}=${A * C}`, 17, 'var(--bm-fg-muted)', 'middle', p2);

    if (p3 > 0.01) {
      root.append(
        el('rect', {
          x: 40,
          y: 330,
          width: 640,
          height: 62,
          rx: 20,
          fill: 'var(--bm-brand-a05)',
          opacity: p3,
        }),
      );
      txt(root, 360, 369, `${A}×${B} + ${A}×${C} = ${A * B} + ${A * C} = ${CHECK.rhs}`, 23, 'var(--bm-accent)', 'middle', p3);
    }
  };

  // ── 第二节：零因子 ─────────────────────────────────
  let svg2: SVGSVGElement | null = null;
  let modN = 6;
  let picked: [number, number] | null = null;
  let domainRead: ReturnType<typeof readout> | null = null;
  let zeroRead: ReturnType<typeof readout> | null = null;

  const drawTable = (): void => {
    const root = svg2;
    if (!root) return;
    root.replaceChildren();
    const current = mulTable(modN);
    const zd = zeroDivisors(modN);
    const size = 48;
    const ox = 208;
    const oy = 118;

    txt(root, 36, 46, `在 Z/${modN}Z 的乘法表里找零因子`, 21, 'var(--bm-fg-default)', 'start');
    txt(root, 36, 84, '非零 × 非零 = 0，就踩到了零因子', 16, 'var(--bm-fg-muted)', 'start');

    // 表头
    for (let j = 0; j < modN; j += 1) {
      txt(root, ox + j * size + size / 2, oy - 14, String(j), 14, 'var(--bm-fg-muted)');
      txt(root, ox - 16, oy + j * size + size / 2 + 5, String(j), 14, 'var(--bm-fg-muted)', 'end');
    }
    for (let i = 0; i < modN; i += 1) {
      for (let j = 0; j < modN; j += 1) {
        const value = (current[i] ?? [])[j] ?? 0;
        const isZero = i > 0 && j > 0 && value === 0;
        const isPicked = picked !== null && picked[0] === i && picked[1] === j;
        const fill = isPicked
          ? 'var(--bm-chart-gap)'
          : isZero
            ? 'var(--bm-brand-a24)'
            : value === 0
              ? 'var(--bm-brand-a05)'
              : 'var(--bm-brand-a08)';
        const rect = el('rect', {
          x: ox + j * size + 3,
          y: oy + i * size + 3,
          width: size - 6,
          height: size - 6,
          rx: 9,
          fill,
        });
        rect.style.cursor = 'pointer';
        rect.addEventListener('click', () => {
          picked = [i, j];
          drawTable();
        });
        root.append(rect);
        txt(root, ox + j * size + size / 2, oy + i * size + size / 2 + 5, String(value), 15);
      }
    }
    const ex = 36;
    const ey = 168;
    txt(root, ex, ey, `Z/${modN}Z 乘法表`, 17, 'var(--bm-fg-muted)', 'start');
    txt(root, ex, ey + 34, '点格子看乘积', 14, 'var(--bm-fg-muted)', 'start');
    if (picked) {
      const prod = mod(picked[0] * picked[1], modN);
      txt(root, ex, ey + 80, `${picked[0]} × ${picked[1]} = ${prod}`, 22, 'var(--bm-accent)', 'start');
      txt(root, ex, ey + 112, prod === 0 && picked[0] > 0 && picked[1] > 0 ? '零因子！' : '不是零因子', 16, 'var(--bm-fg-muted)', 'start');
    }
    domainRead?.set(hasZeroDivisor(modN) ? '有零因子' : '无零因子');
    zeroRead?.set(String(zd.length));
  };

  return lesson(
    {
      title: '分配律',
      intro: '环不要求乘法可逆，但乘法必须能分进加号里。',
      seconds: SECONDS,
      captions: [
        `${A}×( ${B}+${C} )：先把 ${B}+${C} 看成一个整体。`,
        `换一种数法：分成 ${A}×${B} 与 ${A}×${C} 两块。`,
        '两种方式数出同样的方块，这就是分配律。',
      ],
      columns: 1,
      mountFigure(host) {
        svg = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '分配律的方块阵列示意',
        });
        host.append(svg);
        drawDistribute(0);
      },
      mountPanel(host) {
        card(host, {
          title: '环的两条运算',
          body: '加法是阿贝尔群，乘法结合，且乘法对加法左右分配；乘法不必交换、不必有单位元。',
          formula: 'a(b+c)=ab+ac,\\quad (a+b)c=ac+bc',
        });
        hint(host, '整数全体 $\\mathbb{Z}$ 是环，偶数全体 $2\\mathbb{Z}$ 是它的子环。');
      },
      update(t) {
        drawDistribute(t);
      },
    },
    {
      title: '整环这道坎',
      captions: ['切换到素数模，零因子就消失了。'],
      columns: 1,
      mountFigure(host) {
        svg2 = el('svg', {
          class: 'viz__plot',
          viewBox: `0 0 ${W} ${H}`,
          role: 'img',
          'aria-label': '模 n 乘法表与零因子',
        });
        host.append(svg2);
        drawTable();
      },
      mountPanel(host) {
        card(host, {
          title: '整环',
          body: '交换、含单位元、且没有零因子的环叫整环。$2\\cdot3=0$ 一旦出现，就不再是整环。',
          formula: 'ab=0\\Rightarrow a=0\\ \\text{或}\\ b=0',
        });
        toggle(host, {
          label: '模数 6 / 模数 5',
          value: false,
          onChange(on) {
            modN = on ? 5 : 6;
            picked = null;
            drawTable();
          },
        });
        domainRead = readout(host, { label: 'Z/nZ' });
        zeroRead = readout(host, { label: '零因子对数' });
        hint(host, '模 $6$ 时 $2\\times3=0$；模 $5$ 是素数，没有非零元素相乘得 $0$。');
        drawTable();
      },
    },
  );
}
