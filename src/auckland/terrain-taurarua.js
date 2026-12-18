// Point Resolution / Taurarua. Bridge coordinates are metres along the
// line to Rangitoto, positive v toward the western stairs. The three
// spans and both road stair flights use the same LAS return profile.
// 790 returns inside the 1.32 m deck centre strip give a 1.006% fall
// and 24 mm RMS scatter (BA32_1000_3608). Heights here are NZVD2016.
const x0=3792.05333,z0=-771.98315,c=.6513016773,s=-.7588189014
export const tauraPoint=(u,v,y)=>[x0+u*c+v*s,y,z0+u*s-v*c]
export const tauraLocal=(x,z)=>[(x-x0)*c+(z-z0)*s,(x-x0)*s-(z-z0)*c]
export const tauraLevel=u=>9.96215-.01005735*u
export const tauraPiers=[1.748,20.48,44.016,63.503]
const inland=41.256,coast=65.272
export const tauraHalf=1.342
const walk=v=>tauraPoint(v,0,tauraLevel(v))
const along=(a,b,d,y)=>{
  const t=d/Math.hypot(b[0]-a[0],b[2]-a[2])
  return [a[0]+t*(b[0]-a[0]),y,a[2]+t*(b[2]-a[2])]
}
const paths=new Map()

// Each entry stores the tread count, if any, to the next point. The
// same stations feed the low-detail model, the precise stair mesh and
// the sloped proxy for the first-person controller.
function line(id,kind,half,points,counts=[],extras={}){
  const rows=points.map(([x,h,z])=>({x,h,z}))
  const pieces=[]
  for(let i=0;i+1<rows.length;i++){
    const a=rows[i],b=rows[i+1],x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z)
    const tx=x/d,tz=z/d
    pieces.push({a,b,tx,tz,d,id,kind,half,count:counts[i]||0,i,...extras})
  }
  const seq={rows,pieces,half}
  paths.set(id,seq)
  return seq
}
// Match the two sides across turns. No handrail follows the inside of
// an entrance, so the leg ends meet the deck without a cross-bar.
function join(...lines){
  const parts=lines.flatMap(l=>l.pieces)
  let run=0
  for(let i=0;i<parts.length;i++){
    const p=parts[i]
    p.start=!i;p.end=i===parts.length-1
    p.a.len=run;run+=p.d;p.b.len=run
    for(const [a,b,v] of [[parts[i-1]||p,p,p.a],[p,parts[i+1]||p,p.b]]){
      const m=1+a.tx*b.tx+a.tz*b.tz
      v.nx=(a.tz+b.tz)/m;v.nz=-(a.tx+b.tx)/m
    }
  }
}

const hand=1.355,bath=1.257,entry=-.195
const joints=[-1.829,entry-bath,entry+bath,4.337,7.3,10.484,13.519,17.084,20.48,
  23.815,27.28,30.592,34.164,37.516,inland-hand,inland+hand,44.016,
  47.622,50.98,53.766,56.734,60.363,63.503,coast-hand,coast+hand,68.377]
const span=line(223210053,'deck',tauraHalf,joints.map(walk))
join(span)
for(const p of span.pieces){
  const u=p.u=joints[p.i],w=p.w=joints[p.i+1],mid=(u+w)*.5
  p.open=[inland,coast,entry].some(t=>Math.abs(t-mid)<.01)
}
for(const [u,id,link,rows] of [
  [inland,223210052,1214249389,[[1.882,tauraLevel(inland)],[5.463,7.363],[6.477,7.343],
    [10.013,5.269],[11.072,5.248],[14.638,3.173],[15.742,3.142]]],
  [coast,223210051,1377088767,[[1.884,tauraLevel(coast)],[5.431,7.131],[6.456,7.109],
    [9.925,5.041],[11.014,5.015],[14.267,3.134],[15.298,3.109]]]
]){
  const top=tauraPoint(u,tauraHalf,tauraLevel(u))
  const stairs=rows.map(([v,y])=>tauraPoint(u,v,y))
  join(line(link,'apron',hand,[top,stairs[0]]),
    line(id,'stairs',hand,stairs,[13,0,12,0,id===223210052?12:11]))
}
const returnEnd=tauraPoint(-6.849,0,12.501),exit=[3790.05,17.528,-754.4]
const base=walk(joints[0]),at=(d,y)=>along(returnEnd,exit,d,y)
join(line(1214249390,'apron',tauraHalf,[base,along(base,returnEnd,.15,9.995)]),
  line(48983465,'head',tauraHalf,[along(base,returnEnd,.15,9.995),
    along(base,returnEnd,4.276,12.501),returnEnd,at(1.725,12.501),at(5.974,14.979),
    at(7.623,14.995),at(11.756,17.516),exit],[15,0,0,15,0,15]))

