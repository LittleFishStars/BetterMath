#!/usr/bin/env python3
"""第二版统计：只保留能站得住的指标（结构性事实 + 图文对应），不猜因果。"""
import csv
import json
import re
import statistics
from collections import defaultdict

rows = json.load(open("docs/viz-audit/pages.json"))
CH = {
    "linear-algebra": "线性代数", "abstract-algebra": "抽象代数",
    "mathematical-analysis": "数学分析", "real-analysis": "实变函数",
    "complex-analysis": "复变函数", "functional-analysis": "泛函分析",
    "calculus-on-manifolds": "流形上的微积分", "ode": "常微分方程",
    "pde": "偏微分方程", "probability": "概率论",
    "multivariable-calculus": "多元微积分", "statistics": "数理统计",
    "analytic-geometry": "解析几何", "projective-geometry": "射影几何",
    "differential-geometry": "微分几何", "numerical-analysis": "数值分析",
    "discrete-math": "离散数学", "highschool-math": "高中数学",
    "university-physics": "大学物理",
}
TERMS = ["黎曼和","可积","测度","可测","勒贝格","全纯","解析函数","留数","洛朗","流形",
         "微分形式","外微分","楔积","拉回","上同调","联络","协变导数","曲率","挠率","测地线",
         "张量","李群","巴拿赫","希尔伯特","紧算子","谱","对偶","特征值","特征向量","若尔当",
         "秩","核","正交","酉","辛","二次型","正定","伽罗瓦","正规子群","理想","商环","域扩张",
         "射影","交比","极线","中心极限","大数定律","条件期望","协方差","极大似然","充分统计量",
         "无偏","假设检验","p 值","置信区间","插值","样条","牛顿迭代","收敛阶","条件数",
         "偏导","全微分","梯度","散度","旋度","雅可比","重积分","格林公式","高斯公式","斯托克斯",
         "分离变量","傅里叶","格林函数","达朗贝尔","特征线","弱解","极值原理","调和函数",
         "方向场","积分曲线","相图","李雅普诺夫","皮卡","伯努利","常数变易","哈密顿",
         "简并","本征","干涉","衍射","多普勒","洛伦兹","规范"]

def concrete(c):
    """说明文字是否指认了图上的具体对象：含公式、数字、希腊字母或符号。"""
    return bool(re.search(r"\$[^$]+\$|\d", c) or re.search(r"[λθφψωεσρμΔ∇∂∑∫]", c))

def first_term(intro):
    head = intro[:24]
    return [t for t in TERMS if t in head]

for r in rows:
    intro = " ".join(r["intros"])
    r["term_in_intro"] = [t for t in TERMS if t in intro]
    r["term_first"] = first_term(intro)
    r["concrete_ratio"] = (
        round(sum(1 for c in r["capFlat"] if concrete(c)) / len(r["capFlat"]), 2) if r["capFlat"] else 0
    )
    r["scenes"] = len(r["capFlat"])
    r["thin"] = (not r["hasTimeline"]) and len(r["capFlat"]) <= 1 and len("".join(r["capFlat"])) < 30

print("== 结构 ==")
timed = [r for r in rows if r["hasTimeline"]]
print(f"总页数 {len(rows)}；有时间轴 {len(timed)}；无时间轴 {len(rows) - len(timed)}")
print(f"时间轴页总时长：中位 {statistics.median(r['totalSeconds'] for r in timed):.1f}s，"
      f"最短 {min(r['totalSeconds'] for r in timed):.1f}s，最长 {max(r['totalSeconds'] for r in timed):.1f}s")
print(f"单幕时长中位 {statistics.median([r['avgPerScene'] for r in timed if r['avgPerScene']]):.1f}s")
print(f"说明文字中位字数 {statistics.median(len(c) for r in rows for c in r['capFlat']):.0f}")
print(f"极简页（无轴 + ≤1 幕 + 说明<30字）{sum(1 for r in rows if r['thin'])} 页")
print()

print("== 按章节 ==")
print(f"{'章节':<14}{'页':>3}{'无轴':>4}{'幕均':>5}{'总秒均':>7}{'导语字':>7}{'说明字':>7}{'具体指认':>8}{'术语开场':>8}")
stats = defaultdict(list)
for r in rows:
    stats[r["chapter"]].append(r)
for ch, v in sorted(stats.items(), key=lambda kv: -len(kv[1])):
    n = len(v)
    print(f"{CH[ch]:<14}{n:>3}{sum(1 for r in v if not r['hasTimeline']):>4}"
          f"{statistics.mean(r['scenes'] for r in v):>5.1f}"
          f"{statistics.mean(r['totalSeconds'] for r in v):>7.1f}"
          f"{statistics.median(r['introChars'] for r in v):>7.0f}"
          f"{statistics.median(r['avgCap'] for r in v):>7.0f}"
          f"{statistics.mean(r['concrete_ratio'] for r in v):>8.2f}"
          f"{sum(1 for r in v if r['term_first']):>8}")
print()

print("== 极简页（信息量最低的一档）==")
for r in sorted([r for r in rows if r["thin"]], key=lambda r: r["slug"]):
    print(f"  {r['slug']:<24}{CH.get(r['chapter'], r['chapter']):<10}{r['title']}")
print()

print("== 导入语第一句就抛术语（前 24 字内）==")
for r in sorted([r for r in rows if r["term_first"]], key=lambda r: r["slug"])[:40]:
    print(f"  {r['slug']:<24}{'/'.join(r['term_first'][:3]):<14}{r['title']}")
print(f"  …… 共 {sum(1 for r in rows if r['term_first'])} 页")

with open("docs/viz-audit/pages.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["slug","chapter","title","scenes","totalSeconds","avgPerScene","hasTimeline",
                "introChars","avgCap","concreteRatio","termInIntro","thin","capFlat"])
    for r in rows:
        w.writerow([r["slug"], r["chapter"], r["title"], r["scenes"], r["totalSeconds"],
                    r["avgPerScene"], int(r["hasTimeline"]), r["introChars"], r["avgCap"],
                    r["concrete_ratio"], "/".join(r["term_in_intro"]), int(r["thin"]),
                    " ".join(r["capFlat"])])
json.dump(rows, open("docs/viz-audit/rows2.json", "w"), ensure_ascii=False)
