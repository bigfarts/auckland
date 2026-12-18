// Ground and street detail are separate worker jobs. Fit the hardstand to
// the same metre grid used by the furniture, including outside the tile
// edge. Stops and support columns are measured relative to the kerb.
import {survey} from './streetscape-survey.js'
import {fittedFurniture} from './streetscape-fittings.js'
import {nearSegment} from './world.js'
import {busStop} from './streetscape-stops.js'
import {columnSite} from './streetscape-columns.js'
import {usableRoad,vergeLanes} from './streetscape-verge.js'
import {restoredWalks} from './streetscape-walkway.js'

const sizes=new Set([22,23,24,25,26,27,29,32,34,45,56])
const cache=new WeakMap()

function layout(block,ox,oz){
  const b=Object.assign(Object.create(block),{ox,oz,size:60,cx:ox+30,cz:oz+30,level:0})
  const all=survey(b,31)
  all.stops=[]
  all.columns=[]
  for(const p of all.points){
    if(p.k!==3&&p.k!==4&&p.k!==15&&p.k!==16)continue
    const a=p.k===3?busStop(b,p):columnSite(b,p)
    if(a)(p.k===3?all.stops:all.columns).push(a)
  }
  const pads=fittedFurniture(b,all).filter(q=>sizes.has(q.p.k)&&b.covers(q.p.x,q.p.z))
  return pads.map(q=>standingPad(b.region,q)).filter(Boolean)
}

// Match a straight return to the adjoining pavement edge. In a reserve
// leave a freestanding seat in the grass when no formed path reaches it.
export function standingPad(region,q){
  const {x,z,nx,nz,tx,tz,w,d,p}=q
  const k=p.k,zone=region.zone(x,z),park=zone>=3&&zone<=6||zone===9
  if(zone===8||zone===11||zone===12||zone===13)return
  const cycle=k===29,shelter=k===27,seat=k===22
  const width=w+(cycle?.527:seat?.499:shelter?.446:.293)
  const back=d+(cycle?.572:shelter?.427:.302)
  const front=d+(cycle?.875:seat?.727:shelter?.834:k===45?.307:.504)
  const edges=[-back,front]
  let link=false
  function connect(r,path=true){
    const a=(r.ax-x)*tx+(r.az-z)*tz,u=(r.bx-x)*tx+(r.bz-z)*tz
    if(Math.min(a,u)>.547||Math.max(a,u)<-.547)return
    const c=(r.ax-x)*nx+(r.az-z)*nz,v=(r.bx-x)*nx+(r.bz-z)*nz
    if(Math.abs(v-c)>Math.abs(u-a)*.434||Math.abs(u-a)<.082)return
    const slope=(v-c)/(u-a),t=c-a*slope
    const distance=Math.abs(t)-r.half*Math.sqrt(1+slope*slope)
    const side=t>0?1:0
    if(distance>d+(park?1.68:path?2.417:1.463))return
    if(path)link=true
    const reach=distance+Math.abs(slope)*width+.173
    if(reach>Math.abs(edges[side]))edges[side]=(side?1:-1)*reach
  }
  for(const r of region.segments(x,z,15)){
    if(r.flags&14||nearSegment(x,z,r.ax,r.az,r.bx,r.bz)>(r.half+7.3)**2)continue
    if(usableRoad(r)){
      connect(r,false)
      if(r.flags&768)for(const v of vergeLanes(r))connect(v)
    }else if(r.k>=10&&r.k<=13&&(r.flags>>10&3)!==2){
      connect(r)
      if(r.k===12)for(const v of restoredWalks(region,r))connect(v)
    }
  }
  if(park&&!link&&(k===22||k===23||k===32))return
  return {x,z,tx,tz,nx,nz,width,lo:edges[0],hi:edges[1],k,link}
}

export function* standingPads(b,pad=2){
  const w=b.region,range=b.size*.5+pad+10
  const all=survey(b,pad+10),blocks=new Set()
  for(const p of all.points){
    if(!sizes.has(p.k))continue
    const i=Math.floor(p.x/60),j=Math.floor(p.z/60),key=i*65536+j
    if(blocks.has(key))continue
    blocks.add(key)
    const s=w.at(p.x,p.z)
    if(!s)continue
    let bySheet=cache.get(s)
    if(!bySheet)cache.set(s,bySheet=new Map())
    let list=bySheet.get(key)
    if(!list){
      list=layout(b,i*60,j*60)
      bySheet.set(key,list)
    }
    for(const q of list)if(Math.abs(q.x-b.cx)<range&&Math.abs(q.z-b.cz)<range)yield q
  }
}

export function padPaving(g,b,pad){
  for(const q of standingPads(b,pad)){
    const {x,z,tx,tz,nx,nz,width,lo,hi}=q
    g.save()
    g.transform(tx,tz,nx,nz,x,z)
    g.fillStyle='#00ff08'
    g.fillRect(-width,lo,2*width,hi-lo)
    if(!b.level){
      g.strokeStyle='#1aff08'
      g.lineWidth=.014
      g.beginPath()
      g.rect(-width+.061,lo+.061,2*width-.122,hi-lo-.122)
      const n=Math.ceil(2*width/2.29)
      for(let j=1;j<n;j++){
        const u=width*(2*j/n-1)
        g.moveTo(u,lo);g.lineTo(u,hi)
      }
      if(hi-lo>2.665){
        const centre=(lo+hi)*.5
        g.moveTo(-width,centre);g.lineTo(width,centre)
      }
      g.stroke()
    }
    g.restore()
  }
}
