// Cast public steps. In the local frame +Z is uphill and +X is across
// the flight. Both the mesh and the walking index use finished heights.
import profiles from './streetscape-public-step-data.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {shade} from '../mesh.js'
import {courtFlight,flight} from './architecture-court-flight.js'
import {groundAt} from './streetscape-height.js'

function tread(b,l,r,a,c,y,toe,tone){
  // A narrow chamfer catches grazing light at the nose. The inset lower
  // edge stays darker, even in shadow. Close each end into the supporting
  // bank to cover the small crossfall between the two sides.
  const f=y-.012,h=toe-.054
  const p=[l,y,a+.011],q=[r,y,a+.011]
  const u=[l,f,a],v=[r,f,a]
  const col=shade(tone,.927)
  b.face('kerb',tone,p,[l,y,c],[r,y,c],q,
    [l/2.8,a/2.8,l/2.8,c/2.8,r/2.8,c/2.8,r/2.8,a/2.8],[1,.853,.853,1])
  b.face('kerb',tone,u,p,q,v)
  b.face('kerb',col,u,v,[r,h,a],[l,h,a],null,[.956,.956,.498,.498])
  for(const [x,i,j]of [[l,a,c],[r,c,a]]){
    b.face('kerb',col,[x,h,i],[x,h,j],[x,f,j],[x,f,i],null,[.54,.54,.921,.921])
    b.face('kerb',col,[x,f,i],[x,f,j],[x,y,j===a?a+.011:j],[x,y,i===a?a+.011:i])
  }
  b.face('kerb',col,[l,h,c],[r,h,c],[r,y,c],[l,y,c],null,[.53,.53,.864,.864])
}

function register(b,l,r,steps){
  const p=b.worldPoint((l+r)*.5,0,0),q=b.worldPoint((l+r)*.5,0,1)
  ;(b.gardenSteps??=[]).push({x:p.x,z:p.z,tx:q.x-p.x,tz:q.z-p.z,half:(r-l)*.5,steps})
}

const steel=0x8f9390
function rail(b,x,a,c,y,slope){
  const post=(t,h)=>b.box(x,h-.491,t,.043,1.003,.031,steel,'metal',.668)
  const end=y+(c-a)*slope
  for(const [t,h]of [[a-.349,y],[c+.272,end]]){
    post(t,h)
    const start=t<a?a:c
    b.line(x,h,start,x,h,t,.028,.053,steel,'metal')
  }
  for(let i=1;i<4;i++){
    const t=a+(c-a)*i/4
    post(t,y+(t-a)*slope)
  }
  b.line(x,y,a,x,end,c,.028,.053,steel,'metal')
  b.hit(x,(a+c-.077)*.5,.045,c-a+.646)
}

function warning(b,l,r,a){
  const t=a-.552
  const n=Math.ceil((r-l)/.264)
  const p=(v,d)=>{
    const {x,z}=b.worldPoint(v,0,d)
    return [v,groundAt(b,x,z)+.144,d]
  }
  for(let j=0;j<n;j++){
    const v=l+(r-l)*j/n,w=l+(r-l)*(j+1)/n
    b.face('tactile',0xd7d3c2,p(v,t),p(v,t+.408),p(w,t+.408),p(w,t),
      [v,0,v,.408,w,.408,w,0])
  }
}

