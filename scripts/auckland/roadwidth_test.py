"""Offline regression checks for the optional residential road survey."""
import unittest

import numpy as np

from roadwidth import connect, measure
from roadwidth_survey import DIST, Profiles, _anchors, _parallel, candidate, stations


def section(width=9.5, offset=.3, mapped=False):
    # Independent, reproducible road crossfall and high-contrast pavement
    # stencils, with survey noise, longitudinal grade and centreline error.
    rng = np.random.default_rng(1987)
    tags = {'name':'Test','highway':'residential'}
    way = candidate(1,[[0,0],[120,0]],tags,{1:(854,128)})
    points = stations(way)
    n = len(points)
    width = np.broadcast_to(width,(n,))
    centre = offset + rng.normal(0,.06,n)
    edge = abs(DIST-centre[:,None]) - .5*width[:,None]
    crown = -.036*abs(DIST-centre[:,None])
    lip = (1+np.tanh(edge/.71))*.064 + np.maximum(edge,0.)*.057
    h = 40 + .07*points[:,0,None] + .026*DIST + crown + lip
    grey = 109 + (1+np.tanh(edge/.39))*14 + rng.normal(0,3,edge.shape)
    walks = np.column_stack([width*.5-centre+1.53, width*.5+centre+1.85])
    kerb = walks-[1.53,1.85] if mapped else np.zeros((n,2),'f4')
    data = Profiles(np.round(h*50).astype('i2'), np.zeros_like(grey,dtype='u1'),
                    np.repeat(grey[:,:,None],3,axis=2).astype('u1'), kerb, walks, np.ones(n,bool))
    return way, data


def fit(way,data):
    result = measure([way],[(0,len(data.clear))],data)[0]
    connect({way.fid:way},[result])
    return result


class SurveyTests(unittest.TestCase):
    def test_selection(self):
        p = [[0,0],[180,0]]
        for flags in (1,2,4,8,16,64,1024,2048,65536):
            self.assertIsNone(candidate(1,p,{'highway':'residential'},{1:(854,128|flags)}))
        for tags in ({'highway':'service','service':'driveway'},
                     {'highway':'residential','service':'driveway'},
                     {'highway':'service','service':'parking_aisle'},
                     {'highway':'trunk'}, {'highway':'path'},
                     {'highway':'residential','lanes':'4'}):
            self.assertIsNone(candidate(1,p,tags,{1:(854,128)}))

    def test_crossings_are_not_side_paths(self):
        pts = np.array([[10.,0.,0.,1.],[17.,0.,0.,1.]])
        lines = [np.array([[10.,-7],[10.,7]]), np.array([[0.,4.6],[30.,4.6]])]
        np.testing.assert_allclose(_parallel(pts,_anchors(lines,(0,0)),5.), [[0,4.6],[0,4.6]],atol=.01)

    def test_widths(self):
        for width in (4.8,5.6,6.,8.,9.5,10.6,12.3):
            result = fit(*section(width))
            self.assertAlmostEqual(result.proposed*.01,width,delta=.18)
            self.assertAlmostEqual(result.offset,.3,delta=.1)
            self.assertLessEqual(result.confidence,1.)

    def test_occlusion(self):
        road, data = section(10.6,mapped=True)
        data.colour[:] = [42,74,40]
        data.obstacle[:] = 41
        data.path[:] = 0
        self.assertAlmostEqual(fit(road,data).proposed*.01,10.6,delta=.28)

    def test_paint_parked_cars_shadows(self):
        road, data = section()
        data.colour[:,31] = data.colour[:,57] = 255
        data.colour[::3] = (data.colour[::3]*.32).astype('u1')
        data.colour[1::5,55:64] = 235
        data.obstacle[1::5,55:64] = 15
        self.assertAlmostEqual(fit(road,data).proposed*.01,9.5,delta=.3)

    def test_abstention(self):
        road, data = section()
        data.clear[:] = False
        self.assertEqual(fit(road,data).proposed,0)
        data.clear[:] = True
        data.ground[:] = -32768
        data.colour[:] = 0
        self.assertEqual(fit(road,data).proposed,0)
        self.assertEqual(fit(*section(offset=1.6)).proposed,0)
        n = len(data.clear)
        change = np.r_[np.full(n//2,6.),np.full(n-n//2,10.)]
        self.assertEqual(fit(*section(change)).proposed,0)

    def test_reversed(self):
        road, data = section()
        forward = fit(road,data)
        for name in ('ground','obstacle','colour','kerb','path'):
            setattr(data,name,getattr(data,name)[::-1,::-1])
        backward = fit(road,data)
        self.assertAlmostEqual(forward.offset,-backward.offset,delta=.02)
        self.assertAlmostEqual(forward.proposed,backward.proposed,delta=2)


if __name__ == '__main__':
    unittest.main()

