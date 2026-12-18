import {nativeGrid,datum,edge} from './contours.js'
import {surfaceAt} from './archive.js'
import {strand} from './strand.js'
import {atPort,apronVertex} from './quay-profile.js'
import {nearPakuranga,pakurangaBank} from './terrain-pakuranga.js'
import {stationRelief} from './terrain-ridge-stations.js'

// Build a conforming triangular mesh between the walking ground and
// the large survey sheets. Four metre roots land on every edge of the
// 12 m grid, including its diagonals. Every bisection decision is shared
// by both triangles incident on that edge, even across successive levels.
const plans=new Map()
function plan(step){
  if(plans.has(step))return plans.get(step)
  const n=240/step+1,span=4/step,mid=120/step
  const levels=[],roots=[],seams=[]
  function branch(a,b,c,d){
    if(!d)return
    if(!levels[d])levels[d]=[]
    const m=(a+b)>>1
    levels[d].push(a,b,m,(a+c)>>1,(b+c)>>1)
    branch(c,a,m,d-1)
    branch(b,c,m,d-1)
  }
  const depth=step===1?4:2
  for(let j=0;j<n-1;j+=span)for(let i=0;i<n-1;i+=span){
    const k=j*n+i,a=k+span*n,b=k+span
    roots.push(a,b,k,b,a,k+span*(n+1))
    branch(a,b,k,depth)
    branch(b,a,k+span*(n+1),depth)
  }
  for(let u=0;u<n;u+=mid)for(let v=0;v<n;v++){
    seams.push(u*n+v,v*step,u+v*n,v*step)
  }
  const p={levels:levels.map(a=>new Uint16Array(a)),roots:new Uint16Array(roots),seams,depth}
  plans.set(step,p)
  return p
}

export function triangulate(h,step,join,tolerance){
  const {levels,roots,seams,depth}=plan(step)
  const split=new Uint8Array(h.length)
  // The 120 m boundaries always use the resolution of the walking
  // terrain. No edge may need a rebuilt neighbour as the viewer moves.
  for(let i=0;i<seams.length;i+=2)split[seams[i]]=seams[i+1]%join?2:1
  for(let d=1;d<=depth;d++){
    const q=levels[d]
    for(let i=0;i<q.length;i+=5){
      const m=q[i+2]
      if(split[m])continue
      if(Math.abs(h[m]-.5*(h[q[i]]+h[q[i+1]]))>tolerance||
        d>1&&(split[q[i+3]]===1||split[q[i+4]]===1))split[m]=1
    }
  }
  const count=h.length
  const vertices=new Uint16Array(count),used=new Uint16Array(count)
  const indices=new Uint16Array(6*240*240/(step*step))
  let length=0,size=0
  function corner(v){
    if(!used[v]){
      vertices[size]=v
      used[v]=++size
    }
    indices[length++]=used[v]-1
  }
  function draw(a,b,c,d){
    const m=(a+b)>>1
    if(d&&split[m]===1){
      draw(c,a,m,d-1)
      draw(b,c,m,d-1)
    }else{
      corner(a);corner(b);corner(c)
    }
  }
  for(let k=0;k<roots.length;k+=3)draw(roots[k],roots[k+1],roots[k+2],depth)
  return {posts:vertices.subarray(0,size),index:indices.slice(0,length)}
}

export function reliefGrid(b,tile,shore,coarse){
  const {ox,oz,cx,cz,region}=b
  const native=nativeGrid(tile.mesh),join=native?2:4
  const precision=native&&b.quality>0
  const step=precision&&shore?1:2
  const n=240/step+1,span=120/step
  const h=new Float32Array(n*n)
  const port=atPort(cx,cz,120)
  const local=Math.abs(cx+168)<627&&Math.abs(cz)<608||
    Math.abs(cx+115)<191&&Math.abs(cz+3285)<196
  // A 240 m ridge lies inside one 240 m motorway sector. The
  // outlying boundary posts are always graded via b.ground().
  const m=region.motorways
  const road=m&&m.page?.(cx,cz)!==null?m:null
  const flyover=region.bridges?.pakuranga?.size&&ox<10985&&ox+240>10325&&oz<6780&&oz+240>6240
  const station=stationRelief(ox,oz)
  let min=coarse?.min??Infinity,max=coarse?.max??-Infinity,steep=false
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    if(coarse&&!((i|j)&1)){
      h[k]=coarse.h[(i>>1)+(j>>1)*121]
      continue
    }
    const x=ox+i*step,z=oz+j*step
    let y
    if(port||local||!(i%span)||!(j%span)||station&&station[Math.floor(i*step/12)+20*Math.floor(j*step/12)]){
      y=apronVertex(x,z,b.ground(x,z),join)
    }else{
      y=native?tile.mesh[(z-tile.z)*edge+x-tile.x]/64+datum:surfaceAt(tile,x,z)
      if(flyover&&nearPakuranga(x,z))y=pakurangaBank(x,z,y,true)
      if(road)y=road.cut(x,z,y)
    }
    h[k]=y
    if(y>max)max=y
    if(y<min)min=y
    if(!shore&&!steep&&(i&&Math.abs(y-h[k-1])>2.57||j&&Math.abs(y-h[k-n])>2.57))steep=true
  }
  if(precision&&!shore&&steep&&max-min>17)return reliefGrid(b,tile,true,{h,min,max})
  return {h,step,n,join,min,max}
}

export function buildRidge(b){
  const {region,ox,oz,cx,cz}=b
  const tile=region.at(cx,cz)
  if(!tile)return
  const field=strand(b)
  const {h,step,n,join,max}=reliefGrid(b,tile,!!field)
  if(max<-.75)return
  const threshold=[.27,.174,.114][b.quality]*(field?.716:1.)
  const {posts,index}=triangulate(h,step,join,threshold)
  const position=new Float32Array(posts.length*3)
  const normal=new Int8Array(posts.length*3)
  const albedo=new Uint8Array(posts.length*3)
  const substrate=new Uint8Array(posts.length*3)
  for(let m=0;m<posts.length;m++){
    const k=posts[m],i=k%n,j=(k/n)|0,a=m*3
    const u=i*step,v=j*step,x=ox+u,z=oz+v
    position[a]=u;position[a+1]=h[k]+.132;position[a+2]=v
    const dx=(i?h[k-1]:b.ground(x-step,z))-(i<n-1?h[k+1]:b.ground(x+step,z))
    const dz=(j?h[k-n]:b.ground(x,z-step))-(j<n-1?h[k+n]:b.ground(x,z+step))
    const scale=127/Math.sqrt(dx*dx+dz*dz+4*step*step)
    normal[a]=Math.round(dx*scale);normal[a+1]=Math.round(step*2*scale);normal[a+2]=Math.round(dz*scale)
    const s=region.at(x,z)||tile
    const col=s.colour[Math.min(149,(x-s.x)>>3)+Math.min(149,(z-s.z)>>3)*150]
    albedo[a]=col>>11<<3;albedo[a+1]=(col>>5&63)<<2;albedo[a+2]=(col&31)<<3
    if(field){
      const f=(v*241+u)*3
      substrate[a]=field[f];substrate[a+1]=field[f+1];substrate[a+2]=field[f+2]
    }
  }
  return {position,normal,albedo,substrate,index}
}
