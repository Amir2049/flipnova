#!/usr/bin/env python3
"""python3 tests/elsetrap.py : GDScript gives an `else` / `elif` on the next line to the LAST `if` written on the line above, even when that one is inside a one-line body. Finds such places."""
import re, glob, sys
bad = 0
for f in sorted(glob.glob('*.gd') + glob.glob('*/*.gd')):
    L = open(f).read().split('\n')
    for i, l in enumerate(L[1:], 1):
        t = l.lstrip('\t')
        if not re.match(r'(else|elif)\b', t): continue
        ind = len(l) - len(t); j = i - 1
        while j >= 0 and (not L[j].strip() or len(L[j]) - len(L[j].lstrip('\t')) > ind): j -= 1
        if j != i - 1: continue                      # a body on lines of its own: safe
        p = re.sub(r'"(\\.|[^"\\])*"', '""', L[j].lstrip('\t')).split('#')[0]
        if not re.match(r'(if|elif)\b', p): continue      # `x = 1; if a: b` + `else` below is meant like that
        if re.search(r'[:;]\s*(if|for|while)\b[^;]*?:', p[2:]): bad += 1; print(f'{f}:{j + 1}: {L[j].strip()[:150]}\n      {t[:90]}')
print('else trap:', bad); sys.exit(bad > 0)
