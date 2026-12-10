/** 二项分布：重复独立试验（概率论 · 第二章） */
import { exploreLesson } from '../kit/explore';
import { partMoments, partShape } from './math';

export function createViz() {
  return exploreLesson([partShape, partMoments]);
}
