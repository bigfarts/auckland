// Wellesley Street East footbridge, between the AUT forecourt and
// Albert Park. Section heights are the walking surface in NZVD2016,
// sampled from class 17 returns in LINZ Auckland 2024 BA32_1000_3704.
// One continuous strip returns twice, once UNDER its own upper ramp.
const lower=907165999,span=36224032
const mix=(a,b,f)=>a+(b-a)*f
const radius=1.44
const length=Math.hypot(6,26.6),dx=6/length,dz=-26.6/length
const plan=[]
function sample(x,z,h,feature='',w=radius){
  plan.push({x,z,y:h-.052,w,feature})
}
function ramp(u,v,h,feature){
  sample(1517+dx*u-dz*v,-398.4+dz*u+dx*v,h,feature)
}

// From the Wellesley Street pavement, just below the bend, climb to
// the first landing. The two parallel runs have a narrow open slot.
ramp(13.798,7.088,34.538,'pavement')
ramp(16.544,4.705,34.826)
ramp(18.78,2.76,35.054)
for(let i=0;i<=12;i++){
  const a=.857-(.857+Math.PI/2)*i/12
  ramp(19.9+1.56*Math.cos(a),-.29+1.56*Math.sin(a),35.251+.092*i/12,i===7?'pier':'')
}
for(const [u,y] of [[16,35.59],[12,35.91],[8,36.23],[4,36.556]]){
  ramp(u,-1.85,y,u===12?'pier':'')
}
for(let i=0;i<=16;i++){
  const a=i*Math.PI/16
  ramp(1.67-1.5*Math.sin(a),-.35-1.5*Math.cos(a),36.74+.16*i/16,i===8?'turn':'')
}
for(const [u,y] of [[4,37.086],[8,37.376],[12,37.726],[16,38.05],[20,38.381],[24,38.748],[26.7,38.947]]){
  ramp(u,1.15,y,u===12||u===24?'pier':'')
}

// Main span. The road below is unobstructed. The deck has a slight
// vertical curve which falls away again towards the park.
sample(1524.15,-425.03,39.009,'west')
const sx=22.6/Math.hypot(22.6,21.7),sz=-21.7/Math.hypot(22.6,21.7)
for(const [s,h,feature] of [
  [.6,39.069],[2,39.181],[4,39.313],[6,39.433],[8,39.525],
  [10,39.591],[12,39.635],[14,39.658,'signs'],[16,39.659],[18,39.625],
  [20,39.573,'east'],[22,39.49],[24,39.397],[26,39.301],[28,39.178],
  [30,39.051],[32,38.91],[34,38.75],[36,38.594],[38,38.441],[40,38.327,'park']
])sample(1524.5+sx*s,-425.7+sz*s,h,feature,1.506)

// Both meshes and walking share these transverse sections. Use unit
// tangents for the average so unequal sampling can't fold a handrail
// at the end of a long straight. Keep chainage through the OSM split.
function tangent(p,q){
  const x=q.x-p.x,z=q.z-p.z,d=Math.hypot(x,z)
  return {x:x/d,z:z/d,d}
}
for(let i=0;i<plan.length;i++){
  const p=plan[i],a=i?tangent(plan[i-1],p):null,b=i+1<plan.length?tangent(p,plan[i+1]):null
  const t=a||b,u=b||a,scale=1+t.x*u.x+t.z*u.z
  p.sideX=(t.z+u.z)/scale
  p.sideZ=-(t.x+u.x)/scale
  p.s=i?plan[i-1].s+a.d:0
}
export const wellesleySections=plan
const split=plan.findIndex(p=>p.feature==='turn')

export function footbridgePlan(route,points){
  if(route.id!==span&&route.id!==lower)return
  route.wellesley=true
  route.name='Wellesley Street East Footbridge'
  route.half=radius
  const parts=route.id===lower?plan.slice(0,split+1):plan.slice(split)
  points.length=0
  for(const p of parts)points.push({...p})
  if(route.id===lower)points[0].approach=-.055
  else points.at(-1).approach=.017
}

