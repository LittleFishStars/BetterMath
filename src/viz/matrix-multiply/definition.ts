/**
 * 矩阵乘法（线性代数）
 *
 * 两节，共用一张矢量画布（见 canvas.ts）：
 *
 *   ① 矩阵与向量相乘 —— A 的两列就是两个基向量，拖动它们，
 *      整张网格跟着变形，v 被送到 A v。讲的是「矩阵 = 线性变换」。
 *   ② 矩阵与矩阵相乘 —— 两组基向量（A 的两列、B 的两列），
 *      乘积 AB 的两列就是 A 作用在 B 的两列上的结果。讲的是「乘法 = 复合」。
 *
 * 两节都没有时间轴：它们要读者自己拖，播放键只会碍事。
 * 底部的「上一节 / 下一节」由外壳提供。
 */
import type { MultiPartViz } from '../types';
import { createVectorPart } from './vector-part';
import { createProductPart } from './product-part';

export function createMatrixMultiplyViz(): MultiPartViz {
  return {
    parts: [createVectorPart(), createProductPart()],
  };
}
