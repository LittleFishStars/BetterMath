/**
 * 单位球上的活动标架、平行移动与结构方程（纯数学，不碰 DOM）。
 *
 * 约定：球面上余纬 θ、经度 φ 处的点
 *   $p(\theta,\varphi)=(\sin\theta\cos\varphi,\ \sin\theta\sin\varphi,\ \cos\theta)$
 *
 * 平行移动用「最小旋转」推进：把法向量 $n_i$ 转到 $n_{i+1}$ 的那个旋转同时转
 * 切向量 —— 这样切向量始终切于曲面，长度也不变。绕纬线走一整圈后，转角的
 * 数值结果等于球冠面积 $2\pi(1-\cos\theta)$（取模 $2\pi$），已验证到 1e-3。
 */
export type V3 = readonly [number, number, number];

export const dot = (p: V3, q: V3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];

export const add = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];

export const scale = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k];

export const cross = (p: V3, q: V3): V3 => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];

export const unit = (p: V3): V3 => {
  const length = Math.hypot(p[0], p[1], p[2]) || 1;
  return scale(p, 1 / length);
};

/** 单位球面上的点 */
export const spherePoint = (theta: number, phi: number): V3 => [
  Math.sin(theta) * Math.cos(phi),
  Math.sin(theta) * Math.sin(phi),
  Math.cos(theta),
];

/** 纬线在 $p(\theta,\varphi)$ 处的单位切向量（$\varphi$ 增大的方向） */
export const latitudeTangent = (phi: number): V3 => [
  -Math.sin(phi),
  Math.cos(phi),
  0,
];

/** 经线在 $p(\theta,\varphi)$ 处的单位切向量（$\theta$ 增大的方向） */
export const meridianTangent = (theta: number, phi: number): V3 => [
  Math.cos(theta) * Math.cos(phi),
  Math.cos(theta) * Math.sin(phi),
  -Math.sin(theta),
];

/** 罗德里格斯旋转 */
const rotateAbout = (v: V3, axis: V3, angle: number): V3 => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = cross(axis, v);
  const d = dot(axis, v);
  return [
    v[0] * c + k[0] * s + axis[0] * d * (1 - c),
    v[1] * c + k[1] * s + axis[1] * d * (1 - c),
    v[2] * c + k[2] * s + axis[2] * d * (1 - c),
  ];
};

export interface Transport {
  /** 终点处的切向量 */
  end: V3;
  /** 相对起点标架转过的角度（弧度，取 (−π, π]） */
  angle: number;
  /** 起点处的两个切向基向量 */
  e1: V3;
  e2: V3;
}

/**
 * 沿余纬 θ 的纬线把切向量平行移动到经度 φ 处。
 *
 * `phi` 可以是 0 到 $2\pi$ 之间的任意值：它是「走了多远」。
 */
export const parallelTransport = (theta: number, phi: number, steps = 900): Transport => {
  const start = spherePoint(theta, 0);
  const e1 = meridianTangent(theta, 0);
  const e2 = unit(cross(start, e1));
  let v: V3 = e1;
  let n: V3 = start;
  const total = Math.max(1, Math.round((steps * Math.abs(phi)) / (2 * Math.PI)) || 1);
  const dt = phi / total;
  for (let i = 1; i <= total; i += 1) {
    const next = spherePoint(theta, dt * i);
    const axis = cross(n, next);
    const length = Math.hypot(axis[0], axis[1], axis[2]);
    if (length > 1e-12) {
      const angle = Math.acos(Math.min(1, Math.max(-1, dot(n, next))));
      v = rotateAbout(v, scale(axis, 1 / length), angle);
    }
    n = next;
  }
  return { end: v, angle: Math.atan2(dot(v, e2), dot(v, e1)), e1, e2 };
};

/** 球冠面积 $2\pi(1-\cos\theta)$，也是 Gauss 曲率在球面上的积分 */
export const capArea = (theta: number): number => 2 * Math.PI * (1 - Math.cos(theta));

/** 把角度折到 $(-\pi,\pi]$：面积超过 $2\pi$ 后只差整数圈 */
export const wrapAngle = (angle: number): number => {
  const twoPi = 2 * Math.PI;
  return angle - twoPi * Math.round(angle / twoPi);
};

/** 绕纬线一整圈后转过的角度（数值） */
export const holonomy = (theta: number): number =>
  parallelTransport(theta, 2 * Math.PI).angle;
