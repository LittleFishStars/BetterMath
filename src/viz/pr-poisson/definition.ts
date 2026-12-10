/** 泊松分布：稀有事件的计数（概率论 · 第二章） */
import { exploreLesson } from '../kit/explore';
import { partPeak, partShape } from './math';

export function createViz() {
  return exploreLesson([partShape, partPeak]);
}
