/**
 * 分段进度条 + 播放控制
 *
 * 每个可视化都要有这套东西，所以单独成一个组件：
 *   · 进度条按「这段要播多少秒」分配物理宽度，段与段断开成独立胶囊
 *   · 关键帧圆点落在断口正中
 *   · 播放 / 暂停 / 回到开头 / 下一节 / 倍速
 *   · 拖动、键盘（方向键微调、Home/End 跳首尾、空格播放暂停）
 *
 * 组件只负责「时间」，不知道画面是什么 —— 每次进度变化通过 onProgress 通知外面。
 */

import { h } from './svg';

export interface VizSegment {
  /** 内部进度的起止（0..1） */
  tFrom: number;
  tTo: number;
  /** 这一段播放要花的秒数，决定它在进度条上的宽度 */
  seconds: number;
}

export interface TimelineOptions {
  segments: readonly VizSegment[];
  /** 关键帧的内部进度，决定圆点位置 */
  keyframes: readonly number[];
  /**
   * 播放到这里自动停下，等用户手动继续。
   *
   * 用在「这一幕要你自己动手感受」的地方：进度走到该幕的起点就暂停，
   * 把控制权交回去。拖动、点关键帧不受影响 —— 只有播放会被拦。
   */
  pauseAt?: readonly number[] | undefined;
  /**
   * 「先猜再看」的检查点位置（内部进度）。
   *
   * 自动播放跨过时停在该点并回调 onCheckpoint，由外壳弹问题；
   * 同一个位置只问一次 —— 答完接着播，不会反复打断。
   * 拖动进度条跨过不算，只有播放会触发。
   */
  checkpoints?: readonly number[] | undefined;
  /** 跨过检查点（见 checkpoints）时通知外壳 */
  onCheckpoint?: ((t: number) => void) | undefined;
  /** 进度变化（拖动 / 播放 / 跳转都会触发） */
  onProgress: (t: number) => void;
}

/**
 * 倍速档位。
 *
 * 默认**不是** 1×：页面里写的秒数是「按 1× 算的真实时长」，而实测（见
 * docs/viz-audit-2026-12.md）单幕中位只有 3.5 秒，说明文字中位 32 字 ——
 * 按中文 8–10 字/秒，眼睛在字和图之间切一次这一幕就过去了。
 *
 * 与其逐页改 300 多个 pages 的秒数，不如把默认播放速度压到 0.75×：
 * 单幕实际停留从 3.5 秒变成约 4.7 秒，而用户想要快随时能点倍速。
 */
const SPEEDS = [0.5, 0.75, 1, 1.5, 2] as const;
/** 默认档位：0.75×（见上） */
const DEFAULT_SPEED_INDEX = 1;

/** 段与段之间的间隙，与 CSS 的 gap 保持一致（用于圆点定位） */
const SEGMENT_GAP = 7;

export class Timeline {
  readonly root: HTMLElement;

  private readonly segments: readonly VizSegment[];
  private readonly keyframes: readonly number[];
  private readonly pauseAt: readonly number[];
  private readonly checkpoints: readonly number[];
  private readonly onCheckpoint: ((t: number) => void) | undefined;
  private readonly onProgress: (t: number) => void;

  /** 已经问过的检查点：重播不再追问 */
  private readonly asked = new Set<number>();

  private t = 0;
  private playing = false;
  private speedIndex = DEFAULT_SPEED_INDEX;
  private raf = 0;
  private lastFrame = 0;

  private readonly track: HTMLElement;
  private readonly fills: HTMLElement[] = [];
  private readonly marks: HTMLElement[] = [];
  private markPositions: number[] = [];
  private readonly resizeObserver: ResizeObserver | null;

  private readonly playBtn: HTMLButtonElement;
  private readonly resetBtn: HTMLButtonElement;
  private readonly nextBtn: HTMLButtonElement;
  private readonly speedBtn: HTMLButtonElement;

  private readonly totalSeconds: number;

