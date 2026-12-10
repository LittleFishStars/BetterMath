/**
 * 知识点覆盖检查
 *
 * 读 docs/curriculum.md 的清单，检查每个 slug 是否有 meta.ts 与 definition.ts，
 * 以及 meta 里的 chapter 是否合法。构建前跑一遍，避免「清单写了但页面没做」。
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const curriculum = readFileSync(join(root, 'docs/curriculum.md'), 'utf8');
const slugs = [...curriculum.matchAll(/^\| `([a-z0-9-]+)` \|/gm)].map((m) => m[1]);

const chapters = new Set([
  'linear-algebra',
  'mathematical-analysis',
  'real-analysis',
  'functional-analysis',
  'calculus-on-manifolds',
  'differential-geometry',
  'abstract-algebra',
  'complex-analysis',
  'ode',
  'pde',
  'probability',
  'multivariable-calculus',
  'statistics',
  'analytic-geometry',
  'projective-geometry',
  'numerical-analysis',
  'discrete-math',
  'highschool-math',
  'university-physics',
]);

const problems = [];
if (new Set(slugs).size !== slugs.length) problems.push('清单里有重复 slug');

for (const slug of slugs) {
  const dir = join(root, 'src/viz', slug);
  if (!existsSync(join(dir, 'meta.ts'))) problems.push(`${slug}: 缺 meta.ts`);
  if (!existsSync(join(dir, 'definition.ts'))) problems.push(`${slug}: 缺 definition.ts`);
  if (existsSync(join(dir, 'meta.ts'))) {
    const meta = readFileSync(join(dir, 'meta.ts'), 'utf8');
    const chapter = /chapter:\s*'([a-z0-9-]+)'/.exec(meta)?.[1];
    if (!chapter || !chapters.has(chapter)) problems.push(`${slug}: chapter 非法（${chapter ?? '缺失'}）`);
    if (!/title:\s*'/.test(meta)) problems.push(`${slug}: 缺 title`);
    if (!/description:\s*'/.test(meta)) problems.push(`${slug}: 缺 description`);
  }
}

console.log(`清单 ${slugs.length} 个知识点，问题 ${problems.length} 个`);
for (const p of problems) console.log(' -', p);
process.exitCode = problems.length ? 1 : 0;
