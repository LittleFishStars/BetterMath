/**
 * 二次曲面
 *
 * 一句话：不用背方程 —— 拿一把水平刀从上往下切，看截线怎么变，就能认出是哪种曲面。
 *
 * 三幕各切一种曲面，刀的高度 z₀ 都在同一区间里扫一遍：
 *   0  椭球   x²+y²+z²=1   → 截线半径 √(1−z₀²)：两头缩到一个点，中间最大
 *   1  单叶   x²+y²−z²=1   → 半径 √(1+z₀²)：腰部最细，两头张开
 *   2  双叶   z²−x²−y²=1   → 半径 √(z₀²−1)：|z₀|<1 时**没有截线**，中间是空的
 *
 * 动画放完后可以自己拖截面、切曲面（一拖就接管，动画让位）。
 */
import { fmt, phaseOf, smoothstep, timing } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider, toggle } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import type { VizDefinition } from '../types';
import {
  ellipsoidPoint,
  oneSheetPoint,
  TAU,
  traceAt,
  tracePoints,
  twoSheetPoint,
  type QuadricKind,
} from './math';

const TIMER = timing([5.0, 5.2, 5.4]);
const ENDS = TIMER.ends;

/** 刀扫过的高度范围 */
const Z_SPAN = 1.35;

const TYPES: readonly { kind: QuadricKind; label: string }[] = [
  { kind: 'ellipsoid', label: '椭球面' },
  { kind: 'one-sheet', label: '单叶双曲面' },
  { kind: 'two-sheet', label: '双叶双曲面' },
];

function stageOf(host: HTMLElement, label: string): Scene3D {
  const stage = document.createElement('div');
  stage.style.width = '100%';
  stage.style.aspectRatio = '4 / 3';
  stage.style.maxHeight = '460px';
  stage.style.position = 'relative';
  host.append(stage);
  const scene = new Scene3D(stage, { yaw: -0.68, pitch: 0.4, padding: 0.2, label });
  scene.canvas.style.position = 'absolute';
  scene.canvas.style.left = '0';
  scene.canvas.style.top = '0';
  return scene;
}

