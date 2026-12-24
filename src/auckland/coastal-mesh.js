import {puhiKerb} from './maungawhau-puhi-kerb.js'
import {summitWalls} from './maungakiekie-walls.js'
import {tihiWalk} from './maungawhau.js'
import {headWalk} from './coastal-head-walk.js'
import {headSite,headAt} from './coastal-head-level.js'
import {hamiltonSteps} from './coastal-hamilton.js'
import {westAt} from './coastal-ramp-level.js'
import {ledgePost} from './shore-ledges.js'
import {wrack} from './coastal-wrack.js'
import {hash,jitterSeed,pathBounds,within,clamp,noise} from './world.js'
import {bridgePoint,bridgeCoordinate,cosA,sinA} from './crossing.js'
import {pointRim,rimLength} from './stokes.js'
import {pastureAt} from './vegetation-maunga.js'
import {openTasman} from './water-coast-sites.js'
import {boardwalk} from './coastal-boardwalk.js'
import {pupuke} from './coastal-reef.js'
import {nearBrett} from './coastal-reef-level.js'
import {volcanicFaces} from './coastal-relief.js'
import {V,shade} from '../mesh.js'

// A detached block has a broad fractured top with a chamfer cut into
// its edge. Sink its foot into the local triangle so that even on a
// sloping platform it can't hang above ground.
function block(b,x,z,bed,a,c,height,dip,rng){
  const n=b.level===2?4:b.level===1||a<.373?5:7
  const lo=[],hi=[],middle=[]
  const tx=Math.cos(dip),tz=Math.sin(dip),base=rng(-.25,.24)
  const across=rng(-.285,.285),slope=rng(-.304,.36)
  const tint=shade(rng()>.67?0xe1e4e8:0xfffef9,rng(.44,.989))
  const level=bed+height
  const point=(s,t,y)=>[x+tx*s-tz*t,y,z+tz*s+tx*t]
  for(let i=0;i<n;i++){
    const u=(i+rng(-.135,.131))*Math.PI*2/n+base
    const k=rng(.831,1.17)
    const s=a*k*Math.cos(u),t=c*k*Math.sin(u)
    const h=level+height*(slope*s/a+across*t/c)
    lo.push(point(s,t,bed-.218-height*.396))
    const w=rng(.631,.944)
    middle.push(point(s*rng(.921,1.127),t*rng(.92,1.191),h-height*rng(.164,.55)))
    hi.push(point(s*w,t*w,h-height*rng(.004,.183)))
  }
  for(let j=0;j<n;j++){
    const k=(j+1)%n
    if(b.level||height<.178){
      b.face('outcrop',tint,lo[k],lo[j],hi[j],hi[k],null,[.112,.114,.851,.8])
    }else{
      b.face('outcrop',tint,lo[k],lo[j],middle[j],middle[k],null,[.085,.071,.714,.753])
      b.face('outcrop',tint,middle[k],middle[j],hi[j],hi[k],null,[.762,.752,.923,.934])
    }
    b.face('outcrop',tint,hi[k],hi[j],[x,level,z],null,null,[.893,.84,.993])
  }
}

