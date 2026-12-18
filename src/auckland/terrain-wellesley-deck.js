import {dividedLanes} from './terrain-lanes.js'
import {wellesleyPoint as plan,topLevel,firstPortal as west,lastPortal as east,
  edgeLift,section,symondsCanopy,lowerKerb} from './terrain-wellesley-cut.js'
import {stationStrip} from './night-lamps-strips.js'

// Road, both footways and their glass covers span a common concrete box.
// A signalised crossing is flush with the street, including the dropped
// kerbs. The short OSM crossing paths do not have concrete decks.
const top=(u,v,h=0)=>{
  const [x,z]=plan(u,v)
  return [x,topLevel(u,v)+h,z]
}
const row=(q,v)=>q+1.153-.3118*v
const low=-7.41,high=10.83
const grey=0xa9a8a1,stone=0xc5c3b8,alloy=0x858e92,ink=0xe8e6d5
const line=(b,a,c,w,d,col,mat='metal')=>b.line(...a,...c,w,d,col,mat)

const running=[
  [low,-8.92,.01,2.42,8.92],[3,-8.92,.513,.571,8.92],[high,-8.92,0,.491,8.92]
]
function pavement(b){
  const stops=[low,-6,-4,-2,0,1.25,1.667,2.3,3.25,4.36,5.631,6.837,7.62,8.324,9.53,high]
  const strips=[west,-8.92,-4,0,4,8.92,east]
  function point(q,v,h=0){
    const u=q===west||q===east?q:row(q,v)
    return top(u,v,h)
  }
  for(let i=1;i<stops.length;i++){
    const l=stops[i-1],r=stops[i]
    for(let j=1;j<strips.length;j++){
      const a=strips[j-1],c=strips[j]
      const side=a===west?-1:c===east?1:0
      const h=side?edgeLift(side,l):0,y=side?edgeLift(side,r):0
      const v=[point(a,l,h),point(c,l,h),point(c,r,y),point(a,r,y)]
      b.face(side?'path':'bridgeRoad',side?0xc8c5ba:0xe7e6df,...v,v.flatMap(([x,,z])=>[x/(side?2.8:4.65),z/(side?2.8:4.65)]))
      if(!side){
        for(const [x,s] of [[a,l],[c,l],[c,r],[a,r]])dividedLanes(b,running,s,x,3,2,.79)
      }else{
        const k=8.92*side
        const front=[point(k,l,-.054),point(k,r,-.054),point(k,r,y),point(k,l,h)]
        b.face('kerb',0x9d9c96,...front)
        const edge=[point(k,l,h+.004),point(k+side*.19,l,h+.004),point(k+side*.19,r,y+.004),point(k,r,y+.004)]
        b.face('kerb',0xe5e2d8,...edge)
      }
      const deep=[point(a,l,-1.194),point(a,r,-1.194),point(c,r,-1.194),point(c,l,-1.194)]
      b.face('pierFace',0x82817b,...deep)
      if(side){
        const u=side<0?west:east
        const wall=[top(u,l,-1.193),top(u,r,-1.193),top(u,r,y),top(u,l,h)]
        b.face('plaster',0xaaa99f,...(side>0?wall:wall.reverse()))
        line(b,top(u,l,h-.115),top(u,r,y-.115),.256,.305,stone,'plaster')
        line(b,top(u,l,-1.142),top(u,r,-1.142),.154,.138,0x82807a,'plaster')
      }
    }
  }
}

