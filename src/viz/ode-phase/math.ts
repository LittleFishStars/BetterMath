/**
 * 相平面与线性化稳定（纯数学，不碰 DOM）
 *
 * 本页的每个矩阵都是「某个非线性系统在平衡点处的雅可比」，所以
 * 画出来的线性相图就是「平衡点附近」的样子 —— 这正是 Hartman–Grobman 的读法：
 * 只要特征值没有零实部，非线性系统在平衡点邻域与它的线性化拓扑等价。
 *
 * 四种标准型（迹 τ、行列式 Δ、判别式 D = τ² − 4Δ）：
 *
 *   鞍点     τ = 1,  Δ = −2    特征值 2, −1
 *   稳定节点 τ = −3, Δ = 2     特征值 −1, −2
 *   稳定焦点 τ = −0.8, Δ = 4.16 特征值 −0.4 ± 2i
 *   中心     τ = 0,  Δ = 4     特征值 ±2i
 *
 * 加上可调参数 (a, b)：A = [[a, −b], [b, a]]，特征值 a ± bi，
 *
 *   a < 0 焦点（收敛），a = 0 中心（闭合），a > 0 焦点（发散）。
 *
 * 斜线阴影表示「离开不动点会越走越远」的那一块（暖色，只在这里表达「不稳定」）。
 */

export type Vec = readonly [number, number];
export type Mat = readonly [readonly [number, number], readonly [number, number]];

/** 参数化矩阵：特征值 a ± bi */
export function familyMatrix(a: number, b: number): Mat {
  return [
    [a, -b],
    [b, a],
  ];
}

