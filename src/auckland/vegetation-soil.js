import * as T from '../../vendor/three/three.module.js'
import {jitterSeed,clamp} from './world.js'
import {vec,up,move,polar,tint,tau} from './vegetation-geometry.js'
import {fallenLeavesVisible} from './canopy-calendar.js'
import {windTime} from '../materials.js'
import {shopOpening,shopWell} from './vegetation-shop-well.js'

// Contact details for trunks and garden beds. Use the raised pavement
// triangles so that a well on a sloped verge need not be a flat disc.
export function soilMaterials(mat){
  const bed=mat.plantBed=new T.MeshLambertMaterial({map:mat.earth.map,vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-.123,polygonOffsetUnits:-1})
  bed.customProgramCacheKey=()=>mat.plantQuality?'Auckland root relief':'Auckland root wells'
  bed.onBeforeCompile=s=>{
    if(mat.plantQuality)s.defines={...s.defines,MULCH_RELIEF:1}
    s.uniforms.bedDate=mat.weather?.canopyDay||{value:46}
    s.uniforms.mulch={value:mat.bark.map}
    s.uniforms.bedTurf={value:mat.lawn.map}
    s.uniforms.rootMask=mat.roadFootprint?.finePaint||{value:null}
    s.uniforms.focusPatch=mat.roadFootprint?.focusPatch||{value:new T.Vector3()}
  }
  const litter=mat.autumnLeaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  litter.userData.vegetation=true
  litter.visible=fallenLeavesVisible(mat.weather?.canopyDay?.value)
  litter.customProgramCacheKey=()=>mat.lamina?'Fallen leaves with veins':'Fallen leaves'
  litter.onBeforeCompile=s=>{
    s.uniforms.litterDay=mat.weather?.canopyDay||{value:46}
    if(mat.lamina)s.uniforms.leafAtlas={value:mat.lamina}
  }
  const blades=mat.plantLitter=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  blades.userData.vegetation=true
  blades.customProgramCacheKey=()=>'Auckland litter'
  blades.onBeforeCompile=s=>{
    s.uniforms.windTime=windTime
  }
}
function fallen(site,g,origin,dir,side,len,c,rnd){
  const b=site.block
  const width=len*rnd(.158,.291),curl=len*rnd(.047,.149),twist=rnd(-.23,.23)
  const end=origin.clone().add(dir)
  dir.y=site.elevation(end.x,end.z)-site.elevation(origin.x,origin.z)
  let previous=g.p.length/3
  b.vert(g,origin,up,c,.5,0,.698)
  for(let j=1;j<=4;j++){
    const t=j*.25,k=Math.sin(Math.PI*t),point=move(origin,dir,t)
    point.y+=curl*(.541*k+.436*t*t)
    const at=g.p.length/3
    if(j===4){
      b.vert(g,point,up,c,.5,0,1.047)
      g.i.push(previous,at,previous+1,previous+1,at,previous+2)
      break
    }
    for(let i=-1;i<=1;i++){
      const lift=i?width*(twist*t*i-.217*k):0
      const p=move(point,side,i*width*k*rnd(.837,1.036))
      p.y+=lift
      const n=move(up,side,.313*i).normalize()
      b.vert(g,p,n,c,.5+i*.5,0,(i?.872:1.17)*rnd(.898,1.118))
    }
    if(j===1)g.i.push(previous,at+1,at,previous,at+2,at+1)
    else for(let i=0;i<2;i++){
      const a=previous+i,d=at+i
      g.i.push(a,d,a+1,a+1,d,d+1)
    }
    previous=at
  }
}

const timber=[0x806045,0x644634,0x946746,0x977452,0x654432,0x6e604e]
const shard=[[1,.04],[.67,.86],[-.58,1],[-1,-.23],[-.61,-.86],[.57,-.94]]

