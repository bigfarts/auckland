// Freyberg Place and O’Connell Street. LINZ 2024 BA32_1000_3604
// first returns and the 75 mm aerial, registered to the stepped square.
// Isthmus' completed scheme shows clusters of nīkau and pōhutukawa.
// Other species and the distribution of low plants are approximations.
// https://isthmus.co.nz/project/freyberg-place/
// https://landezine-award.com/freyberg-place/
import {freyBeds,freyPoint} from './architecture-public-frey-plan.js'
import {groundStep} from './streetscape-height.js'
import {hash,jitterSeed} from './world.js'

// x and z in the public square frame, NZVD treetop, horizontal radii,
// then an optional planter or a fixed surface. The last three values
// set yaw and lean to clear the ascending steps and upper hall. Keep
// the four original upper palm positions and their surveyed ground.
const rows=[
  [-6.88,2.62,'broad',29.72,2.1,3.7,12.845,-.22,.593,.156],
  [-7.38,11.38,'nikau',17.68,1.83,1.691,'square'],
  [-8.26,19.24,'rock',18.65,1.878,2.062,'east-low',1.807,.19,-.074],
  [-7.88,24.38,'rock',20.1,2.254,2.416,'east',2.009,.208,-.181],
  [-15.71,18.934,'nikau',17.51,1.831,1.523,'lower-nikau'],
  [-14.88,21.88,'nikau',17.83,1.45,1.277,'upper-nikau',1.807,.212,-.413],
  [-20.12,28.88,'nikau',19.13,1.584,1.466,'upper'],
  [-23.161,30.109,'nikau',19.74,1.593,1.477,'top'],
  [-24.86,30.758,'nikau',20.41,1.773,1.551,'top'],
  [-29.62,30.88,'rock',20.15,2.023,1.88,15.012,.388,.14,.23],
  [-35.88,19.12,'rock',25.44,4.529,4.279,12.58],
  [-34.6,12.42,'rock',20.73,4.472,4.057,'high-street',1.542,-.196,.013],
  [-7.89,37.55,'palm',30.62,3.72,3.288],
  [-13.963,37.884,'palm',31.86,3.728,3.241],
  [-20.255,37.243,'palm',31.72,3.885,3.246],
  [-26.329,37.577,'palm',31.27,3.947,3.491],
  [-2.569,-2.763,'nikau',17.41,1.678,1.795,'oc'],
  [-2.596,-7.487,'nikau',17.7,1.871,1.824,'oc'],
  [-2.621,-11.576,'nikau',17.46,1.729,1.952,'oc'],
  [-2.539,-29.822,'nikau',16.74,1.683,1.802,'oc'],
  [-2.74,-88.136,'nikau',12.96,1.771,1.836,'oc'],
  [-2.789,-91.844,'nikau',12.31,1.693,1.826,'oc'],
  [-2.651,-96.374,'nikau',12.63,1.622,1.823,'oc']
]
const repeats=new Set([
  3164775421,1845197165,396381445,2354271002,2635486309,3977184700,2194145975
])
export const freyReturn=t=>t.x>1490&&t.x<1560&&t.z> -984&&t.z< -912&&repeats.has(t.key)
export const freyTrees=rows.map(([u,v,form,top,rx,rz,foot,yaw,dx,dz])=>{
  const [x,z]=freyPoint(u,v)
  const key=hash(x,z,903419),random=jitterSeed(key)
  const street=foot==='oc'
  const bed=typeof foot==='string'&&!street?freyBeds.find(t=>t.name===foot):null
  const soil=typeof foot==='number'?foot:bed?.soil
  const palm=form==='nikau'||form==='palm'
  return {x,z,u,v,rx,rz,form,top,key,soil,bed:bed?.name,reference:true,
    kind:palm?4:form==='broad'?1:2,beside:true,raised:!palm&&yaw!=null,yaw,
    dx:dx??random(-.131,.156),dz:dz??random(-.105,.131),light:random(7.616,10.37),
    hue:form==='nikau'?[.397,.559,.713]:undefined,
    street:street?"O'Connell":undefined,pit:street?.858:undefined,
    deck:soil!=null,grate:soil!=null}
})

export function* freyCanopy(site,r){
  const b=site.block
  if(Math.abs(b.cx-1538)>r+34||Math.abs(b.cz+999)>r+69)return
  for(const row of freyTrees){
    const {x,z,top,soil}=row
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const y=soil!=null?soil-.132:b.ground(x,z)
    const plant={...row,y,h:top-y}
    site.reserve(plant)
    yield plant
  }
}

