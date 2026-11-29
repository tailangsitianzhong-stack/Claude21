"""問題データの答えを sympy で検算する。 使い方: python scripts/verify.py

各問題の verification.code（問題文から答えを独立に計算する Python コード）を実行し、
結果が answer と一致することを確かめる。コードはこのリポジトリ内のデータ（自作）だけを実行する。
"""
import glob
import json
import os
import sys

import sympy
from sympy import simplify, sympify
from sympy.parsing.latex import parse_latex

ROOT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'problems')


def namespace():
    ns = {}
    exec('from sympy import *', ns)
    ns['x'], ns['y'] = sympy.symbols('x y')
    return ns


def check(d):
    v = d['verification']
    if v['method'] == 'manual':
        return True, '手動検算（スキップ）'
    ns = namespace()
    exec(v['code'], ns)
    result = ns['result']
    a = d['answer']
    if a['type'] == 'number':
        ok = abs(float(result) - a['value']) <= 1e-9
        return ok, f"計算={result} 答え={a['value']}"
    if a['type'] == 'expr':
        expected = parse_latex(a['value'], backend='lark')
        ok = simplify(sympify(result) - expected) == 0
        return ok, f"計算={result} 答え={expected}"
    if a['type'] == 'mark':
        got = {k: str(sympify(val)) for k, val in result.items()}
        want = {b['label']: b['value'] for b in a['blanks']}
        return got == want, f"計算={got} 答え={want}"
    return False, f"未対応の答えの種類: {a['type']}"


def main():
    failed = 0
    for path in sorted(glob.glob(os.path.join(ROOT, '*.json'))):
        with open(path, encoding='utf-8') as f:
            d = json.load(f)
        try:
            ok, msg = check(d)
        except Exception as e:  # noqa: BLE001
            ok, msg = False, f"{type(e).__name__}: {e}"
        print(('OK  ' if ok else 'NG  ') + d['id'] + '  ' + msg)
        failed += 0 if ok else 1
    print(f"\n{failed} 件の不一致" if failed else '\nすべて一致')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