// Consecutive bearings diverge at the tight returns. Project onto the
// two section lines instead of extending each straight with round caps.
export function footbridgeAt(s,x,z,prior,margin){
  const {a,b,route}=s
  const l=(z-a.z)*a.sideX-(x-a.x)*a.sideZ
  const r=(x-b.x)*b.sideZ-(z-b.z)*b.sideX
  if(l<-(s.start&&a.feature==='pavement'?.14:.003)||r<-(s.end&&b.feature==='park'?.14:.003))return
  const t=Math.min(1,Math.max(0,l/Math.max(.001,l+r)))
  const nx=mix(a.sideX,b.sideX,t),nz=mix(a.sideZ,b.sideZ,t)
  const off=((x-mix(a.x,b.x,t))*nx+(z-mix(a.z,b.z,t))*nz)/(nx*nx+nz*nz)
  const width=mix(a.w,b.w,t)
  if(Math.abs(off)>width+margin)return
  const height=mix(a.y,b.y,t)
  // A person on the lower run or on the street must remain there when
  // the upper run crosses obliquely just above their head.
  if(prior!=null&&Math.abs(height+.052-prior)>1.05)return
  return {height,route,off,radius:width,dist:s.d*t,walk:s,progress:t}
}

const edge=0xc3c2b8,silver=0xbabfc0,shade=0x737776
const pt=(p,v,h=0)=>[p.x+v*p.sideX,p.y+.052+h,p.z+v*p.sideZ]
function bent(b,p){
  const [x,y,z]=pt(p,0),bottom=b.ground(x,z)-.55
  const main=p.feature==='west'||p.feature==='east'
  const a=Math.atan2(-p.sideZ,p.sideX)
  b.at(x,0,z,a,()=>{
    const w=main?.67:.55,h=y-bottom-.78
    b.box(0,bottom+h*.5,0,w,h+.065,.468,edge,'plaster',.6)
    b.box(0,bottom+.478,0,w+.47,.69,.938,0x878883,'kerb')
    b.box(0,y-.643,0,2.813,.277,.55,edge,'plaster',.59)
    b.box(0,y-.532,0,2.921,.084,.599,0xafaea2,'plaster')
    for(const sign of [-1,1]){
      b.box(sign*.867,y-.438,0,.4,.109,.41,0x464846,'kerb')
      if(b.level<2)b.line(sign*w*.444,y-1.154,0,sign*1.267,y-.715,0,.205,.448,0xaaa9a2,'plaster')
    }
  })
}

function boards(b,p){
  // Signs face traffic descending towards Kitchener Street. The parking
  // counters remain dark because this simulation has no bay telemetry.
  const yaw=Math.atan2(-sz,sx)
  b.at(p.x,p.y+.052,p.z,yaw,()=>{
    b.box(-.36,.057,1.589,10.685,.089,.092,shade,'metal')
    for(const [name,x,w,h] of [['civic',-3.781,3.674,2.043],['fork',-.482,2.884,1.826],['victoria',2.711,3.434,1.998],['limit',4.771,.606,.569]]){
      const y=name==='limit'?-.301:-.011
      b.box(x,y,1.771,w-.03,h-.02,.081,0x979b99,'metal')
      for(const sign of [-1,1]){
        if(name!=='limit'){
          b.box(x+sign*w*.318,y,1.684,.059,h*.88,.12,shade,'metal')
          b.box(x,y+sign*h*.346,1.691,w-.13,.063,.08,silver,'metal')
        }
      }
      b.label(name,x,y,1.818,w,h,0xffffff,0x1357a4,'wellesley')
    }
  })
}

