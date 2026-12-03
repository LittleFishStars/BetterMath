/**
 * 可视化工具包 · 三维画布
 *
 * 用 Canvas 2D 手写正交投影，不引 Three.js：
 *   · 曲面 / 切片 / 曲线 / 向量场这些「元素不多」的三维场景完全够用；
 *   · 零依赖、零额外体积，颜色与虚线都能逐笔控制；
 *   · 每帧按当前视角自动取景，旋转时不会把内容甩出画布。
 *
 * 世界坐标约定：z 朝上，yaw 绕 z 旋转，pitch 是俯角。
 * 画法：先把本帧要画的东西全部登记进 begin/end 之间的列表，
 * end() 统一投影、求包围盒、按深度排序面片，再绘制。
 */
import { clamp } from './anim';

export type V3 = readonly [number, number, number];

export interface Scene3Options {
  height?: number;
  yaw?: number;
  pitch?: number;
  /** 自动取景的留白，0.16 表示每边留 16% */
  padding?: number;
  /** 画布的无障碍描述 */
  label?: string;
}

export interface FaceStyle {
  fill?: string;
  alpha?: number;
  /** 同色描边，压掉相邻四边形之间的白缝；缺省 fill + alpha*0.28 */
  seam?: boolean;
  /** 额外的虚线轮廓（辅助平面用） */
  outline?: string;
  outlineDash?: string;
  outlineAlpha?: number;
}

export interface LineStyle {
  color?: string;
  width?: number;
  dash?: string;
  opacity?: number;
}

interface Face {
  kind: 'face';
  points: V3[];
  fill: string;
  alpha: number;
  seam: boolean;
  outline?: string;
  outlineDash?: string;
  outlineAlpha: number;
  depth: number;
}

interface Line {
  kind: 'line';
  points: V3[];
  color: string;
  width: number;
  dash?: string;
  opacity: number;
  depth: number;
  arrow: boolean;
}

interface Dot {
  kind: 'dot';
  at: V3;
  color: string;
  radius: number;
  depth: number;
}

interface Label {
  kind: 'label';
  at: V3;
  text: string;
  color: string;
  size: number;
  depth: number;
}

type Primitive = Face | Line | Dot | Label;

interface Projected {
  x: number;
  y: number;
  near: number;
}

const PITCH_LIMIT = 1.35;

export class Scene3D {
  readonly canvas: HTMLCanvasElement;

  /** 旋转后由页面挂上重绘函数 */
  onChange: (() => void) | null = null;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly host: HTMLElement;
  private readonly padding: number;
  private readonly initialYaw: number;
  private readonly initialPitch: number;

  private yaw: number;
  private pitch: number;

  private width = 720;
  private height = 460;

  private primitives: Primitive[] = [];
  private current: Primitive[] = [];

  private dragging = false;
  private lastX = 0;
  private lastY = 0;

  constructor(host: HTMLElement, options: Scene3Options = {}) {
    this.host = host;
    this.padding = options.padding ?? 0.16;
    this.initialYaw = options.yaw ?? -0.62;
    this.initialPitch = options.pitch ?? 0.42;
    this.yaw = this.initialYaw;
    this.pitch = this.initialPitch;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'kit-scene';
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', options.label ?? '三维示意图');
    host.append(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器不支持 Canvas 2D');
    this.ctx = ctx;

    this.bind();
    this.resize();
    const observer = new ResizeObserver(() => this.resize());
    observer.observe(host);
    this.detach = () => observer.disconnect();
  }

  private detach: () => void = () => undefined;

  destroy(): void {
    this.detach();
    this.canvas.remove();
  }

  /** 恢复默认视角 */
  resetView(): void {
    this.yaw = this.initialYaw;
    this.pitch = this.initialPitch;
    this.onChange?.();
  }

  setView(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = clamp(pitch, -PITCH_LIMIT, PITCH_LIMIT);
    this.onChange?.();
  }

  get view(): { yaw: number; pitch: number } {
    return { yaw: this.yaw, pitch: this.pitch };
  }

  /** 开始登记一帧 */
  begin(): void {
    this.current = [];
  }

  /** 登记一个参数曲面。f(u,v) → 世界坐标 */
  surface(
    f: (u: number, v: number) => V3,
    options: {
      u: readonly [number, number];
      v: readonly [number, number];
      res?: number | readonly [number, number];
      fill?: string;
      alpha?: number;
      seam?: boolean;
      wire?: string;
      wireAlpha?: number;
      outline?: string;
      outlineDash?: string;
    },
  ): void {
    const { u, v, fill = '#1c6fc4', alpha = 0.32 } = options;
    const res = options.res ?? 36;
    const nu = Math.max(2, Array.isArray(res) ? res[0] : res);
    const nv = Math.max(2, Array.isArray(res) ? res[1] : res);

    const grid: V3[][] = Array.from({ length: nu + 1 }, (_, i) => {
      const uu = u[0] + ((u[1] - u[0]) * i) / nu;
      return Array.from({ length: nv + 1 }, (_, j) => {
        const vv = v[0] + ((v[1] - v[0]) * j) / nv;
        return f(uu, vv);
      });
    });

    for (let i = 0; i < nu; i += 1) {
      for (let j = 0; j < nv; j += 1) {
        this.current.push({
          kind: 'face',
          points: [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]],
          fill,
          alpha,
          seam: options.seam ?? true,
          ...(options.outline ? { outline: options.outline } : {}),
          ...(options.outlineDash ? { outlineDash: options.outlineDash } : {}),
          outlineAlpha: 1,
          depth: 0,
        });
      }
    }

    if (options.wire) {
      const wireAlpha = options.wireAlpha ?? 0.22;
      for (let i = 0; i <= nu; i += 2) {
        this.current.push({
          kind: 'line',
          points: grid[i],
          color: options.wire,
          width: 1,
          opacity: wireAlpha,
          depth: 0,
          arrow: false,
        });
      }
      for (let j = 0; j <= nv; j += 2) {
        this.current.push({
          kind: 'line',
          points: grid.map((row) => row[j]),
          color: options.wire,
          width: 1,
          opacity: wireAlpha,
          depth: 0,
          arrow: false,
        });
      }
    }
  }