export function createViz(): VizDefinition {
  let scene: Scene3D | null = null;
  let kind: QuadricKind = 'ellipsoid';
  let z0 = 0.4;
  /** 用户一旦动过开关或滑杆，动画就不再抢参数 */
  let manual = false;
  let traceRead: ReturnType<typeof readout> | null = null;
  const switches: ReturnType<typeof toggle>[] = [];
  let sliderHandle: ReturnType<typeof slider> | null = null;

  const draw = (): void => {
    if (!scene) return;
    scene.begin();

    if (kind === 'ellipsoid') {
      scene.surface((az, pol) => ellipsoidPoint(az, pol), {
        u: [0, TAU], v: [0, Math.PI], res: [42, 22], fill: PALETTE.accent, alpha: 0.26,
      });
    } else if (kind === 'one-sheet') {
      scene.surface((az, z) => oneSheetPoint(az, z), {
        u: [0, TAU], v: [-1.65, 1.65], res: [42, 16], fill: PALETTE.accent, alpha: 0.26,
      });
    } else {
      // 两叶分别参数化：中间留空正是它的特征
      scene.surface((az, z) => twoSheetPoint(az, z), {
        u: [0, TAU], v: [1, 1.8], res: [42, 12], fill: PALETTE.accent, alpha: 0.26,
      });
      scene.surface((az, z) => twoSheetPoint(az, -z), {
        u: [0, TAU], v: [1, 1.8], res: [42, 12], fill: PALETTE.accent, alpha: 0.26,
      });
    }

    const trace = traceAt(kind, z0);
    if (trace.kind === 'ellipse' && trace.radius > 0.02) {
      scene.curve(tracePoints(z0, trace.radius), { color: PALETTE.line, width: 3 });
      scene.label([trace.radius, 0, z0], `r=${fmt(trace.radius, 2)}`, {
        color: PALETTE.line, size: 12,
      });
    }

    // 刀的位置：虚线薄片，不填充，别把曲面糊成灰块
    scene.polygon(
      [[-1.85, -1.85, z0], [1.85, -1.85, z0], [1.85, 1.85, z0], [-1.85, 1.85, z0]],
      { fill: PALETTE.accent, alpha: 0, outline: PALETTE.muted, outlineDash: '5 4', outlineAlpha: 0.55 },
    );
    scene.label([0, 0, z0 + 0.1], `z=${fmt(z0, 1)}`, { color: PALETTE.muted, size: 12 });

    traceRead?.set(
      trace.kind === 'none'
        ? '这一层没有截线'
        : `x²+y²=${fmt(trace.radius * trace.radius, 2)}`,
    );
    scene.end();
  };

  const applyKind = (next: QuadricKind): void => {
    kind = next;
    switches.forEach((s, i) => s.set(TYPES[i].kind === next));
    draw();
  };

  return lesson({
    title: '一、用一把水平刀认出曲面',
    intro:
      '椭球、单叶双曲面、双叶双曲面，方程长得像，图形却差很多。不用背：拿一把水平刀从上往下切，看截线怎么变。',
    seconds: [...TIMER.segments.map((seg) => seg.seconds)],
    captions: [
      '椭球：刀从底往上抬，截线先变大、再缩回一个点 —— 半径 √(1−z₀²)。',
      '单叶：腰部最细，越往两头越张开 —— 半径 √(1+z₀²)，永远不会消失。',
      '双叶：中间那一层根本没有截线 —— 半径 √(z₀²−1) 在 |z₀|<1 时无解。',
    ],
    pauseAtSegments: [0, 1],
    checkpoints: [
      {
        atSegment: 0,
        prompt: '换成单叶双曲面，同一把刀切下去，截线还会缩成一个点吗？',
        options: ['会，两头都缩成点', '不会，腰部最细但始终是一圈', '会整个消失'],
        answer: 1,
        explain: '单叶的截线半径是 $\\sqrt{1+z_0^2}$，$z_0=0$ 时最小也只有 1 —— 永远不会缩成点。',
      },
    ],
    columns: 1,
    mountFigure(host) {
      scene = stageOf(host, '二次曲面与水平截线三维示意');
      scene.onChange = draw;
      draw();
    },
    mountPanel(host) {
      TYPES.forEach((type) => {
        switches.push(
          toggle(host, {
            label: type.label,
            value: type.kind === kind,
            onChange(on) {
              if (!on) return;
              manual = true;
              applyKind(type.kind);
            },
          }),
        );
      });
      sliderHandle = slider(host, {
        label: '刀的高度 z₀',
        min: -1.6,
        max: 1.6,
        step: 0.1,
        value: z0,
        format: (v) => fmt(v, 1),
        onInput(value) {
          manual = true;
          z0 = value;
          draw();
        },
      });
      traceRead = readout(host, { label: '截线（圆的方程）' });
      hint(host, '自己拖一遍：单叶的截线永远在，双叶的中间永远空 —— 这就是两种双曲面的区别。');
    },
    update(t) {
      if (manual) return;
      const { index } = phaseOf(t, ENDS);
      const nextKind: QuadricKind = index === 0 ? 'ellipsoid' : index === 1 ? 'one-sheet' : 'two-sheet';
      if (nextKind !== kind) applyKind(nextKind);
      // 刀在每个幕内都从头扫到尾，三种曲面的「截线怎么变」才可比
      const start = index === 0 ? 0 : ENDS[index - 1];
      const local = Math.min(1, Math.max(0, (t - start) / ((ENDS[index] ?? 1) - start || 1)));
      z0 = -Z_SPAN + 2 * Z_SPAN * smoothstep(0.05, 0.95, local);
      sliderHandle?.set(z0);
      draw();
    },
  });
}
