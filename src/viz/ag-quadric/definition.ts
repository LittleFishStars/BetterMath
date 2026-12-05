/**
 * 二次曲面 · 椭球与双曲面
 *
 * 用同一把水平刀去切：椭球的截线先大后小，单叶双曲面先小后大，双叶双曲面中间断开。
 */
import { fmt } from '../kit/anim';
import { lesson } from '../kit/lesson';
import { hint, readout, slider, toggle } from '../kit/panel';
import { Scene3D } from '../kit/three';
import { PALETTE } from '../kit/tokens';
import {
  ellipsoidPoint,
  oneSheetPoint,
  TAU,
  traceAt,
  tracePoints,
  twoSheetPoint,
  type QuadricKind,
} from './math';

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

const TYPES: readonly { kind: QuadricKind; label: string }[] = [
  { kind: 'ellipsoid', label: '椭球面' },
  { kind: 'one-sheet', label: '单叶双曲面' },
  { kind: 'two-sheet', label: '双叶双曲面' },
];

export function createViz() {
  let scene: Scene3D | null = null;
  let kind: QuadricKind = 'ellipsoid';
  let z0 = 0.4;
  let traceRead: ReturnType<typeof readout> | null = null;
  const switches: ReturnType<typeof toggle>[] = [];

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
      // 两叶分别参数化，中间留空正是它的特征
      scene.surface((az, z) => twoSheetPoint(az, z), {
        u: [0, TAU], v: [1, 1.8], res: [42, 12], fill: PALETTE.accent, alpha: 0.26,
      });
      scene.surface((az, z) => twoSheetPoint(az, -z), {
        u: [0, TAU], v: [1, 1.8], res: [42, 12], fill: PALETTE.accent, alpha: 0.26,
      });
    }

    const trace = traceAt(kind, z0);
    if (trace.kind === 'ellipse') {
      scene.curve(tracePoints(z0, trace.radius), { color: PALETTE.line, width: 3 });
      if (trace.radius > 0.06) {
        scene.label([trace.radius, 0, z0], `r=${fmt(trace.radius, 2)}`, {
          color: PALETTE.line, size: 13,
        });
      }
    }
    // 截面位置用虚线薄片表示：不填充、只描边
    scene.polygon(
      [[-1.85, -1.85, z0], [1.85, -1.85, z0], [1.85, 1.85, z0], [-1.85, 1.85, z0]],
      { fill: PALETTE.accent, alpha: 0, outline: PALETTE.muted, outlineDash: '5 4', outlineAlpha: 0.55 },
    );
    scene.label([0, 0, z0 + 0.1], `z=${fmt(z0, 2)}`, { color: PALETTE.muted, size: 12 });
    traceRead?.set(
      trace.kind === 'none'
        ? '此处无截线'
        : `x²+y²=${fmt(1 / (trace.radius * trace.radius || Infinity), 2)}`,
    );
    scene.end();
  };

  return lesson({
    title: '二次曲面',
    intro: '同一把水平刀切下去，截线会告诉你这是哪一种二次曲面。',
    seconds: [],
    captions: ['切换曲面、拖动截面高度，用截线识别椭球与双曲面。'],
    columns: 1,
    mountFigure(host) {
      scene = stageOf(host, '二次曲面与水平截线三维示意');
      scene.onChange = draw;
    },
    mountPanel(host) {
      for (const type of TYPES) {
        switches.push(toggle(host, {
          label: type.label,
          value: type.kind === kind,
          onChange(on) {
            if (!on) return;
            kind = type.kind;
            switches.forEach((s, i) => {
              if (TYPES[i].kind !== kind) s.set(false);
            });
            draw();
          },
        }));
      }
      slider(host, {
        label: '截面高度 z₀',
        min: -1.6,
        max: 1.6,
        step: 0.05,
        value: z0,
        format: (v) => fmt(v, 2),
        onInput(value) {
          z0 = value;
          draw();
        },
      });
      traceRead = readout(host, { label: '截线方程', hint: '半轴 r 标在图上' });
      hint(host, '椭球：$x^2+y^2=1-z_0^2$；单叶：$x^2+y^2=1+z_0^2$；双叶：$x^2+y^2=z_0^2-1$。');
    },
    update() {
      draw();
    },
  });
}
