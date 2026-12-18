// Distances and substrate at 2 m intervals on sheltered waters and
// 3 m intervals on the wider exposed beaches.
// Auckland’s land survey captures the shoreline up to low water. Treat
// offshore post depths as unknown beyond the surveyed tidal edge.
export const shorePosts=321
export const shoreStep=exposed=>exposed?3:2
const n=shorePosts,count=n*n
const far=248
const clamp=(x,a,b)=>x<a?a:x>b?b:x

// Material ids from the type 8 polygons in vectors.py. The coarse
// land-use raster groups beaches, intertidal silt and bare rock under
// one code. Retain the more specific substrate through the wash.
function deposits(areas,types,step){
  // Scan the outer ring and its holes together. The parity rule keeps
  // islands and other exclusions clear even when winding varies.
  for(const [x0,z0,p,code,holes] of areas){
    const size=p.length
    let lo=Infinity,hi=-Infinity
    for(let i=1;i<size;i+=2){
      if(p[i]<lo)lo=p[i]
      if(p[i]>hi)hi=p[i]
    }
    const end=Math.min(n,Math.ceil((hi*.1+z0)/step))
    const start=Math.max(0,Math.ceil((lo*.1+z0)/step))
    if(end<=start)continue
    const xs=[],rings=holes?[p,...holes]:[p]
    for(let j=start;j<end;j++){
      const y=(step*j-z0)*10
      xs.length=0
      for(const path of rings){
        for(let a=path.length-2,b=0;b<path.length;a=b,b+=2){
          if((path[a+1]<=y)===(path[b+1]<=y))continue
          const t=(y-path[a+1])/(path[b+1]-path[a+1])
          xs.push((x0+.1*(path[a]+(path[b]-path[a])*t))/step)
        }
      }
      xs.sort((a,b)=>a-b)
      for(let i=1;i<xs.length;i+=2){
        const a=Math.max(0,Math.ceil(xs[i-1])),b=Math.min(n,Math.ceil(xs[i]))
        if(b>a)types.fill(code&&code!==5?code+10:8,j*n+a,j*n+b)
      }
    }
  }
}

// Follow the measured waterline around headlands and into coves.
// Carry sand cover and exposure to waves in the last two channels.
function nearest(field,bed,types,strand,exposed,grid,step){
  let found=false,candidates=0
  for(let y=1;y<n-1;y++){
    for(let i=y*n+1,end=y*n+n-1;i<end;i++){
      const below=bed[i]>0
      const a=bed[i-1],b=bed[i+1],c=bed[i-n],d=bed[i+n]
      const h=below?Math.min(a,b,c,d):Math.max(a,b,c,d)
      if(below===(h>0))continue
      const diff=Math.abs(bed[i]-h)
      let zone=types[i]
      // At a gently sloped beach the water and the surveyed dry sand
      // polygon can be metres apart. Trace back up the local slope.
      if(!exposed&&!zone&&diff<.319){
        const nx=a-b,nz=c-d,norm=Math.hypot(nx,nz)||1
        const x=i-y*n
        for(let j=1;j<=14;j++){
          const u=x+Math.round(j*nx/norm),v=y+Math.round(j*nz/norm)
          if(u<1||u>=n-1||v<1||v>=n-1)break
          const p=u+n*v
          if(bed[p]<-1.99)break
          if(types[p]){zone=types[p];break}
        }
      }
      const steep=clamp((2.*diff/step-.29)*1.88,0,1)
      const rock=zone===11,mud=zone===12||zone===14||zone===9
      const shore=zone===8||zone===13
      const beach=rock||mud?0:exposed||shore?1:.14
      field[i]=step*Math.abs(bed[i])/diff
      strand[2*i]=beach*(1.-steep*.83)
      strand[2*i+1]=exposed?1.:mud?.046:rock?.269:shore?.413:.075
      if(!exposed&&shore&&steep<.21){
        const dx=i-y*n-(n-1)*.5,dz=y-(n-1)*.5
        if(dx*dx+dz*dz<140*140)candidates++
      }
      found=true
    }
  }
  grid.active=found&&(exposed||candidates>=28)
  return found
}

