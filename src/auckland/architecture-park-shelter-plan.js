// Square hip with an optional run of open shade bays. Axes are local
// metres, origin under the apex, +U along the run. Heights in NZVD2016.
// Measured controls, release and uncertainty in park-shelters.md.
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export const gardenShelters=[{
  kind:'gardenShelter',id:3744717,stamp:662289603,axis:[-8586.322,-1582.144,.71923145],
  deck:22.274,pad:[-3.71,14.21,3.774],post:2.51,cap:22.896,
  cornice:24.234,arch:[1.35,.411],eave:25.113,edge:3.65,peak:26.42,spire:27.83,
  run:{posts:[7.52,12.49],end:13.47,spacing:.588,count:10,top:24.727},
  colour:{sheet:0x365047,trim:0xa6af9d,rail:0x555641,wood:0x393931,
    light:0xe9e0cb,pier:0xdbd6c4,stone:0x968e83},
  drain:[-1,-1],tablet:3,
  walk:{id:1221420182,stamp:1320779969,
    ring:[[-12.964,-.904],[-3.45,-.592],[-3.45,.863],[-11.997,.702]]},
  // Centre, semi-axes and foliage height above the supporting surface.
  beds:[[5.12,-.122,1.19,1.215,.578],[10.01,-.111,1.315,1.238,.497]],
  border:[['shrub',-5.69,-2.516,1.692,1.147,.635],['flax',-9.456,-5.709,.778,.651,.486]]
}]

// A photographed spur meets the centreline of the signed footway.
// Use the same ground layer, so grass, grade and joins work at tile seams.
export function gardenPaving(g,b,pad,colour){
  for(const s of gardenShelters){
    const [x,z,a]=s.axis,w=s.walk
    if(!w||Math.max(Math.abs(x-b.cx),Math.abs(z-b.cz))>b.size*.5+pad+16)continue
    const tile=b.region.at(x,z)
    if(!tile?.b.some(r=>r[0]===s.id&&structureStamp(r)===s.stamp)||
       !tile.r.some(r=>r[0]===w.id&&laneStamp(r)===w.stamp))continue
    const c=Math.cos(a),d=Math.sin(a)
    g.save()
    g.transform(c,d,-d,c,x,z)
    g.fillStyle=colour
    g.beginPath()
    g.moveTo(...w.ring[0])
    for(let i=1;i<w.ring.length;i++)g.lineTo(...w.ring[i])
    g.closePath()
    g.fill()
    g.restore()
  }
}

export function shelterShape(s){
  const {post:p,edge:r,eave:h,run}=s
  const corners=[[-r,h,r],[r,h,r],[r,h,-r],[-r,h,-r]]
  const posts=[],beams=[],slats=[]
  for(const u of [-p,p,...(run?.posts??[])]){
    const outer=u>p
    for(const v of [-p,p])posts.push([u,v,outer?run.top-.397:s.cornice,outer?.706:.834])
    if(run&&u>=p)beams.push(u)
  }
  if(run)for(let j=0;j<run.count;j++)slats.push((j-(run.count-1)*.5)*run.spacing)
  return {corners,posts,beams,slats}
}

export function shelterShade(s){
  const {posts,beams,slats}=shelterShape(s)
  const {run,eave,peak,edge,post}=s
  const parts=[]
  for(let i=0;i<5;i++){
    const a=1-i/5,r=edge*a
    parts.push([-r,-r,r,r,i?peak-(peak-eave)*a:eave-.22,peak-(peak-eave)*(a-.2)])
  }
  for(const [u,v,h,w] of posts){
    const r=w*.5
    parts.push([u-r,v-r,u+r,v+r,s.deck,s.cap],[u-.218,v-.218,u+.218,v+.218,s.cap,h])
  }
  for(const u of beams)parts.push([u-.105,-post-.3,u+.105,post+.3,run.top-.397,run.top-.2])
  for(const v of slats)parts.push([post,v-.06,run.end,v+.06,run.top-.2,run.top])
  return [s.id,s.axis,parts]
}