function markings(b){
  // Lane coordinates are measured along Symonds Street. Keep all of
  // the linear markings on the same crown as the asphalt.
  const band=(a,c,q,p,w=.108,col=ink,h=.018)=>{
    const d=Math.hypot(q-a,p-c)
    if(d<.001)return
    const i=-(p-c)/d*w*.5,j=(q-a)/d*w*.5
    const count=Math.ceil(d/1.746)
    for(let k=0;k<count;k++){
      const end=t=>{
        const u=a+(q-a)*t,v=c+(p-c)*t
        return [top(row(u-i,v-j),v-j,h),top(row(u+i,v+j),v+j,h)]
      }
      const [x,y]=end(k/count),[m,n]=end((k+1)/count)
      b.face('stripe',col,x,m,n,y)
    }
  }
  // Bus lane and the green approach boxes on either side of the
  // signalised crossing. The flush median tapers to its nose.
  for(const [q,a,c,w] of [[7.01,-4.82,4.13,3.56],[6.98,7.72,10.6,3.67],[.12,7.22,10.13,3.07]]){
    band(q,a,q,c,w,0x448171,.011)
  }
  for(let i=-7;i<1.25;i+=3.12){
    band(-5.46,i,-5.46,i+1.086)
    band(-2.29,i,-2.29,i+1.086)
  }
  band(.013,-7.35,.53,2.9,.124)
  band(2.421,-7.35,.53,2.9,.131)
  for(const [v,a,c] of [[-6.745,.075,2.009],[-2.88,.266,1.321],[.408,.436,.716]])band(a,v,c,v+2.287,.32)
  band(5.071,-7.36,5.071,4.132)
  band(5.071,7.73,5.071,10.81)
  band(-8.85,2.19,8.78,4.18,.138)
  band(-8.81,5.29,8.788,7.654,.132)
  band(-8.85,1.61,.469,2.72,.258)
  band(-1.86,6.945,8.82,8.258,.237)
  if(b.level>1)return
  // Bike pictograms painted in the advanced stop boxes.
  for(const [q,v] of [[6.94,2.52],[.058,8.63]]){
    const mark=(a,b,c,d)=>band(q+a,v+b,q+c,v+d,.065,ink,.028)
    for(const x of [-.48,.48]){
      for(let i=0;i<12;i++){
        const s=i*Math.PI/6,t=s+Math.PI/6
        mark(x+.32*Math.cos(s),.32*Math.sin(s),x+.32*Math.cos(t),.32*Math.sin(t))
      }
    }
    mark(-.48,0,-.192,.44)
    mark(-.48,0,.005,.013)
    mark(.005,.013,-.19,.51)
    mark(.005,.013,.326,.411)
    mark(-.19,.408,.267,.387)
    mark(.48,0,.252,.564)
    mark(-.318,.534,-.108,.534)
    mark(.202,.597,.365,.597)
  }
  for(const side of [-1,1]){
    const mid=side<0?3.649:6.342
    const p=(k,v)=>top(row(side*k,v),v,.012)
    b.face('tactile',0xe6c656,p(9.32,mid-1.575),p(10.047,mid-1.575),p(10.047,mid+1.575),p(9.32,mid+1.575),
      [0,0,.727,0,.727,3.15,0,3.15])
  }
}

// The surveyed canopies are more than seven metres above the bare
// terrain here. Their shoes belong on the footways, not the road below.
function canopy(b,side){
  const {x0,x1,v0,v1,half,point,roof:cover}=symondsCanopy(side)
  const bay=side<0?12:11,dark=0x525f61,enamel=0xc0c6c3
  const p=(i,r,h)=>point(i/bay,r,h)
  const roof=(i,r)=>cover(i/bay,r)
  for(let i=0;i<=bay;i++){
    if(i<bay){
      for(const s of [-1,1]){
        const a=s>0?0:-half,c=s>0?half:0
        b.face('screenGlass',0xcfe6e7,roof(i,a),roof(i,c),roof(i+1,c),roof(i+1,a))
        line(b,roof(i,s*half),roof(i+1,s*half),.159,.097,dark)
        if(b.level<2)line(b,p(i,s*half,3.109),p(i+1,s*half,3.109),.036,.104,enamel)
      }
      line(b,roof(i,0),roof(i+1,0),.093,.116,alloy)
    }
    const heavy=i%3===1||i===bay-1
    for(const s of [-1,1]){
      line(b,roof(i,s*half),roof(i,0),heavy?.135:.064,.064,heavy?alloy:enamel)
      const r=s*(half-.309)
      if(heavy){
        const shoe=p(i,r,0)
        b.pipe(p(i,r,-.27),p(i,r,3.16),.07,dark,'metal',.07,8)
        line(b,p(i,r,2.48),p(i,r*.366,3.246),.071,.095,dark)
        b.box(...shoe,.21,.397,.212,0x696f6f,'metal')
        if(b.level===0)b.box(...p(i,r,.946),.148,.092,.149,0xd5d5ca,'metal')
      }
    }
    if(i%3===2&&i<bay&&b.level<2){
      const [x,y,z]=p(i+.5,0,3.195)
      b.at(x,0,z,.57565+Math.atan2(x1-x0,v1-v0)-Math.PI*.5,()=>{
        stationStrip(b,0,y,0,1.206,.051,.113,0xe9f4f1,y-3.16)
      })
    }
  }
}

