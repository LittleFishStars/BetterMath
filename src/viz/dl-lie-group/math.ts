/**
 * 李群与李代数 · 纯数学（不含任何 DOM）
 *
 * 李群有两层结构叠在一起：光滑流形 + 群。这两个条件合起来给了一个额外的礼物 ——
 * 左平移 L_a(g) = a·g 是微分同胚，于是 e 处的一个切向量能被搬到整个群上，
 * 「左不变向量场」与「李代数」因此是一回事。
 *
 * 本文件给三样东西：
 *   1. SO(2) ≅ S¹ 上的左不变场（每点同一个切向量）与对照用的怪场；
 *   2. SO(3) 上两个旋转的交换子：先 A 后 B 与先 B 后 A 差多小；
 *   3. 单参数子群 exp(tX)：一个数 t 送出一个旋转角 t。
 */

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
/** 3×3 矩阵，按行存 */
export type Mat3 = number[][];

/** 单位圆上的点 */
export const circlePoint = (theta: number): Vec2 => [Math.cos(theta), Math.sin(theta)];

/**
 * SO(2) 上的左不变向量场。
 *
 * e = (1,0) 处取切向量 v·(0,1)，左平移 g ↦ a·g 就是旋转，
 * 于是每一点的切向量都等于 v·(−sin θ, cos θ)：模长处处是 |v|。
 */
export const invariantTangent = (theta: number, v: number): Vec2 => [
  -Math.sin(theta) * v,
  Math.cos(theta) * v,
];

/** 对照：长度随位置变来变去的场，它不可能由 e 处一个向量决定 */
export const varyingTangent = (theta: number, v: number): Vec2 => {
  const scale = 1 + 0.65 * Math.sin(2 * theta);
  return [-Math.sin(theta) * v * scale, Math.cos(theta) * v * scale];
};

/** 考察用的球面点：z = 0，这样绕 z 轴的残差能被完整看到 */
export const BASE_POINT: Vec3 = [Math.cos(0.7), Math.sin(0.7), 0];

export function rotX(angle: number): Mat3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
}

export function rotY(angle: number): Mat3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    [c, 0, s],
    [0, 1, 0],
    [-s, 0, c],
  ];
}

/** a·b */
export function multiply(a: Mat3, b: Mat3): Mat3 {
  const out: Mat3 = [];
  for (let i = 0; i < 3; i += 1) {
    const row: number[] = [];
    for (let j = 0; j < 3; j += 1) {
      row.push(a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]);
    }
    out.push(row);
  }
  return out;
}

/** 转置（正交矩阵即逆） */
export function transpose(m: Mat3): Mat3 {
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => m[j][i]));
}

export function applyMat(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

const clampUnit = (value: number): number => Math.min(1, Math.max(-1, value));

/** 旋转矩阵的转角：arccos((tr − 1)/2) */
export function rotationAngle(m: Mat3): number {
  const trace = m[0][0] + m[1][1] + m[2][2];
  return Math.acos(clampUnit((trace - 1) / 2));
}

/**
 * 交换子 B·A·Bᵀ·Aᵀ：先 A 后 B，与「先 B 后 A」之间的差。
 *
 * 一阶上它等于 exp(αβ·[X,Y]) —— 这就是李括号出现的地方。
 */
export function commutator(alpha: number, beta: number): Mat3 {
  const a = rotX(alpha);
  const b = rotY(beta);
  return multiply(multiply(multiply(b, a), transpose(b)), transpose(a));
}

/** 从旋转矩阵的反对称部分取旋转轴（已归一化） */
export function rotationAxis(m: Mat3): Vec3 {
  const x = m[2][1] - m[1][2];
  const y = m[0][2] - m[2][0];
  const z = m[1][0] - m[0][1];
  const length = Math.hypot(x, y, z);
  if (length < 1e-9) return [0, 0, 1];
  return [x / length, y / length, z / length];
}

/** 两个单位向量之间的夹角 */
export function angleBetween(a: Vec3, b: Vec3): number {
  return Math.acos(clampUnit(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
}

/** 两条路径的终点：先 A 后 B 与先 B 后 A */
export function endpoints(alpha: number, beta: number): { first: Vec3; second: Vec3 } {
  return {
    first: applyMat(multiply(rotY(beta), rotX(alpha)), BASE_POINT),
    second: applyMat(multiply(rotX(alpha), rotY(beta)), BASE_POINT),
  };
}

const clampUnit2 = (value: number): number => Math.min(1, Math.max(-1, value));

/** 球面大圆弧（旋转作用下点始终在单位球上，所以这一段就是轨道） */
export function sphereArc(a: Vec3, b: Vec3, steps: number): Vec3[] {
  const dot = clampUnit2(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const angle = Math.acos(dot);
  if (angle < 1e-9) return [a];
  let ux = b[0] - dot * a[0];
  let uy = b[1] - dot * a[1];
  let uz = b[2] - dot * a[2];
  let length = Math.hypot(ux, uy, uz);
  if (length < 1e-9) {
    const [x, y, z] = a;
    ux = Math.abs(z) < 0.9 ? -y : 0;
    uy = Math.abs(z) < 0.9 ? x : -z;
    uz = Math.abs(z) < 0.9 ? 0 : y;
    length = Math.hypot(ux, uy, uz) || 1;
  }
  ux /= length;
  uy /= length;
  uz /= length;
  const out: Vec3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const s = (angle * i) / steps;
    const c = Math.cos(s);
    const sn = Math.sin(s);
    out.push([a[0] * c + ux * sn, a[1] * c + uy * sn, a[2] * c + uz * sn]);
  }
  return out;
}
