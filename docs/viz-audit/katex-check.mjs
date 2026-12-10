// 用 KaTeX 真正渲染所有页面里的 $...$ 公式，找出会在浏览器里报错的写法。
// 关键：走 TypeScript AST 取字符串字面量的「运行时值」，这样 \\theta 会解码成 \theta，
// 与浏览器里 math-text.ts 拿到的文本一致。
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import katex from 'katex';

const files = [];
for (const d of fs.readdirSync('src/viz', { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  for (const f of ['definition.ts', 'math.ts', 'canvas.ts']) {
    const p = path.join('src/viz', d.name, f);
    if (fs.existsSync(p)) files.push(p);
  }
}

const errs = [];
let total = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true);
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const text = node.text; // 已解码转义
      // 抓 $...$，排除 ${ 与 $$...$$
      const re = /\$(?!\{)([^$\n]{1,300}?)\$/g;
      for (const m of text.matchAll(re)) {
        const tex = m[1];
        if (!tex.trim()) continue;
        if (tex.includes('${')) continue;
        total++;
        try {
          katex.renderToString(tex, { throwOnError: true, strict: false });
        } catch (e) {
          errs.push({ file: f, tex: tex.slice(0, 100), msg: String(e.message).slice(0, 90) });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}
console.log('公式总数', total, '渲染失败', errs.length);
const byFile = {};
for (const e of errs) byFile[e.file] = (byFile[e.file] || 0) + 1;
console.log('涉及文件', Object.keys(byFile).length);
for (const [f, n] of Object.entries(byFile).sort((a, b) => b[1] - a[1])) {
  console.log(String(n).padStart(3), f);
}
console.log('\n全部失败项:');
for (const e of errs) console.log(' ', e.file.replace('src/viz/', ''), '|', e.tex, '→', e.msg);
fs.writeFileSync('docs/viz-audit/katex-errors.json', JSON.stringify(errs, null, 1));
