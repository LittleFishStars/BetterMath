/**
 * 形式推理规则的纯数学部分。
 * 不碰 DOM。
 */

/** 命题值 */
export type Truth = boolean;

/**
 * 假言推理（modus ponens）：
 *   前提 P 为真，且 P → Q 为真，则结论 Q 为真。
 */
export function modusPonens(p: Truth, pImpliesQ: Truth): Truth {
  return p && pImpliesQ;
}

/**
 * 拒取式（modus tollens）：
 *   后件 Q 为假（¬Q 真），且 P → Q 为真，则前件 P 必为假（¬P 真）。
 * 返回的是「能否推出 ¬P」的判定。
 */
export function modusTollens(notQ: Truth, pImpliesQ: Truth): Truth {
  return notQ && pImpliesQ;
}

/**
 * 归纳推理：
 *   已知 P(k) 为真，且对所有 k 都有 P(k) → P(k+1)，
 *   则可推出 P(k+1) 为真。
 * 返回的是 P(k+1) 是否成立。
 */
export function inductionStep(pK: Truth, pKImpliesNext: Truth): Truth {
  return pK && pKImpliesNext;
}

/**
 * 推理链：把给定的命题串成一条链，逐个检查每一步的真值。
 * 每一步用 (前提列表, 规则) 描述，输出结论。
 */
export interface RuleStep {
  name: string;
  premises: readonly Truth[];
  rule: 'modusPonens' | 'modusTollens' | 'induction';
}

export interface ChainStepResult {
  name: string;
  premises: readonly Truth[];
  rule: RuleStep['rule'];
  conclusion: boolean;
}

/** 按规则求一个步骤的结论 */
export function stepConclusion(step: RuleStep): boolean {
  switch (step.rule) {
    case 'modusPonens':
      return step.premises.length >= 2
        ? modusPonens(step.premises[0], step.premises[1])
        : false;
    case 'modusTollens':
      return step.premises.length >= 2
        ? modusTollens(step.premises[0], step.premises[1])
        : false;
    case 'induction':
      return step.premises.length >= 2
        ? inductionStep(step.premises[0], step.premises[1])
        : false;
  }
}