// Six uneven sides and a raised grain. The outside corners dip below
// the soil so even a thin fragment has a solid contact in grazing light.
function chip(b,g,p,n,angle,length,rnd){
  const dir=polar(angle,1),across=polar(angle+.5*Math.PI,1)
  dir.y=-(n.x*dir.x+n.z*dir.z)/n.y
  across.y=-(n.x*across.x+n.z*across.z)/n.y
  const a=length*.5,d=a*rnd(.217,.518)
  const colour=tint(timber[Math.floor(rnd(0,timber.length))],rnd(.42,.919))
  const base=g.p.length/3
  b.vert(g,move(p,n,rnd(.003,.007)),n,colour,.5,0,1.18)
  for(let i=0;i<6;i++){
    const [u,v]=shard[i]
    const pt=move(p,dir,a*(u+rnd(-.168,.148))).addScaledVector(across,d*v*rnd(.74,1.17))
    pt.y+=rnd(-.0037,.0003)
    const normal=move(n,dir,u*.134).addScaledVector(across,v*.581).normalize()
    b.vert(g,pt,normal,colour,.5,0,rnd(.36,.812))
    g.i.push(base,base+1+(i+1)%6,base+1+i)
  }
}

// Sit chips on the rendered triangles, including the small mound at
// the collar. Tufts outside the bed already come from the lawn pass,
// which has access to the final kerb, path and driveway paint masks.
function scatter(b,soil,centre,steps,r,rnd,canopy,settle){
  const g=b.batch('plantLitter'),at=i=>vec(
    b.ox+soil.p[3*i],soil.p[3*i+1],b.oz+soil.p[3*i+2])
  const count=Math.round((canopy?34:11)*r)
  for(let i=0;i<count;i++){
    const j=Math.floor(rnd(0,steps))
    const lo=centre+1+2*j,hi=centre+1+2*((j+1)%steps)
    const inner=!canopy&&rnd()<.203
    const p=at(inner?centre:lo),q=at(inner?hi:hi+1)
    const k=inner?lo:rnd()<.385?lo+1:hi,w=at(k)
    const a=q.sub(p),c=w.sub(p)
    const n=vec().crossVectors(a,c).normalize()
    if(n.y<0)n.negate()
    if(n.y<.724)continue
    const t=rnd(.107,.591),u=(1-t)*rnd(.146,.694)
    p.addScaledVector(a,t).addScaledVector(c,u)
    settle?.(p,n,j*9+(inner?0:k===hi?3:6))
    const length=Math.min(.147*r,rnd(.026,.071)),angle=rnd(0,tau)
    chip(b,g,p,n,angle,length,rnd)
  }
}

// A clipped strip collects a few pieces of older and newly trimmed
// growth. Keep them on the soft shoulder, away from entries and gates.
function cuttings(site,x,z,along,depth,c,s,rnd){
  const b=site.block
  for(let i=0;i<4;i++){
    const u=along*rnd(-.662,.664),v=depth*rnd(.711,1.047)*(i%2?-1:1)
    const px=x+u*c+v*s,pz=z-u*s+v*c
    if(!site.clear(px,pz,.098)||site.paved(px,pz))continue
    const angle=rnd(0,tau),length=rnd(.027,.068)
    const o=vec(px,site.elevation(px,pz)+.135,pz)
    const dir=polar(angle,length),side=polar(angle+.5*Math.PI,1)
    const colour=i%3===0?0x796139:i%2?0x7f8034:0x757447
    fallen(site,b.batch('plantLitter'),o,dir,side,length,tint(colour,rnd(.57,1.27)),rnd)
  }
}

// Same ten samples as a round bed, redistributed along the long faces.
// The shorter ends sit beneath the next hedge and the exposed ends curl in.
const strip=[[1,0],[.938,.927],[.397,1],[-.397,1],[-.938,.927],
  [-1,0],[-.938,-.927],[-.397,-1],[.397,-1],[.938,-.927]]

