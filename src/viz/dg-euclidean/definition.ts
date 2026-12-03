/**
 * 欧氏空间与向量积
 *
 * 一句话：内积量「投影」，外积量「张开的面积」，混合积量「围出的体积」——
 * 三个积恰好对应三个层级的度量。
 *
 * 第一节把这三个量按顺序堆起来（面积 → 法向 → 体积）；
 * 第二节把角度与长度交给读者自己拖，顺便检验拉格朗日恒等式。
 */
import { smoothstep, type Phase } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { card, hint, readout, slider } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  areaOf,
  boxEdges,
  cross,
  dot,
  lagrangeResidual,
  norm,
  parallelogram,
  scale,
  type V3,
} from './math';

/** 固定的三个向量：a 沿 x 轴，b 在 xy 平面内，c 指向斜上方 */
const A: V3 = [2.1, 0, 0];
const THETA = 0.95;
const B: V3 = [1.55 * Math.cos(THETA), 1.55 * Math.sin(THETA), 0];
const C: V3 = [0.55, 0.95, 1.95];

const AREA = areaOf(A, B);
const VOLUME = Math.abs(dot(A, cross(B, C)));
const PRODUCT = dot(A, B);

/** 三维舞台：固定 4:3 的画布容器，Scene3D 自己按视角取景 */
function stageOf(host: HTMLElement, label: string, pitch = 0.98): { scene: Scene3D; destroy: () => void } {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '440px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.62, pitch, padding: 0.24, label });
  // canvas 绝对定位：别让它把 4:3 的容器撑高
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return { scene, destroy: () => scene.destroy() };
}

