/**
 * 实对称矩阵的正交对角化
 *
 * 一句话：二次型 xᵀAx = c 的图像是「斜着」的椭圆，它的两根主轴
 * 正好是 A 的特征向量方向 —— 转到主轴上看，A 就对角化了。
 *
 * 第一节走「斜椭圆 → 找主轴 → 转正 → 对角阵」；
 * 第二节把矩阵交给读者，拖元素看主轴与特征值同步变化。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { eigen, ellipsePoints, rotate, type Mat2 } from './math';

const A: Mat2 = { a: 3, b: 1, c: 1, d: 3 };
const C = 4; // 二次型 = 4
const E = eigen(A); // λ₁=4, λ₂=2

const SECONDS = [2.8, 3.6, 3.2];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;

function toPoint(v: { x: number; y: number }): [number, number] {
  return [v.x, v.y];
}

export function createViz() {
  // ── 第一节：走一遍 ───────────────────────────────────
  let plot: Plot | null = null;
  let readL1: ReturnType<typeof readout> | null = null;
  let readL2: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, T_ENDS);

    const showAxes = index === 1 ? smoothstep(0.2, 0.7, local) : index >= 2 ? 1 : 0;
    // 第三幕：把椭圆转到主轴（转 -theta 角）
    const turn = index === 2 ? smoothstep(0.15, 0.8, local) : 0;

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 椭圆：第三幕随 turn 旋转
    const ellipse = ellipsePoints(A, C);
    const placed = ellipse.map((v) => (turn > 0 ? rotate(v, -E.theta * turn) : v));
    p.curve(placed.map(toPoint), { color: 'var(--bm-chart-line)', width: 3 });

    // 主轴（特征向量方向）
    if (showAxes > 0.02) {
      const scale = Math.sqrt(C / E.l1); // λ₁ 主轴半长
      const v1 = turn > 0 ? rotate({ x: E.v1.x, y: E.v1.y }, -E.theta * turn) : E.v1;
      const v2 = turn > 0 ? rotate({ x: E.v2.x, y: E.v2.y }, -E.theta * turn) : E.v2;
      const s2 = Math.sqrt(C / E.l2);
      p.segment([-v1.x * scale, -v1.y * scale], [v1.x * scale, v1.y * scale], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '6 5',
        opacity: showAxes,
      });
      p.segment([-v2.x * s2, -v2.y * s2], [v2.x * s2, v2.y * s2], {
        color: 'var(--bm-chart-outline)',
        width: 1.8,
        dash: '6 5',
        opacity: showAxes,
      });
      if (showAxes > 0.5) {
        p.text(v1.x * scale * 1.15, v1.y * scale * 1.15, 'v₁', { anchor: 'middle', size: 13, color: 'var(--bm-accent)' });
        p.text(v2.x * s2 * 1.15, v2.y * s2 * 1.15, 'v₂', { anchor: 'middle', size: 13, color: 'var(--bm-fg-strong)' });
      }
    }

    if (readL1) readL1.set(`λ₁ = ${E.l1.toFixed(1)}`);
    if (readL2) readL2.set(`λ₂ = ${E.l2.toFixed(1)}`);
  };

  // ── 第二节：交互 ─────────────────────────────────────
  let free: Plot | null = null;
  const params = { a: 3, b: 1, d: 3 };
  let freeL1: ReturnType<typeof readout> | null = null;
  let freeL2: ReturnType<typeof readout> | null = null;

  const drawFree = (): void => {
    const p = free;
    if (!p) return;
    const m: Mat2 = { a: params.a, b: params.b, c: params.b, d: params.d };
    const e = eigen(m);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    const ellipse = ellipsePoints(m, C);
    p.curve(ellipse.map(toPoint), { color: 'var(--bm-chart-line)', width: 3 });

    const scale = Math.sqrt(C / Math.max(0.1, e.l1));
    const s2 = Math.sqrt(C / Math.max(0.1, e.l2));
    p.segment([-e.v1.x * scale, -e.v1.y * scale], [e.v1.x * scale, e.v1.y * scale], {
      color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5',
    });
    p.segment([-e.v2.x * s2, -e.v2.y * s2], [e.v2.x * s2, e.v2.y * s2], {
      color: 'var(--bm-chart-outline)', width: 1.8, dash: '6 5',
    });

    if (freeL1) freeL1.set(`λ₁ = ${e.l1.toFixed(2)}`);
    if (freeL2) freeL2.set(`λ₂ = ${e.l2.toFixed(2)}`);
  };

  return lesson(
    {
      title: '斜椭圆的两根主轴',
      intro: '二次型 3x² + 2xy + 3y² = 4 画出一个斜着的椭圆。它的主轴在哪？',
      seconds: SECONDS,
      captions: [
        '椭圆是斜的：主轴不沿着坐标轴。',
        '主轴就是特征向量方向：一个半轴长 √(4/λ₁)，另一个 √(4/λ₂)。',
        '转到主轴上看，椭圆变正 —— 矩阵被正交对角化。',
      ],
      pauseAtSegments: [1],
      columns: { count: 1, min: 320 },
      mountFigure(host) {
        plot = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: '主轴定理',
          body: '实对称矩阵特征向量正交，转到这组基上就是对角的。',
          formula: 'A=\\begin{pmatrix}3&1\\\\1&3\\end{pmatrix},\\quad \\Lambda=\\begin{pmatrix}4&0\\\\0&2\\end{pmatrix}',
        });
        readL1 = readout(host, { label: 'λ₁（长轴方向）' });
        readL2 = readout(host, { label: 'λ₂（短轴方向）' });
        hint(host, '半轴长 $\\sqrt{c/\\lambda}$：λ 越小轴越长。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '自己调一个对称矩阵',
      captions: ['拖动 a、b、d：椭圆、主轴与特征值同步变化。'],
      columns: 1,
      mountFigure(host) {
        free = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-2.4, 2.4],
          yDomain: [-2.4, 2.4],
          equal: true,
        });
        drawFree();
      },
      mountPanel(host) {
        freeL1 = readout(host, { label: 'λ₁' });
        freeL2 = readout(host, { label: 'λ₂' });
        slider(host, {
          label: 'a（左上/右下）', min: 1, max: 6, step: 0.1, value: params.a,
          onInput(value) {
            params.a = value;
            params.d = value;
            drawFree();
          },
        });
        slider(host, {
          label: 'b（副对角）', min: -2, max: 2, step: 0.05, value: params.b,
          onInput(value) {
            params.b = value;
            drawFree();
          },
        });
        hint(host, '当 b=0 时主轴就是坐标轴，矩阵已经对角。');
        drawFree();
      },
    },
  );
}
