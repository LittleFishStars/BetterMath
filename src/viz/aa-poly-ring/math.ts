/**
 * 多项式环与欧氏环（纯数学，不碰 DOM）
 *
 * 多项式用「次数由低到高」的系数数组表示：p[k] 是 x^k 的系数。
 */

export type Poly = readonly number[];

export function degree(p: Poly): number {
  for (let k = p.length - 1; k >= 0; k -= 1) {
    if (Math.abs(p[k] ?? 0) > 1e-12) return k;
  }
  return -1;
}

export function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

/** 模 p 逆元（p 为素数时非零元可逆） */
export function invMod(a: number, p: number): number {
  const v = mod(a, p);
  for (let x = 1; x < p; x += 1) {
    if (mod(v * x, p) === 1) return x;
  }
  return 0;
}

/** 在 F_p 上做带余除法，返回逐次消项记录 */
export function divideMod(a: Poly, b: Poly, p: number): {
  q: number[];
  r: number[];
  steps: Array<{ a: number[]; term: string; deg: number }>;
} {
  const db = degree(b);
  const lead = invMod(b[db] ?? 1, p);
  if (db < 0 || lead === 0) throw new Error('除式首项必须可逆');
  let rest = [...a];
  const q = new Array<number>(Math.max(0, degree(a) - db + 1)).fill(0);
  const steps: Array<{ a: number[]; term: string; deg: number }> = [];

  for (let guard = 0; guard < 32; guard += 1) {
    const dr = degree(rest);
    if (dr < db) break;
    const coeff = mod((rest[dr] ?? 0) * lead, p);
    const shift = dr - db;
    q[shift] = coeff;
    const coeffTxt = coeff === 1 ? '' : String(coeff);
    const term = shift === 0 ? coeffTxt : `${coeffTxt}x${shift === 1 ? '' : `^${shift}`}`;
    steps.push({ a: [...rest], term, deg: dr });
    for (let k = 0; k <= db; k += 1) {
      rest[k + shift] = mod((rest[k + shift] ?? 0) - coeff * (b[k] ?? 0), p);
    }
  }
  return { q, r: rest, steps };
}

const SUP = ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸'];

/** 降幂写法，系数按模 p 化简 */
export function polyText(poly: Poly, modP?: number): string {
  const top = degree(poly);
  if (top < 0) return '0';
  const coef = (k: number): number => (modP === undefined ? (poly[k] ?? 0) : mod(poly[k] ?? 0, modP));
  let out = '';
  for (let k = top; k >= 0; k -= 1) {
    const v = coef(k);
    if (Math.abs(v) < 1e-12) continue;
    const sign = out === '' ? (v < 0 ? '−' : '') : v < 0 ? ' − ' : ' + ';
    const abs = Math.abs(v);
    const body = k === 0 ? String(abs) : `${abs === 1 ? '' : String(abs)}x${SUP[k] ?? `^${k}`}`;
    out += `${sign}${body}`;
  }
  return out || '0';
}
