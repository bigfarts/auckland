// Waitākere Civic Centre, planted wing. The radial roof screen and
// three inner ribs are resolved separately from the closed east box.
// Measurements and confidence limits in scripts/auckland/civic-garden.md.
import {ShapeUtils,Vector2,Vector3,Color} from '../../vendor/three/three.core.js'
import {edges} from './roofs.js'
import {frame} from './architecture-frame.js'

const pale=0xc5c5b8,metal=0x68767c,dark=0x3d494d,stone=0xadafa8

// The west approach has an opaque wall and a pale base, becoming
// louvred glazing as it rounds the chamber. Door and lettering on
// the separate lift return face the public stair.
function curved(f,l,r){
  const frame=0x788186,blades=0xbfc4c4
  const n=Math.max(1,Math.round((r-l)/1.37))
  f.glass(0x637778,1,n,3,[l,.17,0],[r,.17,0],[r,12.23,0],[l,12.23,0],53)
  if(f.far)return
  for(let i=0;i<=n;i++){
    const x=l+(r-l)*i/n
    f.line([x,.19,.044],[x,12.24,.044],.067,dark)
    f.line([x,2.18,.364],[x,12.29,.364],.07,frame)
  }
  const step=f.coarse?.72:.36
  for(let h=2.31;h<12.29;h+=step)
    f.line([l-.026,h,.353],[r+.026,h,.353],f.coarse?.127:.089,blades,.198)
}

function offices(b,lines,datum){
  for(const [i,e] of lines.entries()){
    const f=frame(b,[e.x,e.z,-e.yaw],datum)
    const w=e.w,n=Math.max(1,Math.round(w/1.74))
    const strip=(l,r,y,h,d,c)=>f.face(c,[l,y,d],[r,y,d],[r,h,d],[l,h,d],22)
    strip(0,w,-3,.18,0,0x766d63)
    if(i<6||i===9){
      const join=i===9?22.65:0
      if(join){
        strip(0,join,.18,3.39,0,0xb7aea2)
        strip(0,12.68,3.39,12.41,0,0x57493f)
        strip(12.68,join,3.39,12.41,0,0x784c3e)
        if(!f.coarse){
          for(let j=0;j<=10;j++){
            const x=join*j/10
            f.line([x,.18,.006],[x,3.39,.006],.016,0x8a837b)
          }
          for(const x of [12.68,19.23]){
            f.line([x,3.4,.036],[x,12.38,.036],.069,pale)
            f.line([x,5.66,.066],[x,9.85,.066],.27,dark,.068)
          }
        }
      }
      curved(f,join,w)
      strip(join,w,12.23,12.41,0,metal)
      continue
    }
    const end=Math.min(.29,w*.08)
    strip(0,w,11.8,12.41,0,metal)
    strip(0,end,.18,11.8,0,stone)
    strip(w-end,w,.18,11.8,0,stone)
    f.glass(0x6d7777,2,n,3,[end,.18,0],[w-end,.18,0],[w-end,11.8,0],[end,11.8,0],121)
    // Thin high sunscreens over the north glazing. The measured
    // outline remains the edge of the highest continuous surface.
    if(i!==6){
      strip(0,w,3.71,4.52,.028,pale)
      const width=(w-2*end)/n
      for(let j=0;j<n;j++){
        const l=end+j*width
        const top=j%4<2
        strip(l,l+width,top?8.1:4.52,top?11.81:8.1,.042,j%3===1?0xa4afad:0x81544a)
        if(!f.coarse){
          f.line([l,4.52,.076],[l,11.81,.076],.052,metal)
          f.line([l,12.21,-.01],[l,12.21,1.99],.085,dark)
        }
      }
      if(!f.coarse)for(let j=1;j<=10;j++)
        f.line([0,12.23,.18*j],[w,12.23,.18*j],.041,dark,.075)
    }
    if(f.far)continue
    for(let k=0;k<3;k++){
      const y=4.02+k*3.847
      f.line([0,y,.063],[w,y,.063],.164,pale,.256)
    }
    if(f.coarse)continue
    for(let j=0;j<=n;j++){
      const x=end+(w-end*2)*j/n
      f.line([x,.18,.027],[x,11.8,.027],.072,dark,.094)
    }
  }
}

