// Optional extension to the whole-map campus replay. Check both the
// supporting mesh and the continuous walking grade, which diverge
// at some seams. Use the shipped data and the actual worker profiles.
import assert from 'node:assert/strict'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

export function campusCoverage(){
  const single=new GardenSteps(),all=new GardenSteps()
  const stats={names:0,notices:0,halls:0,junior:0,walks:0,sites:0,panels:0,rays:0,buried:0,raised:0,
    links:0,linkedSites:0,overlap:Infinity,level:0,risers:0,rise:0,cutSills:0,coveredSills:0,obscured:0}
  function signs(b,id){
    for(const [text,x,,z,yaw,,,,,mode] of b.labels){
      if(mode==='shop')stats.names++
      if(mode!=='notice')continue
      stats.notices++
      if(text.role==='hall')stats.halls++
      if(text.role==='junior')stats.junior++
      const c=Math.cos(yaw),s=Math.sin(yaw)
      for(const [u,v,w,d] of b.obstacles){
        if(w!==.07||d!==.07)continue
        const a=u-b.ox-x,h=v-b.oz-z,t=a*s+h*c
        if(t>.08&&t<2)assert(Math.abs(a*c-h*s)>.7,'Obstructed board at '+id)
      }
    }
  }
  function walk(b,id,q){
    const {x,z,tx,tz,half,steps:[len]}=q
    single.rebuild([{gardenSteps:[q]}])
    stats.panels+=q.lip.length-1
    if(q.via)stats.links++
    for(let i=0;i<=16;i++)for(let j=0;j<=4;j++){
      const u=half*(i/8-1),v=len*j*.25
      const X=x+u*tz+v*tx,Z=z-u*tx+v*tz,y=single.at(X,Z)
      const delta=y-b.ground(X,Z)-.132,mesh=y-groundAt(b,X,Z)-.132
      assert(Math.min(delta,mesh)>-.012&&Math.max(delta,mesh)<.218,'Bad pad at '+[id,delta,mesh])
      stats.buried=Math.min(stats.buried,delta,mesh)
      stats.raised=Math.max(stats.raised,delta,mesh)
      stats.rays++
      if(j!==4||!q.via)continue
      const p=b.region.roadAt(X,Z,1,r=>r.id===q.via)
      assert(p&&p.d<p.road.half-.05,'Short link at '+[id,q.via])
      stats.overlap=Math.min(stats.overlap,p.road.half-p.d)
    }
  }
  function sill(b,id,q){
    const {x,z,tx,tz,half,steps:[len,y]}=q
    for(const [a,c,w,d] of b.obstacles){
      if(w!==.07||d!==.07)continue
      const u=a-x,v=c-z,depth=u*tx+v*tz
      if(depth>-.087&&depth<len+.087)assert(Math.abs(u*tz-v*tx)>half+.087,'Post on tread at '+id)
    }
    const step=len>.5
    if(step)stats.risers++
    else stats.level++
    let cut=false,covered=false
    for(let i=0;i<=10;i++)for(let j=0;j<=4;j++){
      const u=.996*half*(i/5-1),v=len*j*.25
      const X=x+u*tz+v*tx,Z=z-u*tx+v*tz
      if(!step){
        if(y-Math.max(b.ground(X,Z),groundAt(b,X,Z))<.122)cut=true
        if(all.at(X,Z)>y+.01)covered=true
      }
      if(j<4&&i&&i<10)continue
      const side=j===4?0:i===0?-.022:.022,ahead=j===4?.016:0
      const a=X+tz*side+tx*ahead,c=Z-tx*side+tz*ahead
      const drop=all.at(X,Z)-Math.max(all.at(a,c),b.ground(a,c)+.132)
      assert(drop<.218,'Abrupt rise at '+[id,drop])
      stats.rise=Math.max(stats.rise,drop)
    }
    if(cut)stats.cutSills++
    if(covered)stats.coveredSills++
    if(cut||covered)stats.obscured++
  }
  function visit(b,id){
    signs(b,id)
    if(!b.gardenSteps)return
    all.rebuild([b])
    let prev,walked=false,linked=false
    for(const q of b.gardenSteps){
      if(q.rear){
        walk(b,id,q)
        if(q.via)linked=true
        else{
          walked=true
          if(!prev?.rear||prev.via||Math.hypot(prev.x+prev.tx*prev.steps[0]-q.x,
            prev.z+prev.tz*prev.steps[0]-q.z)>.0001)stats.walks++
        }
      }else if(!q.lip&&q.steps.length===2)sill(b,id,q)
      prev=q
    }
    if(walked)stats.sites++
    if(linked)stats.linkedSites++
  }
  function report(){
    console.log(stats)
    assert(stats.walks>10000&&stats.links>150&&stats.risers>3000)
    assert(stats.notices>125&&stats.notices<220&&stats.names<1300)
    assert(stats.level>22100&&stats.rise<.214)
    assert(stats.cutSills<stats.level*.0035&&stats.obscured<stats.level*.005)
  }
  return {visit,report}
}
