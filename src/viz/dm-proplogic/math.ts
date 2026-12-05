/**
 * 命题逻辑真值计算的纯数学部分。
 * 不碰 DOM。
 */

export type Form = boolean;

/** 五个联结词，键即面板上的符号 */
export const CONNECTIVE_LABELS = ['¬p', 'p ∧ q', 'p ∨ q', 'p → q', 'p ↔ q'] as const;
export type ConnectiveLabel = (typeof CONNECTIVE_LABELS)[number];

/**
 * 计算联结词的真值。
 * p：前件；q：后件（¬p 只看 p）。
 */
export function connectiveTruth(p: boolean, q: boolean, op: ConnectiveLabel): boolean {
  switch (op) {
    case '¬p':
      return !p;
    case 'p ∧ q':
      return p && q;
    case 'p ∨ q':
      return p || q;
    case 'p → q':
      // 前件真后件假 = 假；其余皆真
      return !(p === true && q === false);
    case 'p ↔ q':
      return p === q;
  }
}

/** 4 行真值表的输入：A 高位、B 低位 */
export const ROWS: ReadonlyArray<readonly [boolean, boolean]> = [
  [false, false],
  [false, true],
  [true, false],
  [true, true],
];

/** 该行是否是「前真后假」（p→q 唯一的假） */
export function isAntecedentTrueConsequentFalse(row: readonly [boolean, boolean]): boolean {
  return row[0] === true && row[1] === false;
}