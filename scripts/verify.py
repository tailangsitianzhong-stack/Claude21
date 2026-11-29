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

DATA = os.path.join(os.path.dirname(__file__), '..', 'src', 'data')


def namespace():
    ns = {}
    exec('from sympy import *', ns)
    ns['x'], ns['y'] = sympy.symbols('x y')
    return ns


def compare(a, result):
    """答え a（answer オブジェクト）と、独立に計算した result を比べる"""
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
    if a['type'] == 'choice':
        return result == a['value'], f"計算={result} 答え={a['value']}"
    return False, f"未対応の答えの種類: {a['type']}"


def run_code(v):
    ns = namespace()
    exec(v['code'], ns)
    return ns['result']


def check(d):
    v = d['verification']
    if v['method'] == 'manual':
        return True, '手動検算（スキップ）'
    return compare(d['answer'], run_code(v))


def check_set(d):
    """大問セット: code が小問 id → 答え の辞書を返す。全小問が一致して OK"""
    v = d['verification']
    if v['method'] == 'manual':
        return True, '手動検算（スキップ）'
    result = run_code(v)
    msgs, all_ok = [], True
    for p in d['parts']:
        if p['id'] not in result:
            return False, f"result に {p['id']} がない"
        ok, msg = compare(p['answer'], result[p['id']])
        all_ok &= ok
        msgs.append(('' if ok else f"[NG {p['id']}] ") + (msg if not ok else ''))
    return all_ok, f"{len(d['parts'])}小問 " + ' '.join(m for m in msgs if m)


def main():
    failed = 0
    targets = [(p, check) for p in sorted(glob.glob(os.path.join(DATA, 'problems', '*.json')))]
    targets += [(p, check_set) for p in sorted(glob.glob(os.path.join(DATA, 'sets', '*.json')))]
    for path, fn in targets:
        with open(path, encoding='utf-8') as f:
            d = json.load(f)
        try:
            ok, msg = fn(d)
        except Exception as e:  # noqa: BLE001
            ok, msg = False, f"{type(e).__name__}: {e}"
        print(('OK  ' if ok else 'NG  ') + d['id'] + '  ' + msg)
        failed += 0 if ok else 1
    print(f"\n{failed} 件の不一致" if failed else '\nすべて一致')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
