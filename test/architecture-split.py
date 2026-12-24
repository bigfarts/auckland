"""Test the jump detector without an Auckland survey cache."""
from collections import Counter
from importlib import import_module
from pathlib import Path
import sys
import unittest
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
split=import_module('roof-split')
ring=[0,0,0,120,180,120,180,0]
profile=[0,51,32,0,180,60]
record=[1,ring,100,30,62,1,1,2,profile,2308,1234,None,3.]
z,x=np.mgrid[:12,:18]
grid=(10+np.where(x<8,3.2,6.7-.25*abs(z-5.5))).astype('f4')


def solve(samples):
    roof=split.position(record,samples,0,0)
    if roof:
        return split.refine(record,roof,Counter())


class Split(unittest.TestCase):
    def test_unchanged(self):
        self.assertIsNone(solve(np.full_like(grid,15.)))
        occluded=np.full_like(grid,15.)
        occluded[3:5,4:9]+=1.7
        self.assertIsNone(solve(occluded))
        partial=grid.copy()
        partial[0,0]=-9999
        self.assertIsNone(solve(partial))

    def test_held_out(self):
        result=solve(grid)
        self.assertIsNotNone(result)
        a,b,angle,high,low=result[3]
        self.assertEqual(low[0],32)
        self.assertGreaterEqual(high[0],50)
        self.assertGreater(high[2],64)
        self.assertNotEqual(a,b)
        corrupt=grid.copy()
        corrupt[(x+3*z)%5==4]+=8.
        repeated=solve(corrupt)
        self.assertIsNotNone(repeated)
        self.assertEqual(repeated[:4],result[:4])
        self.assertGreater(repeated[4][2],result[4][2]+40.)


if __name__=='__main__':
    unittest.main()
