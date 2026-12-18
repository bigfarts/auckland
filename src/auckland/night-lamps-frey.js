import {freyPoint,freyRun,freyFalls,freyWidth,freyLevel,freyBeds,freySlab,frey} from './architecture-public-frey-plan.js'

// Coolon Multo IP, Freyberg Place. Coordinates follow the installed
// cascade and planter geometry in the plaza's local frame.
// https://www.coolon.com.au/architectural-led-lighting/project-gallery/freyberg-place
export const freyLedges=freyFalls.map((t,i)=>[
  freyRun(.022,t-.021),freyRun(freyWidth-.022,t-.021),freyLevel(i*3)+.031
])
const slot=freyBeds[0].ring.slice(0,2).map(([x,z])=>[x,z-.058])
export const freySlot=[...slot,frey.base+.093]
// Two tall lighting columns on the square, two slimmer columns on
// the upper steps. Footpoints follow the 2024 BA32_1000_3604 returns.
// Aiming angles are fitted to the lit terraces in Isthmus' photographs.
export const freyPoles=[
  [-27.327,25.901,6.57,[2.801,1.661,-1.153]],
  [-9.358,32.313,6.91,[-2.251,2.984,-1.164]],
  [-11.368,15.912,8.78,[-2.307,-.928,2.136]],
  [-29.939,11.086,8.34,[1.648,.374,2.417]]
]
const steel=0xa1a5a3,grey=0x818684,bezel=0x595f60
function projector(b,h,angle,i){
  // Tilt the diffuser and take its transformed centre for the light
  // field. There is no second light floating above the reflector.
  b.at(0,h,0,angle,()=>{
    if(b.level<2)b.pipe([0,0,.059],[0,0,.251],.027,grey,'metal',.034,6,false)
    b.at(0,0,.263,0,()=>{
      const n=b.level?6:10
      b.pipe([0,-.104,0],[0,.082,0],.118,grey,'metal',.101,n)
      if(!b.level){
        b.pipe([0,.084,0],[0,.12,0],.107,steel,'metal',.088,n)
        b.pipe([0,-.122,0],[0,-.085,0],.124,bezel,'metal',.121,n)
      }
      b.pipe([0,-.127,0],[0,-.119,0],.094,0xfff3ce,'archLantern',.097,n)
      const p=b.worldPoint(0,-.129,0),m=b.m.elements
      const yaw=Math.atan2(m[8],m[10])
      b.canopyLights??=[]
      b.canopyLights.push([p.x,p.z,p.y,h-.107,yaw,[.533,.421,.336][i],9])
    },[-.478,-.32,-.551][i])
  })
}
// The glass, signs and luminous apertures keep their normal draw
// groups. Batch the opaque public-room finishes together, packing a
// finish index in the first texture coordinate for metric shading.
const lining={paint:0,metal:1,aggregate:2,plaster:3,batten:4,kerb:5}
export function hallInterior(b){
  if(b.level>1)return b
  const hall=Object.create(b)
  let finish
  hall.batch=id=>{
    finish=lining[id]
    return b.batch(finish==null?id:'melville')
  }
  hall.vert=function(g,p,n,c,u,v,ao){
    b.vert.call(this,g,p,n,c,finish??u,v,ao)
  }
  return hall
}

// Small recessed uplights behind the left lip of the cascade, visible
// in Coolon's night views. Set each source into the soil of its bed.
export const grassLamps=[
  ['upper-nikau',-16.762,20.115,.338],['upper',-20.992,28.376,.691]
].map(([name,x,z,angle])=>[x,z,freyBeds.find(b=>b.name===name).soil+.027,angle])

export function freyPosts(b){
  if(b.level<2)for(const [x,z,y] of grassLamps){
    const n=b.level?6:12
    b.pipe([x,y-.061,z],[x,y-.008,z],.087,0x514b3e,'metal',.079,n)
    b.pipe([x,y-.009,z],[x,y,z],.054,0xffda92,'archLantern',.054,n)
  }
  for(const [x,z,h,angles] of freyPoles){
    const y=freySlab(x,z)?.y??b.ground(...freyPoint(x,z))+.132
    b.at(x,y,z,0,()=>{
      const n=b.level?6:12
      b.pipe([0,-.218,0],[0,h,0],.098,steel,'metal',.074,n)
      b.hit(0,0,.196,.196)
      if(!b.level){
        b.pipe([0,-.057,0],[0,.132,0],.139,grey,'metal',.115,n)
        b.pipe([0,h-.052,0],[0,h+.026,0],.081,grey,'metal',.08,n)
        b.box(0,.688,-.094,.099,.438,.012,grey,'metal')
        b.box(0,.688,-.102,.087,.426,.009,steel,'metal')
      }
      angles.forEach((angle,i)=>projector(b,h-.322-i*.556,angle,i))
    })
  }
}