function courtSteps(b){
  const {x,z,tx,tz}=flight
  if(!b.covers(x,z)||!courtFlight(b.region.at(x,z)))return
  b.at(x,0,z,Math.atan2(tx,tz),()=>{
    // At the bottom a cross-sloping pavement swallows the last few
    // risers on the south side. Leave both lanes free right to the kerb.
    const low=14.074+.132,rise=.145,pitch=.302,steps=[]
    for(let i=0;i<=14;i++){
      const a=i*pitch,c=i===14?5.437:a+pitch,y=low+rise*i
      tread(b,-5.281,.416,a,c,y,y-.647,shade(0xe8e8e5,1.4))
      steps.push(c,y)
    }
    register(b,-5.281,.416,steps)
    rail(b,-2.272,.361,4.228,low+.145+.919,rise/pitch)
    rail(b,-4.993,.06,4.228,low+.919,rise/pitch)
    if(!b.level){
      warning(b,-4.896,-3.296,0)
      warning(b,-3.296,-1.525,pitch)
      warning(b,-1.525,.254,pitch*2)
      warning(b,.254,.38,pitch*3)
    }

    // Five broad seating tiers alongside the pedestrian flight. A seat
    // is a solid object, not another route up a half-metre riser.
    for(const [i,h]of [14.65,15.12,15.59,16.07,16.5].entries()){
      const a=.876+i*.919
      tread(b,.416,2.982,a,a+.919,h+.132,h-.864,shade(0xf4f3ef,1.78))
    }
    b.hit(1.882,3.1735,2.932,4.595)
    gardenSlot(b)
  })
}

function gardenSlot(b){
  // Small sedges in the narrow band behind the seating. Follow the
  // triangulated ground all the way up to the return wall.
  const point=(v,t)=>{
    const {x,z}=b.worldPoint(v,0,t)
    return [v,groundAt(b,x,z)+.164,t]
  }
  for(let j=0;j<32;j++){
    const a=.594+j*.16,c=a+.16
    b.face('earth',0x695949,point(2.973,a),point(2.973,c),point(3.614,c),point(3.614,a))
    if(!(j%2)&&!b.level){
      const [v,y,t]=point(3.208+.048*Math.sin(j),c)
      const {x,z}=b.local(v,0,t)
      b.crowns.push({key:775440809+j,x,y:y-.032,z,form:j%6?'sedge':'fescue',deck:true,
        h:.292+.078*Math.sin(j*12.37),rx:.217,rz:.181,dx:-.026,dz:.034,light:7.37,hue:[1.08,1.061,.921]})
    }
  }
}

const saved=new WeakMap()
function passages(tile,rows){
  if(saved.has(tile))return saved.get(tile)
  const list=[]
  for(const [id,stamp,start,d,count,y,h,rail]of rows){
    const roads=tile.r.filter(r=>r[0]===id)
    if(roads.length!==1||laneStamp(roads[0])!==stamp)continue
    const r=roads[0],[a,b,c,e]=r[7],length=Math.hypot(c-a,e-b)
    const t=Math.sign(count)/length,tx=(c-a)*t,tz=(e-b)*t
    const x=tile.x+(count>0?a:c)*.05+start*tx*.001
    const z=tile.z+(count>0?b:e)*.05+start*tz*.001
    list.push({x,z,tx,tz,half:r[2]*.005-.041,n:Math.abs(count),run:d*.001,
      low:y*.001+.132,rise:h*.001,rail})
  }
  saved.set(tile,list)
  return list
}

export function publicFlight(b,p){
  const {x,z,tx,tz,run,half,n,low,rise,trim=0}=p
  if(!b.covers(x,z))return
  // Existing sloping pavement can cover part of the first tread.
  const pitch=(run+trim)/n,steps=[],colour=shade(0xdcddda,1.28)
  b.at(x,0,z,Math.atan2(tx,tz),()=>{
    for(let i=0;i<n;i++){
      const y=low+i*rise,end=(i+1)*pitch-trim
      tread(b,-half,half,i?i*pitch-trim:0,end,y,y-.38,colour)
      steps.push(end,y)
    }
    register(b,-half,half,steps)
    for(const side of [-1,1])if(p.rail&(side<0?1:2)){
      const a=.381,c=run-.306
      rail(b,side*(half-.046),a,c,low+.907,rise*(n-1)/(c-a))
    }
  })
}

export function publicSteps(b){
  if(b.level>=2)return
  courtSteps(b)
  const tile=b.region.at(b.cx,b.cz)
  const rows=tile&&profiles[tile.i+'_'+tile.j]
  if(rows)for(const p of passages(tile,rows))publicFlight(b,p)
}