/** A x */
export function apply(m: Mat, v: Vec): Vec {
  return [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
}

export interface Eigen {
  /** 迹 */
  trace: number;
  /** 行列式 */
  det: number;
  /** 判别式 τ² − 4Δ */
  disc: number;
  /** 实部 */
  re: number;
  /** 虚部绝对值 */
  im: number;
}

export function eigen(m: Mat): Eigen {
  const trace = m[0][0] + m[1][1];
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const disc = trace * trace - 4 * det;
  const re = trace / 2;
  const im = disc < 0 ? Math.sqrt(-disc) / 2 : 0;
  return { trace, det, disc, re, im };
}

export type Kind = 'node' | 'saddle' | 'focus' | 'center' | 'degenerate';

export interface Classification {
  kind: Kind;
  /** 中文名 */
  name: string;
  /** 稳定性：渐近稳定 / 不稳定 / 中性（中心） */
  stability: 'asymptotically stable' | 'unstable' | 'neutral';
  stabilityName: string;
  /** 特征值字符串，面板显示 */
  eigenText: string;
  /** 线性化能推出的结论 */
  note: string;
}

/**
 * 按迹与判别式分类。判别式接近 0 时单独给「退化节点/退化星形」，
 * 因为实根重根时非线性系统的行为可能完全不同（例如 [[0,1],[0,0]] 这种幂零）。
 */
export function classify(m: Mat): Classification {
  const e = eigen(m);
  const tol = 1e-9;

  if (Math.abs(e.disc) < tol && Math.abs(e.im) < tol) {
    // 重根（可能是退化节点，也可能幂零）
    const nilpotent = Math.abs(e.trace) < tol && Math.abs(e.det) < tol;
    return {
      kind: 'degenerate',
      name: nilpotent ? '退化（幂零）' : '退化节点',
      stability: nilpotent ? 'neutral' : e.re < 0 ? 'asymptotically stable' : 'unstable',
      stabilityName: nilpotent ? '中性（线性化失效）' : e.re < 0 ? '渐近稳定' : '不稳定',
      eigenText: `λ = ${fmtNum(e.re)}（二重）`,
      note: nilpotent
        ? '线性化给不出结论，要看高阶项'
        : e.re < 0
          ? '轨道沿单一方向收进原点'
          : '轨道沿单一方向离开原点',
    };
  }

  if (e.det < 0) {
    return {
      kind: 'saddle',
      name: '鞍点',
      stability: 'unstable',
      stabilityName: '不稳定',
      eigenText: `λ = ${fmtNum(e.re + Math.sqrt(e.re * e.re - e.det))}, ${fmtNum(e.re - Math.sqrt(e.re * e.re - e.det))}`,
      note: '一个方向进入、一个方向离开，非线性系统同样是鞍点',
    };
  }

  if (e.im > tol) {
    if (Math.abs(e.re) < tol) {
      return {
        kind: 'center',
        name: '中心',
        stability: 'neutral',
        stabilityName: '中性',
        eigenText: `λ = ±${fmtNum(e.im)}i`,
        note: '线性化只给中心；非线性系统可能被扭成螺旋',
      };
    }
    return {
      kind: 'focus',
      name: '焦点',
      stability: e.re < 0 ? 'asymptotically stable' : 'unstable',
      stabilityName: e.re < 0 ? '渐近稳定' : '不稳定',
      eigenText: `λ = ${fmtNum(e.re)} ± ${fmtNum(e.im)}i`,
      note: e.re < 0 ? '一边转一边收进原点' : '一边转一边螺旋离开',
    };
  }

  return {
    kind: 'node',
    name: '节点',
    stability: e.re < 0 ? 'asymptotically stable' : 'unstable',
    stabilityName: e.re < 0 ? '渐近稳定' : '不稳定',
    eigenText: `λ = ${fmtNum(e.re + Math.sqrt(Math.max(0, e.disc)) / 2)}, ${fmtNum(e.re - Math.sqrt(Math.max(0, e.disc)) / 2)}`,
    note: e.re < 0 ? '两条主方向都收进原点' : '两条主方向都离开原点',
  };
}

/** 数字格式：保留两位，去掉尾零 */
export function fmtNum(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = value.toFixed(2);
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') || '0' : fixed;
}

/**
 * 轨道采样：用解析解而不是数值积分，拖动参数时不会漂。
 * 复特征值 A = aI + bJ，e^{At} = e^{at}(cos bt · I + sin bt · J)。
 */
export function orbit(m: Mat, x0: Vec, tMax: number, steps: number): Vec[] {
  const e = eigen(m);
  const out: Vec[] = [];
  if (e.im > 1e-9) {
    // A = re·I + im·J（J 是旋转 90° 的矩阵）
    const j = [
      [m[0][0] - e.re, m[0][1]],
      [m[1][0], m[1][1] - e.re],
    ] as const;
    // J 满足 J² = −im² I
    for (let i = 0; i <= steps; i += 1) {
      const t = (tMax * i) / steps;
      const ea = Math.exp(e.re * t);
      const c = Math.cos(e.im * t);
      const s = Math.sin(e.im * t) / e.im;
      const a = ea * (c + s * j[0][0]);
      const b = ea * s * j[0][1];
      const cc = ea * s * j[1][0];
      const d = ea * (c + s * j[1][1]);
      out.push([a * x0[0] + b * x0[1], cc * x0[0] + d * x0[1]]);
    }
    return out;
  }

  // 实根：A = r₁P₁ + r₂P₂
  const root = Math.sqrt(Math.max(0, e.disc));
  const r1 = e.re + root / 2;
  const r2 = e.re - root / 2;
  if (Math.abs(r1 - r2) < 1e-9) {
    const r = r1;
    const n = [
      [m[0][0] - r, m[0][1]],
      [m[1][0], m[1][1] - r],
    ] as const;
    for (let i = 0; i <= steps; i += 1) {
      const t = (tMax * i) / steps;
      const er = Math.exp(r * t);
      const a = er * (1 + n[0][0] * t);
      const b = er * n[0][1] * t;
      const cc = er * n[1][0] * t;
      const d = er * (1 + n[1][1] * t);
      out.push([a * x0[0] + b * x0[1], cc * x0[0] + d * x0[1]]);
    }
    return out;
  }
  const k1 = 1 / (r1 - r2);
  const k2 = -k1;
  for (let i = 0; i <= steps; i += 1) {
    const t = (tMax * i) / steps;
    const e1 = Math.exp(r1 * t);
    const e2 = Math.exp(r2 * t);
    const a = e1 * k1 * (m[0][0] - r2) + e2 * k2 * (m[0][0] - r1);
    const b = e1 * k1 * m[0][1] + e2 * k2 * m[0][1];
    const cc = e1 * k1 * m[1][0] + e2 * k2 * m[1][0];
    const d = e1 * k1 * (m[1][1] - r2) + e2 * k2 * (m[1][1] - r1);
    out.push([a * x0[0] + b * x0[1], cc * x0[0] + d * x0[1]]);
  }
  return out;
}

/** 一个点被送到「下一瞬间」的位置：相图箭头用 */
export function flow(m: Mat, p: Vec, dt = 0.12): Vec {
  const v = apply(m, p);
  return [p[0] + v[0] * dt, p[1] + v[1] * dt];
}

/** 特征向量方向（实根时）；重根/复根返回 null */
export function eigenDirections(m: Mat): [Vec, Vec] | null {
  const e = eigen(m);
  if (e.disc < 1e-9) return null;
  const root = Math.sqrt(e.disc);
  const dirs: Vec[] = [];
  for (const r of [e.re + root / 2, e.re - root / 2]) {
    // (A − rI)v = 0 → v 取 (b, r − a) 或 (r − d, c)
    const b = m[0][1];
    const c = m[1][0];
    const v: Vec = Math.abs(b) > 1e-9 ? [b, r - m[0][0]] : [r - m[1][1], c];
    const len = Math.hypot(v[0], v[1]) || 1;
    dirs.push([v[0] / len, v[1] / len]);
  }
  return [dirs[0], dirs[1]];
}

/** 在迹–行列式平面上定位当前矩阵（画分类图用） */
export function positionInTraceDet(m: Mat): { trace: number; det: number } {
  const e = eigen(m);
  return { trace: e.trace, det: e.det };
}