function extend(distance,sediment,direction,step){
  const diagonal=step*Math.SQRT2
  let i=direction>0?n+1:count-n-2
  const dz=direction*n
  for(let row=1;row<n-1;row++,i+=2*direction){
    for(let x=1;x<n-1;x++,i+=direction){
      if(distance[i]<=step*.5)continue
      let d=distance[i],near=i
      if(distance[i-direction]+step<d){near=i-direction;d=distance[near]+step}
      if(distance[i-dz]+step<d){near=i-dz;d=distance[near]+step}
      if(distance[i-dz+direction]+diagonal<d){near=i-dz+direction;d=distance[near]+diagonal}
      if(distance[i-dz-direction]+diagonal<d){near=i-dz-direction;d=distance[near]+diagonal}
      if(near===i)continue
      distance[i]=d
      sediment[i*2]=sediment[near*2]
      sediment[i*2+1]=sediment[near*2+1]
    }
  }
}
function smooth(field,i,step){
  return (6.*field[i]+4.*(field[i-step]+field[i+step])+field[i-step*2]+field[i+step*2])*.0625
}
function assemble(pixels,{bed,types,areas,exposed},grid){
  const {distance,strand,rows}=grid
  const step=shoreStep(exposed)
  deposits(areas,types,step)
  distance.fill(far)
  strand.fill(0)
  if(!nearest(distance,bed,types,strand,exposed,grid,step))return false
  extend(distance,strand,1,step)
  extend(distance,strand,-1,step)
  for(let i=0;i<count;i++)if(bed[i]<0)distance[i]=-distance[i]
  for(let i=2;i<count-2;i++){
    rows[i*3]=smooth(distance,i,1)
    rows[i*3+1]=smooth(strand,i*2,2)
    rows[i*3+2]=smooth(strand,i*2+1,2)
  }
  for(let i=2*n;i<count-2*n;i++){
    const d=smooth(rows,i*3,3*n)
    pixels[4*i]=clamp(Math.round(128+bed[i]*64),0,255)
    pixels[4*i+1]=Math.round(Math.sqrt(clamp((d+8)/256,0,1))*255)
    pixels[4*i+2]=Math.round(255*smooth(rows,i*3+1,3*n))
    pixels[4*i+3]=Math.round(255*smooth(rows,i*3+2,3*n))
  }
  return true
}

// A second, coarser waterline extends along the beach into the
// distance without asking for a second GPU sampler. Seed transitions
// only when both sides are surveyed. Otherwise a tile edge could look
// like a long artificial breaker in open water.
function broadField(pixels,flags,{distance,strand}){
  const step=shoreStep(true)*2
  let found=false
  distance.fill(far)
  for(let j=1;j<n-1;j++)for(let i=j*n+1;i<(j+1)*n-1;i++){
    if(flags[i]!==1)continue
    if(flags[i-1]===2||flags[i+1]===2||flags[i-n]===2||flags[i+n]===2){
      distance[i]=0
      found=true
    }
  }
  if(found){
    extend(distance,strand,1,step)
    extend(distance,strand,-1,step)
  }
  for(let i=0;i<count;i++)pixels[i*4+3]=Math.round(distance[i])
  return found
}

export class ShoreGrid{
  constructor(){
    this.distance=new Float32Array(count)
    this.strand=new Float32Array(2*count)
    this.rows=new Float32Array(3*count)
  }
  draw(request){
    const pixels=new Uint8Array(count*4)
    const nearby=assemble(pixels,request,this)
    if(!nearby){
      if(!request.outer)return null
      pixels.fill(255)
      for(let i=0;i<count;i++)pixels[i*4]=clamp(Math.round(128+request.bed[i]*64),0,255)
    }
    if(request.outer&&broadField(pixels,request.outer,this))this.active=true
    return nearby||this.active?pixels:null
  }
}

// A periodic sheet of remnant bubbles. It lives in the last array
// layer of the existing wave texture, so the fine wash can use its
// mipmaps at distance without another fragment texture unit.
export function foamCells(n){
  const data=new Uint8Array(n*n*4)
  let seed=0x2b8f1dc9
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296
  for(const [k,rate] of [9,17,34].entries()){
    const points=new Float32Array(rate*rate*2)
    for(let j=0;j<points.length;j++)points[j]=.03+.94*random()
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*rate/n,v=y*rate/n
      let near=5,next=5
      for(let j=(v|0)-1;j<=(v|0)+1;j++)for(let i=(u|0)-1;i<=(u|0)+1;i++){
        const at=((i+rate)%rate+((j+rate)%rate)*rate)*2
        const dx=i+points[at]-u,dy=j+points[at+1]-v
        const d=dx*dx+dy*dy
        if(d<near){next=near;near=d}
        else if(d<next)next=d
      }
      const gap=Math.sqrt(next)-Math.sqrt(near)
      const h=4*(x+y*n)
      data[h+k]=Math.round(255*Math.exp(-gap*(6.7-k*1.8)))
      if(k===2)data[h+3]=Math.round(255*random())
    }
  }
  return data
}
