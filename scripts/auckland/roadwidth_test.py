"""Offline regression checks for the optional residential road survey."""
import unittest

import numpy as np

from roadwidth import Fit, connect, measure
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


def swale_cloud(width=6.25, offset=.6):
    # The same strip can be markedly dimmer through several canopy
    # returns. Neither this nor overlapping flight lines should imply a
    # change of material. No absolute intensity is encoded in the fit.
    rng = np.random.default_rng(9182)
    n = 30000
    s = rng.uniform(0,120,n)
    d = rng.uniform(-9.,9.,n)
    strip = rng.integers(1,4,n)
    number = rng.integers(1,4,n)
    inside = abs(d-offset) < width*.5 + rng.normal(0,.13,n)
    base = (500+220*strip) * np.exp(-.36*(number-1))
    intensity = base * np.where(inside,1.,2.1) * np.exp(rng.normal(0,.16,n))
    return np.column_stack([s,d,intensity,number,strip])


class LaserTests(unittest.TestCase):
    def test_occluded_swale(self):
        from roadwidth_laser import inspect, refine
        way, p = section(width=11.)
        p.obstacle[:] = 52
        p.ground[:] = np.round((23 + abs(abs(DIST)-5.5)*.10)*50)
        f = Fit(way.fid,way.name,854,128,120.,measured=11.,proposed=1100)
        f.drainage = inspect(f,p,(0,len(p.clear)))
        self.assertEqual(f.drainage,'concealed')
        f.mapped = .9
        self.assertEqual(inspect(f,p,(0,len(p.clear))),'')
        refine({way.fid:way},[f])
        self.assertEqual((f.reason,f.proposed),('swale',0))

    def test_grass_behind_asphalt(self):
        from roadwidth_laser import inspect
        way, p = section(width=10.)
        p.ground[:] = np.round((12 + abs(abs(DIST)-5.)*.045)*50)
        f = Fit(way.fid,way.name,854,128,120.,measured=10.,proposed=1000)
        self.assertEqual(inspect(f,p,(0,len(p.clear))),'')
        p.colour[:,abs(DIST)>3.25] = [60,135,80]
        self.assertEqual(inspect(f,p,(0,len(p.clear))),'grass')
        f.proposed = f.prior-30
        self.assertEqual(inspect(f,p,(0,len(p.clear))),'')

    def test_mixed_flights_and_partial_coverage(self):
        from roadwidth_laser import measurement
        way, _ = section()
        f = Fit(way.fid,way.name,854,128,120.,measured=11.,proposed=1100,confidence=.9)
        p = swale_cloud()
        width,offset,quality,n = measurement(way,f,p)
        self.assertAlmostEqual(width,6.25,delta=.25)
        self.assertAlmostEqual(offset,.6,delta=.08)
        self.assertTrue(.76 <= quality <= f.confidence)
        self.assertGreaterEqual(n,4)
        # Missing data, paint-only shoulders, or an edge at the original
        # drainage valley do not justify a narrower road.
        self.assertIsNone(measurement(way,f,p[p[:,0]<40]))
        self.assertIsNone(measurement(way,f,swale_cloud(10.8)))
        p[:,2] = np.where(abs(abs(p[:,1])-3.)<.08,2000,500)
        self.assertIsNone(measurement(way,f,p))

    def test_laser_reversed(self):
        from roadwidth_laser import measurement
        way, _ = section()
        f = Fit(way.fid,way.name,854,128,120.,measured=10.,proposed=1000,confidence=.95)
        p = swale_cloud()
        forward = measurement(way,f,p)
        p[:,0] = way.length-p[:,0]
        p[:,1] *= -1
        backward = measurement(way,f,p)
        self.assertAlmostEqual(forward[0],backward[0],delta=.01)
        self.assertAlmostEqual(forward[1],-backward[1],delta=.01)


class ReplacementTests(unittest.TestCase):
    def test_previous_archive(self):
        import gzip
        import json
        from pathlib import Path
        import tempfile
        from common import E, N
        from roadwidth_patch import changes

        with tempfile.TemporaryDirectory() as path:
            root = Path(path)
            def make(name, records):
                a = np.array([[fid,854,width,128,9600,36] for fid,width in records],dtype='<u4')
                np.savez(root/name,schema='AKRW1',rows=a,keys=np.array([[0,0]],dtype='<i4'))
                return root/name
            installed = np.array([[1,1155,128],[2,1040,128],[3,854,128]],dtype='<u4')
            np.save(root/'widths.npy',installed)
            with gzip.open(root/'ways.gz','wt') as file:
                for fid in range(1,4):
                    xy = [[E+80,N-100*fid],[E+220,N-100*fid]]
                    file.write(json.dumps([fid,xy,{'highway':'residential'}])+'\n')
            prior = make('prior.npz',[(1,1155),(2,1040)])
            current = make('current.npz',[(1,640),(3,996)])
            edits,keys = changes(root,current,prior)
            self.assertEqual(edits,{1:[640,128],2:[854,128],3:[996,128]})
            self.assertEqual(keys,[(0,0)])
            np.testing.assert_array_equal(np.load(root/'widths.npy'),installed)
            with self.assertRaises(ValueError):
                changes(root,current,current)
            with self.assertRaises(ValueError):
                changes(root,current,make('partial.npz',[(1,1155),(2,1040),(3,996)]))


class AxisTests(unittest.TestCase):
    def test_quantized_plan_preserves_crossings(self):
        from roadwidth_axis import proposal
        _,p = section(width=6.4,offset=.83)
        way = candidate(1,[[0,0],[9,0],[111,0],[120,0]],
                        {'highway':'residential'},{1:(854,128)})
        observed = (np.array([20.,40.,60.,80.,100.]),np.full(5,6.4),
                    np.full(5,.80),np.full(5,.91),np.ones(5,bool),np.ones(5,bool))
        fixed = np.ones(4,bool)
        plan = proposal(way,fixed,observed,6.4,p,(0,len(p.clear)),True)
        self.assertTrue(plan)
        for i,j in plan['pinned']:
            self.assertEqual(plan['original'][i],plan['candidate'][j])
        self.assertLessEqual(plan['addedBendDegrees'],1.5)
        self.assertLessEqual(plan['heightMax'],.1)
        # The left sidewalk already sits on the existing clearance limit.
        p.path[:,1] = 3.2+.42
        self.assertIsNone(proposal(way,fixed,observed,6.4,p,(0,len(p.clear)),True))

    def test_corroboration_and_height_gate(self):
        from roadwidth_axis import proposal
        way,p = section(width=6.4,offset=.83)
        valid = np.ones(5,bool)
        fixed = np.array([True,True])
        obs = (np.array([20.,40.,60.,80.,100.]),np.full(5,6.4),
               np.full(5,.80),np.full(5,.91),valid,valid)
        pair = (0,len(p.clear))
        self.assertTrue(proposal(way,fixed,obs,6.4,p,pair,True))
        unverified = (*obs[:4],~valid,valid)
        self.assertIsNone(proposal(way,fixed,unverified,6.4,p,pair,True))
        p.ground[:] = np.rint(50*(30+DIST*.55))
        self.assertIsNone(proposal(way,fixed,obs,6.4,p,pair,True))


if __name__ == '__main__':
    unittest.main()
