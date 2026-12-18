"""Offline invariants. AKL_GALLERY_CACHE additionally verifies every source row and edge."""
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
import gzip
import json
import math
import os
import unittest
import shapely as shp

from auckland_gallery import SPAN, JSON, category, geo, local, photo, shot_date
from gallery_cues import caption_direction
from gallery_match import camera_edge, angle
from gallery_sources import wd_query,filename

PATH=Path(os.environ.get('AKL_GALLERY_OUTPUT',Path(__file__).resolve().parent))
CACHE=Path(os.environ['AKL_GALLERY_CACHE']) if os.environ.get('AKL_GALLERY_CACHE') else None


def makefile(lic='cc0'):
    tags=dict(Artist='Test',License=lic,Copyrighted='false',LicenseUrl='https://creativecommons.org/publicdomain/zero/1.0/',
              DateTimeOriginal='2025-05-20')
    i=dict(width=1800,height=1200,url='https://upload.wikimedia.org/fake.jpg',
           timestamp='2025-05-21T12:20:00Z',sha1='0'*40,descriptionurl='https://commons.wikimedia.org/wiki/File:Test.jpg',
           extmetadata={k:dict(value=v) for k,v in tags.items()})
    return dict(title='File:Test.jpg',imageinfo=[i],pageid=1)


class Rules(unittest.TestCase):
    def test_rights(self):
        self.assertEqual(photo(makefile())['licence'],'cc0')
        for lic in ('cc-by-sa-4.0','cc-by-nc-3.0','cc-by-nd-2.0','gfdl','unknown'):
            self.assertEqual(photo(makefile(lic)),'rights')
        file=makefile('cc-by-4.0')
        e=file['imageinfo'][0]['extmetadata']
        self.assertEqual(photo(file),'rights')
        e['LicenseUrl']['value']='https://creativecommons.org/licenses/by/4.0/'
        self.assertEqual(photo(file)['licence'],'cc-by-4.0')
        e['Artist']['value']=''
        self.assertEqual(photo(file),'rights')
        pd=makefile('pd')
        e=pd['imageinfo'][0]['extmetadata']
        e['Copyrighted']['value']='True'
        self.assertEqual(photo(pd),'rights')
        e['Copyrighted']['value']='False'
        e['Restrictions']=dict(value='personality rights')
        self.assertEqual(photo(pd),'restrictions')

    def test_date_and_subject(self):
        self.assertEqual(shot_date('2007-10-??','')[0],'2007-10')
        self.assertEqual(shot_date(None,'2024:02:01 15:34:12')[0],'2024-02-01')
        f=makefile()
        e=f['imageinfo'][0]['extmetadata']
        e['DateTimeOriginal']['value']='2082-09-05'
        self.assertEqual(photo(f),'future date')
        e['DateTimeOriginal']['value']='1911-05-27'
        self.assertEqual(photo(f),'historical')
        del e['DateTimeOriginal']
        self.assertIsNone(photo(f)['shotDate'])
        f['title']='File:Interior of the hall.jpg'
        self.assertEqual(photo(f),'subject')
        self.assertIsNone(category({'house'},'Private House'))
        self.assertEqual(category({'church building'},'Example'),'worship')

    def test_direction(self):
        f=makefile()
        self.assertEqual(caption_direction('Building from NE.jpg',f)['approximateAzimuth'],225)
        self.assertEqual(caption_direction('Town Hall looking north-westwards.jpg',f)['approximateAzimuth'],315)
        self.assertIsNone(caption_direction('Building from North Road.jpg',f))
        i=f['imageinfo'][0]
        i['metadata']=[dict(name='GPSImgDirection',value='577/10'),dict(name='GPSImgDirectionRef',value='M')]
        self.assertEqual((photo(f)['heading'],photo(f)['headingRef']),(57.7,'M'))
        self.assertIsNone(photo(f)['camera'])
        self.assertEqual(angle(359,1),2)

    def test_visibility(self):
        ring=[(0,0),(10,0),(10,7),(0,7)]
        cam=(5,-16)
        info=dict(camera=geo(*cam),heading=None,headingRef=None,width=1600,height=1200,focal35=36)
        for r in [ring,ring[::-1]]:
            for blocked in [False,True]:
                shapes=[shp.Polygon(r)]+([shp.box(-1,-7,11,-3)] if blocked else [])
                hit=camera_edge(r,cam,shp.STRtree(shapes),[(None,1),(None,2)],info)
                self.assertEqual(hit['clearSamples'],0 if blocked else 3)
                self.assertEqual(hit['occluders'],[2] if blocked else [])
                self.assertEqual(hit['lengthM'],10)
                self.assertEqual(hit['approxPixelsPerM'],100)
                self.assertEqual(hit['obliquityDeg'],0)


