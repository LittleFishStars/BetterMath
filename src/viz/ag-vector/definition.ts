/**
 * 向量及线性运算
 *
 * 一句话：向量没有固定起点，加法是「把一条边接到另一条边的终点上」——
 * 两种接法落到同一个点，所以 $\vec a+\vec b=\vec b+\vec a$；
 * 而按任意实数 $(s,t)$ 伸缩再相加，就是**线性组合**。
 *
 * 第一节（平面、可拖）：
 *   ① 只有 $\vec a$：加法还没有第二个向量；
 *   ② $\vec b$ 从原点平移到 $\vec a$ 的终点，闭合出平行四边形，读出 $\vec a+\vec b$；
 *   ③ 换个走法：先 $\vec b$ 再 $\vec a$，落点不变 —— 交换律；
 *   ④ 数乘 $k\vec a$ 只在一条直线上滑动。
 * 第二节（三维、可拖）：$s\vec a+t\vec b$ 铺满的是一张过原点的平面。
 */
import { lerp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, legend, readout, slider } from '../kit/panel';
import { Plot } from '../kit/plot';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  add,
  combo3,
  fmt,
  parallelogramFrame,
  scale,
  tuple,
  type V2,
} from './math';

const TIMER_A = timing([3.2, 4.6, 4.4, 3.8]);
const TIMER_B = timing([3.6, 4.4]);

const A0: V2 = [2.2, 1.0];
const B0: V2 = [-0.7, 2.0];

/** 数乘幕：k 从 0.3 滑到 2.6，再回到 1 */
const kAt = (local: number): number =>
  local < 0.5
    ? lerp(0.3, 2.6, smoothstep(0, 1, local / 0.5))
    : lerp(2.6, 1, smoothstep(0, 1, (local - 0.5) / 0.5));

/**
 * 拖拽换算：屏幕像素 → 世界坐标。
 * Plot 只公开正向映射 sx/sy，这里按同一套线性映射反推，避免给公共文件加方法。
 */
function worldAt(plot: Plot, px: number, py: number): V2 {
  const [x0, x1] = plot.xRange;
  const [y0, y1] = plot.yRange;
  const left = 56;
  const right = plot.width - 40;
  const top = 34;
  const bottom = plot.height - 40;
  const x = x0 + ((px - left) / (right - left || 1)) * (x1 - x0);
  const y = y0 + ((bottom - py) / (bottom - top || 1)) * (y1 - y0);
  return [x, y];
}

/** 加法的折线：原点 → a → a+b → b → 原点，按比例截断，避免「整段跳出」 */
function partialLoop(a: V2, b: V2, p: number): V2[] {
  const pts: V2[] = [[0, 0], a, add(a, b), b, [0, 0]];
  const total = 4;
  const upto = Math.max(0, Math.min(1, p)) * total;
  const out: V2[] = [pts[0]];
  for (let i = 0; i < total; i += 1) {
    const frac = Math.max(0, Math.min(1, upto - i));
    if (frac <= 0) break;
    out.push([
      lerp(pts[i][0], pts[i + 1][0], frac),
      lerp(pts[i][1], pts[i + 1][1], frac),
    ]);
  }
  return out;
}

