/**
 * 一阶逻辑量词的纯数学部分。
 * 不碰 DOM。
 */

/** 谓词对域中每个元素求值的结果（真 / 假） */
export type Predicate = readonly boolean[];

/** 全称量词：所有元素都满足 */
export function forAll(p: Predicate): boolean {
  return p.every(Boolean);
}

/** 存在量词：至少有一个元素满足 */
export function exists(p: Predicate): boolean {
  return p.some(Boolean);
}

/** ¬∀x P(x)：并非所有元素都满足 */
export function notForAll(p: Predicate): boolean {
  return !forAll(p);
}

/** ∃x ¬P(x)：至少有一个元素不满足 */
export function existsNot(p: Predicate): boolean {
  return p.some((v) => !v);
}

/** 关键恒等式：¬∀x P(x) ≡ ∃x ¬P(x) */
export function negationEquivalence(p: Predicate): { left: boolean; right: boolean } {
  return { left: notForAll(p), right: existsNot(p) };
}

/** 域中元素的数量（用于说明文字） */
export function sizeOf(p: Predicate): number {
  return p.length;
}