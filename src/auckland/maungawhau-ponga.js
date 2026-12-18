// Rock garden and ponga bank on the last ascent. Align the mulched
// beds, cut stones, edge restraint and plants in the same road frame.
import {shade} from '../mesh.js'
import {groundAt} from './streetscape-height.js'
import {bankSoil} from './vegetation-bank-soil.js'
import {ascent,ascentSite,pongaWall,bankPoint,lookoutBeds} from './maungawhau-ascent.js'
import {bedPlants,gardenRocks} from './maungawhau-beds.js'
import {hash,jitterSeed} from './world.js'

function station(t,rows=ascent){
  let lo=0,hi=rows.length-1
  while(hi>lo+1){
    const mid=(hi+lo)>>1
    if(rows[mid][0]>t)hi=mid
    else lo=mid
  }
  const a=rows[lo],b=rows[hi]
  const f=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])))
  return a.map((v,i)=>v+(b[i]-v)*f)
}

const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
const inRange=b=>b.level<2&&ascentSite(b.cx,b.cz,b.size*.5+3)
const onGround=(b,[x,z],dy=0)=>[x,groundAt(b,x,z)+.132+dy,z]

// Ponga trunks cradle the exposed bank. The fall from the grass to
// the toe varies by more than a metre over the planted length. Seat
// both ends on their actual supporting triangle, not a smooth profile.
function ponga(b){
  const start=pongaWall[0][0],end=pongaWall.at(-1)[0]
  const rng=jitterSeed(6389527)
  let last=start
  while(last<end){
    const pitch=rng(.166,.265)
    const t=last+pitch*.5
    last+=pitch
    const row=station(t),[,top,toe]=station(t,pongaWall)
    const l=bankPoint(row,top+rng(-.114,.073))
    const r=bankPoint(row,toe+rng(-.081,.112))
    const mid=mix(l,r,.5)
    const narrow=rng(.476,.574),wide=rng(.522,.651)
    const color=shade(0x687380,rng(.645,1.094))
    const rise=rng(.021,.076)
    if(!b.covers(...mid))continue
    const a=onGround(b,l,rise),c=onGround(b,r,rise)
    if(b.level){
      b.pipe(a,c,pitch*narrow,color,'bark',pitch*wide,5)
      continue
    }
    const q=onGround(b,mid,rise)
    if(Math.abs(.5*(a[1]+c[1])-q[1])<.086){
      b.pipe(a,c,pitch*narrow,color,'bark',pitch*wide,6)
    }else{
      const radius=pitch*(wide+narrow)*.5
      b.pipe(a,q,pitch*narrow,color,'bark',radius,6)
      b.pipe(q,c,radius,color,'bark',pitch*wide,6)
    }
  }
}

// The low stonework reuses squared blocks with worn and broken
// corners. Each visible crown follows a measured footprint. Keep
// enough of the block below the soil to hide the uphill cut.
const corners=[[-.5,-.266],[-.343,-.5],[.337,-.5],[.5,-.286],
  [.5,.31],[.373,.5],[-.374,.5],[-.5,.298]]
const lookoutRocks=[
  [1149.31,2280.21,58,41,47],
  [1150.28,2279.18,55,38,32],
  [1151.981,2278.791,64,31,78],
  [1153.659,2278.706,57,27,13],
  [1154.354,2278.782,86,51,79],
  [1155.303,2278.924,44,25,84],
  [1158.29,2278.773,55,31,32],
  [1159.522,2279.119,78,39,72],
  [1161.448,2279.54,78,45,19],
  [1162.743,2280.333,47,32,42],
  [1163.263,2280.951,85,37,84],
  [1163.633,2281.97,73,39,69],
  [1164.656,2282.866,67,55,34],
  [1164.532,2283.831,54,35,22],
  [1163.491,2284.104,39,33,67],
  [1152.188,2283.499,55,35,30],
  [1151.986,2282.056,49,25,18],
  [1154.641,2284.823,47,35,71],
  [1156.54,2285.972,72,35,26],
  [1157.184,2286.537,54,29,37],
  [1157.547,2287.379,41,23,55],
  [1162.045,2291.484,64,32,38],
  [1163.778,2293.493,73,46,91]
]
function rock(b,[u,v,length,width,angle],local=false){
  const row=local?null:station(u*.05)
  const nx=local?1:row[3],nz=local?0:row[4]
  const [x,z]=local?[u,v]:bankPoint(row,Math.min(v*.05,row[5]-.27))
  if(!b.covers(x,z)||b.level&&length<46)return
  const rng=jitterSeed(hash(u,v,179))
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const tx=-nz*c+nx*s,tz=nx*c+nz*s
  const y=groundAt(b,x,z)+.132
  const lift=rng(.083,.201)+.0018*width
  const len=length*.0108+.072,w=width*.0106+.102
  const du=(groundAt(b,x+.312*tx,z+.312*tz)+.132-y)*1.904
  const dv=(groundAt(b,x+.312*tz,z-.312*tx)+.132-y)*1.904
  const base=shade(0xe2e2dc,rng(.626,.982)),cap=shade(0xf0ece1,rng(.762,1.28))
  const vertices=corners.map(([u,v])=>{
    const i=len*(u+rng(-.068,.067)),j=w*(v+rng(-.066,.077))
    const dx=i*tx+j*tz,dz=i*tz-j*tx
    const rim=y+lift+du*i+dv*j+rng(-.048,.046)
    const tip=rng(.628,.947)
    return [[x+dx,y-.351,z+dz],[x+dx*rng(.877,1.11),rim-rng(.031,.112),z+dz*rng(.917,1.16)],
      [x+dx*tip,rim,z+dz*tip]]
  })
  const center=[x,y+lift+.017,z]
  for(let i=0;i<8;i++){
    const a=vertices[i],q=vertices[(i+1)%8]
    if(b.level||length<44){
      b.face('outcrop',base,a[0],q[0],q[2],a[2],null,[.25,.25,.841,.882])
    }else{
      b.face('outcrop',base,a[0],q[0],q[1],a[1],null,[.27,.27,.839,.871])
      b.face('outcrop',base,a[1],q[1],q[2],a[2])
    }
    b.face('outcrop',cap,center,a[2],q[2],null,null,[1,.847,.894])
  }
}