  /** 折线 / 曲线 */
  curve(points: readonly V3[], options: LineStyle & { arrow?: boolean } = {}): void {
    if (points.length < 2) return;
    const {
      color = '#1c6fc4',
      width = 2.4,
      dash,
      opacity = 1,
      arrow = false,
    } = options;
    this.current.push({
      kind: 'line',
      points: [...points],
      color,
      width,
      ...(dash ? { dash } : {}),
      opacity,
      depth: 0,
      arrow,
    });
  }

  /** 填充多边形（用于平面片、切片） */
  polygon(points: readonly V3[], style: FaceStyle = {}): void {
    if (points.length < 3) return;
    const { fill = '#1c6fc4', alpha = 0.18 } = style;
    this.current.push({
      kind: 'face',
      points: [...points],
      fill,
      alpha,
      seam: style.seam ?? false,
      ...(style.outline ? { outline: style.outline } : {}),
      ...(style.outlineDash ? { outlineDash: style.outlineDash } : {}),
      outlineAlpha: style.outlineAlpha ?? 1,
      depth: 0,
    });
  }

  /** 由原点与两个方向张成的平行四边形 */
  plane(
    origin: V3,
    e1: V3,
    e2: V3,
    style: FaceStyle = {},
  ): void {
    const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    this.polygon(
      [
        origin,
        add(origin, e1),
        add(add(origin, e1), e2),
        add(origin, e2),
      ],
      style,
    );
  }

  /** 箭头：从 from 指向 to */
  arrow(from: V3, to: V3, options: LineStyle & { head?: boolean } = {}): void {
    const { color = '#1c6fc4', width = 2.2, dash, opacity = 1 } = options;
    this.current.push({
      kind: 'line',
      points: [from, to],
      color,
      width,
      ...(dash ? { dash } : {}),
      opacity,
      depth: 0,
      arrow: options.head ?? true,
    });
  }

  /** 点 */
  point(at: V3, options: { color?: string; radius?: number } = {}): void {
    this.current.push({
      kind: 'dot',
      at,
      color: options.color ?? '#1b2739',
      radius: options.radius ?? 3.4,
      depth: 0,
    });
  }

  /** 三维位置旁的文字（屏幕空间绘制，不会随视角变形） */
  label(at: V3, text: string, options: { color?: string; size?: number } = {}): void {
    this.current.push({
      kind: 'label',
      at,
      text,
      color: options.color ?? '#1b2739',
      size: options.size ?? 13,
      depth: 0,
    });
  }

  /** 统一投影、取景并绘制 */
  end(): void {
    this.primitives = this.current;
    this.draw();
  }

  private resize(): void {
    const rect = this.host.getBoundingClientRect();
    this.width = Math.max(280, Math.round(rect.width || 720));
    this.height = Math.max(240, Math.round(rect.height || 460));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }

  private project(x: number, y: number, z: number): Projected {
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const rx = x * cy - y * sy;
    const ry = x * sy + y * cy;
    return {
      x: rx,
      y: ry * sp - z * cp,
      near: -ry * cp + z * sp,
    };
  }