// Signed distance inside the bed. Keep the leaf spread behind the
// concrete rim, including the sloping corners against stair nosings.
function clearance({ring},x,z){
  let d=Infinity,inside=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[j],[l,r]=ring[i],dx=l-a,dz=r-b
    if((b>z)!==(r>z)&&x<a+dx*(z-b)/dz)inside=!inside
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    d=Math.min(d,(x-a-t*dx)**2+(z-b-t*dz)**2)
  }
  return inside?Math.sqrt(d):0
}

const straw=[1.453,1.203,.874],copper=[1.626,.917,.739],silver=[1.059,1.183,1.324]
// The three freestanding specimens sit in the paving or uphill bank.
// Follow every side of a shallow flush well. Sampling only its centre
// would leave the downhill rim suspended clear of the surface.
function well(site,t){
  const b=site.block,{x,z}=t
  const hill=t.v>26,wide=t.u< -31
  const radius=hill?.637:wide?1.36:1.013
  const n=b.level?16:28
  const middle=[x,site.elevation(x,z)+.162,z]
  const point=(i,r,h)=>{
    const a=2*Math.PI*i/n
    const u=x+r*Math.cos(a),v=z+r*Math.sin(a)
    return [u,site.elevation(u,v)+.132+h,v]
  }
  for(let i=0;i<n;i++){
    const l=point(i,radius*.492,.031),r=point(i+1,radius*.492,.031)
    const a=point(i,radius-.083,.034),c=point(i+1,radius-.083,.034)
    b.face('bark',0x624e3a,middle,r,l)
    b.face('bark',0x856343,l,r,c,a)
    b.face('kerb',0x81796b,a,c,point(i+1,radius,.038),point(i,radius,.038))
    if(b.level)continue
    b.face('paint',0x53483d,a,c,point(i+1,radius-.081,-.128),point(i,radius-.081,-.128))
    const p=point(i,radius,.038),q=point(i+1,radius,.038)
    b.face('kerb',0x73695d,p,q,point(i+1,radius,-.157),point(i,radius,-.157))
    if(i%2||hill&&i%4)continue
    const key=hash(i,t.key,72749),rand=jitterSeed(key)
    const [px,y,pz]=point(i+rand(.047,.794),radius*rand(.477,.733),.032)
    const w=Math.min(.284,radius*.238)*rand(.738,1.1)
    b.crowns.push({x:px-b.ox,z:pz-b.oz,y:y-.132,key,h:w*rand(1.143,1.768),
      rx:w,rz:w*.913,dx:0,dz:0,light:rand(6.31,8.94),deck:true,
      form:i%6===0?'kiokio':i%6===2?'sedge':'astelia',hue:i%6===2?straw:undefined})
  }
}

// Upper landing. The two banks flank the top flight, leaving the flat
// strip behind the palm row clear. Clip each terrain triangle separately
// so the woodchip surface follows the same slope and diagonal as the lawn.
const courthouse=[[-4.173,31.717],[-2.427,34.319],[-2.966,36.023],[-5.51,36.282]]
const slopes=[
  [[-30.21,31.73],[-26.372,30.05],[-25.141,32.619],[-25.141,36.42],[-29.579,34.971]],
  [[-25.141,32.619],[-18.153,32.25],[-18.153,36.42],[-25.141,36.42]],
  [[-11.37,28.391],[-7.28,28.104],[-4.173,31.717],[-5.51,36.282],[-10.701,36.282]],
  // Thin out towards the diagonal passage from Courthouse Lane.
  courthouse
].map(ring=>{
  const xy=ring.map(([u,v])=>freyPoint(u,v))
  const x=xy.map(p=>p[0]),z=xy.map(p=>p[1])
  return {ring,xy,l:Math.min(...x),r:Math.max(...x),a:Math.min(...z),b:Math.max(...z)}
})

function soil(site,polygon,clip){
  for(let i=0;i<clip.length;i++){
    const [x,z]=clip[i],[u,v]=clip[(i+1)%clip.length]
    const inside=([a,b])=>(b-z)*(u-x)-(a-x)*(v-z)
    const next=[]
    let p=polygon.at(-1),lo=inside(p)
    for(const q of polygon){
      const hi=inside(q)
      if((lo>0)!==(hi>0)){
        const t=lo/(lo-hi)
        next.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])
      }
      if(hi>0)next.push(q)
      p=q
      lo=hi
    }
    if(next.length<3)return
    polygon=next
  }
  const points=polygon.map(([x,z])=>[x,site.elevation(x,z)+.149,z])
  const uv=[.417,.144,.417,.144,.417,.144]
  for(let i=2;i<points.length;i++){
    const a=points[0],p=points[i-1],q=points[i]
    const area=(p[2]-a[2])*(q[0]-a[0])-(q[2]-a[2])*(p[0]-a[0])
    if(area>1e-5)site.block.face('plantBed',0xffe0bc,a,p,q,null,uv)
  }
}