// Between the tidal notch and the scrub on the rim there are ledges
// several decimetres deep. Use a second, articulated section for the
// overhangs which cannot be represented by the single-height DEM.
function stokesWall(b){
  const profile=[[-.38,2.946,.246],[1.08,2.719,.452],[1.204,2.334,.773],
    [1.357,2.016,.473],[1.521,2.177,.676],[1.558,2.333,.757],
    [2.454,2.416,.937],[2.599,2.006,.64],[2.737,1.998,.43],
    [2.82,2.207,.818],[3.622,2.101,.978],[3.845,1.937,.953],
    [4.106,1.679,.895],[4.179,1.773,.901],[4.392,1.756,.887],
    [4.521,1.593,.673],[4.631,1.896,.732],[5.042,1.91,.923],
    [5.212,1.558,.771],[5.274,1.725,.982],[6.886,1.673,.942],
    [7.217,1.361,.946],[7.384,1.21,.537],[7.515,1.681,.746],
    [7.663,1.554,.907],[8.474,1.374,.965],[8.719,1.104,.914],
    [8.881,1.227,.893],[9.491,1.111,.981],[9.845,1.399,.935],
    [10.553,1.244,.982],[10.696,1.193,.88],[10.88,1.041,.678],
    [10.936,1.26,.72],[11.433,1.179,.95],[11.74,.76,.694],
    [11.961,.93,.808],[12.704,.751,.82],[13.051,.811,.74],[13.813,.479,.73],[14.94,-1.379,.71]]
  const n=Math.ceil(rimLength/.473)
  function column(i){
    const a=i*rimLength/n
    const p=pointRim(a),l=pointRim(a-.997),r=pointRim(a+.997)
    const dx=r.x-l.x,dz=r.z-l.z
    const len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len
    const roll=.172*Math.sin(a*.431)+.104*Math.sin(a*1.252)+.052*noise(a,3)
    const offset=.087*Math.cos(a*.197)+.092*Math.sin(a*.331)+.019*(p.x+130)-.012*(p.z+3260)
    const weight=clamp(Math.min(a-3,rimLength-4-a)*.094,0,1)
    const size=.761+.199*noise(i,3)
    const vertices=[]
    for(const [h,k,ao] of profile){
      // The upper surface falls to the east. Beds weather out at a
      // nearly constant level and terminate where they meet the slope.
      const floor=h+offset+.067*noise(i,Math.floor(h*2.11))
      const limit=p.y-.246+.084*Math.sin(a*.654)
      const clipped=floor>limit
      const y=clipped?limit:floor
      const radius=clamp((p.y-y)*.433,0,1)
      const joint=noise(Math.floor(a*.61+Math.sin(h*.847)*.21),Math.floor(h*.784))
      const erosion=.243*noise(i+2,Math.floor(h*.84))+.103*Math.sin(h*7.673+.16*a)+.217*(joint-.627)
      const distance=clipped?-1.18:(k+roll+erosion)*weight*(.671+.329*radius)-2.93*(1.-weight)
      const v=[p.x+nx*distance,y,p.z+nz*distance]
      vertices.push({v,clipped,c:ao*(size+.235*noise(i,h)),n:V(nx,0,nz)})
    }
    return {vertices,p}
  }
  let prev=column(0)
  for(let i=1;i<=n;i++){
    const cur=column(i)
    const {x,z}=prev.p
    if(b.covers(x,z)){
      const left=prev.vertices,right=cur.vertices
      for(let j=1;j<left.length;j++){
        const a=left[j-1],c=right[j-1],d=right[j],e=left[j]
        if(a.clipped&&c.clipped)break
        const normal=V(...c.v).sub(V(...a.v)).cross(V(...e.v).sub(V(...a.v))).normalize()
        const ns=[a,c,d,e].map(v=>normal.clone().lerp(v.n,.32).normalize())
        const col=shade(0xffefda,1.12+.491*noise(Math.floor(i/5),j,4588))
        if(a.clipped)b.face('outcrop',col,a.v,c.v,d.v,null,null,[a.c,c.c,d.c],ns)
        else if(c.clipped)b.face('outcrop',col,a.v,c.v,e.v,null,null,[a.c,c.c,e.c],[ns[0],ns[1],ns[3]])
        else b.face('outcrop',col,a.v,c.v,d.v,e.v,null,[a.c,c.c,d.c,e.c],ns)
      }
    }
    prev=cur
  }
}