// The two lower flights beyond the crest are drawn as a plain footpath
// in the road file. The 2024 returns show three distinct stair flights,
// from 18.76 to 20.91, 23.02 and 25.17 m, with flat decks in between.
const bottom=[3789.936,18.684,-735.906],hill=[3774.9,25.181,-715.2]
const hillPoint=(d,y)=>along(bottom,hill,d,y)
const climb=line(371691043,'climb',1.224,[bottom,hillPoint(2.19,18.764),hillPoint(5.705,20.909),
  hillPoint(9.485,20.932),hillPoint(12.97,23.016),hillPoint(16.654,23.038),hillPoint(20.241,25.165),hill],
  [0,12,0,12,0,12])
join(climb)
const approach=[at(7.621,14.402),at(11.756,17.104),exit,[3791.3,17.628,-753.25],
  [3792.731,18.019,-748.75],[3794.15,18.431,-744.25],
  [3792.16,18.517,-740.8],bottom]
const top=tauraPoint(entry,tauraHalf,tauraLevel(entry))
const turn=tauraPoint(entry,5.991,7.82),foot=[3781.84,5.722,-776.526]
const over=along(top,turn,.54,tauraLevel(entry)),under=along(top,turn,3.877,7.82)
const landing=along(turn,foot,.895,7.82),toe=along(turn,foot,4.187,5.732)
const bathLanding=[3775.6,5.62,-740.45]
join(line(1214249391,'apron',bath,[top,over]),
  line(1020160680,'bath',bath,[over,under,turn,landing,toe,foot],[13,0,0,12]),
  line(1246214206,'board',bath,[foot,...[3,7,11,15,19,23,27,31,34].map(d=>along(foot,bathLanding,d,5.728-.003*d)),bathLanding]))

// The approach from the Baths joins the upper gallery. OSM 823308921
// continues across the full front, through the west return and along a
// descending ramp which continues beyond the end of the bridge tag.
export const bathPoint=(u,v,h=4.84)=>[3775.6-.988791617*u+.14930217*v,h,-740.45-.14930217*u-.988791617*v]
export const bathLocal=(x,z)=>[(3775.6-x)*.988791617+(-740.45-z)*.14930217,
  (x-3775.6)*.14930217-(z+740.45)*.988791617]
export const bathEdge=t=>-1.215+.008*t
const hall=(t,h=4.84)=>bathPoint(t,bathEdge(t),h)
const row=[0,1.81,3.263,5.24,6.284,11.624,12.885,18.18,23.72,28.975,34.443,39.845,45.18,50.478,55.914]
const upper=line(823308921,'gallery',1.418,[bathLanding,hall(1.81,5.62),...row.slice(2).map(t=>hall(t)),
  bathPoint(57.764,-5.31),bathPoint(60.179,-10.351),[3712.53,4.73,-739.08],[3708.48,4.45,-738.83],
  [3704.44,4.074,-738.58],[3700.6,3.685,-738.35],[3697.5,3.367,-737.85],[3694.41,3.052,-736.75],
  [3691.85,2.785,-735.594]],[0,5])
join(paths.get(1214249391),paths.get(1020160680),paths.get(1246214206),upper)
for(const q of upper.pieces){
  q.wing=q.i>=3&&q.i<14
  q.slot=q.i===4
  if(q.i>=16)q.kind='ramp'
}
// Red steel flight under the east eave. No satellite returns pass
// through the roof. Interpolate between the two surveyed floors.
export const bathStair=lineShape()
function lineShape(){
  const [x,h,z]=bathPoint(6.284,-1.584)
  const [X,H,Z]=bathPoint(11.624,-1.584,1.894)
  const a={x,z,h,nx:-.14930217,nz:.988791617,len:0}
  const b={x:X,z:Z,h:H,nx:a.nx,nz:a.nz,len:5.34}
  return {a,b,d:5.34,half:.73,count:18,tx:-.988791617,tz:-.14930217,kind:'red',i:0,start:true,end:true}
}

