/**
 * 二次曲面主轴化
 *
 * 一句话：二次型 xᵀAx 用特征值对角化 —— 转到特征向量方向，交叉项消失，
 * 方程只剩 λ₁u² + λ₂v² = 1。
 *
 * 第一节（播放，3 幕）：方程带交叉项 2bxy，曲线是斜的；坐标轴连续转到
 *   主轴方向，新系下的交叉项系数一路降到 0。
 * 第二节（交互）：拖交叉项 b，实时看特征值、主轴角、曲线类型（椭圆/双曲线）
 *   与标准形方程一起变。
 */
import { deg, fmt, lerp, smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Plot, type Point } from '../kit/plot';
import { crossTerm, curveKind, eigen2x2, quadricCurves, type V2 } from './math';

const DOMAIN = 2.5;
/** 叙事固定的矩阵：a = 3, c = 1，交叉项 b = 0.9 —— 一个明显倾斜的椭圆 */
const A_FIX = 3;
const B_FIX = 0.9;
const C_FIX = 1;

const AXIS_LEN = 2.3;
const OUTLINE = 'var(--bm-chart-outline)';

const KIND_TEXT: Record<string, string> = {
  ellipse: '椭圆（λ₁λ₂ > 0）',
  hyperbola: '双曲线（λ₁λ₂ < 0）',
  degenerate: '退化（λ₁λ₂ ≈ 0）',
};

/** 画一组折线（椭圆一条，双曲线可能两三支） */
function drawCurves(p: Plot, lines: readonly (readonly V2[])[], color: string): void {
  for (const line of lines) {
    if (line.length < 2) continue;
    p.curve(line as readonly Point[], { color, width: 2.6 });
  }
}

