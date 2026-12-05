/**
 * 代数系统与同态（纯数学，不碰 DOM）
 *
 * 代数系统 $(S,*)$：一个集合配一个二元运算。
 *   · 半群：运算**结合**，$(a*b)*c=a*(b*c)$；
 *   · 幺半群：半群 + **单位元** $e$，$e*a=a*e=a$；
 *   · 群：幺半群 + 每个元素有**逆元**，$a*a^{-1}=a^{-1}*a=e$。
 *
 * 同态：映射 $\varphi:(S,*)\to(T,\circ)$ **保运算**：
 *   $\varphi(a*b)=\varphi(a)\circ\varphi(b)$。
 *
 * 演示用 $\mathbb Z_4=\{0,1,2,3\}$ 的加法（模 4）：
 *   它是群；去掉单位元概念看结合律就是半群，补上单位元是幺半群，补上逆元是群。
 *   同态用 $\varphi:\mathbb Z_4\to\mathbb Z_2$，$\varphi(x)=x\bmod 2$，保加法。
 */

/** 整数模 n 的加法结果 */
export function addMod(a: number, b: number, n: number): number {
  return ((a + b) % n + n) % n;
}

/** 整数模 n 的乘法结果 */
export function mulMod(a: number, b: number, n: number): number {
  return ((a * b) % n + n) % n;
}

/** 结合律是否对所有三元组成立 */
export function isAssociative(
  n: number,
  op: (a: number, b: number) => number,
): boolean {
  for (let a = 0; a < n; a += 1) {
    for (let b = 0; b < n; b += 1) {
      for (let c = 0; c < n; c += 1) {
        if (op(op(a, b), c) !== op(a, op(b, c))) return false;
      }
    }
  }
  return true;
}

/** 找单位元；找不到返回 null */
export function findIdentity(n: number, op: (a: number, b: number) => number): number | null {
  for (let e = 0; e < n; e += 1) {
    let ok = true;
    for (let a = 0; a < n; a += 1) {
      if (op(e, a) !== a || op(a, e) !== a) {
        ok = false;
        break;
      }
    }
    if (ok) return e;
  }
  return null;
}

/** 每个元素的逆元（要求单位元存在）；缺失返回 null */
export function inverses(
  n: number,
  op: (a: number, b: number) => number,
  identity: number,
): Array<number | null> {
  const out: Array<number | null> = new Array(n).fill(null);
  for (let a = 0; a < n; a += 1) {
    for (let b = 0; b < n; b += 1) {
      if (op(a, b) === identity && op(b, a) === identity) {
        out[a] = b;
        break;
      }
    }
  }
  return out;
}

/** 是否存在逆元（对所有元素） */
export function hasAllInverses(
  n: number,
  op: (a: number, b: number) => number,
  identity: number,
): boolean {
  return inverses(n, op, identity).every((v) => v !== null);
}

/**
 * 一个代数系统的「阶梯」描述：它满足到半群/幺半群/群的哪一层。
 */
export interface AlgebraLevel {
  /** 结合律 */
  associative: boolean;
  /** 单位元（null 表示没有） */
  identity: number | null;
  /** 每个元素都有逆元（缺单位元时为 false） */
  invertible: boolean;
  /** 结论：'半群' | '幺半群' | '群' | '非半群' */
  level: '非半群' | '半群' | '幺半群' | '群';
}

export function classify(n: number, op: (a: number, b: number) => number): AlgebraLevel {
  const associative = isAssociative(n, op);
  if (!associative) return { associative, identity: null, invertible: false, level: '非半群' };
  const identity = findIdentity(n, op);
  if (identity === null) return { associative, identity: null, invertible: false, level: '半群' };
  const inv = inverses(n, op, identity);
  const invertible = inv.every((v) => v !== null);
  return {
    associative,
    identity,
    invertible,
    level: invertible ? '群' : '幺半群',
  };
}

/* ── 同态 ── */

export interface Homomorphism {
  name: string;
  from: number;
  to: number;
  fromOp: (a: number, b: number) => number;
  toOp: (a: number, b: number) => number;
  map: (x: number) => number;
}

/** 保运算：φ(a·b) = φ(a)∘φ(b)，对所有 a,b 成立 */
export function isHomomorphism(hom: Homomorphism): boolean {
  for (let a = 0; a < hom.from; a += 1) {
    for (let b = 0; b < hom.from; b += 1) {
      if (hom.map(hom.fromOp(a, b)) !== hom.toOp(hom.map(a), hom.map(b))) return false;
    }
  }
  return true;
}

/** 验证单个算式：返回两侧结果与是否相等 */
export function checkHomomorphismPair(
  hom: Homomorphism,
  a: number,
  b: number,
): { left: number; right: number; ok: boolean } {
  const left = hom.map(hom.fromOp(a, b));
  const right = hom.toOp(hom.map(a), hom.map(b));
  return { left, right, ok: left === right };
}

/* ── 演示用系统 ── */

/** $\mathbb Z_4$ 的加法（模 4）：结合、单位元 0、逆元齐全 → 群 */
export const Z4_ADD: AlgebraLevel = classify(4, (a, b) => addMod(a, b, 4));

/** $\mathbb Z_4$ 的乘法（模 4）：结合、单位元 1，但 2 没有逆元 → 幺半群 */
export const Z4_MUL: AlgebraLevel = classify(4, (a, b) => mulMod(a, b, 4));

/** $\varphi:\mathbb Z_4\to\mathbb Z_2$，$\varphi(x)=x\bmod 2$，保加法 */
export const HOM_Z4_TO_Z2: Homomorphism = {
  name: 'φ: ℤ₄ → ℤ₂',
  from: 4,
  to: 2,
  fromOp: (a, b) => addMod(a, b, 4),
  toOp: (a, b) => addMod(a, b, 2),
  map: (x) => x % 2,
};

/**
 * 不保运算的对照：$\psi(x)=1$（$x\ge2$）否则 $0$。
 * 反例 $a=b=1$：$\psi(1+1)=\psi(2)=1$，而 $\psi(1)+\psi(1)=0$，两边不等。
 */
export const HOM_BAD: Homomorphism = {
  name: 'ψ: ℤ₄ → ℤ₂（不保运算）',
  from: 4,
  to: 2,
  fromOp: (a, b) => addMod(a, b, 4),
  toOp: (a, b) => addMod(a, b, 2),
  map: (x) => (x >= 2 ? 1 : 0),
};

/** 加法结合律的演示三元组 */
export const ASSOC_DEMO: [number, number, number] = [1, 2, 3];

/** 单位元与逆元表（ℤ₄ 加法） */
export const IDENTITY_Z4 = 0;
export const INV_Z4: Array<[number, number]> = [
  [0, 0],
  [1, 3],
  [2, 2],
  [3, 1],
];
