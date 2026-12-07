/**
 * 内积与标准正交基（Gram–Schmidt 正交化）
 *
 * 一句话：从两个斜向量出发，第二个向量「减去它在第一个方向上的投影分量」，
 * 剩下的部分就与第一个垂直 —— 重复这一招就得到两两正交的基。
 *
 * 第一节用固定例子走「斜向量 → 减投影 → 正交 → 归一」；
 * 第二节把两个向量交给读者拖，实时看投影与残差。
 */
import { phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { Plot } from '../kit/plot';
import { card, hint, readout, slider } from '../kit/panel';
import { gramSchmidt, project, projectionCoeff, type Vec2 } from './math';

const U1: Vec2 = { x: 3, y: 1 };
const U2: Vec2 = { x: 1, y: 2 };

const SECONDS = [2.6, 4.2, 2.8];
const TIMER = timing(SECONDS);
const T_ENDS = TIMER.ends;


export function createViz() {
  // ── 第一节：固定例子 ──────────────────────────────────
  let plot: Plot | null = null;
  let readDot: ReturnType<typeof readout> | null = null;

  const draw = (t: number): void => {
    const p = plot;
    if (!p) return;
    const { index, local } = phaseOf(t, T_ENDS);

    const proj = project(U2, U1);
    const w2 = { x: U2.x - proj.x, y: U2.y - proj.y };

    // 投影的「虚线」出现进度：第二幕减去投影，第三幕保留
    const showProj = index === 1 ? smoothstep(0.2, 0.6, local) : index >= 2 ? 1 : 0;
    // 残差 w2 的出现进度
    const showW2 = index === 1 ? smoothstep(0.55, 0.95, local) : index >= 2 ? 1 : 0;
    // 归一化：第三幕把 w2 缩到单位长（视觉上只是标注，不真正改长度）
    const showNorm = index === 2 ? smoothstep(0.3, 0.8, local) : 0;

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    // u1 恒在
    p.arrow([0, 0], [U1.x, U1.y], { color: 'var(--bm-accent)', label: 'u₁', width: 2.4 });
    p.arrow([0, 0], [U2.x, U2.y], { color: 'var(--bm-chart-line)', label: 'u₂', width: 2.4 });

    // 投影虚线（从 u2 端点垂直到 u1）
    if (showProj > 0.02) {
      p.segment([proj.x, proj.y], [U2.x, U2.y], {
        color: 'var(--bm-chart-outline)',
        width: 1.6,
        dash: '5 4',
        opacity: showProj,
      });
      p.dot(proj.x, proj.y, { r: 4.5, fill: 'var(--bm-chart-dot)', opacity: showProj });
      if (showProj > 0.5) {
        p.text(proj.x - 0.35, proj.y + 0.4, 'proj', { anchor: 'end', size: 12, color: 'var(--bm-fg-muted)' });
      }
    }

    // 残差 w2
    if (showW2 > 0.02) {
      p.arrow([0, 0], [w2.x, w2.y], {
        color: 'var(--bm-chart-gap)',
        width: 2.4,
        opacity: showW2,
        label: 'w₂',
      });
    }

    // 直角符号：w2 与 u1 垂直
    if (index >= 2 && showNorm > 0.3) {
      p.text(0.4, 0.15, '⊥', { anchor: 'middle', size: 16, color: 'var(--bm-fg-strong)' });
    }

    if (readDot) {
      if (index === 0) readDot.set('—');
      else {
        const k = projectionCoeff(U2, U1);
        readDot.set(`⟨u₂,u₁⟩/⟨u₁,u₁⟩ = ${k.toFixed(2)}`);
      }
    }
  };

  // ── 第二节：拖两个向量 ────────────────────────────────
  let free: Plot | null = null;
  const v1 = { x: 3, y: 1 };
  const v2 = { x: 1, y: 2 };
  let readOrth: ReturnType<typeof readout> | null = null;

  const drawFree = (): void => {
    const p = free;
    if (!p) return;
    const steps = gramSchmidt([v1, v2]);
    const q1 = steps[0].q;
    const q2 = steps[1].q;
    const proj = project(v2, q1);

    p.clear();
    p.axes({ grid: true, xLabel: 'x', yLabel: 'y' });

    p.arrow([0, 0], [v1.x, v1.y], { color: 'var(--bm-accent)', label: 'u₁', width: 2.4 });
    p.arrow([0, 0], [v2.x, v2.y], { color: 'var(--bm-chart-line)', label: 'u₂', width: 2.4 });
    p.arrow([0, 0], [q2.x, q2.y], { color: 'var(--bm-chart-gap)', label: 'w₂', width: 2.4 });
    p.segment([proj.x, proj.y], [v2.x, v2.y], { color: 'var(--bm-chart-outline)', width: 1.6, dash: '5 4' });
    p.dot(proj.x, proj.y, { r: 4.5, fill: 'var(--bm-chart-dot)' });

    if (readOrth) {
      // 显示用的是 ⟨u₂,u₁⟩ = k·⟨u₁,u₁⟩，k 必须按 u₁ 归一，符号才与图一致
      const k = projectionCoeff(v2, v1);
      readOrth.set(`⟨u₂,u₁⟩ = ${k.toFixed(2)} · ⟨u₁,u₁⟩`);
    }
  };

  return lesson(
    {
      title: '减掉投影，就垂直了',
      intro: '两个斜向量怎么看都不正。但把第二个在第一个方向上的分量「剪掉」，剩下的就正了。',
      seconds: SECONDS,
      captions: [
        '两个斜向量 u₁、u₂：⟨u₁,u₂⟩ ≠ 0。',
        'u₂ 减去它在 u₁ 上的投影，得到 w₂ —— 现在 ⟨w₂,u₁⟩ = 0。',
        '把两个方向都归一化，就得到标准正交基 e₁、e₂。',
      ],
      pauseAtSegments: [1],
      columns: { count: 1, min: 320 },
      mountFigure(host) {
        plot = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-1.2, 3.6],
          yDomain: [-1.2, 2.6],
          equal: true,
        });
        draw(0);
      },
      mountPanel(host) {
        card(host, {
          title: 'Gram–Schmidt',
          body: '第 k 个向量减去它在前面每个向量上的投影。',
          formula: 'w_k = u_k - \\sum_{j<k}\\frac{\\langle u_k,u_j\\rangle}{\\langle u_j,u_j\\rangle}u_j',
        });
        readDot = readout(host, { label: '投影系数' });
        hint(host, '拖动 u₂，看右侧读数：系数就是被剪掉的比例。');
        draw(0);
      },
      update(t) {
        draw(t);
      },
    },
    {
      title: '把向量拖来拖去',
      captions: ['拖动 u₁、u₂：投影、残差与正交性实时变化。'],
      columns: 1,
      mountFigure(host) {
        free = new Plot(host, {
          width: 620,
          height: 620,
          xDomain: [-1.2, 4.4],
          yDomain: [-1.2, 3.4],
          equal: true,
        });
        drawFree();
      },
      mountPanel(host) {
        readOrth = readout(host, { label: '投影关系' });
        slider(host, {
          label: 'u₁ 方向（角度）', min: 0, max: 1.4, step: 0.01, value: Math.atan2(v1.y, v1.x),
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            const len = Math.hypot(v1.x, v1.y);
            v1.x = len * Math.cos(value);
            v1.y = len * Math.sin(value);
            drawFree();
          },
        });
        slider(host, {
          label: 'u₂ 方向（角度）', min: 0, max: 2.2, step: 0.01, value: Math.atan2(v2.y, v2.x),
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            const len = Math.hypot(v2.x, v2.y);
            v2.x = len * Math.cos(value);
            v2.y = len * Math.sin(value);
            drawFree();
          },
        });
        hint(host, '拖动 u₁、u₂，看投影虚线与残差实时变化。');
        drawFree();
      },
    },
  );
}