// The field model slopes smoothly through the rear abutment and up
// into the boardwalk, while the laser returns show a cut into the bank.
// Interpolate only in the immediate footprint of the finished structure.
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,t)=>a+t*(b-a)
// Grade the open paths right up to the landings, then keep bare earth
// below the sloping stair stringers. Include the two-metre terrain tier.
function grade(x,z,y,points,limit=false){
  let best=16,h=y
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const dx=b[0]-a[0],dz=b[2]-a[2],px=x-a[0],pz=z-a[2]
    const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)))
    const r=(px-t*dx)**2+(pz-t*dz)**2
    if(r<best){best=r;h=mix(a[1],b[1],t)}
  }
  if(best>=16)return y
  const ground=h-(limit?.487:.163)
  return mix(y,limit?Math.min(y,ground):ground,smooth((4-Math.sqrt(best))/2.02))
}
const coords=p=>p.rows.map(({x,h,z})=>[x,h,z])
const headCut=coords(paths.get(48983465)),hillCut=coords(climb),westCut=coords(upper).slice(-6)
const westExit=[westCut.at(-1),[3688.8,2.514,-734.3],[3686.28,2.502,-733.26]]
const hillExit=[hill,[3773.9,25.24,-713],[3771.14,25.398,-709.12]]
export function tauraruaBank(x,z,y){
  if(x<3716&&z> -743&&z< -729){
    y=grade(x,z,y,westCut,true)
    return grade(x,z,y,westExit)
  }
  if(z> -764&&x>3766&&x<3801){
    y=grade(x,z,y,headCut,true)
    y=grade(x,z,y,hillCut,true)
    y=grade(x,z,y,approach)
    y=grade(x,z,y,hillExit)
  }
  if(x>3802){
    const [u,v]=tauraLocal(x,z)
    if(v<7.85||v>21.2)return y
    if(u>37.8&&u<45.1){
      const w=smooth((3.46-Math.abs(u-inland))/1.55)*smooth((v-7.85)/4.03)*smooth((21.2-v)/5.28)
      return mix(y,3.021-.013*(v-14),w)
    }
    if(u>60.1&&u<67.42){
      const w=smooth((u-60.1)/1.96)*smooth((67.42-u)/1.17)*smooth((v-8.33)/3.8)*smooth((20.62-v)/4.76)
      return mix(y,2.982-.009*(v-14),w)
    }
    return y
  }
  if(x<3770||z< -782||z> -727)return y
  // Allow a small berth under the seaward handrail at the turn.
  if(x<3783&&z> -758){
    const p=paths.get(1246214206)
    const dx=x-bathLanding[0],dz=z-bathLanding[2]
    const q=p.pieces.at(-1)
    const t=dx*q.tx+dz*q.tz,v=dx*q.tz-dz*q.tx
    const w=smooth((v+3.13)/1.33)*smooth((3.54-v)/1.69)*smooth((t+16.5)/4.75)*smooth((3.94-t)/2.11)
    y=Math.min(y,mix(y,5.28-.003*t,w))
    const [u,d]=bathLocal(x,z)
    const k=smooth((u+3.62)/1.94)*smooth((6-u)/2.21)*smooth((d+5.12)/2.66)*smooth((2.34-d)/1.63)
    y=Math.min(y,mix(y,5.244-.774*smooth((u-1.24)/1.4),k))
  }
  if(x>3783){
    const [s,t]=tauraLocal(x,z)
    if(s> -8&&s<4&&Math.abs(t)<5){
      const f=smooth((s+8)/2)*smooth((4-s)/1.65)*smooth((4.6-Math.abs(t))/2.68)
      y=Math.min(y,mix(y,9.59+Math.max(0,-1.957-s)*.565,f))
    }
  }
  return y
}

export const tauraPaths=paths
export function tauraruaPlan(route,points){
  const plan=paths.get(route.id)
  if(!plan)return
  route.taurarua=true
  route.half=plan.half
  points.length=0
  plan.rows.forEach((a,i)=>points.push({x:a.x,y:a.h-.052,z:a.z,sideX:a.nx,sideZ:a.nz,taura:plan.pieces[i]}))
}

export function tauraruaAt(segment,x,z,prior,margin){
  const p=segment.a.taura
  if(!p)return
  const {a,b}=p
  const l=(z-a.z)*a.nx-(x-a.x)*a.nz
  const r=(x-b.x)*b.nz-(z-b.z)*b.nx
  if(l<-(p.start?.091:.014)||r<-(p.end?.091:.014))return
  const t=Math.max(0,Math.min(1,l/Math.max(.001,l+r)))
  const nx=a.nx+t*(b.nx-a.nx),nz=a.nz+t*(b.nz-a.nz)
  const off=((x-a.x-p.tx*p.d*t)*nx+(z-a.z-p.tz*p.d*t)*nz)/(nx*nx+nz*nz)
  if(Math.abs(off)>p.half+margin)return
  if(p.slot){
    const [u,v]=bathLocal(x,z)
    if(v<-.777){
      const h=4.84-2.946*Math.max(0,Math.min(1,(u-6.284)/5.34))
      if(prior!=null&&Math.abs(h-prior)>1.07)return
      return {route:segment.route,walk:segment,height:h-.052,radius:.73,off:v+1.584,dist:p.d*t,progress:t}
    }
    if(v<-.56)return
  }
  const h=a.h+t*(b.h-a.h)
  if(prior!=null&&Math.abs(h-prior)>1.07)return
  const open=p.open&&off>0
  const rail=p.end&&p.kind==='deck'&&r<.23
  return {route:segment.route,walk:segment,height:h-.052,radius:rail?0:p.half+(open?.39:0),off,dist:p.d*t,progress:t}
}