export function footbridgeMesh(b,s){
  const {a,b:p}=s
  const w=a.w,d=p.w
  const top=(u,v,h=0)=>pt(u,v*u.w,h)
  // Measured rolled profile, cast-in-place fascia, bearing nibs and a
  // recessed soffit. Lay continuous texture coordinates around the bends.
  const strip=(l,r,y,h,col,mat,ambient=1)=>{
    b.face(mat,col,top(a,l,y),top(p,l,y),top(p,r,h),top(a,r,h),
      [a.s/2.8,l*w/2.8,p.s/2.8,l*d/2.8,p.s/2.8,r*d/2.8,a.s/2.8,r*w/2.8],
      [ambient,ambient,1,1])
  }
  strip(-1,-.9,0,0,0xb2afa5,'path',.73)
  strip(-.9,.9,0,0,0xc4c2b9,'path')
  strip(.9,1,0,0,0xa6a59d,'path')
  strip(1,-1,-.381,-.381,0x95958e,'plaster',.85)
  const line=(v,h,width,depth,col,id)=>b.line(...top(a,v,h),...top(p,v,h),width,depth,col,id)
  const step=(l,t,y)=>{const m=top(a,l,y),n=top(p,l,y);return m.map((v,i)=>mix(v,n[i],t))}
  for(const side of [-1,1]){
    const v=side*.94
    // Vertical surfaces have their own UV axes so water streaks flow
    // down the side of the concrete, including through the hairpins.
    const face=(v,bottom,upper,col,ao)=>{
      const lo=side>0?upper:bottom,hi=side>0?bottom:upper
      b.face('plaster',col,top(a,v,lo),top(p,v,lo),top(p,v,hi),top(a,v,hi),
        [a.s*.64,lo,p.s*.64,lo,p.s*.64,hi,a.s*.64,hi],ao)
    }
    face(side,-.381,.073,0xb4b1a8,side>0?[.8,.8,1,1]:[1,1,.8,.8])
    face(side*.873,.073,0,0xb3b3a9)
    strip(side>0?.873:-1,side>0?1:-.873,.073,.073,edge,'kerb')
    line(side*.823,-.401,.057,.086,0x94928c,'plaster')
    line(v,1.249,.066,.077,silver,'metal')
    line(v,.191,.041,.043,shade,'metal')
    line(v,1.065,.042,.055,silver,'metal')
    const start=top(a,v,0),end=top(p,v,0)
    const len=Math.hypot(start[0]-end[0],start[2]-end[2])
    const n=Math.max(1,Math.ceil(len/1.95)),count=b.level===2?1:Math.max(1,Math.round(len/n/(b.level?.231:.125)))
    for(let j=0;j<n*count;j++){
      const t=j/(n*count),post=j%count===0
      const size=post?.055:.021
      const [x,y,z]=step(v,t,0)
      const lo=post?.055:.197,hi=post?1.246:1.059
      b.box(x,y+(lo+hi)*.5,z,size,hi-lo,size,post?0x939898:silver,'metal')
      if(post&&b.level===0){
        b.box(x,y+.095,z,.128,.048,.128,0x666b6b,'metal')
        b.box(x,y+1.241,z,.09,.078,.089,0xbec1bf,'metal')
      }
    }
    if(b.level<2){
      const v=side*.884
      b.pipe(top(a,v,.977),top(p,v,.977),.023,0xcdcfcf,'metal',.023,6,false)
    }
    if(a.feature==='park'||p.feature==='park'||a.feature==='pavement'){
      const u=a.feature==='pavement'?a:p
      b.line(...top(u,v,.07),...top(u,v,1.248),.077,.077,silver,'metal')
    }
  }
  if(a.feature==='pier'||a.feature==='turn'||a.feature==='east'||a.feature==='west')bent(b,a)
  if(a.feature==='signs')boards(b,a)
  if(a.feature==='pavement'||p.feature==='park'){
    const e=a.feature==='pavement'?a:p
    b.line(...top(e,-1,-.532),...top(e,1,-.532),1.034,.408,0xa4a397,'plaster')
  }
  if(b.level<2&&Math.floor(a.s/5.344)!==Math.floor(p.s/5.344)){
    b.line(...top(p,-.881,-.002),...top(p,.881,-.002),.008,.017,0x656562,'kerb')
  }
}
