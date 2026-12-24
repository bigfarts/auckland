"""Synthetic planes, short hips and missing source cells. No survey files required."""
from importlib import import_module
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
import unittest
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
survey=import_module('roof-primary')


class Profile(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cache=TemporaryDirectory()
        cls.kernel=survey.build(cls.cache.name,True)

    @classmethod
    def tearDownClass(cls):
        cls.cache.cleanup()

    def solve(self,peak=5.3,slope=.43,old=0,end=0,poison=False,hole=False):
        width,height=22,12
        ring=[0,0,0,height*10,width*10,height*10,width*10,0]
        pitch=[0,40,24,old,width*10,height*5]
        record=[1,ring,100,30,54,1,1,2,pitch,2308,1234,None,3.]
        z,x=np.mgrid[:height,:width]
        samples=(10+peak-slope*np.maximum(abs(z+.5-height/2),end*.1-x-.5)).astype('f4')
        if poison:
            samples[(x+3*z)%5==4]+=9.
        if hole:
            samples[1,1]=-9999.
        return survey.solve(self.kernel,record,samples,width,height,0,0)

    def test_slopes(self):
        result=self.solve(peak=5.75,slope=.46)
        self.assertIsNotNone(result)
        self.assertTrue(survey.trusted(result))
        self.assertLessEqual(abs(result[10][1]-58),1)
        self.assertLessEqual(abs(result[10][3]-46),2)

    def test_keep(self):
        self.assertIsNone(self.solve(peak=5.4,slope=.4))
        self.assertIsNone(self.solve(peak=5.75,slope=.46,hole=True))

    def test_ends(self):
        for old,new in [(0,52),(52,0)]:
            result=self.solve(peak=5.4,slope=.4,old=old,end=new)
            self.assertIsNotNone(result)
            self.assertEqual(len(result[11]),18)
            pitch=result[8].copy()
            pitch[3]=new
            self.assertEqual(result[10][:2],result[3:5])
            self.assertEqual(result[10][2:],pitch)

    def test_reserved(self):
        for args in [dict(peak=5.75,slope=.46),dict(peak=5.4,slope=.4,end=52)]:
            clean=self.solve(**args)
            corrupt=self.solve(poison=True,**args)
            self.assertIsNotNone(clean)
            self.assertIsNotNone(corrupt)
            self.assertEqual(clean[:11],corrupt[:11])
            self.assertEqual(clean[11][:12],corrupt[11][:12])
            self.assertEqual(clean[11][18:],corrupt[11][18:])
            self.assertGreater(corrupt[11][15],clean[11][15]+20)


if __name__=='__main__':
    unittest.main()
