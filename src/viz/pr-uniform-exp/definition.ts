/** 均匀分布与指数分布：等可能与无记忆性（概率论 · 第二章） */
import { exploreLesson } from '../kit/explore';
import { partUniform, partMemoryless } from './math';

export function createViz() {
  return exploreLesson([partUniform, partMemoryless]);
}