// A straight chord can bridge a dip between verge triangles. Where
// necessary, cut the fan along the same x, z and diagonal grid lines.
// The original spokes must stay first in the packet for the lawn cutout.
function fitBed(site,g,centre,steps,lift){
  const {step,block:b}=site
  const first=g.i.length-steps*9,rise=[lift]
  for(let i=0;i<steps;i++)rise.push(lift*.483**2,0)
  for(let axis=0;axis<3;axis++){
    const coord=i=>axis===0?g.p[3*i]:axis===1?g.p[3*i+2]:g.p[3*i]+g.p[3*i+2]
    let low=Infinity,high=-Infinity
    for(let i=centre+2;i<=centre+steps*2;i+=2){
      const h=coord(i)
      low=Math.min(low,h)
      high=Math.max(high,h)
    }
    for(let line=(Math.floor(low/step)+1)*step;line<high;line+=step){
      const cache=new Map()
      const cross=(a,c)=>{
        if(Math.abs(coord(a)-line)<.0001)return -1
        if(Math.abs(coord(c)-line)<.0001)return -1
        const key=(Math.min(a,c)-centre)*65536+Math.max(a,c)-centre
        if(cache.has(key))return cache.get(key)
        const t=(line-coord(a))/(coord(c)-coord(a))
        const index=g.p.length/3
        const h=rise[a-centre]*(1-t)+rise[c-centre]*t
        const x=g.p[3*a]*(1-t)+g.p[3*c]*t,z=g.p[3*a+2]*(1-t)+g.p[3*c+2]*t
        const y=site.elevation(b.ox+x,b.oz+z)+bedFoot+h
        if(Math.abs(g.p[3*a+1]*(1-t)+g.p[3*c+1]*t-y)<.006){
          cache.set(key,-1)
          return -1
        }
        rise.push(h)
        for(const data of [g.p,g.n,g.c,g.u]){
          const size=data===g.u?2:3
          for(let j=0;j<size;j++)data.push(data[a*size+j]*(1-t)+data[c*size+j]*t)
        }
        g.p[index*3+1]=y
        cache.set(key,index)
        return index
      }
      const stop=g.i.length
      for(let j=first;j<stop;j+=3){
        let a=g.i[j],c=g.i[j+1],d=g.i[j+2]
        const x=coord(a)-line,y=coord(c)-line,z=coord(d)-line
        if(Math.min(x,y,z)>=-.0001||Math.max(x,y,z)<=.0001)continue
        if((x<0)===(y<0))[a,c,d]=[d,a,c]
        else if((x<0)===(z<0))[a,c,d]=[c,d,a]
        const u=cross(a,c),v=cross(a,d)
        if(u<0&&v<0)continue
        g.i[j]=a;g.i[j+1]=u<0?c:u;g.i[j+2]=v<0?d:v
        if(u>=0)g.i.push(u,c,d)
        if(v>=0)g.i.push(u<0?c:u,d,v)
      }
    }
  }
  // Debris was scattered in the original spoke coordinates. Follow
  // each chip through the subdivision so its underside stays buried.
  if(rise.length<=2*steps+1)return
  const stop=first+steps*9
  return (p,n,face)=>{
    const x=p.x-b.ox,z=p.z-b.oz
    for(let j=first+face;j<g.i.length;j=j<stop?stop:j+3){
      const a=g.i[j]*3,c=g.i[j+1]*3,d=g.i[j+2]*3
      const dx=x-g.p[a],dz=z-g.p[a+2]
      const u=g.p[c]-g.p[a],v=g.p[c+2]-g.p[a+2]
      const w=g.p[d]-g.p[a],h=g.p[d+2]-g.p[a+2]
      const area=v*w-u*h,r=dz*w-dx*h,t=dx*v-dz*u
      if(area<=0||r<0||t<0||r+t>area)continue
      const l=g.p[c+1]-g.p[a+1],m=g.p[d+1]-g.p[a+1]
      p.y=g.p[a+1]+(l*r+m*t)/area
      n.set(l*h-v*m,area,u*m-l*w).normalize()
      return
    }
  }
}

const bedFoot=.1328

