/** 概率的公理与加法公式：用面积看事件 */
import { exploreLesson } from '../kit/explore';
import { partDisjoint, partOverlap } from './math';

export function createViz() {
  return exploreLesson([partDisjoint, partOverlap]);
}