  private draw(): void {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    // ① 所有顶点投影一次，求包围盒
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    const projected: Projected[][] = this.primitives.map((primitive) => {
      const points =
        primitive.kind === 'face' || primitive.kind === 'line'
          ? primitive.points
          : [primitive.at];
      return points.map(([x, y, z]) => {
        const p = this.project(x, y, z);
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        return p;
      });
    });

    if (!Number.isFinite(minX)) return;

    // ② 自动取景：留白按比例，旋转时构图连续变化
    const spanX = Math.max(1e-6, maxX - minX);
    const spanY = Math.max(1e-6, maxY - minY);
    const padX = spanX * this.padding;
    const padY = spanY * this.padding;
    const k = Math.min(width / (spanX + padX * 2), height / (spanY + padY * 2));
    const ox = width / 2 - ((minX + maxX) / 2) * k;
    const oy = height / 2 - ((minY + maxY) / 2) * k;

    const screen = (p: Projected): [number, number] => [p.x * k + ox, p.y * k + oy];

    // ③ 记录每个面片的深度（平均 near）
    this.primitives.forEach((primitive, index) => {
      if (primitive.kind === 'face') {
        const ps = projected[index];
        primitive.depth = ps.reduce((sum, p) => sum + p.near, 0) / ps.length;
      }
    });

    // ④ 面片先画，远的先画
    const faces = this.primitives
      .map((primitive, index) => ({ primitive, index }))
      .filter((item) => item.primitive.kind === 'face')
      .sort((a, b) => a.primitive.depth - b.primitive.depth);

    for (const { primitive, index } of faces) {
      if (primitive.kind !== 'face') continue;
      const points = projected[index].map(screen);
      ctx.beginPath();
      points.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.globalAlpha = primitive.alpha;
      ctx.fillStyle = primitive.fill;
      ctx.fill();

      // 同色描边压白缝：alpha 压到三成，密网格也不会织成一块布
      if (primitive.seam) {
        ctx.globalAlpha = primitive.alpha * 0.28;
        ctx.strokeStyle = primitive.fill;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (primitive.outline) {
        ctx.globalAlpha = primitive.outlineAlpha;
        ctx.strokeStyle = primitive.outline;
        ctx.lineWidth = 1.2;
        if (primitive.outlineDash) ctx.setLineDash(primitive.outlineDash.split(' ').map(Number));
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // ⑤ 线与点、文字最后画，永远压在面片之上
    this.primitives.forEach((primitive, index) => {
      if (primitive.kind === 'line') {
        const points = projected[index].map(screen);
        ctx.globalAlpha = primitive.opacity;
        ctx.strokeStyle = primitive.color;
        ctx.lineWidth = primitive.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (primitive.dash) ctx.setLineDash(primitive.dash.split(' ').map(Number));
        ctx.beginPath();
        points.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        if (primitive.arrow) {
          const [x1, y1] = points[points.length - 2];
          const [x2, y2] = points[points.length - 1];
          const angle = Math.atan2(y2 - y1, x2 - x1);
          const head = 9;
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - Math.cos(angle - 0.4) * head, y2 - Math.sin(angle - 0.4) * head);
          ctx.lineTo(x2 - Math.cos(angle + 0.4) * head, y2 - Math.sin(angle + 0.4) * head);
          ctx.closePath();
          ctx.fillStyle = primitive.color;
          ctx.fill();
        }
      } else if (primitive.kind === 'dot') {
        const [x, y] = screen(projected[index][0]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = primitive.color;
        ctx.beginPath();
        ctx.arc(x, y, primitive.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (primitive.kind === 'label') {
        const [x, y] = screen(projected[index][0]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = primitive.color;
        ctx.font = `500 ${primitive.size}px Inter, "Noto Sans SC", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(primitive.text, x, y - 6);
      }
    });

    ctx.globalAlpha = 1;
  }

  private bind(): void {
    const canvas = this.canvas;

    const down = (event: PointerEvent): void => {
      this.dragging = true;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    };

    const move = (event: PointerEvent): void => {
      if (!this.dragging) return;
      const dx = event.clientX - this.lastX;
      const dy = event.clientY - this.lastY;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      this.yaw -= dx * 0.008;
      this.pitch = clamp(this.pitch + dy * 0.006, -PITCH_LIMIT, PITCH_LIMIT);
      this.onChange?.();
    };

    const up = (event: PointerEvent): void => {
      this.dragging = false;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('dblclick', () => this.resetView());
    canvas.addEventListener('keydown', (event) => {
      const step = 0.08;
      if (event.key === 'ArrowLeft') this.yaw += step;
      else if (event.key === 'ArrowRight') this.yaw -= step;
      else if (event.key === 'ArrowUp') this.pitch = clamp(this.pitch + step, -PITCH_LIMIT, PITCH_LIMIT);
      else if (event.key === 'ArrowDown') this.pitch = clamp(this.pitch - step, -PITCH_LIMIT, PITCH_LIMIT);
      else if (event.key === 'Home') return this.resetView();
      else return;
      event.preventDefault();
      this.onChange?.();
    });
  }
}
