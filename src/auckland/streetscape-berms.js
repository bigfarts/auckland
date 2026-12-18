// Keep short, unplanted gaps between the path, the kerb and known
// paving out of the lawn. A planted strip alongside a warehouse can
// replace an inferred apron, never a surveyed crossing or entrance.
import data from './streetscape-berm-data.js'

const cache=new WeakMap()
function patches(tile){
  let local=cache.get(tile)
  if(local)return local
  local=[]
  cache.set(tile,local)
  const payload=data[tile.i+'_'+tile.j]
  if(!payload)return local
  // Little endian, one header plus signed offsets in 5 cm increments.
  const raw=atob(payload)
  const word=i=>raw.charCodeAt(i*2)+256*raw.charCodeAt(i*2+1)
  let i=0
  while(i*2<raw.length){
    const key=word(i++),n=key>>9,half=(key&255)/64
    const points=[]
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
    for(let j=0;j<n;j++){
      const x=tile.x+(word(i++)<<16>>16)*.05
      const z=tile.z+(word(i++)<<16>>16)*.05
      a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)
      points.push(x,z)
    }
    local.push({a:a-half,b:b-half,c:c+half,d:d+half,points,half,grass:!!(key&256)})
  }
  return local
}

function* runs(world,cx,cz,radius){
  // A long shoulder trace can begin on the next sheet. The measured
  // maximum overhang is 40.1 m including bends at the edge of a sheet.
  for(const tile of world.near(cx,cz,radius+46))for(const run of patches(tile)){
    if(run.a>cx+radius||run.c<cx-radius||run.b>cz+radius||run.d<cz-radius)continue
    yield run
  }
}
export function* bermSegments(world,cx,cz,radius){
  for(const {points:p,half,grass} of runs(world,cx,cz,radius)){
    for(let i=2;i<p.length;i+=2){
      yield {ax:p[i-2],az:p[i-1],bx:p[i],bz:p[i+1],half,grass}
    }
  }
}

function stroke(g,{points:p,half}){
  g.beginPath()
  g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.lineWidth=half*2
  g.stroke()
}

// Stage one is below surveyed hardstands. Stage two is clipped to
// a loading pad where a narrow row of observed vegetation replaces
// part of that pad. All road, path and driveway masks still win.
export function berms(g,b,radius){
  const plantings=[]
  let wide=false
  g.save()
  g.lineCap='butt'
  // Reserve 254 for an extension of the walking strip. The joint
  // pass can then reach the full pour without crossing another walk.
  g.strokeStyle='#00fe00'
  for(const run of runs(b.region,b.cx,b.cz,radius)){
    if(run.grass)plantings.push(run)
    else{
      stroke(g,run)
      wide=true
    }
  }
  g.restore()
  if(!plantings.length)return {wide}
  function plant({cx,cz,nx,nz,w,depth}){
    const h=w*.5+.53
    const x=cx-nz*h,z=cz+nx*h,u=cx+nz*h,v=cz-nx*h
    const a=Math.min(x,u)+Math.min(0,nx*depth),c=Math.max(x,u)+Math.max(0,nx*depth)
    const q=Math.min(z,v)+Math.min(0,nz*depth),d=Math.max(z,v)+Math.max(0,nz*depth)
    let clip=false
    for(const run of plantings){
      if(run.c<a||run.a>c||run.d<q||run.b>d)continue
      if(!clip){
        g.save()
        g.beginPath()
        g.moveTo(x,z);g.lineTo(u,v)
        g.lineTo(u+nx*depth,v+nz*depth);g.lineTo(x+nx*depth,z+nz*depth)
        g.clip()
        g.lineCap='butt'
        g.strokeStyle='#002000'
        clip=true
      }
      stroke(g,run)
    }
    if(clip)g.restore()
  }
  return {wide,plant}
}
