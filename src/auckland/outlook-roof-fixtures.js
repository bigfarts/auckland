// The walking survey already carries the measured roof plant. Keep the
// visible silhouettes when its block gives way to a packed skyline shell.
// Resolve support on that shell, rather than assuming the near ridge and
// its older, quantised counterpart have exactly the same elevation.
import {nearSegment,noise,pathBounds,within} from './world.js'
import {dwelling,housePeriod} from './architecture-front.js'
import {stackCover} from './architecture-stack-covers.js'
import {attachedCandidate} from './architecture-attached.js'
import {landmark} from './architecture-landmarks.js'
import {terrace} from './architecture-terraces.js'
import {coverTypes,splitLevel} from './roof-levels.js'
import {dormerWall} from './architecture-dormer-plan.js'
import {solarCorners,supportPlane} from './architecture-solar-plan.js'

const code=(i,j)=>i*65536+j
function candidates(sheet){
  const byCell=new Map()
  for(const r of sheet.b){
    const plant=r[13]
    if(!plant?.length||r[1].length<6||r[6]>=9||r[3]>220||
       r[10]?.length&&!splitLevel(sheet,r)||r[11]?.length||attachedCandidate(r))continue
    const m={...pathBounds(r[1],.1,sheet.x,sheet.z),id:r[0],r,s:sheet}
    if(landmark(m.x,m.z,m.id)||terrace(m))continue
    const house=dwelling(r)
    if(house&&(!r[8]||r[4]-r[3]<2||plant.length!==6))continue
    const covers=coverTypes(sheet,r)
    const i=Math.floor(m.x/60),j=Math.floor(m.z/60)
    const t=plant[0]*Math.PI/720,c=Math.cos(t),s=Math.sin(t)
    for(let k=1;k+4<plant.length;k+=5){
      const u=plant[k],v=plant[k+1],h=plant[k+4]*.1
      let w=plant[k+2]*.1,d=plant[k+3]*.1
      if(h<.4||!within(r[1],u,v))continue
      const cover=covers[(k-1)/5]
      let paint=cover==='w'?0xaab2b2:0x848c8e
      if(house){
        // Same minimum clearance, chimney pot/steel flue choice and
        // section as the walking renderer's level 2 chimney().
        const p=r[1]
        let edge=false
        for(let a=0,b=p.length-2;a<p.length;b=a,a+=2){
          if(nearSegment(u,v,p[a],p[a+1],p[b],p[b+1])<94){edge=true;break}
        }
        if(edge)continue
        const period=housePeriod(null,m),seed=noise(m.x,m.z,m.id+82)
        const kind=stackCover(m,sheet.x+u*.1,sheet.z+v*.1)?.kind
        if(kind==='clear')continue
        const pin=kind==='pin'||kind==='aerial'
        const flue=kind?kind==='flue':period==='modern'||period==='terrace'||
          seed>.38&&period!=='villa'&&period!=='bungalow'&&period!=='brick'
        paint=pin||flue?0x727977:seed<.495?0x99563f:0xbab5a2
        w=pin?.081:flue?.272:.843
        d=pin?.081:flue?.272:.651
      }else if(w*d>=7.7||h>=2.24)continue // Already part of the main envelope.
      const key=code(i,j)
      let height=r[4]
      if(r[10])for(const [rise,path] of r[10])if(rise>height&&within(path,u,v))height=rise
      const low=r[10]?.length?height:r[3]
      if(!byCell.has(key))byCell.set(key,{faces:[],objects:[]})
      byCell.get(key).objects.push({
        i,j,c,s,x:(u*.1-600)*32,z:(v*.1-600)*32,
        w:w*16,d:d*16,h:h*32,house,paint,cover,
        bottom:32*((r[2]+low)*.1-.86),top:32*((r[2]+height)*.1+.4)
      })
    }
  }
  for(const units of [sheet.solar,sheet.dormers])for(const q of units||[]){
    const key=code(q.i,q.j)
    if(!byCell.has(key))byCell.set(key,{faces:[],objects:[]})
    byCell.get(key).objects.push(q)
  }
  return byCell
}

