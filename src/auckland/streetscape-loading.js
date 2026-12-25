// Ground only. Never manufacture parking stalls, service roads, paving
// levels, building footprints or public access from orthophoto colour.
import {paintHouseCourts} from './streetscape-house-courts.js'
import yards from './streetscape-loading-data.js'
import {shopReturns} from './streetscape-shop-returns.js'
import {structureStamp} from './architecture-plan-stamp.js'

const cache=new WeakMap(),empty=[]
export function loadingStrips(tile){
  const hit=cache.get(tile)
  if(hit)return hit
  const key=tile.i+'_'+tile.j,payload=yards[key]
  const returns=shopReturns(tile,key)
  if(!payload){
    if(returns)cache.set(tile,returns)
    return returns||empty
  }

  const raw=atob(payload),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  const view=new DataView(bytes.buffer)
  const walls=new Map(),out=returns||[]
  for(const row of tile.b)if(row[6]===6)walls.set(row[0],walls.has(row[0])?null:row)
  // Little-endian LINZ id, plan stamp, material and four decimetre corners.
  // Check the base and full wall plan but allow roof detail to change.
  for(let i=0;i<raw.length;i+=25){
    const id=view.getInt32(i,true),row=walls.get(id)
    if(!row||structureStamp(row)!==view.getUint32(i+4,true))continue
    const p=[]
    for(let j=0;j<8;j++)p.push(view.getInt16(i+9+j*2,true)*.1)
    const a=Math.min(p[0],p[2],p[4],p[6]),b=Math.min(p[1],p[3],p[5],p[7])
    const c=Math.max(p[0],p[2],p[4],p[6]),d=Math.max(p[1],p[3],p[5],p[7])
    out.push({a,b,c,d,p,id,finish:view.getInt8(i+8)})
  }
  cache.set(tile,out)
  return out
}

// Terrain draws in world metres. The distant road mask is sheet local.
// Both draw below the existing planted margins, roads and parking.
export function loadingPaint(g,tile,asphalt,concrete,block,pad=0){
  paintHouseCourts(g,tile,concrete,block,pad)
  const x=block?tile.x:0,z=block?tile.z:0
  const u=block?block.cx-x:0,v=block?block.cz-z:0
  const radius=block?block.size*.5+pad:Infinity
  for(const {a,b,c,d,p,finish} of loadingStrips(tile)){
    if(a>u+radius||c<u-radius||b>v+radius||d<v-radius)continue
    g.beginPath()
    g.moveTo(x+p[0],z+p[1])
    for(let j=2;j<p.length;j+=2)g.lineTo(x+p[j],z+p[j+1])
    g.fillStyle=finish<0?concrete:asphalt
    g.fill()
  }
}