class Manifest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows=json.loads((PATH/'exteriors.json').read_text())
        cls.model=json.loads((PATH/'calibration.json').read_text())

    def test_totals(self):
        self.assertEqual(len(self.rows),len({r['photo']['sha1'] for r in self.rows}))
        self.assertEqual(len(self.rows),self.model['summary']['images'])
        count=self.model['primary']
        self.assertEqual(count,len({r['building']['fid'] for r in self.rows[:count]}))
        self.assertEqual(count,len({r['building']['fid'] for r in self.rows}))

    def test_all_metadata(self):
        for r in self.rows:
            p,b,v=r['photo'],r['building'],r['view']
            with self.subTest(page=p['id']):
                self.assertIn(p['licence'],('cc0','pd'))
                self.assertTrue(p['author'] and p['source'] and p['licenceUrl'])
                self.assertRegex(p['source'],r'^https://commons\.wikimedia\.org/wiki/File:')
                self.assertRegex(p['url'],r'^https://upload\.wikimedia\.org/')
                self.assertRegex(p['sha1'],r'^[0-9a-f]{40}$')
                self.assertTrue(p['shotDate'] and int(p['shotDate'][:4])>=2000)
                self.assertLess(math.dist(v['localXZ'],local(*p['camera'][::-1])),.01)
                self.assertIn(r['confidence'],('priority','candidate'))
                self.assertGreaterEqual(v['edge']['clearSamples'],2)
                self.assertLessEqual(v['edge']['obliquityDeg'],62)
                self.assertAlmostEqual(math.dist(v['edge']['start'],v['edge']['end']),v['edge']['lengthM'],delta=.01)
                self.assertGreater(b['eaveM'],0)
                self.assertLessEqual(b['eaveM'],b['peakM'])
                if r['confidence']=='priority':
                    self.assertEqual(r['target']['link'],'P18')
                    self.assertEqual(b['confidence'],'strong')
                    self.assertGreaterEqual(b['margin'],10)
                if 'trueHeadingDeltaDeg' in v['edge']:
                    self.assertEqual(p['headingRef'],'T')

    @unittest.skipUnless(CACHE,'set AKL_GALLERY_CACHE for independent raw-record replay')
    def test_all_sources(self):
        pages={}
        ids={r['photo']['id'] for r in self.rows}
        for folder in ('info','views'):
            for path in sorted((CACHE/folder).glob('*.json')):
                for p in json.loads(path.read_text()).get('query',{}).get('pages',{}).values():
                    if p.get('pageid') in ids and p.get('imageinfo'):
                        pages.setdefault(p['pageid'],p)
        refs={(q['item'],filename(q['img'])) for q in wd_query(CACHE)}
        with gzip.open(CACHE/'local-shapes.json.gz','rt') as f:
            shapes={(s,fid):ring for s,fid,ring,*_ in json.load(f)['blocks']}
        for r in self.rows:
            p,b,t=r['photo'],r['building'],r['target']
            with self.subTest(page=p['id']):
                raw=pages[p['id']]
                self.assertEqual(photo(raw),{k:v for k,v in p.items() if k!='captionDirection'})
                if t['link']=='P18':
                    self.assertIn((t['qid'],p['title']),refs)
                else:
                    categories=raw['imageinfo'][0]['extmetadata']['Categories']['value'].split('|')
                    self.assertIn(t['category'],categories)
                ring=shapes[b['sheet'],b['fid']]
                x,z=(int(q)*SPAN for q in b['sheet'].split('_'))
                pts=[[round(x+u/10,3),round(z+v/10,3)] for u,v in zip(ring[::2],ring[1::2])]
                self.assertEqual(sha256(json.dumps(pts,**JSON).encode()).hexdigest(),b['outlineSha256'])
                edge=r['view']['edge']
                self.assertEqual(edge['start'],pts[edge['index']])
                self.assertEqual(edge['end'],pts[(edge['index']+1)%len(pts)])


if __name__=='__main__':
    unittest.main()
