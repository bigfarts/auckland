"""Summarize the reserved observations only after registration is frozen."""
import json
from pathlib import Path
import sys

import numpy as np


def report(title,records):
    n,_,a,b=np.asarray(records).T[:4]
    assert np.all(n>0)
    print(title,len(n),'roofs',int(n.sum()),'cells')
    print('  mean absolute error (cm)',round(100*a.sum()/n.sum(),2),round(100*b.sum()/n.sum(),2))
    print('  worse',int((b>a).sum()),'tied',int((a==b).sum()),
          'largest increase (cm)',round(100*max(0.,max((b-a)/n)),2))


def main(verified,registered):
    sites={q['id']:q for q in json.loads(registered.read_text())}
    whole,ends=[],[]
    for key,rows in map(json.loads,verified.open()):
        for row in rows:
            q=sites.pop(row[0],None)
            if not q:
                continue
            assert q['key']==key and [q['wall'],q['peak'],*q['pitch']]==row[10]
            m=row[11]
            assert len(m) in (18,44) and q['check']==m[12:16]
            (ends if len(m)==18 else whole).append(m[12:18])
    assert not sites
    report('Whole profiles',whole)
    report('Local ridge ends',ends)
    report('Combined',whole+ends)
    _,n,_,_,a,b=np.sum(ends,axis=0)
    print('Changed end cells',int(n),'mean absolute error (cm)',round(100*a/n,2),round(100*b/n,2))


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