export function createViz() {
  /* ── 第一节：坐标轴转向主轴 ── */
  let plotA: Plot | null = null;
  let phaseA: Phase = { index: 0, local: 0 };
  let crossRead: ReturnType<typeof readout> | null = null;
  let eigRead: ReturnType<typeof readout> | null = null;
  let angleRead: ReturnType<typeof readout> | null = null;

  const fix = eigen2x2(A_FIX, B_FIX, C_FIX);
  const FIXED_LINES = quadricCurves(A_FIX, B_FIX, C_FIX);

  const drawA = (next: Phase): void => {
    phaseA = next;
    const p = plotA;
    if (!p) return;
    const theta =
      next.index === 0
        ? 0
        : next.index === 1
          ? lerp(0, fix.theta, smoothstep(0, 1, next.local))
          : fix.theta;

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });
    drawCurves(p, FIXED_LINES, 'var(--bm-chart-line)');

    // 新坐标轴 (u, v)：随幕转动，虚线区别于旧轴
    const cu = Math.cos(theta);
    const su = Math.sin(theta);
    const dirs: ReadonlyArray<readonly [string, number, number]> = [
      ['u', cu, su],
      ['v', -su, cu],
    ];
    for (const [name, dx, dy] of dirs) {
      p.segment([-dx * AXIS_LEN, -dy * AXIS_LEN], [dx * AXIS_LEN, dy * AXIS_LEN], {
        color: OUTLINE,
        width: 1.5,
        dash: '6 5',
        opacity: 0.9,
      });
      p.text(dx * (AXIS_LEN + 0.18), dy * (AXIS_LEN + 0.18), name, {
        anchor: 'middle',
        size: 12,
        color: 'var(--bm-fg-muted)',
      });
    }

    const cross = crossTerm(A_FIX, B_FIX, C_FIX, theta);
    crossRead?.set(`2b′ = ${fmt(2 * cross, 3)}`);
    eigRead?.set(`λ₁=${fmt(fix.l1, 3)}　λ₂=${fmt(fix.l2, 3)}`);
    angleRead?.set(`${fmt(deg(theta), 1)}°`);
  };

  /* ── 第二节：拖动交叉项 b ── */
  let plotB: Plot | null = null;
  let bVal = B_FIX;
  let eigReadB: ReturnType<typeof readout> | null = null;
  let angleReadB: ReturnType<typeof readout> | null = null;
  let kindRead: ReturnType<typeof readout> | null = null;
  let formRead: ReturnType<typeof readout> | null = null;

  const drawB = (): void => {
    const p = plotB;
    if (!p) return;
    const { l1, l2, theta } = eigen2x2(A_FIX, bVal, C_FIX);
    const lines = quadricCurves(A_FIX, bVal, C_FIX);

    p.clear();
    p.axes({ xLabel: 'x', yLabel: 'y' });
    drawCurves(p, lines, 'var(--bm-chart-line)');

    // 两条主轴方向（过原点，双向延长）
    const dirs: ReadonlyArray<readonly [number, number]> = [
      [Math.cos(theta), Math.sin(theta)],
      [-Math.sin(theta), Math.cos(theta)],
    ];
    const showAxis = curveKind(A_FIX, bVal, C_FIX) !== 'degenerate';
    dirs.forEach(([dx, dy], i) => {
      p.segment([-dx * AXIS_LEN, -dy * AXIS_LEN], [dx * AXIS_LEN, dy * AXIS_LEN], {
        color: OUTLINE,
        width: 1.4,
        dash: '6 5',
        opacity: 0.85,
      });
      if (showAxis) {
        p.text(dx * (AXIS_LEN + 0.18), dy * (AXIS_LEN + 0.18), i === 0 ? 'λ₁' : 'λ₂', {
          anchor: 'middle',
          size: 12,
          color: 'var(--bm-fg-muted)',
        });
      }
    });

    eigReadB?.set(`λ₁=${fmt(l1, 3)}　λ₂=${fmt(l2, 3)}`);
    angleReadB?.set(`${fmt(deg(theta), 1)}°`);
    kindRead?.set(KIND_TEXT[curveKind(A_FIX, bVal, C_FIX)]);
    formRead?.set(`${fmt(l1, 3)}u² + (${fmt(l2, 3)})v² = 1`);
  };

  return lesson(
    {
      title: '把坐标轴转到主轴上',
      intro: '二次型里的交叉项让曲线斜着，转到特征向量方向它就消失了。',
      seconds: [3.2, 3.8, 3.2],
      captions: [
        '方程带着交叉项 $2bxy$，曲线看起来是斜的。',
        '把坐标轴转向特征向量，新系下的交叉项一路减小。',
        '到位时只剩 $\\lambda_1 u^2+\\lambda_2 v^2=1$。',
      ],
      pauseAtSegments: [0],
      columns: 1,
      mountFigure(host) {
        plotA = new Plot(host, { xDomain: [-DOMAIN, DOMAIN], yDomain: [-DOMAIN, DOMAIN], equal: true });
        plotA.svg.setAttribute('aria-label', '坐标轴旋转到主轴使交叉项消失');
        drawA(phaseA);
      },
      mountPanel(host) {
        crossRead = readout(host, { label: '新系交叉项', value: '2b′ = 1.800' });
        eigRead = readout(host, { label: '特征值' });
        angleRead = readout(host, { label: '主轴角' });
        card(host, {
          title: '主轴定理',
          body: '对称矩阵可正交对角化：$x^{\\mathsf T}Ax=\\lambda_1 u^2+\\lambda_2 v^2$，特征向量即主轴方向。',
          formula: '\\tan 2\\theta=\\frac{2b}{a-c}',
        });
      },
      update(_t, phase) {
        drawA(phase);
      },
    },
    {
      title: '拖动交叉项看特征值',
      intro: '特征值与曲线类型由交叉项决定，拖一拖看它们怎么动。',
      seconds: [],
      captions: ['拖 b：特征值、主轴角与曲线类型（椭圆/双曲线）一起变。'],
      columns: 1,
      mountFigure(host) {
        plotB = new Plot(host, { xDomain: [-DOMAIN, DOMAIN], yDomain: [-DOMAIN, DOMAIN], equal: true });
        plotB.svg.setAttribute('aria-label', '二次型主轴化：特征值与主轴方向');
        drawB();
      },
      mountPanel(host) {
        slider(host, {
          label: '交叉项 b',
          min: -1.6,
          max: 1.6,
          step: 0.02,
          value: bVal,
          format: (v) => fmt(v, 2),
          onInput(value) {
            bVal = value;
            drawB();
          },
        });
        eigReadB = readout(host, { label: '特征值', value: 'λ₁=—　λ₂=—' });
        angleReadB = readout(host, { label: '主轴角' });
        kindRead = readout(host, { label: '曲线类型', value: KIND_TEXT.ellipse });
        formRead = readout(host, { label: '标准形', value: '—' });
        hint(host, 'λ₁ 与 λ₂ 同号得椭圆，异号得双曲线；b = ±√(ac) 时退化。');
      },
      update() {
        drawB();
      },
    },
  );
}