function guard(b,u){
  const side=u<0?-1:1,r=u-.166*side
  const n=10
  for(let i=0;i<n;i++){
    const v=low+.112+(high-low-.224)*i/n,w=v+(high-low-.224)/n
    const el=(u,v,h)=>top(u,v,edgeLift(side,v)+h)
    for(const height of [.264,.698,1.113]){
      line(b,el(r,v,height),el(r,w,height),.064,.082,0xb8bfc2)
    }
    if(i%2===0||i===n-1){
      const at=el(r,v,.57)
      b.box(...at,.175,1.195,.17,0x7e8584,'metal')
      b.box(...el(r,v,.083),.259,.234,.26,grey,'plaster')
    }
    if(i===n-1)b.box(...el(r,w,.57),.175,1.194,.172,0x7e8584,'metal')
  }
}

function undercroft(b){
  // Recess the longitudinal fittings above the running lanes. At the
  // upper end even the lowest rib clears the wearing course by over 4 m.
  const dz=east-west
  for(let i=0;i<=12;i++){
    const u=west+dz*i/12
    const t=top(u,-7.2,-1.314),q=top(u,10.623,-1.314)
    line(b,t,q,.325,.344,i===0||i===12?stone:0x8d8c84,'plaster')
    if(i===12||b.level===2)continue
    const p=u+dz/24
    for(const v of [-5.977,9.284]){
      const [x,y,z]=top(p,v,-1.341)
      b.at(x,0,z,.57565-Math.PI*.5,()=>{
        b.box(0,y+.046,0,1.708,.133,.279,0x50514f,'metal')
        stationStrip(b,0,y-.032,0,1.585,.067,.229,0xffebc1,section(p)[1],true)
      })
    }
  }
  if(!b.level){
    for(const v of [-6.441,9.713]){
      for(let i=0;i<12;i++){
        const u=west+dz*i/12
        b.pipe(top(u,v,-1.517),top(u+dz/12,v,-1.517),.039,0x575953,'metal',.039,6,false)
      }
    }
  }
}

export function symondsMesh(b){
  if(Math.abs(b.cx-1632)<b.size*.5+65&&Math.abs(b.cz+293)<b.size*.5+83)gutters(b)
  if(!b.covers(1644,-272))return
  pavement(b)
  markings(b)
  canopy(b,-1)
  canopy(b,1)
  guard(b,west)
  guard(b,east)
  undercroft(b)
  openBraces(b)
}

// Nine open transverse braces beyond the eastern mouth, visible as
// separate strips in both the ortho and the class 1 laser returns.
function openBraces(b){
  for(const u of [21.33,24.38,27.48,30.555,33.51,36.68,39.72,42.71,45.59]){
    const [,y,l,r]=section(u)
    const cy=y+5.744
    const point=(v,h)=>{
      const [x,z]=plan(u,v)
      return [x,cy+h,z]
    }
    line(b,point(l-.15,-.401),point(r+.15,-.401),.802,.99,0xb7b5a9,'plaster')
    line(b,point(l,-.778),point(r,-.778),.134,1.041,0xa5a396,'pierFace')
    for(const v of [l+.217,r-.217]){
      const s=v<0?1:-1
      const a=point(v,0),c=point(v+s*1.013,-.723)
      line(b,[a[0],a[1]-1.395,a[2]],c,.467,1.055,0xa6a399,'plaster')
      line(b,point(v,-1.39),point(v,-.104),1.09,.576,grey,'plaster')
    }
  }
}

function gutters(b){
  for(let u=-106;u<70;u++){
    for(const sign of [-1,1]){
      if(u===69&&sign===1)continue
      const v=lowerKerb(u,sign),w=lowerKerb(u+1,sign)
      const [x,z]=plan(u+.5,v)
      if(!b.covers(x,z))continue
      const pos=(i,v,h)=>{
        const [x,z]=plan(i,v)
        return [x,b.ground(x,z)+h,z]
      }
      const shore=v<0?-.166:.192
      const points=[[-shore*.87,.013],[0,.017],[shore*.122,.161],[shore,.165],[shore,.057]]
      for(let i=1;i<points.length;i++){
        const [s,h]=points[i-1],[t,l]=points[i]
        b.face('kerb',i===2?0xaaa89e:0xd3cfc1,pos(u,v+s,h),pos(u+1,w+s,h),
          pos(u+1,w+t,l),pos(u,v+t,l))
      }
    }
  }
}