function lift(b,m,base){
  // Relative to the bottom landing of the Henderson interchange.
  // Keep the mapped approach running between the lift and stairs.
  const c=.86868,s=.49537,x=m.s.x+93.895+c*6.34-s*6.08,z=m.s.z+66.244-s*6.34-c*6.08
  const yaw=Math.atan2(c,s),foot=base-.104
  const f=frame(b,[x,z,yaw],foot)
  const panel=0xa3aaab,rim=0x767f82
  f.box(0,-.28,-2.394,1.91,10.37,4.348,metal,panel)
  f.box(0,2.41,-.134,1.91,7.68,.27,panel)
  for(const side of [-1,1]){
    f.box(side*.801,-.17,-.139,.308,2.58,.285,panel)
    f.box(side*.619,.021,-.13,.06,2.389,.201,rim)
    f.box(side*.292,.018,-.151,.578,2.305,.143,0x697276)
  }
  f.box(0,2.304,-.121,1.286,.106,.237,rim)
  if(f.coarse)return
  for(let j=3;j<10;j++)f.line([-.953,j,.018],[.953,j,.018],.017,rim)
  f.box(.787,1.069,.011,.081,.253,.026,dark)
  f.box(.788,1.18,.029,.056,.021,.009,0xbde1be)
  f.box(0,.004,-.031,1.246,.036,.273,0x929591)
  b.at(x,foot,z,-yaw,()=>{
    b.hit(0,-2.287,1.91,4.548)
    b.label('Public Lift',0,5.477,.027,1.344,.273,0xffffff,panel,'backlit')
  })
  for(const u of [-.128,.128])f.line([0,5.046,.044],[u,5.167,.044],.022,0xf2f2ec)
  f.line([0,5.05,.044],[0,5.276,.044],.024,0xf2f2ec)
}

function sill(b,plan,y,tone,skin){
  const ids=ShapeUtils.triangulateShape(plan.map(([x,z])=>new Vector2(x,z)),[])
  const top=plan.map(([x,z])=>[x,y,z])
  for(const [a,c,d] of ids)b.face(skin,tone,top[a],top[d],top[c])
}

// Interpolate broad substrate colour under the registered clumps.
// Correct the green scan's gain here only. Keep the texture continuous
// across the subdivided bed and retain its normal map and wear.
function planting(b,site,world,bed,y){
  if(b.level===3)return sill(b,bed,y,0x837762,'lawn')
  const points=[],g=b.batch('lawn'),up=new Vector3(0,1,0)
  const start=g.p.length/3,mid=new Map()
  function point(u,v){
    let r=0,h=0,k=0,w=0
    for(const [x,z,R,G,B] of site.soil){
      const t=1/(6+(u-x)**2+(v-z)**2)**2
      r+=t*R;h+=t*G;k+=t*B;w+=t
    }
    const c=new Color().setRGB(1.24*r/(255*w),1.153*h/(255*w),2.01*k/(255*w),'srgb')
    const [x,z]=world(u,v)
    b.vert(g,new Vector3(x,y,z),up,c,u/2.1,v/2.1)
    return points.push(new Vector2(u,v))-1
  }
  for(let i=0;i<site.bed.length;i+=2)point(site.bed[i]*.01,site.bed[i+1]*.01)
  function triangle(a,c,d){
    const ab=points[a].distanceToSquared(points[c])
    const bc=points[c].distanceToSquared(points[d])
    const ca=points[d].distanceToSquared(points[a])
    if(Math.max(ab,bc,ca)<4.3**2){
      g.i.push(start+a,start+d,start+c)
      return
    }
    if(bc>ab&&bc>=ca)return triangle(c,d,a)
    if(ca>ab)return triangle(d,a,c)
    const key=Math.min(a,c)*65536+Math.max(a,c)
    if(!mid.has(key)){
      const p=points[a],q=points[c]
      mid.set(key,point((p.x+q.x)*.5,(p.y+q.y)*.5))
    }
    const m=mid.get(key)
    triangle(a,m,d)
    triangle(m,c,d)
  }
  for(const [a,c,d] of ShapeUtils.triangulateShape(points,[]))triangle(a,c,d)
}

