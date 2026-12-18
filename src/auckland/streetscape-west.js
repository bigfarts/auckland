import {westStreet} from './streetscape-west-road.js'

// The East retaining edge of the Central Motorway Junction below West
// Terrace is one of the exceptions to a strictly vertical break. The
// surveyed road polygons overlap by up to 3.1 m in plan, with nearly 16 m
// of vertical separation. Keep the surveyed lip above, and place the toe
// behind the independently surveyed motorway shoulder below.
const freeway=119020523
const clamp=t=>Math.max(0,Math.min(1,t))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const westEdge=(s,path)=>!s.i&&!s.j&&path[0]===5688&&path[1]===1002&&path.at(-2)===6950
export const nearWest=(x,z,pad=0)=>x>552-pad&&x<709+pad&&z>88-pad&&z<332+pad

// Dry-side bare-earth spot levels against the carriageway chain. Road
// approaches from either side of the K Road deck use the end-seat level.
const levels=[
  [16,49.55],[18,51.18],[20,55.03],[22,57.83],[25,58.73],[28,59.46],
  [31,59.83],[34,59.94],[36,60.42],[37,61.92],[38,64.38],[39,64.67],
  [43,64.66],[46,64.69],[49,64.42],[52,64.12],[55,63.66],[58,63.15],
  [61,62.16],[64,61.4],[67,61.09],[70,61.73],[73,62.29],[76,62.58],
  [79,62.34],[82,61.96],[85,61.37],[88,60.24],[91,59.58],[94,58.26],
  [97,56.22],[100,56.1],[103,52.99],[106,50.54],[109,49.51]
]
function high(station){
  for(let i=1;i<levels.length;i++){
    const [next,h]=levels[i]
    if(station>next)continue
    const [start,base]=levels[i-1]
    return mix(base,h,clamp((station-start)/(next-start)))
  }
  return levels.at(-1)[1]
}

function shoulder(p,fw){
  let best=Infinity,q=null
  for(const {route,a,b,i} of fw.near(p.x,p.z)||[]){
    if(route.id!==freeway)continue
    const ax=a.x+a.nx*a.left,az=a.z+a.nz*a.left
    const dx=b.x+b.nx*b.left-ax,dz=b.z+b.nz*b.left-az
    const t=clamp(((p.x-ax)*dx+(p.z-az)*dz)/(dx*dx+dz*dz))
    const x=ax+dx*t,z=az+dz*t
    const d=(p.x-x)**2+(p.z-z)**2
    if(d>=best)continue
    best=d
    const nx=mix(a.nx,b.nx,t),nz=mix(a.nz,b.nz,t)
    const gap=(p.x-x)*nx+(p.z-z)*nz
    const station=i-1+t
    const y=mix(a.y+a.bank*a.left,b.y+b.bank*b.left,t)
    const overhang=Math.max(0,.398-gap)
    q={overhang,station,hi:high(station),lo:y-.238,
      strength:smooth((station-16)/5.8)*smooth((109-station)/5.7)}
  }
  return q
}

export function westWall(fw,row,put){
  for(const p of row){
    const q=shoulder(p,fw)
    if(!q)return
    Object.assign(p,q)
    p.hi=westStreet(p.x,p.z,p.hi)
  }
  row[0].strength=row.at(-1).strength=0
  for(let i=1;i<row.length;i++){
    const a=row[i-1],b=row[i],dx=b.x-a.x,dz=b.z-a.z,len=b.u-a.u
    const station=(a.station+b.station)*.5
    const guard=station<37.74||station>47.24
    put({a,b,dx,dz,len,nx:dz/len,nz:-dx/len,guard,spec:'concrete',west:true})
  }
}

// The special slab only occupies the upper level. In the small
// cantilevered stretch its exposed underside must be visible from the
// carriageway below. Back it with a sloping beam, not a vertical curtain
// across the two outside traffic lanes.
export function westFace(b,a,c,chain){
  const band=(u,v,col,ao)=>{
    const p=u(a),q=u(c),r=v(c),s=v(a)
    const d=(p[1]-s[1]+q[1]-r[1])*.5
    if(Math.abs(d)<.00001)return
    b.face('pierFace',col,p,q,r,s,[a.u/3.14,p[1]/3.14,chain/3.14,q[1]/3.14,
      chain/3.14,r[1]/3.14,a.u/3.14,s[1]/3.14],ao)
  }
  const point=(p,y,offset)=>[p.x+p.nx*offset,y,p.z+p.nz*offset]
  const toe=p=>point(p,p.lo-.265,p.overhang)
  const join=p=>point(p,p.hi-.62-p.overhang*.689,p.overhang)
  const fascia=p=>point(p,p.hi-.56,0)
  const coping=p=>point(p,p.hi+.209,0)
  band(toe,join,0xc5c3b7,[.531,.531,1.08,1.08])
  band(join,fascia,0xa3a099,[.57,.57,.74,.74])
  band(fascia,coping,0xd0cbbf,[.849,.849,.991,.991])
  if(b.level===2)return
  if(!b.level){
    const lowest=Math.max(a.lo,c.lo)+.46
    const highest=Math.min(join(a)[1],join(c)[1])
    for(let y=Math.ceil(lowest/.923)*.923;y<highest;y+=.923){
      const l=point(a,y,a.overhang-.011),r=point(c,y,c.overhang-.011)
      b.face('pierFace',0x79766b,l,r,[r[0],y+.026,r[2]],[l[0],y+.026,l[2]])
    }
  }
  // Buttresses behind the shoulder break the long oblique wall face.
  const u=Math.min(a.u,chain),v=Math.max(a.u,chain)
  for(let k=Math.ceil(u/3.81);k*3.81<v;k++){
    const t=(k*3.81-a.u)/(chain-a.u)
    const px=mix(a.x,c.x,t),pz=mix(a.z,c.z,t)
    const nx=mix(a.nx,c.nx,t),nz=mix(a.nz,c.nz,t)
    const overhang=mix(a.overhang,c.overhang,t)
    const y=mix(a.lo,c.lo,t),height=mix(a.hi,c.hi,t)-y-.45-overhang*.689
    if(height<.5)continue
    b.at(px+nx*(overhang-.095),y+height*.5,pz+nz*(overhang-.095),Math.atan2(-nx,-nz),()=>{
      b.box(0,0,0,.489,height+.18,.259,0xb1afa5,'pierFace',.639)
      b.box(0,.047,.153,.426,height-.087,.093,0xcac8be,'pierFace',.711)
      if(!b.level)for(let i=1.26;i<height-.1;i+=2)
        b.box(0,i-height*.5,.206,.432,.022,.026,0x79776e,'paint')
      // Head-mounted twin floodlights and their projecting brackets
      // as seen on the Southern Motorway (KartaView 345088703).
      if(height>7.27){
        const h=.5*height-1.28
        b.box(0,h,.469,.172,.158,.617,0x444847,'metal')
        b.box(0,h,.731,.847,.093,.088,0x393939,'metal')
        if(!b.level)for(const side of [-1,1])b.at(side*.237,h+.093,.769,0,()=>{
          b.box(0,0,0,.351,.25,.221,0x50514d,'metal')
          b.box(0,-.012,.119,.299,.187,.034,0xb3b5ae,'metal')
          b.box(0,-.012,.14,.244,.152,.011,0xeceace,'paint')
        },.309)
      }
    })
  }
}
