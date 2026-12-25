// Lower returns inferred from the 2024 cloud between a street canopy
// and the recessed footprint of an adjoining tower. The first edge is
// the existing host wall. Omit that wall at every viewing distance.
import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {corners,edges} from './roofs.js'
import {elevation} from './architecture-elevation.js'

const frame=0x464c4e,sill=0x757c7c,glass=0x526e77,trim=0xb1b2ac
const head=8.80

function deck(b,ring,y,tone){
  const tris=ShapeUtils.triangulateShape(ring.map(([x,z])=>new Vector2(x,z)),[])
  const at=i=>[ring[i][0],y,ring[i][1]]
  for(const [a,c,d] of tris)b.face('roof',tone,at(a),at(d),at(c))
}

function skirt(b,e,a,h,tone){
  b.face('paint',tone,[e.x,a,e.z],[e.u,a,e.v],[e.u,h,e.v],[e.x,h,e.z])
}

function glazing(b,e,top,base,salt){
  const high=top>head+2
  if(b.level===3){
    b.wall(e,base,0,top-base,{salt,body:glass,tint:glass},1,high?3:1,-1.5)
    return
  }
  const half=e.w*.5,n=Math.max(1,Math.round(e.w/1.68)),dx=e.w/n
  const ground=t=>b.ground(e.cx+t*e.nz+.08*e.nx,e.cz-t*e.nx+.08*e.nz)
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    const foot=Math.min(base,ground(-half),ground(half))-.55
    b.face('plaster',frame,[-half,foot,0],[half,foot,0],[half,head,0],[-half,head,0])
    if(high)elevation(b,-half,9.088,half,top-.18,0,0,salt,glass,2,n)
    for(let j=0;j<n;j++){
      const l=-half+j*dx,r=l+dx,c=(l+r)*.5
      const h=ground(c)
      if(h>head-.62)continue
      const door=j===n>>1&&n>=4&&h<head-2.5
      const low=h+(door?.057:.218)
      elevation(b,l,low,r,head,.028,0,salt+j,glass,1,1,.80)
      if(b.level>=2)continue
      b.box(c,low-.026,.059,dx,.067,.099,sill)
      const slot=door?.032:.075
      b.box(c,h+2.437,.062,dx,.071,.104,frame)
      b.box(c,(low+head)*.5,.073,slot,head-low,.091,frame)
      if(door){
        for(const sign of [-1,1])b.box(c+.104*sign,low+1.06,.144,.029,.53,.052,trim,'metal')
      }
    }
    if(b.level>=2)return
    for(let j=0;j<=n;j++){
      const t=-half+j*dx,h=ground(t)-.137
      if(h>=top)continue
      b.box(t,(h+top)*.5,.064,.091,top-h,.138,frame)
      if(b.level===0)b.box(t,(h+top)*.5,.137,.052,top-h,.025,sill,'metal')
    }
    if(high){
      const y=(9.088+top-.18)*.5
      b.box(0,y,.078,e.w,.279,.163,frame)
      b.box(0,y+.103,.156,e.w,.053,.051,sill,'metal')
    }
    b.box(0,head-.07,.09,e.w,.132,.20,frame)
  })
}

export function podiumShell(b,m,outline,lines){
  const {r,s}=m,base=r[2]*.1,top=base+r[3]*.1
  outline??=corners(r[1],s)
  lines??=edges(outline)
  deck(b,outline,top,r[5])
  for(let i=1;i<lines.length;i++){
    const e=lines[i]
    const blank=e.w<1.1||top<head+2&&e.nx<-.8
    if(blank)skirt(b,e,base-1.25,top,sill)
    else{
      glazing(b,e,top,base,(m.id+i*53)&1023)
      skirt(b,e,head,Math.min(top,9.088),frame)
      skirt(b,e,Math.max(9.088,top-.18),top,sill)
      if(top<10)skirt(b,e,9.088,top-.18,trim)
    }
    if(b.level<2)b.line(e.x,top-.018,e.z,e.u,top-.018,e.v,.068,.094,trim)
  }
  for(const [rise,p] of r[10]){
    const ring=corners(p,s),roof=base+rise*.1
    deck(b,ring,roof,0xb4b6b3)
    for(const e of edges(ring)){
      skirt(b,e,top,roof,sill)
      if(b.level<2)b.line(e.x,roof-.028,e.z,e.u,roof-.028,e.v,.059,.089,trim)
    }
  }
}