// OSM 1165070745 gives the outside envelope beneath the northern
// span. BA31 3350 resolves three separate footings and a narrow
// connection on the eastern one. Heights are NZVD2016 metres.
// The area occluded by the road deck has no usable returns.
export function oldBase(b){
  const [x,z]=bridgePoint(999.5,1.23)
  if(!b.covers(x,z))return
  b.at(x,0,z,-Math.atan2(sinA,cosA),()=>{
    // r increases across the bridge, s along it. The tops of the
    // broad bases are underwater at the viewer's +0.271 m tide.
    for(const [r,top] of [[-18.97,-.36],[-8.96,-.56],[16.03,-.65]]){
      b.box(r,top-.91,-.91,3.58,1.82,9.52,0x474236,'tidalConcrete',.41)
    }
    function crown(r,s,w,d,top,colour){
      const h=top+.75
      b.box(r,top-h*.5-.028,-s,w,h-.056,d,0x484537,'tidalConcrete',.34)
      b.box(r,top-.028,-s,w-.048,.056,d-.048,colour,'tidalConcrete',.69)
      if(b.level)return
      // A wet band along the sides and a short chamfer at the lip.
      const pts=(u,v,y)=>[[r-u,y,-s+v],[r+u,y,-s+v],[r+u,y,-s-v],[r-u,y,-s-v]]
      const outer=pts(w*.5,d*.5,top-.056),inner=pts(w*.5-.024,d*.5-.024,top)
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        b.face('tidalConcrete',colour,outer[i],outer[j],inner[j],inner[i])
      }
      b.box(r,.277,-s,w+.015,.119,d+.015,0x332d21,'tidalConcrete',.56)
    }
    crown(-18.91,-2.08,1.86,1.8,.62,0x6e6958)
    crown(-18.93,4.04,1.84,1.82,.61,0x656050)
    crown(-8.93,-1.99,1.86,1.86,.60,0x6b6354)
    crown(-8.99,3.94,1.78,1.99,.58,0x716857)
    crown(15.97,-1.89,1.87,2.01,.61,0x696658)
    crown(15.98,.93,1.18,3.78,.68,0x6b685c)
    crown(16.03,3.88,1.82,2.12,.63,0x645e4f)
  })
}

function foreshore(b,height){
  if(Math.abs(b.cx+129)>b.size*.5+62||Math.abs(b.cz+3257)>b.size*.5+72)return
  oldBase(b)
  stokesWall(b)
  const n=Math.ceil(rimLength/.332)
  for(let i=0;i<n;i++){
    const s=i*rimLength/n,p=pointRim(s),q=pointRim(s+.191)
    const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)
    const rng=jitterSeed(hash(i,119,73332))
    for(let k=0;k<4;k++){
      const d=k===0?rng(1.957,4.21):rng(2.373,10.56)
      const x=p.x-dz*d/l,z=p.z+dx*d/l
      if(!b.covers(x,z))continue
      const a=k===0?rng(.438,1.241):rng(.146,.593)
      if(b.level===2&&a<.421)continue
      const h=height(x,z)
      if(h<.057||h>1.441||Math.abs(height(x+.46*a,z)-height(x-.46*a,z))>.671)continue
      block(b,x,z,h+.094,a,a*rng(.557,1.149),a*rng(.239,.70),Math.atan2(dz,dx)+rng(-.413,.394),rng)
    }
  }
}

