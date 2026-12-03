/**
 * 标架丛上的联络
 *
 * 一句话：在曲线上立一把尺子（正交标架），「怎么搬」就是联络；联络形式 ω 记的是
 * 这把尺子被迫拧了多少，而 ω 在回路上的积分（= 曲率 dω 在区域上的积分）就是它
 * 绕一圈多转出来的角。
 *
 * 第一节：曲线标架（e₁ 始终是切向）与平行标架（E₁ 从不自己转）从重合到分开，
 *   夹角 α 的增长率就是 ω = cotθ；赤道上 α 不涨 —— 赤道是测地线。
 * 第二节：把球面矩形缩到一点，转角与面积一起趋于 0 但比值恒为 1：dω = K·dA。
 */
import { clamp, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { PALETTE } from '../kit/tokens';
import { Scene3D } from '../kit/three';
import {
  TAU,
  add3,
  curveFrame,
  frameAngle,
  connectionForm,
  parallelArc,
  rectArea,
  rectCells,
  rectFrames,
  rectHolonomy,
  scale3,
  spherePoint,
  tangentDir,
  tipOf,
  transportAlongParallel,
  type V2,
  type V3,
} from './math';

const ONE_SECONDS = [3.0, 4.2, 4.0];
const ONE_TIMER = timing(ONE_SECONDS);
const ONE_ENDS = ONE_TIMER.ends;

const TWO_SECONDS = [3.4, 4.6, 4.2];
const TWO_TIMER = timing(TWO_SECONDS);
const TWO_ENDS = TWO_TIMER.ends;

const T_ONE_USER = ONE_ENDS[1] + 0.55 * (1 - ONE_ENDS[1]);
const T_TWO_USER = TWO_ENDS[1] + 0.8 * (1 - TWO_ENDS[1]);

/** 起点处让两套标架重合：E₁ 一开始就沿曲线的切向 */
const E1_START: V2 = [0, 1];

const TH1 = Math.PI / 6;
const SPAN = Math.PI / 2;
const ARROW = 0.5;

const degOf = (rad: number): number => (rad * 180) / Math.PI;

function paintSphere(scene: Scene3D): void {
  scene.surface((u, v) => spherePoint(v, u), {
    u: [0, TAU],
    v: [0, Math.PI],
    res: [36, 18],
    fill: PALETTE.accent,
    alpha: 0.07,
    wire: PALETTE.accentSoft,
    wireAlpha: 0.1,
  });
}

/** 切平面内绕 +90°（e_θ → e_φ）转一个分量向量 */
const rotate90 = (v: V2): V2 => [-v[1], v[0]];

export function createViz() {
  /* ── 第一节：动标架 ─────────────────────────────────── */
  let sceneOne: Scene3D | null = null;
  let lastOne = 0;
  let userTheta1 = Math.PI / 4;
  let angleRead: ReturnType<typeof readout> | null = null;
  let omegaRead: ReturnType<typeof readout> | null = null;

  const drawOne = (t: number): void => {
    const scene = sceneOne;
    if (!scene) return;
    lastOne = t;
    const { index, local } = phaseOf(t, ONE_ENDS);
    const theta = index === 2 ? userTheta1 : Math.PI / 4;

    const sweep =
      index === 0
        ? 0.001
        : index === 1
          ? clamp(local / 0.84, 0, 1) * TAU
          : TAU;

    scene.begin();
    paintSphere(scene);

    // 整条纬线：淡；已走过的部分：实
    scene.curve(parallelArc(theta, 0, TAU, 168), {
      color: PALETTE.accentSoft,
      width: 1.4,
      opacity: 0.5,
      dash: '5 5',
    });
    if (sweep > 1e-3) {
      scene.curve(parallelArc(theta, 0, sweep, 130), {
        color: PALETTE.line,
        width: 2.6,
        opacity: 0.95,
      });
    }

    // 沿路的平行标架：每 1/12 圈留一个淡淡的 E₁
    const vs = transportAlongParallel(theta, E1_START, 0, Math.max(sweep, 1e-3), 240);
    const at = (frac: number): V2 => {
      const i = Math.round(clamp(frac, 0, 1) * (vs.length - 1));
      return vs[i];
    };
    const fracs = [0.08, 0.17, 0.25, 0.33, 0.42, 0.5, 0.58, 0.67, 0.75, 0.83, 0.92];
    if (index >= 1) {
      for (const f of fracs) {
        const phi = f * TAU;
        if (phi > sweep) break;
        const v = at(phi / Math.max(sweep, 1e-6));
        scene.arrow(spherePoint(theta, phi), tipOf(theta, phi, v, ARROW * 0.62), {
          color: PALETTE.strong,
          width: 1.4,
          opacity: 0.34,
        });
      }
    }

    // 当前位置的「曲线标架」与「平行标架」
    const phi = sweep;
    const vNow = at(1);
    const { e1, e2 } = curveFrame(theta, phi);
    const p = spherePoint(theta, phi);
    const alpha = frameAngle(vNow);

    // 曲线标架：实心，accent
    scene.arrow(p, add3(p, scale3(e1, ARROW)), { color: PALETTE.accent, width: 2.8 });
    scene.arrow(p, add3(p, scale3(e2, ARROW * 0.8)), {
      color: PALETTE.accent,
      width: 1.6,
      opacity: 0.55,
      dash: '4 3',
    });
    scene.label(add3(p, scale3(e1, ARROW * 1.16)), 'e₁', { color: PALETTE.accent, size: 13 });
    scene.label(add3(p, scale3(e2, ARROW * 0.96)), 'e₂', { color: PALETTE.accent, size: 12 });

    // 平行标架：strong
    const E1dir = tangentDir(theta, phi, vNow);
    const E2dir = tangentDir(theta, phi, rotate90(vNow));
    scene.arrow(p, add3(p, scale3(E1dir, ARROW)), { color: PALETTE.strong, width: 2.4 });
    scene.arrow(p, add3(p, scale3(E2dir, ARROW * 0.8)), {
      color: PALETTE.strong,
      width: 1.4,
      opacity: 0.45,
      dash: '4 3',
    });
    scene.label(add3(p, scale3(E1dir, ARROW * 1.16)), 'E₁', {
      color: PALETTE.strong,
      size: 13,
    });

    // 两个 E₁ 与 e₁ 之间的夹角弧（正负号决定画哪一侧）
    const arcR = 0.3;
    const arcPoints: V3[] = [];
    for (let i = 0; i <= 24; i += 1) {
      const a = (alpha * i) / 24;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const dir: V2 = [vNow[0] * c - vNow[1] * s, vNow[0] * s + vNow[1] * c];
      arcPoints.push(add3(p, scale3(tangentDir(theta, phi, dir), arcR)));
    }
    if (Math.abs(alpha) > 0.05) {
      scene.curve(arcPoints, { color: PALETTE.muted, width: 1.6, opacity: 0.85 });
    }

    scene.point(spherePoint(theta, 0), { color: PALETTE.strong, radius: 3.2 });
    scene.label(spherePoint(theta, 0), 'P', { color: PALETTE.muted, size: 12 });

    const accumulated = sweep * Math.cos(theta);
    angleRead?.set(`${degOf(accumulated).toFixed(0)}°`);
    omegaRead?.set(connectionForm(theta).toFixed(2));

    scene.end();
  };

  /* ── 第二节：dω = K·dA ──────────────────────────────── */
  let sceneTwo: Scene3D | null = null;
  let lastTwo = 0;
  let userTh2 = Math.PI / 2;
  let deltaRead: ReturnType<typeof readout> | null = null;
  let areaRead: ReturnType<typeof readout> | null = null;
  let ratioRead: ReturnType<typeof readout> | null = null;

  const drawTwo = (t: number): void => {
    const scene = sceneTwo;
    if (!scene) return;
    lastTwo = t;
    const { index, local } = phaseOf(t, TWO_ENDS);

    const th2 =
      index === 0
        ? Math.PI / 2
        : index === 1
          ? TH1 + (Math.PI / 2 - TH1) * (1 - 0.9 * smoothstep(0.05, 0.95, local))
          : userTh2;

    const frames = rectFrames(TH1, th2, 0, SPAN, 26);
    const head =
      index === 0 ? Math.round(clamp(local / 0.78, 0, 1) * (frames.length - 1)) : frames.length - 1;

    scene.begin();
    paintSphere(scene);

    // 区域：切碎成小格（每格的 dω 就是它的面积）
    const cells = rectCells(TH1, th2, 0, SPAN, 3, 3);
    if (index === 2) {
      const cellArea = rectArea(TH1, th2, SPAN) / cells.length;
      for (const cell of cells) {
        const a = clamp(cellArea / 0.55, 0.06, 0.42);
        scene.polygon(cell, {
          fill: PALETTE.accent,
          alpha: a,
          outline: PALETTE.accent,
          outlineAlpha: 0.5,
          outlineDash: '3 3',
        });
      }
    }

    // 回路边界（直接用已经算好的那串点）
    const outline = frames.map((fr) => fr.p);
    scene.curve([...outline, outline[0]], {
      color: PALETTE.line,
      width: 2.4,
      opacity: 0.95,
    });

    // 已走过的部分与当前的向量
    if (head > 0) {
      scene.curve(
        frames.slice(0, head + 1).map((f) => f.p),
        { color: PALETTE.accent, width: 3.4, opacity: 0.9 },
      );
    }
    const f = frames[head];
    scene.arrow(f.p, add3(f.p, scale3(f.dir, ARROW)), {
      color: PALETTE.strong,
      width: 2.8,
    });
    scene.label(add3(f.p, scale3(f.dir, ARROW * 1.2)), 'E₁', {
      color: PALETTE.strong,
      size: 12,
    });
    // 起点的原始向量做参照
    const start = spherePoint(TH1, 0);
    scene.arrow(start, tipOf(TH1, 0, E1_START, ARROW), {
      color: PALETTE.muted,
      width: 1.6,
      opacity: 0.8,
      dash: '4 4',
    });

    const area = rectArea(TH1, th2, SPAN);
    const delta = Math.abs(rectHolonomy(TH1, th2, SPAN));
    deltaRead?.set(`${degOf(delta).toFixed(1)}°`);
    areaRead?.set(area.toFixed(2));
    ratioRead?.set(area < 1e-6 ? '—' : `K ≈ ${(delta / area).toFixed(2)}`);

    scene.end();
  };

  return lesson(
    {
      title: '动标架：两把尺子在分开',
      intro: '同一条曲线上立两把尺子：一把由曲线决定，一把由联络决定。',
      seconds: ONE_SECONDS,
      captions: [
        '曲线标架 $e_1$ 贴着切向，可它怎么跟着走？—— 联络说了算。',
        '平行标架 $E_1$ 从不自己转，与 $e_1$ 越张越开：夹角增长率就是 $\\omega$。',
        '赤道上 $\\omega=\\cot\\theta=0$，两把尺子始终重合 —— 赤道是测地线。',
      ],
      pauseAtSegments: [0, 1],
      columns: 1,
      mountFigure(host) {
        sceneOne = new Scene3D(host, { yaw: -0.66, pitch: 0.5, label: '曲线标架与平行标架' });
        sceneOne.onChange = () => drawOne(lastOne);
        drawOne(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: '联络形式',
          body: '标架绕一圈多转了 $\\alpha$，它的变化率就是 $\\omega$；换成坐标式就是 Christoffel 符号。',
          formula: '\\omega^{1}_{\\,2}=\\Gamma^{1}_{\\,2j}\\,d x^{j},\\qquad \\alpha=\\int\\omega^{1}_{\\,2}',
        });
        angleRead = readout(host, { label: '累计转角 ∫ω', value: '0°', hint: '从 P 起算' });
        omegaRead = readout(host, { label: 'ω（每单位弧长）', value: '—', hint: '= cot θ' });
        slider(host, {
          label: '纬线余纬 θ',
          min: 0.34,
          max: Math.PI / 2,
          step: 0.01,
          value: userTheta1,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            userTheta1 = value;
            if (ctx.progress < T_ONE_USER) ctx.setProgress(T_ONE_USER);
            drawOne(lastOne);
          },
        });
        hint(host, '赤道上两把尺子始终重合；越靠近极点，$\\omega=\\cot\\theta$ 越大。');
        drawOne(0);
      },
      update(t) {
        drawOne(t);
      },
    },
    {
      title: 'dω = K·dA',
      intro: '把回路缩到一点：转角与面积一起趋于 0，可比值不变 —— 那就是曲率。',
      seconds: TWO_SECONDS,
      captions: [
        '绕这块区域平行移动一圈，标架多转了一个角 $\\delta$。',
        '区域缩小，$\\delta$ 与面积一起趋于 0，比值却纹丝不动。',
        '每小格贡献 $d\\omega=K\\,dA$，加起来就是总转角。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        sceneTwo = new Scene3D(host, { yaw: -0.52, pitch: 0.55, label: '球面矩形上的和乐' });
        sceneTwo.onChange = () => drawTwo(lastTwo);
        drawTwo(0);
      },
      mountPanel(host, ctx) {
        card(host, {
          title: 'Cartan 结构方程',
          body: '第一式说「没有挠率」，第二式说「曲率就是联络形式的微分」。',
          formula: 'd\\theta^{i}=-\\omega^{i}_{\\,j}\\wedge\\theta^{j},\\qquad d\\omega^{1}_{\\,2}=K\\,\\theta^{1}\\wedge\\theta^{2}',
        });
        deltaRead = readout(host, { label: '绕一圈的转角 δ', value: '—' });
        areaRead = readout(host, { label: '围住的面积 A', value: '—' });
        ratioRead = readout(host, { label: 'δ / A', value: '—', hint: '球面上恒等于 1' });
        slider(host, {
          label: '回路下边界 θ₂',
          min: TH1 + 0.12,
          max: Math.PI / 2,
          step: 0.01,
          value: userTh2,
          format: (v) => `${((v * 180) / Math.PI).toFixed(0)}°`,
          onInput(value) {
            userTh2 = value;
            if (ctx.progress < T_TWO_USER) ctx.setProgress(T_TWO_USER);
            drawTwo(lastTwo);
          },
        });
        hint(host, '面积缩到 $0.07$ 时转角只剩 $4^\\circ$，可 $\\delta/A$ 还是 $1.00$。');
        drawTwo(0);
      },
      update(t) {
        drawTwo(t);
      },
    },
  );
}
