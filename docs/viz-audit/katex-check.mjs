// 用 KaTeX 真正渲染页面里的全部公式，找出会在浏览器里显示成乱码或报错的写法。
//
// 覆盖三条路径：
//   1. 字符串字面量里的 `$...$`（intro / caption / hint / card body / 自建界面）
//   2. 对象属性 `formula: '...'`（面板卡片的独立公式块，原样交给 KaTeX）
//   3. `renderMathBlock('...')` / `renderMathText('...')` 的直接参数
//
// 走 TypeScript AST 取字符串的「运行时值」：这样 `\\theta` 解码成 `\theta`，
// 与浏览器里 math-text.ts 拿到的文本一致。
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import katex from 'katex';

const FILES = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.ts')) FILES.push(p);
  }
};
walk('src');

const errs = [];
let total = 0;

const check = (file, tex, kind) => {
  if (!tex.trim()) return;
  total++;
  try {
    katex.renderToString(tex, { throwOnError: true, strict: false, displayMode: kind === 'block' });
  } catch (e) {
    errs.push({ file, kind, tex: tex.slice(0, 100), msg: String(e.message).slice(0, 90) });
  }
};

for (const file of FILES) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);

  const visit = (node) => {
    // ① $...$ 行内公式
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      for (const m of node.text.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) {
        if (m[1].includes('${')) continue;
        check(file, m[1], 'inline');
      }
    }

    // ② 属性 formula（原样 TeX，走 renderMathBlock）
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.getText(sf);
      const init = node.initializer;
      if (name === 'formula' && (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init))) {
        check(file, init.text, 'block');
      }
    }

    // ③ renderMathBlock / renderMathText 的直接字面量参数
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const fn = node.expression.text;
      if (fn === 'renderMathBlock' || fn === 'renderMathText') {
        const arg = node.arguments[0];
        if (arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) {
          if (fn === 'renderMathBlock') check(file, arg.text, 'block');
          else for (const m of arg.text.matchAll(/\$(?!\{)([^$\n]{1,300}?)\$/g)) check(file, m[1], 'inline');
        }
      }
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);
}

console.log(`公式总数 ${total}，渲染失败 ${errs.length}`);
const byFile = {};
for (const e of errs) byFile[e.file] = (byFile[e.file] || 0) + 1;
if (errs.length) {
  console.log(`涉及文件 ${Object.keys(byFile).length}`);
  for (const [f, n] of Object.entries(byFile).sort((a, b) => b[1] - a[1])) {
    console.log(String(n).padStart(3), f);
  }
  console.log('\n全部失败项:');
  for (const e of errs) console.log(` [${e.kind}] ${e.file.replace('src/viz/', '')} | ${e.tex} → ${e.msg}`);
}
process.exitCode = errs.length ? 1 : 0;