export function plantingBed(site,x,z,r,key,canopy=false,row=null){
  const b=site.block
  if(b.level)return
  // Follow the axis and width of each hedge span. Neighbouring beds
  // overlap a little, including across a 60 metre stream boundary.
  const along=row?clamp(row.rx*1.184+.053,.276,.867):r
  const depth=row?clamp(row.rz*1.095+.057,.357,.831):r
  const bound=Math.max(along,depth)
  r=bound
  r=site.bedRadius(x,z,r,1.63,.203)
  if(r<.24)return
  const y=site.elevation(x,z)
  let bend
  while((bend=site.probe(x,z,y,r))>.084+.174*r){
    r*=.52
    if(r<.24)return
  }
  const rnd=jitterSeed(key)
  if(canopy){
    const plan=shopOpening(site,x,z,r)
    if(plan){
      const {soil,centre,count,inner}=shopWell(site,plan,key)
      if(b.quality)scatter(b,soil,centre,count,inner,rnd,true)
      return
    }
  }
  const g=b.batch('plantBed'),steps=canopy?17:10
  const c=canopy?tint(0xfff4e2):tint(0xf3f9ec)
  const lift=canopy?clamp(r*.068,.027,.083):.016
  const normal=vec(site.elevation(x-.33,z)-site.elevation(x+.33,z),.66,
    site.elevation(x,z-.33)-site.elevation(x,z+.33)).normalize()
  const centre=g.p.length/3
  b.vert(g,vec(x,y+bedFoot+lift,z),normal,c,0,0,canopy?.397:.708)
  const angle=rnd(0,tau)
  const c0=row?Math.cos(row.yaw):1,s0=row?Math.sin(row.yaw):0
  // The longest corner ray is 1.319 before the 3.2% radial jitter.
  const clip=row&&!site.clear(x,z,r*1.39)
  for(let i=0;i<steps;i++){
    const a=i*tau/steps
    const dx=row?strip[i][0]:Math.cos(a),dz=row?strip[i][1]:Math.sin(a)
    const ex=row?(dx*along*c0+dz*depth*s0)/bound:dx
    const ez=row?(dz*depth*c0-dx*along*s0)/bound:dz
    let amount=row?r*rnd(.959,1.032):r*rnd(.789,1.139)*(1+.116*Math.cos(2*a+angle))
    if(clip){
      for(let k=0;k<6;k++){
        const u=x+ex*amount,v=z+ez*amount
        if(site.clear(u,v,.048)&&!site.paved(u,v))break
        amount*=.728
      }
    }else if(canopy){
      for(let k=0;k<4&&!site.clearOfPaths(x+dx*amount,z+dz*amount,.026);k++)amount*=.748
    }
    for(const ring of [.517,1]){
      const u=x+ring*ex*amount,v=z+ring*ez*amount
      const h=site.elevation(u,v)+bedFoot+lift*(1-ring)**2
      // Fade mostly across a row. A radial fade at each centre reveals
      // a chain of bright half-moons where two planted spans overlap.
      const alongUV=row?dx*(.704-.342*Math.abs(dz)):dx
      const light=canopy?.54+.537*ring:row?.714+.137*ring:.791+.209*ring
      b.vert(g,vec(u,h,v),normal,c,alongUV*ring,dz*ring,light)
    }
    const j=centre+1+i*2,k=centre+1+((i+1)%steps)*2
    g.i.push(centre,k,j,j,k,k+1,j,k+1,j+1)
  }
  const settle=site.step&&bend>.018?fitBed(site,g,centre,steps,lift):undefined
  if(b.quality&&row)cuttings(site,x,z,along*r/bound,depth*r/bound,c0,s0,rnd)
  else if(b.quality)scatter(b,g,centre,steps,r,rnd,canopy,settle)
}

// Small upright breathing roots emerge through the mud around established
// mangrove stems. Sample each base separately on a sloping intertidal flat.
export function breathingRoots(site,x,z,r,key){
  const b=site.block
  if(b.level||!b.quality)return
  const random=jitterSeed(key^37743)
  const g=b.batch('plantLitter')
  const count=Math.floor(9+random(5,13)*r)
  for(let j=0;j<count;j++){
    const a=random(0,tau),distance=random(.514,1.361)*r
    const u=x+Math.cos(a)*distance,v=z+Math.sin(a)*distance
    if(!site.clearOfPaths(u,v,.081))continue
    const y=site.elevation(u,v)+.113
    if(y<.036||y>3.01)continue
    const height=random(.079,.271),width=random(.006,.019)
    const origin=vec(u,y,v)
    const lean=random(0,tau)
    const end=move(origin,polar(lean,height*random(.03,.273),height))
    const c=tint(j%3?0x786748:0x8f8267,random(.317,.836))
    const start=g.p.length/3
    b.vert(g,end,up,c,.5,0,1.116)
    for(let k=0;k<4;k++){
      const n=polar(a+k*tau/4,.987,.161)
      b.vert(g,move(origin,n,width),n,c,k*.25,0,.47)
      b.vert(g,move(end,n,width*.286),n,c,k*.25,0,.993)
      const l=start+1+2*k,h=start+1+2*((k+1)%4)
      g.i.push(l,l+1,h,h,l+1,h+1,l+1,start,h+1)
    }
  }
}