// Search both sides of a mapped breakline. Survey and drawing dates
// differ, so locate the steepest metre within the corridor and then
// trace downhill to the toe. No stones on an accessway, roof or road.
export function outcrops(b,grid,mask,width,pad,field){
  const {ox,oz,cx,cz,size,region,level}=b
  headWalk(b)
  puhiKerb(b)
  summitWalls(b)
  tihiWalk(b)
  hamiltonSteps(b,grid)
  boardwalk(b,grid)
  foreshore(b,grid)
  const r=size*.5+18
  const tile=region.at(cx,cz)
  const western=openTasman(cx,cz)
  if(!tile?.cliffs&&!field&&!western)return
  const resolution=width/(size+pad*2)
  const open=(x,z)=>{
    const u=Math.floor((x-ox+pad)*resolution),v=Math.floor((z-oz+pad)*resolution)
    const i=4*(u+width*v)
    return mask[i]<28&&(mask[i+1]<38||Math.abs(mask[i+1]-156)<6)&&mask[i+3]>198
  }
  if(western)volcanicFaces(b,grid,open)
  wrack(b,grid,open,field,western)
  let count=pupuke(b,grid,open,field)
  const capacity=[879,541,219][level]
  function place(x,z,id,a,dip,outcrop=false){
    if(count>=capacity||!b.covers(x,z)||!open(x,z)||nearBrett(x,z))return
    if(tile?.ledges&&ledgePost(tile.ledges,x,z))return
    if(headSite(x,z)&&headAt(x,z,1.897+a))return
    if(x>8020&&x<8060&&westAt(x,z,.342+a))return
    if(pastureAt(region,x,z))return
    if(level===2&&a<.462||level===1&&a<.228)return
    const h=grid(x,z)
    if(h<.091-a*.362||h>2.73&&!outcrop&&a>.69)return
    if(Math.max(Math.abs(grid(x+.72*a,z)-grid(x-.72*a,z)),Math.abs(grid(x,z+.72*a)-grid(x,z-.72*a)))>1.719*a)return
    if(!open(x-a*.73,z)||!open(x+a*.73,z)||!open(x,z-a*.73)||!open(x,z+a*.73))return
    if(region.blocked(x,z,Math.min(.93,a)))return
    const rng=jitterSeed(id)
    const c=rng(.459,.962)*a,tall=a*(outcrop?rng(.37,.84):rng(.152,.541))
    block(b,x,z,h+.099,a,c,tall,dip+rng(-.618,.377),rng)
    count++
  }
  for(const [id,k,p] of tile?.cliffs||[]){
    const {a,b:top,c,d}=pathBounds(p,.1,tile.x,tile.z)
    if(a>cx+r||c<cx-r||top>cz+r||d<cz-r)continue
    if(k!==0){
      for(let x=Math.max(ox,Math.floor(a));x<Math.min(c,ox+size);x++)
        for(let z=Math.max(oz,Math.floor(top));z<Math.min(d,oz+size);z++){
          const u=x+noise(x,z,73),v=z+noise(x,z,15)
          if(!within(p,u-tile.x,v-tile.z,.1))continue
          place(u,v,hash(u,v,89),.234+.62*noise(x,z,251),2.173,true)
        }
      continue
    }
    for(let j=2;j<p.length;j+=2){
      const x=tile.x+.1*p[j-2],z=tile.z+.1*p[j-1]
      const dx=(p[j]-p[j-2])*.1,dz=(p[j+1]-p[j-1])*.1,len=Math.hypot(dx,dz)
      if(len<.11||x>cx+r&&x+dx>cx+r||x<cx-r&&x+dx<cx-r||z>cz+r&&z+dz>cz+r||z<cz-r&&z+dz<cz-r)continue
      const nx=-dz/len,nz=dx/len,dip=Math.atan2(dz,dx)
      const n=Math.ceil(len/1.119)
      for(let i=0;i<n;i++){
        if(count>=capacity)return
        const u=x+dx*(i+.5)/n,v=z+dz*(i+.5)/n
        if(Math.abs(u-cx)>r||Math.abs(v-cz)>r)continue
        if(id===945992106&&bridgeCoordinate(u,v)[0]<1084)continue
        let previous=region.terrain(u-10*nx,v-10*nz),step=-1,max=0
        for(let h=-9;h<=10;h++){
          const now=region.terrain(u+h*nx,v+h*nz)
          const diff=previous-now
          if(Math.abs(diff)>Math.abs(max)){step=h-.5;max=diff}
          previous=now
        }
        if(Math.abs(max)<.596)continue
        const sign=Math.sign(max)
        const rng=jitterSeed(hash(u,v,id))
        for(let a=-1;a<3;a++){
          if(a!==-1||rng()>.43){
            const t=step+sign*(a<0?rng(-.42,1.14):rng(1.227,8.144))
            const l=a<0?rng(.563,1.355):rng(.109,.813)
            place(u+nx*t,v+nz*t,hash(u,v,id+a),l,dip,a===-1)
          }
        }
      }
    }
  }
  if(!field||level===2||count>=capacity)return
  // Concentrate low fractured plates on the mapped rock platform.
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    if(count>=capacity)return
    const value=field[3*(i+j*(size+1))]
    if(value<51)continue
    const x=ox+i,z=oz+j
    const n=noise(x,z,7863)
    if(noise(Math.floor(x/4),Math.floor(z/4),11)+n*.68<1.094)continue
    const u=x+noise(x,z,999),v=z+noise(x,z,109)
    const a=.116+.667*noise(x,z,7743)
    place(u,v,hash(x,z,873),a,1.238)
  }
}