export function createViz() {
  let scene: Scene3D | null = null;
  let lastPhase: Phase = { index: 0, local: 0 };

  const draw = (phase: Phase): void => {
    lastPhase = phase;
    if (!scene) return;
    const { index, local } = phase;

    // 面积在第一幕张开；法向在第二幕立起来；体积在第三幕围成
    const pArea = index === 0 ? smoothstep(0.12, 0.7, local) : 1;
    const pCross = index === 1 ? smoothstep(0.1, 0.5, local) : index >= 2 ? 1 : 0;
    const pBox = index === 2 ? smoothstep(0.1, 0.75, local) : 0;

    scene.begin();

    // 平行四边形（张开的面积）
    scene.polygon(parallelogram(A, B), {
      fill: PALETTE.accent,
      alpha: 0.16 * pArea,
      outline: PALETTE.accentSoft,
      outlineDash: '6 5',
      outlineAlpha: 0.5 * pArea,
    });

    // 平行六面体：12 条棱 + 顶面一层淡填。六张半透明面会糊成灰块，所以只填顶面
    if (pBox > 0.01) {
      for (const [p, q] of boxEdges(A, B, C)) {
        scene.curve([p, q], { color: PALETTE.accentSoft, width: 1.2, opacity: 0.55 * pBox });
      }
      scene.polygon(
        parallelogram(A, B).map(([x, y, z]): V3 => [x + C[0], y + C[1], z + C[2]]),
        {
          fill: PALETTE.accent,
          alpha: 0.12 * pBox,
          outline: PALETTE.accentSoft,
          outlineDash: '5 4',
          outlineAlpha: 0.5 * pBox,
        },
      );
    }

    // 两个张成向量
    scene.arrow([0, 0, 0], A, { color: PALETTE.strong, width: 2.6 });
    scene.arrow([0, 0, 0], B, { color: PALETTE.accent, width: 2.6 });

    // 外积：方向由右手定则给出，长度正好是面积
    if (pCross > 0.01) {
      const n = cross(A, B);
      scene.arrow([0, 0, 0], n, { color: PALETTE.line, width: 2.2, opacity: pCross });
      scene.label(scale(n, 1.07), 'a×b', { color: PALETTE.line });
    }

    // 第三个向量与它的体积
    if (pBox > 0.01) {
      scene.arrow([0, 0, 0], C, { color: PALETTE.muted, width: 2.2, opacity: pBox });
      scene.label(C, 'c', { color: PALETTE.muted });
    }

    scene.label(scale(A, 1.04), 'a');
    scene.label(B, 'b', { color: PALETTE.accent });
    scene.point([0, 0, 0], { color: PALETTE.strong, radius: 3 });
    scene.end();
  };

  // ── 第二节：自己拖角度与长度 ──────────────────────────
  let scene2: Scene3D | null = null;
  const params = { theta: 1.05, len: 1.6 };
  let reads: { inner: ReturnType<typeof readout>; outer: ReturnType<typeof readout>; gap: ReturnType<typeof readout> } | null =
    null;

  const drawFree = (): void => {
    if (!scene2) return;
    const b: V3 = [params.len * Math.cos(params.theta), params.len * Math.sin(params.theta), 0];
    const n = cross(A, b);
    const area = norm(n);

    scene2.begin();
    scene2.polygon(parallelogram(A, b), {
      fill: PALETTE.accent,
      alpha: 0.16,
      outline: PALETTE.accentSoft,
      outlineDash: '6 5',
      outlineAlpha: 0.5,
    });
    // 外积按真实长度画；面积大时画面自动取景会一起缩放
    scene2.arrow([0, 0, 0], n, { color: PALETTE.line, width: 2.2 });
    scene2.arrow([0, 0, 0], A, { color: PALETTE.strong, width: 2.6 });
    scene2.arrow([0, 0, 0], b, { color: PALETTE.accent, width: 2.6 });
    scene2.label(scale(A, 1.04), 'a');
    scene2.label(b, 'b', { color: PALETTE.accent });
    scene2.label(scale(n, 1.07), 'a×b', { color: PALETTE.line });
    scene2.end();

    reads?.inner.set(dot(A, b).toFixed(2));
    reads?.outer.set(area.toFixed(2));
    reads?.gap.set(lagrangeResidual(A, b) < 1e-9 ? '0（恒等）' : lagrangeResidual(A, b).toExponential(1));
  };

  return lesson(
    {
      title: '面积、法向与体积',
      intro: '两个向量张开一块面积，三个向量围出一个体积 —— 欧氏空间里所有的度量都从这里长出来。',
      seconds: [3.2, 3.4, 3.6],
      captions: [
        '两个向量 $a$、$b$ 在平面上张成一个平行四边形。',
        '外积 $a\\times b$ 垂直于此平面，长度正是那块面积。',
        '补上第三个向量 $c$，混合积 $a\\cdot(b\\times c)$ 就是平行六面体的体积。',
      ],
      pauseAtSegments: [1],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '两个向量张成的平行四边形、外积与平行六面体');
        scene = built.scene;
        scene.onChange = () => draw(lastPhase);
        draw(lastPhase);
        return built.destroy;
      },
      mountPanel(host) {
        card(host, {
          title: '三个积',
          body: '内积量投影，外积量面积，混合积量体积。',
          formula: 'a\\cdot b=1.89,\\quad |a\\times b|=2.65,\\quad a\\cdot(b\\times c)=5.16',
        });
        readout(host, { label: '内积 a·b', value: PRODUCT.toFixed(2) });
        readout(host, { label: '外积 |a×b|（面积）', value: AREA.toFixed(2) });
        readout(host, { label: '混合积（体积）', value: VOLUME.toFixed(2) });
        hint(host, '外积的方向由右手定则给出：右手四指从 $a$ 弯向 $b$，拇指就是 $a\\times b$。');
      },
      update(t, phase) {
        void t;
        draw(phase);
      },
    },
    {
      title: '自己拖一下',
      intro: '角度和长度都由你定。盯着蓝色的法向箭头 —— 它的长度就是平行四边形的面积。',
      captions: ['角度越小，内积越大、外积越小；两者此消彼长，平方和恒等于 $|a|^2|b|^2$。'],
      columns: 1,
      mountFigure(host) {
        const built = stageOf(host, '可调的平行四边形与外积');
        scene2 = built.scene;
        scene2.onChange = drawFree;
        drawFree();
        return built.destroy;
      },
      mountPanel(host) {
        reads = {
          inner: readout(host, { label: '内积 a·b' }),
          outer: readout(host, { label: '外积 |a×b|' }),
          gap: readout(host, { label: '恒等式残差' }),
        };
        slider(host, {
          label: '夹角 θ（弧度）',
          min: 0.15,
          max: 3,
          step: 0.01,
          value: params.theta,
          onInput(value) {
            params.theta = value;
            drawFree();
          },
        });
        slider(host, {
          label: '|b| 长度',
          min: 0.4,
          max: 2.6,
          step: 0.01,
          value: params.len,
          onInput(value) {
            params.len = value;
            drawFree();
          },
        });
        hint(host, '当 $\\theta=\\pi/2$ 时内积为 0，外积取到最大值 $|a||b|$。');
        drawFree();
      },
      update() {
        /* 无时间轴：由滑杆驱动 */
      },
    },
  );
}