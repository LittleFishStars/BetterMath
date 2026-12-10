// 抽取全部可视化页的叙事文本（intro / captions / 标题 / 幕数 / 秒数）。
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = 'src/viz';

function unwrap(node) {
  while (
    node &&
    (ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isParenthesizedExpression(node) ||
      ts.isTypeAssertionExpression(node))
  ) {
    node = node.expression;
  }
  return node;
}

function textOf(node) {
  node = unwrap(node);
  if (!node) return null;
  switch (node.kind) {
    case ts.SyntaxKind.StringLiteral:
    case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
      return node.text;
    case ts.SyntaxKind.BinaryExpression:
      if (node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        const l = textOf(node.left);
        const r = textOf(node.right);
        if (l !== null && r !== null) return l + r;
      }
      return null;
    case ts.SyntaxKind.ConditionalExpression: {
      const a = textOf(node.whenTrue);
      const b = textOf(node.whenFalse);
      if (a !== null && b !== null) return `${a} ‖ ${b}`;
      return a ?? b;
    }
    case ts.SyntaxKind.TemplateExpression:
      return node.head.text + node.templateSpans.map((s) => '${…}' + s.literal.text).join('');
    default:
      return null;
  }
}

/** 数字数组；支持 [1,2]、[...ARR]、ARR */
function numericValues(node, consts) {
  node = unwrap(node);
  if (!node) return null;
  if (ts.isIdentifier(node)) return consts[node.text] ?? null;
  if (!ts.isArrayLiteralExpression(node)) return null;
  const out = [];
  for (const e of node.elements) {
    if (ts.isNumericLiteral(e)) out.push(Number(e.text));
    else if (ts.isSpreadElement(e)) {
      const inner = numericValues(e.expression, consts);
      if (!inner) return null;
      out.push(...inner);
    } else return null;
  }
  return out;
}

function collectConsts(sf) {
  const consts = {};
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const v = numericValues(node.initializer, consts);
      if (v) consts[node.name.text] = v;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return consts;
}

function collectFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
  const consts = collectConsts(sf);
  const out = {
    intros: [],
    captionArrays: [],
    captionReturns: [],
    titles: [],
    secondArrays: [],
    emptyTimeline: false,
    formulaCount: (src.match(/\$/g) || []).length,
    src,
  };

  const pushSeconds = (init) => {
    const v = numericValues(init, consts);
    if (v && v.length) out.secondArrays.push(v);
  };

  const visit = (node) => {
    // `const INTRO = ...` / `const CAPTIONS = [...]` / `const SEG = [..]`
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const id = node.name.text;
      if (/INTRO/.test(id)) {
        const s = textOf(node.initializer);
        if (s) out.intros.push(s);
      }
      if (/CAPTION/i.test(id) && ts.isArrayLiteralExpression(unwrap(node.initializer))) {
        out.captionArrays.push(
          unwrap(node.initializer.elements ? node.initializer : node.initializer)
            .elements.map((e) => textOf(e))
            .filter(Boolean),
        );
      }
      if (/SECOND|TIMING|DURATION/i.test(id)) pushSeconds(node.initializer);
    }
    // 函数式 caption / 方法式 caption
    if (
      (ts.isFunctionDeclaration(node) ||
        ts.isVariableDeclaration(node) ||
        ts.isPropertyAssignment(node) ||
        ts.isMethodDeclaration(node)) &&
      /caption/i.test(node.name?.getText(sf) ?? '')
    ) {
      const body = node.body ?? node.initializer;
      if (body) {
        const stmtVisit = (n) => {
          if (ts.isReturnStatement(n)) {
            const s = textOf(n.expression);
            if (s) out.captionReturns.push({ at: n.getStart(sf), text: s });
          }
          ts.forEachChild(n, stmtVisit);
        };
        stmtVisit(body);
      }
    }
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.getText(sf).replace(/^['"]|['"]$/g, '');
      if (name === 'intro') {
        const s = textOf(node.initializer);
        if (s) out.intros.push(s);
      }
      if (name === 'captions') {
        const init = unwrap(node.initializer);
        if (ts.isArrayLiteralExpression(init)) {
          out.captionArrays.push(init.elements.map((e) => textOf(e)).filter(Boolean));
        }
      }
      if (name === 'title') {
        const s = textOf(node.initializer);
        if (s) out.titles.push(s);
      }
      if (name === 'seconds' || name === 'SEGMENT_SECONDS') {
        pushSeconds(node.initializer);
        const init = unwrap(node.initializer);
        if (ts.isArrayLiteralExpression(init) && init.elements.length === 0) out.emptyTimeline = true;
      }
      if (name === 'segments' && ts.isArrayLiteralExpression(unwrap(node.initializer)) && unwrap(node.initializer).elements.length === 0) {
        out.emptyTimeline = true;
      }
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'timing') {
      pushSeconds(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

const slugs = fs
  .readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(ROOT, d.name, 'definition.ts')))
  .map((d) => d.name)
  .sort();
const orphans = slugs.filter((s) => !fs.existsSync(path.join(ROOT, s, 'meta.ts')));
console.error('orphans:', orphans.join(', '));

const rows = [];
for (const slug of slugs) {
  if (!fs.existsSync(path.join(ROOT, slug, 'meta.ts'))) continue;
  const dir = path.join(ROOT, slug);
  const metaSrc = fs.readFileSync(path.join(dir, 'meta.ts'), 'utf8');
  const metaSf = ts.createSourceFile('meta.ts', metaSrc, ts.ScriptTarget.Latest, true);
  const meta = {};
  const walkMeta = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      for (const p of node.properties) {
        if (ts.isPropertyAssignment(p)) {
          const k = p.name.getText(metaSf).replace(/^['"]|['"]$/g, '');
          if (['chapter', 'title', 'description', 'order'].includes(k)) {
            meta[k] = k === 'order' ? Number(p.initializer.getText()) : (textOf(p.initializer) ?? p.initializer.getText());
          }
        }
      }
    }
    ts.forEachChild(node, walkMeta);
  };
  walkMeta(metaSf);

  const empty = {
    intros: [], captionArrays: [], captionReturns: [], titles: [], secondArrays: [],
    emptyTimeline: false, formulaCount: 0, src: '',
  };
  const parts = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.ts') && f !== 'meta.ts' && f !== 'math.ts')
    .map((f) => collectFile(path.join(dir, f)));
  const mPath = path.join(dir, 'math.ts');
  const mathPart = fs.existsSync(mPath) ? collectFile(mPath) : empty;
  const d = { ...empty, intros: [], captionArrays: [], captionReturns: [], titles: [], secondArrays: [] };
  for (const p of [...parts, mathPart]) {
    d.intros.push(...p.intros);
    d.captionArrays.push(...p.captionArrays);
    d.captionReturns.push(...p.captionReturns);
    d.titles.push(...p.titles);
    d.secondArrays.push(...p.secondArrays);
    d.emptyTimeline ||= p.emptyTimeline;
    d.formulaCount += p.formulaCount;
    d.src += p.src;
  }

  const captionArrays = [...d.captionArrays];
  if (captionArrays.length === 0) {
    const rets = d.captionReturns.sort((a, b) => a.at - b.at).map((r) => r.text);
    if (rets.length) captionArrays.push(rets);
  }
  const secondArrays = [];
  const seen = new Set();
  for (const arr of d.secondArrays) {
    const key = arr.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    secondArrays.push(arr);
  }
  const capFlat = captionArrays.flat();
  const secondsFlat = secondArrays.flat();

  rows.push({
    slug,
    chapter: meta.chapter ?? '',
    title: meta.title ?? '',
    description: meta.description ?? '',
    order: meta.order ?? 99999,
    intros: d.intros,
    captionArrays,
    capFlat,
    titles: d.titles,
    secondArrays,
    secondsFlat,
    parts: Math.max(captionArrays.length, secondArrays.length, 1),
    scenes: captionArrays.reduce((a, c) => a + c.length, 0),
    totalSeconds: Math.round(secondsFlat.reduce((a, b) => a + b, 0) * 10) / 10,
    hasTimeline: secondsFlat.length > 0 && !(d.emptyTimeline && !secondsFlat.length),
    emptyTimeline: d.emptyTimeline,
    avgPerScene:
      secondsFlat.length && captionArrays.length
        ? Math.round((secondsFlat.reduce((a, b) => a + b, 0) / secondsFlat.length) * 10) / 10
        : null,
    introChars: d.intros.join('').length,
    capChars: capFlat.join('').length,
    avgCap: capFlat.length ? Math.round(capFlat.join('').length / capFlat.length) : 0,
    formulas: d.formulaCount,
    loc: d.src.split('\n').length,
  });
}

fs.writeFileSync('docs/viz-audit/pages.json', JSON.stringify(rows, null, 1));
console.log('pages', rows.length);
console.log('无导入语', rows.filter((r) => r.intros.length === 0).length);
console.log('无说明文字', rows.filter((r) => r.capFlat.length === 0).length);
console.log('无时间轴', rows.filter((r) => !r.hasTimeline).length);
const t = rows.filter((r) => r.hasTimeline).map((r) => r.totalSeconds).sort((a, b) => a - b);
console.log('总时长中位', t[Math.floor(t.length / 2)]);