// The kerb is a slim pale concrete edging under the stonework and a
// lower, dark retainer on the inner planted bank. Terminate the west
// run at the grating leading onto the resting deck.
function edging(b,side,a,c,material){
  const left=side===5,span=c[0]-a[0]
  if(left&&a[0]>=388.55)return
  const count=Math.ceil(span/(b.level?1.66:.641))
  const width=left?.116:.076,lift=left?.092:.083
  const face=left?0xb6b2a9:0x615549,top=left?0xc8c3b7:0x77685c
  function section(d){
    const p=mix(a,c,d/count)
    const at=v=>bankPoint(p,p[side]+v)
    const [x,z]=at(0)
    const h=groundAt(b,x,z)+.132
    const pt=(v,y)=>[x+p[3]*v,h+y,z+p[4]*v]
    const v=(left?-1:1)*width*.381
    const l=v-width*.5,r=v+width*.5
    return [pt(l,-.125),pt(l,lift-.021),pt(l+.016,lift),
      pt(r-.016,lift),pt(r,lift-.021),pt(r,-.125)]
  }
  let prev
  for(let i=1;i<=count;i++){
    const p=mix(a,c,(i-.5)/count)
    if(!b.covers(...bankPoint(p,p[side]))){prev=null;continue}
    const f=prev||section(i-1),s=section(i)
    for(let j=0;j<5;j++){
      const h=j===0||j===4
      b.face(material,j===2?top:face,f[j],s[j],s[j+1],f[j+1],null,
        h?(j?[.916,.916,.453,.453]:[.453,.453,.916,.916]):null)
    }
    prev=s
  }
}

export function ascentGarden(b){
  if(!inRange(b))return
  const site={block:b,elevation:(x,z)=>groundAt(b,x,z)}
  for(const ring of lookoutBeds)bankSoil(site,ring)
  for(let i=1;i<ascent.length;i++){
    const a=ascent[i-1],c=ascent[i]
    if(a[1]>b.ox+b.size+13||a[2]>b.oz+b.size+13||c[1]<b.ox-13||c[2]<b.oz-13)continue
    const points=(p,left,right)=>[bankPoint(p,p[left]),bankPoint(p,p[right])]
    const row=(l,r)=>[...points(a,l,r),...points(c,r,l)]
    if(a[0]<390)bankSoil(site,row(7,5))
    bankSoil(site,row(6,8))
    edging(b,5,a,c,'kerb')
    edging(b,6,a,c,'lookoutRail')
  }
  ponga(b)
  for(const r of gardenRocks)rock(b,r)
  for(const r of lookoutRocks)rock(b,r,true)
}

// Small flax, rushes and shrubs use the district's instanced plants.
// Place these only in the object worker. The ground worker has no
// instance packing pass.
const shrubs=['hebe','kawakawa','karamu','hebe','astelia','hebe','sedge']
const bank=['sedge','astelia','pukio','flax','sedge','hebe','sedge']
export function ascentPlants(b){
  if(!inRange(b))return
  for(const [u,v,signal] of bedPlants){
    const west=v<0,row=station(u*.05)
    const offset=west?Math.min(v*.05,row[5]-.346):Math.max(v*.05,row[6]+.364)
    const [x,z]=bankPoint(row,offset)
    if(!b.covers(x,z))continue
    const key=hash(u,v,12783),rng=jitterSeed(key)
    const form=(west?shrubs:bank)[key%7]
    const radius=west?.262+.00831*signal:.241+.00534*signal
    const r=Math.min(radius*rng(.89,1.237),west?.816:.559)
    const h=west?r*rng(1.041,1.485):r*rng(1.14,1.788)
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:groundAt(b,x,z)+.037,h,
      rx:r,rz:r*rng(.827,1.127),key,dx:0,dz:0,light:rng(6.65,9.53),deck:true,form,
      hue:west?[.793,.989,.845]:[.979,1.076,.862]})
  }
}
