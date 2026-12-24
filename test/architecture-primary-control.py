"""Validate the partial point-control gate without local tile files."""
from importlib import import_module
from pathlib import Path
import sys
import unittest
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
compare=import_module('roof-primary-control').compare
ring=[0,0,120,0,120,80,0,80]
pitch=[0,40,16,0,120,40]
original=[1,ring,100,30,46,1,1,2,pitch,1500,1234,None,3.]
trial=[1,1234,*original[2:9],ring,[35,51,*pitch],[],0]
x,z=np.mgrid[.625:11.5:.25,.625:7.5:.25].reshape(2,-1)
points=np.column_stack((x,z,14.6-.4*np.abs(z-4)))
reserved=(np.floor(x)+3*np.floor(z))%5==4


class Controls(unittest.TestCase):
    def test_unseen_bins(self):
        previous=compare(original,trial,points)
        self.assertTrue(previous[0])
        self.assertEqual(previous[1],int((~reserved).sum()))
        poisoned=points.copy()
        poisoned[reserved,2]+=13
        self.assertEqual(previous,compare(original,trial,poisoned))
        self.assertFalse(compare(original,trial,points+[0,0,.5])[0])

    def test_local_change(self):
        # A local end can have little effect on the mean over the
        # complete roof. In the refinement pass even a small loss vetoes it.
        shifted=points+[0,0,.24]
        self.assertFalse(compare(original,trial,shifted)[0])
        self.assertTrue(compare(original,trial,shifted,True)[0])

    def test_density(self):
        revised=points+[0,0,.5]
        duplicated=np.repeat(points[:100],40,axis=0)
        self.assertFalse(compare(original,trial,np.vstack((revised,duplicated)))[0])
        self.assertIsNone(compare(original,trial,duplicated))
        self.assertIsNone(compare(original,trial,points[:50]))
        self.assertIsNone(compare(original,trial[:-1]+[1],points))

    def test_registration(self):
        for field in (0,1,2,3,4,8,9):
            stale=trial.copy()
            stale[field]=[] if field in (8,9) else stale[field]+1
            with self.assertRaises(ValueError):
                compare(original,stale,points)


if __name__=='__main__':
    unittest.main()
