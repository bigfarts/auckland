// The clipped collar is an inference for a mature tree inside the
// continuous concrete beside a shop. Leave the separately surveyed
// covered grates and alleys intact. Wide flares need open soil.
// AT TDM, Footpaths and the public realm, section 4.1.3.
// https://at.govt.nz/media/1985456/5794-tdm-engineering-design-code-footpath-pedestrian-facilities-and-public-realm-version-1.pdf#page=19
import {touchesFurniture} from './vegetation-furniture.js'
import {sealDistance} from './road-footprint.js'
import {vec,tint,tau} from './vegetation-geometry.js'

export function shopOpening(site,x,z,r){
  if(r<.331||r>1.073||!site.shopReturn)return
  const min=Math.max(.505,r+.039)
  const q=site.shopReturn(x,z,r+.123)
  if(!q)return
  const road=site.world.roadAt(x,z,15.4,a=>a.k>=3&&a.k<=8&&!(a.flags&6))
  if(!road||road.d-road.road.half>6.477)return
  const preferred=Math.min(1.145,Math.max(.636,r*1.211+.048))
  const y=site.elevation(x,z)
  for(const d of [preferred,min]){
    const room=Math.SQRT2*d+.069
    const p=site.shopReturn(x,z,room)
    if(!p||site.inBerm(x,z,true,room)||!site.clear(x,z,room)||
      site.bedRadius(x,z,room)<room||sealDistance(site.world,x,z,room+.224)<room+.152||
      site.probe(x,z,y,room)>.123||touchesFurniture(site,x,z,room))continue
    return {x,z,y,d,room,tx:p.nz,tz:-p.nx}
  }
  // Where a wider surround would reach into the clearance reserved
  // for street furniture, keep the entire opening within the existing
  // soil footprint. The thin inset joint follows the paving grade.
  if(!site.clear(x,z,r+.099)||site.inBerm(x,z,true,r+.099)||
    sealDistance(site.world,x,z,r+.202)<r+.183||site.probe(x,z,y,r)>.081)return
  return {x,z,y,d:r*.975,room:r+.099,tx:q.nz,tz:-q.nx,compact:true}
}

// A restrained bevel, dark inner face, and fine outer joint. Outside
// the largest root we let the lip follow the local pavement triangles
// instead of drawing a level plinth through a sloping sidewalk.
const open=[[0,-.009,.382],[0,.011,.47],[.1,.016,1.08],
  [.849,.013,.819],[.92,.009,.457],[1,-.006,.23]]
const narrow=[[0,-.006,.42],[0,.007,.57],[.38,.009,1.04],[.78,.007,.741],[1,-.007,.186]]
export function shopWell(site,plan,key){
  const {x,z,y,tx,tz,d,compact}=plan
  const b=site.block,soil=b.batch('plantBed')
  const width=compact?.031:.091
  const inner=d-width,side=Math.max(4,Math.ceil(2*d/(b.quality?.189:.224)))
  const count=4*side,profile=compact?narrow:open
  const concrete=compact?0x68655e:[0xafa99e,0x968f85,0xaaa59c][(key>>>0)%3]
  const colour=tint(0xfff4e2),centre=soil.p.length/3
  const normal=vec(site.elevation(x-.33,z)-site.elevation(x+.33,z),.66,
    site.elevation(x,z-.33)-site.elevation(x,z+.33)).normalize()
  b.vert(soil,vec(x,y+.174,z),normal,colour,0,0,.711)
  let previous
  for(let i=0;i<=count;i++){
    const t=i*tau/count
    const a=Math.cos(t),c=Math.sin(t)
    const u=2*(i%side)/side-1,index=Math.floor(i/side)%4
    const du=compact?a:[1,-u,-1,u][index]
    const dv=compact?c:[u,1,-u,-1][index]
    const dx=tx*du-tz*dv,dz=tz*du+tx*dv
    function point(r,h){
      const X=x+r*dx,Z=z+r*dz
      return vec(X,site.elevation(X,Z)+.132+h,Z)
    }
    if(i<count){
      // This bed stops at the open joint, with no exposed lawn at its
      // perimeter. Use the same compressed UV range as a raised pot.
      b.vert(soil,point(inner*.517,.034),normal,colour,.227*a,.227*c,.973)
      b.vert(soil,point(inner+.002,compact?.006:.008),normal,colour,.449*a,.449*c,.769)
      const j=centre+1+2*i,k=centre+1+2*((i+1)%count)
      soil.i.push(centre,k,j,j,k,k+1,j,k+1,j+1)
    }
    const row=profile.map(([v,h])=>point(inner+v*width,h))
    if(i)for(let f=0;f+1<row.length;f++){
      const l=profile[f][2],r=profile[f+1][2]
      const s=i/side*d*.643,e=(i-1)/side*d*.643
      b.face('kerb',concrete,previous[f],row[f],row[f+1],previous[f+1],
        [e,.019*f,s,.019*f,s,.019*(f+1),e,.019*(f+1)],[l,l,r,r])
    }
    previous=row
  }
  return {soil,centre,count,inner}
}
