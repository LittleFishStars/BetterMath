/**
 * 正交变换与正交矩阵
 *
 * 一句话：旋转与反射都保持长度和夹角不变 —— 一个图形变换前后形状完全一样，
 * 只是位置或朝向变了。这样的变换对应正交矩阵 QᵀQ = I。
 *
 * 交互页：拖角度 + 切换旋转/反射，看小房子形状如何保持不变；
 * 右侧实时读矩阵、行列式与「长度是否不变」。
 */
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { badge, card, hint, readout, slider, toggle } from '../kit/panel';
import { preloadMath, renderMathBlock } from '../math-text';
import { angleBetween, apply, norm, reflectionMatrix, rotationMatrix, type Vec2 } from './math';

// 一个「小房子」：由若干顶点围成的封闭折线，变换后形状保持不变一目了然
const HOUSE: readonly Vec2[] = [
  { x: -1.5, y: -1 },
  { x: -1.5, y: 0.6 },
  { x: 0, y: 1.6 },
  { x: 1.5, y: 0.6 },
  { x: 1.5, y: -1 },
  { x: -1.5, y: -1 },
];

function toPoint(v: Vec2): [number, number] {
  return [v.x, v.y];
}

export function createViz() {
  let plot: Plot | null = null;
  let mode: 'rotate' | 'reflect' = 'rotate';
  let theta = 0.6; // 旋转角 / 反射轴倾角

  let matrixBox: HTMLElement | null = null;
  let readDet: ReturnType<typeof readout> | null = null;
  let readLength: ReturnType<typeof readout> | null = null;
  let readAngle: ReturnType<typeof readout> | null = null;
  let modeBadge: HTMLElement | null = null;

  const draw = (): void => {
    const p = plot;
    if (!p) return;

    const m = mode === 'rotate' ? rotationMatrix(theta) : reflectionMatrix(theta);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // 原房子：淡色
    p.curve(HOUSE.map(toPoint), { color: 'var(--bm-chart-outline)', width: 2, dash: '6 4', opacity: 0.55 });

    // 变换后的房子：实色
    const transformed = HOUSE.map((v) => apply(m, v));
    p.curve(transformed.map(toPoint), { color: 'var(--bm-chart-line)', width: 3 });

    // 反射轴（仅反射模式）
    if (mode === 'reflect') {
      const dir = { x: Math.cos(theta), y: Math.sin(theta) };
      p.segment([-dir.x * 2.4, -dir.y * 2.4], [dir.x * 2.4, dir.y * 2.4], {
        color: 'var(--bm-chart-gap)',
        width: 1.6,
        dash: '5 4',
      });
      p.text(dir.x * 2.2, dir.y * 2.2 + 0.3, '反射轴', { anchor: 'middle', size: 12, color: 'var(--bm-fg-muted)' });
    }

    // 读矩阵（用 KaTeX 渲染）
    if (matrixBox) {
      matrixBox.innerHTML = renderMathBlock(
        `Q=\\begin{pmatrix}${m.a.toFixed(2)} & ${m.b.toFixed(2)}\\\\ ${m.c.toFixed(2)} & ${m.d.toFixed(2)}\\end{pmatrix}`,
      );
    }
    if (readDet) readDet.set(mode === 'rotate' ? '+1' : '−1');
    if (readLength) {
      // 取房子第一段边的长度，变换前后比较
      const before = norm({ x: HOUSE[1].x - HOUSE[0].x, y: HOUSE[1].y - HOUSE[0].y });
      const after = norm({ x: transformed[1].x - transformed[0].x, y: transformed[1].y - transformed[0].y });
      readLength.set(`${before.toFixed(2)} → ${after.toFixed(2)}`);
    }
    if (readAngle) {
      // 房子两条边（第 1 边与第 2 边）的夹角，变换前后比较
      const e1 = { x: HOUSE[1].x - HOUSE[0].x, y: HOUSE[1].y - HOUSE[0].y };
      const e2 = { x: HOUSE[2].x - HOUSE[1].x, y: HOUSE[2].y - HOUSE[1].y };
      const t1 = { x: transformed[1].x - transformed[0].x, y: transformed[1].y - transformed[0].y };
      const t2 = { x: transformed[2].x - transformed[1].x, y: transformed[2].y - transformed[1].y };
      const before = angleBetween(e1, e2);
      const after = angleBetween(t1, t2);
      readAngle.set(`${((before * 180) / Math.PI).toFixed(1)}° → ${((after * 180) / Math.PI).toFixed(1)}°`);
    }
    if (modeBadge) modeBadge.textContent = mode === 'rotate' ? '旋转' : '反射';
  };

  return lesson({
    title: '形状不变，只是挪了',
    intro: '旋转和反射都「刚体」：变换前后，图形的边长、夹角一个都不变。',
    captions: ['拖动角度、切换旋转/反射：虚线是原房子，实色是变换后的。边长和夹角两个读数前后不变 —— 这就是正交变换：只挪位置或翻面，形状不动。行列式 +1 是旋转，−1 是反射。'],
    columns: 1,
    mountFigure(host) {
      plot = new Plot(host, {
        width: 620,
        height: 620,
        xDomain: [-2.6, 2.6],
        yDomain: [-2.6, 2.6],
        equal: true,
      });
      draw();
    },
    mountPanel(host) {
      card(host, {
        title: '正交矩阵',
        body: '列向量两两正交且都是单位向量，等价于 $Q^\\top Q = I$。',
        formula: 'Q^{\\top}Q = I,\\quad \\det Q = \\pm 1',
      });

      slider(host, {
        label: mode === 'rotate' ? '旋转角 θ' : '反射轴倾角 φ',
        min: 0,
        max: 6.28,
        step: 0.01,
        value: theta,
        format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
        onInput(value) {
          theta = value;
          draw();
        },
      });

      toggle(host, {
        label: '切换到反射',
        value: false,
        onChange(value) {
          mode = value ? 'reflect' : 'rotate';
          draw();
        },
      });

      modeBadge = badge(host, 'accent');
      modeBadge.textContent = '旋转';
      // 矩阵读数：用独立公式块，KaTeX 到货后补渲染
      const matrixLabel = document.createElement('div');
      matrixLabel.className = 'kit-readout__label';
      matrixLabel.textContent = '矩阵 Q';
      host.append(matrixLabel);
      matrixBox = document.createElement('div');
      matrixBox.className = 'kit-card__formula';
      host.append(matrixBox);
      void preloadMath().then(() => draw());
      readDet = readout(host, { label: 'det Q' });
      readLength = readout(host, { label: '边长（前 → 后）' });
      readAngle = readout(host, { label: '夹角（前 → 后）' });
      hint(host, '切换旋转 / 反射并拖角度，盯住「边长」和「夹角」两行的前后数字 —— 它们应该始终相等。');
      draw();
    },
    update() {
      draw();
    },
  });
}