function hillside(site){
  const b=site.block,d=groundStep(b)
  for(const bank of slopes){
    const {l,r,a,b:end,xy}=bank
    if(l>=b.ox+b.size||a>=b.oz+b.size||r<=b.ox||end<=b.oz)continue
    for(let x=Math.max(b.ox,d*Math.floor(l/d));x<r&&x<b.ox+b.size;x+=d){
      for(let z=Math.max(b.oz,d*Math.floor(a/d));z<end&&z<b.oz+b.size;z+=d){
        soil(site,[[x,z],[x,z+d],[x+d,z]],xy)
        soil(site,[[x+d,z+d],[x+d,z],[x,z+d]],xy)
      }
    }
    // Keep the stems in their own streaming block even when the
    // sporadic ferns at the edge reach into the adjoining soil patch.
    for(let i=0;l+i*.631<r;i++)for(let j=0;a+j*.631<end;j++){
      const key=hash(i,j,hash(l,a,9323)),rand=jitterSeed(key)
      const x=l+.631*(i+rand(.237,.818)),z=a+.631*(j+rand(.198,.856))
      if(!b.covers(x,z)||b.level&&key%3===0||bank.ring===courthouse&&key%3===1)continue
      const room=clearance({ring:xy},x,z)
      if(room<.171||!site.vacant(x,z,.19))continue
      const broad=room>.482&&key%7<3
      const radius=Math.min(room*.926,broad?rand(.365,.582):rand(.25,.39))
      const h=radius*(broad?rand(1.183,1.429):rand(.73,1.361))
      const form=broad?key%3?'astelia':'flax':key%5<3?'kiokio':'sedge'
      const pitch=(site.elevation(x+.2,z)-site.elevation(x-.2,z))/.4
      const roll=(site.elevation(x,z+.2)-site.elevation(x,z-.2))/.4
      b.crowns.push({x:x-b.ox,z:z-b.oz,y:site.elevation(x,z)+.017,key,
        form,h,dx:0,dz:0,pitch,roll,deck:true,rx:radius,rz:radius*rand(.826,1.06),
        light:rand(6.115,8.951),hue:!broad&&key%5<3?[.742,.964,.867]:key%3===2?straw:silver})
    }
  }
}

export function freyPlanting(site){
  const b=site.block
  if(b.level>1||Math.abs(b.cx-1528)>b.size*.5+20||Math.abs(b.cz+950)>b.size*.5+21)return
  for(const t of freyTrees)if(t.soil!=null&&!t.bed&&b.covers(t.x,t.z))well(site,t)
  hillside(site)
  for(const bed of freyBeds){
    const {x0,x1,z0,z1,soil}=bed
    const key=hash(x0,z0,532674)
    const open=bed.name==='square'||bed.name==='lower-nikau'
    const stems=freyTrees.filter(t=>t.bed===bed.name)
    for(let i=0;i<(x1-x0)/.43;i++)for(let j=0;j<(z1-z0)/.431;j++){
      const id=hash(i,j,key),rand=jitterSeed(id)
      const u=x0+.43*(i+rand(.293,.835)),v=z0+.431*(j+rand(.298,.773))
      const room=clearance(bed,u,v)-.185
      if(room<.123||stems.some(t=>(u-t.u)**2+(v-t.v)**2<.295**2))continue
      const [x,z]=freyPoint(u,v)
      if(!b.covers(x,z)||b.level&&id%4===0)continue
      const large=room>.42&&id%4===2
      const form=large?id%7<3?'astelia':'flax':id%8<2?'fescue':id%8<4?'kiokio':'sedge'
      const radius=Math.min(room*.947,large?rand(.404,.652):rand(.221,.384))
      const h=radius*rand(1.06,1.57)*(open?.842:1)
      b.crowns.push({x:x-b.ox,z:z-b.oz,y:soil-.132,h,key:id,deck:true,form,
        rx:radius,rz:radius*rand(.787,1.01),dx:0,dz:0,light:rand(7.228,10.549),
        hue:large?silver:id%7===4?copper:id%7<3?straw:undefined})
    }
  }
}
