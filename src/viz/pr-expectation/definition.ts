/** 数学期望：加权平均与重心（概率论 · 第四章） */
import { exploreLesson } from '../kit/explore';
import { partCurve, partShape } from './math';

export function createViz() {
  return exploreLesson([partShape, partCurve]);
}
