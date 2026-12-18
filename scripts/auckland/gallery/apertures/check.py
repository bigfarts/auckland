"""Independent metric and pinhole consistency checks for the published controls."""
from pathlib import Path
import argparse, json, math
import numpy as np
from pose_fit import fit, load, errors, rows_of, map2, basis

HERE=Path(__file__).resolve().parent

def world_to_pixels(camera,xyz):
    x,z,yaw,pitch,y,vfov=camera['pose']
    fx,fy=camera['fx'],camera['fy']
    a,b=np.cos(yaw),np.sin(yaw)
    right=np.array([a,-b,0.])
    heading=np.array([-b,-a,0.])
    level=np.array([0.,0.,1.])
    forward=heading*np.cos(pitch)+level*np.sin(pitch)
    up=level*np.cos(pitch)-heading*np.sin(pitch)
    x,y,z=(np.asarray(xyz)-[x,z,y])@np.array([right,up,forward]).T
    assert z>0
    r=camera['roll']
    t=fy*(x*np.sin(r)-y*np.cos(r))
    return np.array([fx*(x*np.cos(r)+y*np.sin(r))+camera.get('shear',0)*t,t])/z+camera['principal']

def verify_wall(source,wall,H,openings,outline):
    o,M=basis(outline)
    span=math.dist(wall['start'],wall['end'])
    assert abs(span-wall['width'])<1e-6
    for j,a in enumerate(('start','end')):
        test=np.array([wall['u'+str(j)],wall['inset'+str(j)]])@M+o
        assert math.dist(test,wall[a])<1e-6
    for record in openings:
        assert 0<record['height']<12 and .18<record['width']<11
        assert abs(record['head']-record['sill']-record['height'])<1e-6
        assert record['sill']<record.get('spring',record['sill']+.01)<record['head']
        assert min(record['s'],span-record['s'])>record['width']*.5-.001
        left=record['s']/span
        assert abs(left*(wall['u1']-wall['u0'])+wall['u0']-record['u'])<1e-6
        assert abs(left*(wall['inset1']-wall['inset0'])+wall['inset0']-record['inset'])<1e-6
        assert math.dist(np.array([record['u'],record['inset']])@M+o,[record['x'],record['z']])<1e-6
        for k in ('sill','head'):
            y=record[k]
            expected=world_to_pixels(source['camera'],[record['x'],record['z'],y])
            uv=map2(np.asarray(H),[record['u'],y])
            difference=math.dist(expected,uv)
            assert difference<.05,(source['title'],difference)
            assert np.all((uv>=0)&(uv<source['dimensions']))
        if 'support' in record:
            assert np.all((np.asarray(record['support'])>=0)&(np.asarray(record['support'])<=1))
            assert sum(q>0 for q in record['support'])>=2
    return len(openings)

def verify(path):
    packed=load(path)
    controls=load(HERE/'controls.json')
    gallery=load(HERE/'photographs.json')
    assert len(packed)==len(controls)==len(gallery)
    seen=set()
    rectangles=curves=other=0
    for q,g,c in zip(packed,gallery,controls):
        for key in ['fid','stamp','sheet','photo','title','sha1']:
            assert q[key]==c[key]==g[key],key
        assert g['licence'] in ('pd','cc0') and g['author'] and g['source'] and g['shotDate']
        assert g['url'].startswith('https://upload.wikimedia.org/')
        assert bool(g.get('reassigned'))==(g['fid']!=g['originalCandidate'])
        assert q['sha1'] not in seen
        seen.add(q['sha1'])
        cam=q['camera']
        assert abs(2*math.degrees(math.atan(q['dimensions'][1]/(2*cam['fy'])))-cam['pose'][-1])<1e-6
        p,e=fit(c['controls'],c['initial'],c['prior'],c.get('directions'))
        test=np.linalg.norm(errors(p,rows_of(c['check'])),axis=1)
        r=q['residuals']
        for name,vals in [('controlPx',e),('checkPx',test)]:
            assert r[name]['n']==len(vals)
            for field,quantile in [('median',50),('p90',90),('maximum',100)]:
                assert abs(r[name][field]-np.percentile(vals,quantile))<.011
        assert r['controlPx']['median']<.006*max(q['dimensions'])
        assert r['checkPx']['p90']<.013*max(q['dimensions'])
        assert r['p90OpeningM']<.125
        windows=[]
        for row in q['rows']:
            right=-1
            for v in row['visible']:
                assert v['s']-.5*v['width']>=right
                right=v['s']+.5*v['width']
                windows.append(v)
        rectangles+=verify_wall(q,q['wall'],cam['wallToPixel'],windows,q['outline'])
        curves+=verify_wall(q,q['wall'],cam['wallToPixel'],q['arches'],q['outline'])
        for alt in q.get('otherWalls',[]):
            assert alt['p90OpeningM']<.125
            other+=verify_wall(q,alt['wall'],alt['wallToPixel'],alt['openings'],alt['outline'])
    print(f'{len(seen)} distinct photos, {rectangles} rectangular apertures or infill panels, {curves} arches, {other} on adjoining walls')

if __name__=='__main__':
    cmd=argparse.ArgumentParser(description=__doc__)
    cmd.add_argument('input',type=Path,nargs='?',default=HERE/'apertures.json')
    verify(cmd.parse_args().input)
