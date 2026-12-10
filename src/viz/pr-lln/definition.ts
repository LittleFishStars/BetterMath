/** 大数定律 */
import { exploreLesson } from '../kit/explore';
import { partA, partB } from './math';

export function createViz() {
  return exploreLesson([partA, partB]);
}
