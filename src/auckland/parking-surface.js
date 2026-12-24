// The compact area list conflates car parks, courtyards and other paved
// land. Reuse the sheet's exact vertices at every viewing distance.
import {parkingCutouts} from './parking-cutouts.js'
import survey,{sites} from './parking-data.js'
import {surfaceAt} from './archive.js'
import {parkingLip} from './terrain-parking.js'

const cache=new WeakMap()
const empty={areas:[],aisles:[],sites:[]}
function expand(out,list,value){
  for(let k=0;k<list.length;k++){
    const n=list[k]
    const end=list[k+1]<0?-list[++k]:n
    out.fill(value,n-1,end)
  }
}

// Reject a stripe where the recorded space crosses a retaining face,
// rail cutting or unresolved garage slab. The narrow interval test also
// catches an interior drop with both endpoints at a similar elevation.
export function bayGround(tile,p){
  let sum=0,x=0,z=0
  const split=tile.j===-1&&(tile.i===0||tile.i===1)
  const height=(u,v)=>{
    const x=tile.x+u*.1,z=tile.z+v*.1,h=surfaceAt(tile,x,z)
    return split?parkingLip(x,z,h):h
  }
  let a=height(p[0],p[1])
  for(let k=0;k<8;k+=2){
    const u=p[k],v=p[k+1],du=p[k+2]-u,dv=p[k+3]-v
    const d=Math.sqrt(du*du+dv*dv)*.1
    const half=height(u+du*.5,v+dv*.5),next=height(u+du,v+dv)
    if(Math.abs(a-next)>.139*d||Math.abs(a+next-2*half)>.341)return false
    x+=u;z+=v;sum+=a
    a=next
  }
  return Math.abs(sum*.25-height(x*.25,z*.25))<.164
}

export function parkingSurface(tile){
  const found=cache.get(tile)
  if(found)return found
  const key=tile.i+'_'+tile.j
  const entry=survey[key]||empty.areas
  const compounds=sites[key]||empty.sites
  if(!entry.length&&!compounds.length)return empty
  const areas=new Uint8Array(tile.a.length),aisles=new Uint8Array(tile.r.length)
  if(entry.length){
    expand(areas,entry[0],1)
    expand(areas,entry[1],2)
    expand(aisles,entry[2],1)
    // The two polygons straddling the steel tower are its planted
    // upper entrance. The western stair spills directly onto this
    // opening, clear of vehicles in the 2024 City Works orthophoto.
    if(tile.i===0&&tile.j===-1)for(const i of [742,743]){
      const p=tile.a[i]?.[2]
      if(p&&p[0]===7322+(i-742)*10&&p[1]===4178-(i-742)*26)areas[i]=1
    }
    if(tile.heights)for(let i=0;i<areas.length;i++){
      if(areas[i]===2&&!bayGround(tile,tile.a[i][2]))areas[i]=1
    }
  }
  const result={areas,aisles,sites:compounds,cuts:parkingCutouts(tile,areas)}
  cache.set(tile,result)
  return result
}

// Use only the two long sides of a measured single space. Opposite
// strokes of neighbouring bays share one path, avoiding double coverage
// in mipmaps. Do not invent end caps or accessible-space symbols.
export function bayDividers(g,bays,ink,width=.104){
  if(!bays.length)return
  g.beginPath()
  for(const {x,z,p} of bays){
    const a=(p[2]-p[0])**2+(p[3]-p[1])**2
    const b=(p[4]-p[2])**2+(p[5]-p[3])**2
    for(let i=a>b?0:2;i<8;i+=4){
      g.moveTo(x+p[i]*.1,z+p[i+1]*.1)
      g.lineTo(x+p[i+2]*.1,z+p[i+3]*.1)
    }
  }
  const cap=g.lineCap
  g.lineCap='butt'
  g.lineWidth=width;g.strokeStyle=ink;g.stroke()
  g.lineCap=cap
}