// Packed positions are in 1/32 metres relative to the centre of a page.
// Test only pitched or flat roof triangles whose owning block matches the source.
function support(indices,p,faces,x,z,hit){
  let y=-Infinity
  for(const k of faces){
    const i=indices[k]*3,j=indices[k+1]*3,l=indices[k+2]*3
    const ax=p[i],az=p[i+2],bx=p[j],bz=p[j+2],cx=p[l],cz=p[l+2]
    if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)||
       z<Math.min(az,bz,cz)||z>Math.max(az,bz,cz))continue
    const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
    if(!det)continue
    const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det
    const v=((z-az)*(bx-ax)-(x-ax)*(bz-az))/det
    if(u<0||v<0||u+v>1)continue
    const h=p[i+1]*(1-u-v)+u*p[j+1]+v*p[l+1]
    if(hit&&h>y)hit.vertex=indices[k]
    y=Math.max(y,h)
  }
  return y
}
export function roofFixtures(sheet,city){
  if(!(city?.position instanceof Int16Array))return null
  const {position:p,colour,owner:cell,index:indices}=city
  const byCell=candidates(sheet)
  if(!byCell.size)return null
  for(let k=0;k<indices.length;k+=3){
    const a=indices[k]
    if((colour[4*a+3]&31)!==19)continue
    byCell.get(code(cell[2*a],cell[2*a+1]))?.faces.push(k)
  }
  const pos=[],owners=[],rgb=[],idx=[]
  for(const {faces,objects} of byCell.values())for(const obj of objects){
    if(obj.panel||obj.dormer){
      // Use the final packed roof, including any registered replacement.
      // A high or missing corner can indicate an outdated survey page.
      const localX=x=>(x-sheet.x-600)*32,localZ=z=>(z-sheet.z-600)*32
      const surface=(x,z)=>support(indices,p,faces,localX(x),localZ(z))/32
      if(obj.dormer){
        const q=obj.dormer
        const wall=dormerWall(q,surface)
        if(!wall)continue
        // Sample the actual packed parent tint. Sink the lower edge by
        // the quantisation allowance so light cannot show below it.
        const hit={}
        const base=support(indices,p,faces,localX(wall.x),localZ(wall.z),hit)/32
        const t=4*hit.vertex,m=pos.length/3
        const emit=([x,z],y,cap=false)=>{
          pos.push(Math.round(localX(x)),Math.round(y*32),Math.round(localZ(z)))
          owners.push(obj.i,obj.j)
          if(cap)rgb.push(colour[t],colour[t+1],colour[t+2],18)
          else rgb.push(151,149,141,18)
        }
        const [left,a,tip,b,right]=wall.ring,front=[wall.x,wall.z]
        const valley=[a,tip,b].map(point=>surface(...point)-.03125)
        emit(left,base-.095)
        emit(right,base-.095)
        emit(left,q.eave)
        emit(right,q.eave)
        emit(front,q.peak)
        emit(a,valley[0])
        emit(b,valley[2])
        idx.push(m,m+1,m+3,m,m+3,m+2,m+2,m+3,m+4,m,m+2,m+5,m+1,m+6,m+3)
        const heights=[q.eave,...valley,q.eave,q.peak]
        for(const [k,point] of [...q.ring,[q.x,q.z]].entries())emit(point,heights[k],true)
        const n=m+7
        idx.push(n+5,n+2,n+1,n+5,n+1,n,n+5,n+4,n+3,n+5,n+3,n+2)
        continue
      }
      const h=supportPlane(obj.panel,surface,.065)
      if(!h||Math.abs(h.y-obj.due)>.138)continue
      const m=pos.length/3
      for(const [x,y,z] of solarCorners(obj.panel,h)){
        pos.push(Math.round(localX(x)),Math.round(y*32),Math.round(localZ(z)))
        owners.push(obj.i,obj.j)
        rgb.push(45,60,76,18)
      }
      idx.push(m,m+1,m+2,m,m+2,m+3)
      continue
    }
    const {x,z,w,d,c,s,h,paint,house}=obj
    const y=support(indices,p,faces,x,z)
    if(y<obj.bottom||y>obj.top)continue
    const u=w*c,v=w*s,a=d*c,b=d*s
    const plan=[[x-u-b,z-v+a],[x+u-b,z+v+a],[x+u+b,z+v-a],[x-u+b,z-v-a]]
    let lo=y,hi=y
    for(const [ax,az] of plan){
      const edge=support(indices,p,faces,ax,az)
      lo=Math.min(lo,edge);hi=Math.max(hi,edge)
    }
    if(lo<obj.bottom||hi>obj.top||hi-lo>Math.max(29,.96*h)||hi>y+h-4)continue
    const m=pos.length/3
    const emit=(px,pz,level,tint,shade)=>{
      pos.push(Math.round(px),Math.round(level),Math.round(pz))
      owners.push(obj.i,obj.j)
      rgb.push(Math.round((tint>>16)*shade),Math.round((tint>>8&255)*shade),Math.round((tint&255)*shade),18)
    }
    if(obj.cover==='r'||obj.cover==='t'){
      // Three rings retain the narrow collar and a rounded crown. No
      // additional batch or texture is needed for the surveyed cowls.
      const aged=obj.cover==='t'
      const base=aged?0x65645f:0x8e9a9d,cap=aged?0x979487:0xc6cdce
      const levels=[[.56,lo-5,base,.51],[1,y+.57*h,base,.86],[.74,y+h,cap,1]]
      for(const [r,level,tint,shade] of levels)for(let k=0;k<6;k++){
        const a=k*Math.PI/3
        emit(x+r*w*Math.cos(a),z-r*d*Math.sin(a),level,tint,shade)
      }
      for(let j=m;j<m+12;j+=6)for(let k=0;k<6;k++){
        const l=j+k,n=j+(k+1)%6
        idx.push(l,n,n+6,l,n+6,l+6)
      }
      for(let k=1;k<5;k++)idx.push(m+12,m+12+k,m+13+k)
      continue
    }
    const ring=(level,tint,shade)=>{
      for(const [px,pz] of plan)emit(px,pz,level,tint,shade)
    }
    ring(lo-7,paint,.46)
    ring(y+h,paint,.923)
    ring(y+h,house?0x796457:obj.cover==='w'?0xc9cecc:0x565f61,1)
    for(let k=0;k<4;k++){
      const l=m+k,n=m+(k+1)%4
      idx.push(l,n,n+4,l,n+4,l+4)
    }
    idx.push(m+8,m+9,m+10,m+8,m+10,m+11)
  }
  if(!idx.length)return null
  return {
    position:Int16Array.from(pos),owner:Int16Array.from(owners),colour:Uint8Array.from(rgb),
    uv:new Int16Array(owners.length),index:pos.length>196605?Uint32Array.from(idx):Uint16Array.from(idx)
  }
}