export function createViz() {
  // ── 第一节：平行四边形 ──────────────────────────────────
  let plotA: Plot | null = null;
  let lastA = 0;
  let a: V2 = A0;
  let b: V2 = B0;
  let readSum: ReturnType<typeof readout> | null = null;
  let readK: ReturnType<typeof readout> | null = null;

  const drawA = (t: number): void => {
    lastA = t;
    const plot = plotA;
    if (!plot) return;
    const { index, local } = phaseOf(t, TIMER_A.ends);

    plot.clear();
    plot.axes({ grid: false, arrows: true, xTicks: 4, yTicks: 4, labels: false });

    // 第一、二幕：b 的平移副本随进度接上 a 的终点
    const shift = index === 0 ? 0 : index === 1 ? smoothstep(0.05, 0.9, local) : 1;
    const frame = parallelogramFrame(a, b, shift);

    // 平行四边形：还没闭合时画边，闭合后填充成面
    if (shift > 0.9) {
      plot.area([frame.edges[0][0], frame.edges[0][1], frame.shiftEnd, frame.edges[1][1]], {
        fill: 'var(--bm-chart-area)',
      });
    }
    for (const [from, to] of frame.edges) {
      plot.segment(from, to, { color: 'var(--bm-fg-a22)', width: 1.4, dash: '5 5' });
    }

    // 平移中的 b：虚线原位置 + 实线当前位置
    if (index === 1 && shift < 0.999) {
      plot.segment([0, 0], b, { color: 'var(--bm-chart-outline)', width: 1.6, dash: '4 5', opacity: 0.8 });
      plot.arrow(frame.shiftStart, frame.shiftEnd, { color: 'var(--bm-accent)', width: 2.6 });
    }

    // 第三幕：先 b 再 a 的另一条走法
    if (index === 2) {
      const p = smoothstep(0.05, 0.95, local);
      plot.curve(partialLoop(b, a, p), {
        color: 'var(--bm-chart-outline)',
        width: 2.2,
        dash: '6 4',
      });
    }

    // 数乘幕：k·a 在 a 所在直线上滑动
    if (index === 3) {
      const k = kAt(local);
      plot.segment(scale(a, -0.6), scale(a, 3.2), {
        color: 'var(--bm-fg-a22)',
        width: 1.2,
        dash: '3 6',
      });
      plot.arrow([0, 0], scale(a, k), { color: 'var(--bm-accent)', width: 3 });
      plot.dot(scale(a, k)[0], scale(a, k)[1], { r: 4, fill: 'var(--bm-chart-dot)' });
      plot.text(scale(a, k)[0] * 1.06, scale(a, k)[1] * 1.06 + 0.12, `${fmt(k)}a`, {
        anchor: 'start',
        size: 13,
        color: 'var(--bm-accent)',
      });
      readK?.set(fmt(k, 2));
    } else {
      readK?.set('—');
    }

    // 两个向量与和
    plot.arrow([0, 0], a, { color: 'var(--bm-accent)', width: 2.8 });
    plot.text(a[0] * 0.92, a[1] * 0.92 + 0.14, 'a', { anchor: 'end', size: 14, color: 'var(--bm-accent)' });

    const bAlpha = index === 0 ? smoothstep(0.1, 0.6, local) : 1;
    plot.arrow([0, 0], b, { color: 'var(--bm-chart-line)', width: 2.6, opacity: bAlpha });
    plot.text(b[0] * 0.9 - 0.05, b[1] * 0.9 + 0.14, 'b', {
      anchor: 'end',
      size: 14,
      color: 'var(--bm-chart-line)',
    });

    if (index >= 1) {
      const sum = add(a, b);
      const sumAlpha = index === 1 ? smoothstep(0.6, 1, local) : 1;
      plot.arrow([0, 0], sum, { color: 'var(--bm-fg-strong)', width: 3.2, opacity: sumAlpha });
      plot.text(sum[0] * 0.62, sum[1] * 0.62 + 0.16, 'a + b', {
        anchor: 'middle',
        size: 13,
        color: 'var(--bm-fg-strong)',
      });
      if (index >= 2) {
        plot.dot(sum[0], sum[1], { r: 5, fill: 'var(--bm-fg-strong)' });
        plot.text(sum[0] + 0.18, sum[1] - 0.28, '两条走法同一落点', {
          anchor: 'start',
          size: 12,
          color: 'var(--bm-fg-muted)',
        });
      }
      readSum?.set(tuple(sum));
    } else {
      readSum?.set('—');
    }

    plot.textAt(16, 24, '拖动 a、b 的端点', { size: 12, color: 'var(--bm-fg-muted)' });
  };

  const onDragA = (event: PointerEvent): void => {
    const plot = plotA;
    if (!plot) return;
    const box = plot.svg.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * plot.width;
    const py = ((event.clientY - box.top) / box.height) * plot.height;
    const [nx, ny] = worldAt(plot, px, py);
    const { index } = phaseOf(lastA, TIMER_A.ends);
    const clampV = (v: V2): V2 => [
      Math.max(-3, Math.min(3, v[0])),
      Math.max(-3, Math.min(3, v[1])),
    ];
    const target = clampV([nx, ny]);
    if (index === 0 || index === 3) a = target;
    else b = target;
    drawA(lastA);
  };

  // ── 第二节：线性组合铺满一张平面 ─────────────────────────
  let sceneB: Scene3D | null = null;
  let lastB = 0;
  let s = 0.7;
  let tt = 0.6;
  let readCombo: ReturnType<typeof readout> | null = null;

  const a3 = [2, 0.4, 0.2] as const;
  const b3 = [0.3, 1.9, 0.5] as const;

  const drawB = (t: number): void => {
    lastB = t;
    const view = sceneB;
    if (!view) return;
    const { index, local } = phaseOf(t, TIMER_B.ends);

    const p = index === 0 ? smoothstep(0.1, 0.95, local) : 1;
    const coeff = index === 0 ? p : 1;
    const sv = s * coeff;
    const tv = tt * coeff;

    view.begin();

    // 第一幕：s·a + t·b 这一根
    const w = combo3(a3, b3, sv, tv);
    view.arrow([0, 0, 0], a3, { color: PALETTE.accent, width: 2.6 });
    view.arrow([0, 0, 0], b3, { color: PALETTE.line, width: 2.4 });
    view.arrow([0, 0, 0], w, { color: PALETTE.strong, width: 3 });
    view.label([a3[0] * 0.95, a3[1] * 0.95, a3[2]], 'a', { size: 13, color: PALETTE.accent });
    view.label([b3[0] * 0.9, b3[1] * 0.9, b3[2] + 0.15], 'b', { size: 13, color: PALETTE.line });

    // 第二幕：s、t 在 [-1.5, 1.5] 里扫，端点铺满那张过原点的平面
    if (index >= 1) {
      const fade = smoothstep(0.1, 0.9, local);
      const step = 0.5;
      for (let i = -3; i <= 3; i += 1) {
        for (let j = -3; j <= 3; j += 1) {
          const q = combo3(a3, b3, i * step, j * step);
          view.point(q, { color: PALETTE.accentSoft, radius: 1.9 * fade + 0.4 });
        }
      }
      view.polygon(
        [
          combo3(a3, b3, -1.5, -1.5),
          combo3(a3, b3, 1.5, -1.5),
          combo3(a3, b3, 1.5, 1.5),
          combo3(a3, b3, -1.5, 1.5),
        ],
        { fill: PALETTE.accent, alpha: 0.1 * fade, outline: PALETTE.muted, outlineDash: '5 5', outlineAlpha: 0.8 * fade },
      );
      view.arrow([0, 0, 0], w, { color: PALETTE.strong, width: 3 });
      // 分解：先走 s·a，再走 t·b
      view.curve(
        [
          [0, 0, 0],
          [a3[0] * sv, a3[1] * sv, a3[2] * sv],
          w,
        ],
        {
          color: PALETTE.strong,
          width: 1.4,
          dash: '5 4',
          opacity: 0.8,
        },
      );
    }

    view.end();
    readCombo?.set(`(${fmt(w[0], 2)}, ${fmt(w[1], 2)}, ${fmt(w[2], 2)})`);
  };

  return lesson(
    {
      title: '平行四边形法则',
      intro: '向量没有固定起点。把 $\\vec b$ 挪到 $\\vec a$ 的终点上，加法就出现了。',
      seconds: [3.2, 4.6, 4.4, 3.8],
      captions: [
        '先只有一个向量 $\\vec a$：加法还缺第二个向量。',
        '把 $\\vec b$ 平移到 $\\vec a$ 的终点，第四边自动闭合。',
        '先走 $\\vec b$ 再走 $\\vec a$，落点一模一样：加法可交换。',
        '数乘 $k\\vec a$ 只在一条直线上滑动，长度伸缩 $|k|$ 倍。',
      ],
      pauseAtSegments: [1, 2],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, {
          width: 760,
          height: 470,
          xDomain: [-3.6, 3.6],
          yDomain: [-3.2, 3.2],
          padding: [34, 40, 40, 56],
        });
        // 拖动：在图上按住就能改 a 或 b 的端点
        const svg = plotA.svg;
        svg.style.cursor = 'grab';
        svg.style.touchAction = 'none';
        let dragging = false;
        svg.addEventListener('pointerdown', (event) => {
          dragging = true;
          svg.setPointerCapture(event.pointerId);
          svg.style.cursor = 'grabbing';
          onDragA(event);
        });
        svg.addEventListener('pointermove', (event) => {
          if (dragging) onDragA(event);
        });
        const stop = (event: PointerEvent): void => {
          dragging = false;
          svg.style.cursor = 'grab';
          if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
        };
        svg.addEventListener('pointerup', stop);
        svg.addEventListener('pointercancel', stop);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', '平行四边形法则：向量 a、b 与它们的和');
        drawA(0);
      },
      mountPanel(host) {
        readSum = readout(host, { label: 'a + b', hint: '坐标相加' });
        readK = readout(host, { label: '数乘系数 k' });
        legend(host, [
          { color: 'var(--bm-accent)', label: 'a' },
          { color: 'var(--bm-chart-line)', label: 'b' },
          { color: 'var(--bm-fg-strong)', label: 'a + b' },
        ]);
        hint(host, '在图上按住拖动：第一、四幕改 $\\vec a$，第二、三幕改 $\\vec b$。');
      },
      update(t) {
        drawA(t);
      },
    },
    {
      title: '线性组合',
      intro: '让系数 $s,t$ 取遍实数，$s\\vec a+t\\vec b$ 会跑出什么？',
      seconds: [3.6, 4.4],
      captions: [
        '一根向量：$s\\vec a+t\\vec b$ 就是两条斜边接起来的那条。',
        '系数取遍实数，端点铺满过原点的整张平面。',
      ],
      columns: 1,
      mountFigure(host) {
        const box = document.createElement('div');
        box.style.width = '100%';
        box.style.aspectRatio = '16 / 11';
        host.append(box);
        sceneB = new Scene3D(box, {
          yaw: -0.66,
          pitch: 0.42,
          padding: 0.18,
          label: '线性组合 s·a + t·b 铺满一张过原点的平面',
        });
        sceneB.onChange = () => drawB(lastB);
        drawB(0);
        return () => {
          sceneB?.destroy();
          sceneB = null;
        };
      },
      mountPanel(host) {
        slider(host, {
          label: '系数 s',
          min: -1.5,
          max: 1.5,
          step: 0.05,
          value: s,
          format: (v) => v.toFixed(2),
          onInput(value) {
            s = value;
            drawB(lastB);
          },
        });
        slider(host, {
          label: '系数 t',
          min: -1.5,
          max: 1.5,
          step: 0.05,
          value: tt,
          format: (v) => v.toFixed(2),
          onInput(value) {
            tt = value;
            drawB(lastB);
          },
        });
        readCombo = readout(host, { label: 's·a + t·b' });
        hint(host, '只要 $\\vec a,\\vec b$ 不共线，这两个系数就能唯一定出平面上任意一点。');
      },
      update(t) {
        drawB(t);
      },
    },
  );
}