function chamber(f){
  const radial=(i,r,h)=>{
    const theta=-Math.PI+i*Math.PI/32
    return [27.5+Math.cos(theta)*r,h,24.2+Math.sin(theta)*r]
  }
  // Single flight line, sampled on both sides of the screen. Keep
  // the central deck open, including the low southern half.
  const section=[[6.39,12.37],[6.39,17.89],[6.94,17.89],[8.95,12.38]]
  for(let j=0;j<32;j++){
    for(let k=0;k<3;k++){
      const a=section[k],c=section[k+1]
      f.face(k===0?0x503d38:k===1?stone:0x63514b,radial(j,...a),radial(j+1,...a),
        radial(j+1,...c),radial(j,...c),25)
    }
    f.line(radial(j,6.42,17.915),radial(j+1,6.42,17.915),.076,pale,.12)
    // The dark rooflight and its radial glazing bars fill the full
    // gap between the weathered metal screen and planting.
    f.face(0x334951,radial(j,8.83,12.598),radial(j+1,8.83,12.598),
      radial(j+1,10.69,12.56),radial(j,10.69,12.56),25)
    if(!f.coarse){
      f.line(radial(j,6.97,17.91),radial(j,8.98,12.43),.049,0x7a655d,.066)
      if(j>2&&j<30&&j%2===1)f.line(radial(j,8.83,12.618),radial(j,10.69,12.587),.074,stone)
    }
  }
  for(const i of [0,32]){
    const p=section.map(q=>radial(i,...q))
    if(i)p.reverse()
    f.face(dark,...p,25)
  }
  for(const j of [8,16,24]){
    const p=(t,r,y)=>{
      const [x,h,z]=radial(j,r,y),a=j*Math.PI/32
      return [x-t*Math.sin(a),h,z+t*Math.cos(a)]
    }
    // Three inward projections rise towards separate high points.
    const profile=[[3.63,18.19],[4.23,18.42],[6.42,15.25]]
    for(let k=0;k<2;k++){
      const a=profile[k],c=profile[k+1]
      f.face(stone,p(.46,...a),p(-.46,...a),p(-.46,...c),p(.46,...c),25)
      for(const d of [-.46,.46]){
        const side=[p(d,...a),p(d,...c),p(d,c[0],c[1]-.28),p(d,a[0],a[1]-.28)]
        if(d>0)side.reverse()
        f.face(metal,...side,25)
      }
    }
    f.face(metal,p(-.46,3.63,17.91),p(.46,3.63,17.91),p(.46,3.63,18.19),p(-.46,3.63,18.19),25)
  }
}

export function civicGarden(b,m,site,outline){
  const base=m.r[2]*.1
  const [x,z,yaw]=site.origin,c=Math.cos(yaw),s=Math.sin(yaw)
  const X=x+m.s.x,Z=z+m.s.z
  const f=frame(b,[X,Z,yaw],base)
  const world=(u,v)=>[X+u*c-v*s,Z+u*s+v*c]
  offices(b,edges(outline),base)
  lift(b,m,base)
  sill(b,outline,base+12.41,0x686c6d,'aggregate')
  chamber(f)

  const bed=[]
  for(let i=0;i<site.bed.length;i+=2)bed.push(world(site.bed[i]*.01,site.bed[i+1]*.01))
  planting(b,site,world,bed,base+12.64)
  for(const e of edges(bed)){
    const high=base+12.64,low=high-.236
    b.face('paint',metal,[e.x,low,e.z],[e.u,low,e.v],[e.u,high,e.v],[e.x,high,e.z])
    b.line(e.x,high,e.z,e.u,high,e.v,.06,.114,pale)
  }

  // Surveyed enclosure next to the station link, aligned to its edge.
  const q=world(52.6-3.1*.856-14.6*.516,14.6*.856-3.1*.516)
  const box=frame(b,[...q,yaw+Math.atan2(.856,-.516)],base)
  box.box(0,12.394,0,14.4,4.615,5.51,0x572f2d,0x858a8d)
  box.box(0,16.873,0,14.5,.144,5.68,metal,0x81878a,true)
  for(let i=-7;i<=7;i+=2)for(const sign of [-1,1])
    box.box(i,12.47,sign*2.758,.079,2.86,.066,pale)
  if(!f.coarse)for(let i=0;i<19;i++)for(const sign of [-1,1])
    box.box(0,12.55+i*.15,sign*2.739,14.09,.078,.084,0xb6bab8)
  return true
}