  constructor(options: TimelineOptions) {
    this.segments = options.segments;
    this.keyframes = options.keyframes;
    this.pauseAt = [...(options.pauseAt ?? [])].sort((a, b) => a - b);
    this.checkpoints = [...(options.checkpoints ?? [])].sort((a, b) => a - b);
    this.onCheckpoint = options.onCheckpoint;
    this.onProgress = options.onProgress;
    // 秒数是小数，直接累加会带出 18.799999999999997 这种噪声，
    // 它会出现在进度条的 aria-valuemax 上。取两位小数即可。
    this.totalSeconds = Number(
      options.segments.reduce((sum, s) => sum + s.seconds, 0).toFixed(2),
    );

    this.root = h('div', { class: 'viz__timeline' });
    this.root.innerHTML = `
      <div class="viz__controls">
        <button class="viz__play" type="button" aria-label="播放动画">
          <span class="viz__play-icon" aria-hidden="true"></span>
        </button>
        <button class="viz__reset" type="button" aria-label="回到开头">
          <svg class="viz__reset-icon" viewBox="0 0 24 24" aria-hidden="true"
               fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
      </div>

      <div class="viz__track" role="slider" tabindex="0"
           aria-label="动画进度" aria-valuemin="0" aria-valuemax="${this.totalSeconds}"
           aria-valuenow="0">
        <div class="viz__segments"></div>
        <div class="viz__marks"></div>
      </div>

      <div class="viz__controls viz__controls--end">
        <button class="viz__next" type="button" aria-label="下一节">
          <svg class="viz__next-icon" viewBox="0 0 24 24" aria-hidden="true"
               fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 5l10 7-10 7z" fill="currentColor" stroke="none" />
            <line x1="19" y1="5" x2="19" y2="19" />
          </svg>
        </button>
        <button class="viz__speed" type="button" aria-label="播放倍速 ${SPEEDS[DEFAULT_SPEED_INDEX]}×">${SPEEDS[DEFAULT_SPEED_INDEX]}×</button>
      </div>
    `;

    const q = <T extends Element>(sel: string): T => this.root.querySelector(sel) as T;
    this.track = q<HTMLElement>('.viz__track');
    this.playBtn = q<HTMLButtonElement>('.viz__play');
    this.resetBtn = q<HTMLButtonElement>('.viz__reset');
    this.nextBtn = q<HTMLButtonElement>('.viz__next');
    this.speedBtn = q<HTMLButtonElement>('.viz__speed');

    this.buildSegments();
    this.bindEvents();

    this.resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          this.measureMarks();
          this.paintTrack();
        });
    this.resizeObserver?.observe(this.track);
  }

  // ── 时间换算 ──

  /** 内部进度 → 时间轴秒数 */
  tToTime(t: number): number {
    let acc = 0;
    for (const s of this.segments) {
      if (t <= s.tTo) return acc + ((t - s.tFrom) / (s.tTo - s.tFrom)) * s.seconds;
      acc += s.seconds;
    }
    return this.totalSeconds;
  }

  /** 时间轴秒数 → 内部进度 */
  timeToT(time: number): number {
    let acc = 0;
    for (const s of this.segments) {
      if (time <= acc + s.seconds) {
        return s.tFrom + ((time - acc) / s.seconds) * (s.tTo - s.tFrom);
      }
      acc += s.seconds;
    }
    return 1;
  }

  // ── 构建 ──

  private buildSegments(): void {
    const host = this.root.querySelector('.viz__segments') as HTMLElement;
    const marksHost = this.root.querySelector('.viz__marks') as HTMLElement;

    for (const segment of this.segments) {
      const seg = h('div', { class: 'viz__segment' });
      // flex 按秒数分配宽度 —— 这就是「长度与时长成正比」
      seg.style.flexGrow = String(segment.seconds);
      const fill = h('div', { class: 'viz__fill' });
      seg.append(fill);
      host.append(seg);
      this.fills.push(fill);
    }

    this.keyframes.forEach((_, index) => {
      const dot = h('button', {
        class: 'viz__mark',
        type: 'button',
        'aria-label': `关键帧 ${index + 1}`,
      }) as HTMLButtonElement;
      dot.addEventListener('click', (event) => {
        event.stopPropagation();
        this.stop();
        this.setT(this.keyframes[index]);
      });
      marksHost.append(dot);
      this.marks.push(dot);
    });
  }

  private bindEvents(): void {
    this.playBtn.addEventListener('click', () => {
      if (this.playing) this.stop();
      else this.play();
    });

    this.resetBtn.addEventListener('click', () => {
      this.stop();
      this.setT(0);
    });

    this.nextBtn.addEventListener('click', () => {
      this.stop();
      const next = this.keyframes.find((k) => k > this.t + 0.005);
      this.setT(next ?? 1);
    });

    this.speedBtn.addEventListener('click', () => {
      this.speedIndex = (this.speedIndex + 1) % SPEEDS.length;
      this.speedBtn.textContent = `${SPEEDS[this.speedIndex]}×`;
      this.speedBtn.setAttribute('aria-label', `播放倍速 ${SPEEDS[this.speedIndex]} 倍`);
    });

    let dragging = false;
    const seek = (clientX: number): void => {
      const rect = this.track.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      this.setT(this.timeToT(ratio * this.totalSeconds));
    };

    this.track.addEventListener('pointerdown', (event) => {
      dragging = true;
      this.stop();
      this.track.setPointerCapture(event.pointerId);
      seek(event.clientX);
    });
    this.track.addEventListener('pointermove', (event) => {
      if (dragging) seek(event.clientX);
    });
    const endDrag = (): void => {
      dragging = false;
    };
    this.track.addEventListener('pointerup', endDrag);
    this.track.addEventListener('pointercancel', endDrag);

    this.track.addEventListener('keydown', (event) => {
      const step = 0.02;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
        event.preventDefault();
        this.stop();
        this.setT(this.t + step);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        event.preventDefault();
        this.stop();
        this.setT(this.t - step);
      } else if (event.key === 'Home') {
        event.preventDefault();
        this.stop();
        this.setT(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        this.stop();
        this.setT(1);
      } else if (event.key === ' ') {
        event.preventDefault();
        if (this.playing) this.stop();
        else this.play();
      }
    });
  }

  // ── 播放 ──

  get progress(): number {
    return this.t;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  setT(t: number): void {
    this.t = Math.min(1, Math.max(0, t));
    this.paintTrack();
    this.onProgress(this.t);
  }

  play(): void {
    if (this.playing) return;
    if (this.t >= 0.999) this.t = 0;

    // 刚在某个暂停点停下时，先把进度往外推一丝再开播。
    //
    // 停在暂停点上时 `before === pause`，严格小于不成立，本来就不会再停；
    // 但只要这个值因为任何一次换算落成 0.1799999…（暂停点 0.18），
    // 第一帧立刻就会被判成「又跨过了一次」，表现为「点了播放马上又停」。
    // 推过那一点就没有这个边界可言了。
    if (
      this.pauseAt.some((p) => Math.abs(this.t - p) < 1e-9) ||
      this.checkpoints.some((p) => Math.abs(this.t - p) < 1e-9)
    ) {
      this.t = Math.min(1, this.t + 1e-6);
      this.paintTrack();
    }

    this.playing = true;
    this.playBtn.classList.add('is-playing');
    this.playBtn.setAttribute('aria-label', '暂停动画');
    this.lastFrame = performance.now();

    const step = (now: number): void => {
      if (!this.playing) return;
      // dt 必须夹在 [0, 64] 之间：
      //   · 上界 64ms —— 切后台回来别一下跳完；
      //   · 下界 0 —— rAF 的时间戳和 performance.now() 不总是同源，
      //     第一帧可能算出负值。负的步长会让进度往回退，
      //     退到暂停点之前，下一帧再跨过去就又触发一次暂停 ——
      //     表现为「自动暂停后点播放，马上又停」。
      const dt = Math.min(64, Math.max(0, now - this.lastFrame));
      this.lastFrame = now;
      const before = this.t;
      const seconds = this.tToTime(this.t) + (dt / 1000) * SPEEDS[this.speedIndex];
      this.t = seconds >= this.totalSeconds ? 1 : this.timeToT(seconds);

      // 跨过某个暂停点 / 检查点就停在该点，把控制权交回用户。
      // 用「before < p <= t」判断，暂停后再点播放不会立刻又停（before 已等于 p）。
      // 两者落在同一个点时先提问：答完继续播，暂停点已被越过，不会再拦一次。
      const pause = this.pauseAt.find((p) => before < p && this.t >= p);
      const ask = this.checkpoints.find((p) => before < p && this.t >= p && !this.asked.has(p));

      // 同一个点时让提问优先：否则先停在暂停点，再开播就跨过了它，问题永远问不出来
      const next = ask !== undefined && (pause === undefined || ask <= pause) ? ask : pause;

      if (next !== undefined) {
        this.t = next;
        this.paintTrack();
        this.onProgress(this.t);
        this.stop();
        if (ask === next) {
          this.asked.add(next);
          this.onCheckpoint?.(next);
        }
        return;
      }

      this.paintTrack();
      this.onProgress(this.t);
      if (this.t >= 1) {
        this.stop();
        return;
      }
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  stop(): void {
    this.playing = false;
    this.playBtn.classList.remove('is-playing');
    this.playBtn.setAttribute('aria-label', '播放动画');
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  destroy(): void {
    this.stop();
    this.resizeObserver?.disconnect();
  }

  // ── 绘制进度条 ──

  /** 量出每个关键帧圆点该落在哪一像素（落在断口正中） */
  private measureMarks(): void {
    const segments = [...this.root.querySelectorAll<HTMLElement>('.viz__segment')];
    if (segments.length === 0) return;

    const positions: number[] = [segments[0].offsetLeft];
    for (let i = 1; i < segments.length; i += 1) {
      const prev = segments[i - 1];
      const prevRight = prev.offsetLeft + prev.offsetWidth;
      const nextLeft = segments[i].offsetLeft;
      positions.push(prevRight + (nextLeft - prevRight) / 2);
    }
    const last = segments[segments.length - 1];
    positions.push(last.offsetLeft + last.offsetWidth);
    this.markPositions = positions;
  }

  private paintTrack(): void {
    this.segments.forEach((segment, index) => {
      const local = (this.t - segment.tFrom) / (segment.tTo - segment.tFrom);
      this.fills[index].style.width = `${Math.min(1, Math.max(0, local)) * 100}%`;
    });

    this.marks.forEach((dot, index) => {
      const pos = this.markPositions[index];
      if (pos !== undefined) dot.style.left = `${pos}px`;
      dot.classList.toggle('is-active', Math.abs(this.t - this.keyframes[index]) < 0.05);
    });

    this.track.setAttribute('aria-valuenow', this.tToTime(this.t).toFixed(1));
  }
}

export { SEGMENT_GAP };
