// Secondary upper crowns in gardens. The same surveyed position, spread,
// light and height serve the walk, lighting pass and regional horizon.
// Keep the worker cache bounded even on long journeys across the map.
import {hash} from './world.js'
import table from './vegetation-summit-data.js'

const cache=new Map()
const page=(i,j)=>i*1024+j
const cell=(x,z)=>Math.floor(x/60)*4096+Math.floor(z/60)

export function gardenSummits(i,j){
  const id=page(i,j)
  if(cache.has(id))return cache.get(id)
  const source=table[i+'_'+j]
  let result
  if(source){
    const rows=[],cells=new Map()
    const code=atob(source)
    for(let n=0;n<code.length;n+=7){
      const bits=code.charCodeAt(n)|code.charCodeAt(n+1)<<8|code.charCodeAt(n+2)<<16|code.charCodeAt(n+3)<<24
      const x=1200*i+(bits&2047)+.5,z=1200*j+(bits>>>11&2047)+.5
      const h=5+.25*(bits>>>22&63),light=bits>>>28
      const radius=code.charCodeAt(n+4)
      const rx=(6+(radius&15))*.2,rz=(6+(radius>>4))*.2
      const level=code.charCodeAt(n+5)|code.charCodeAt(n+6)<<8
      const y=(level<<16>>16)/32
      const key=hash(x,z,86197)
      // Shadow alone cannot determine a species. Match local canopy
      // habits, using wider dark crowns for the broadleaf silhouette.
      const form=light<=8&&rx+rz>.65*h?'broad':h<7?'verge':key%3===1?'lime':'plane'
      const tree={x,z,y,h,rx,rz,dx:0,dz:0,light,key,form,kind:form==='broad'?0:1,summit:true}
      const block=cell(x,z)
      if(!cells.has(block))cells.set(block,[])
      cells.get(block).push(tree)
      rows.push(tree)
    }
    result={rows,cells}
  }
  if(cache.size>=32)cache.delete(cache.keys().next().value)
  cache.set(id,result)
  return result
}

export function* gardenStems(b,pad){
  const r=b.size*.5+pad
  for(const s of b.region.near(b.cx,b.cz,r)){
    const page=gardenSummits(s.x/1200,s.z/1200)
    if(!page)continue
    const left=Math.max(s.x,b.cx-r),right=Math.min(s.x+1200,b.cx+r)
    const top=Math.max(s.z,b.cz-r),bottom=Math.min(s.z+1200,b.cz+r)
    for(let i=Math.floor(left/60);i<right/60;i++)for(let j=Math.floor(top/60);j<bottom/60;j++){
      const rows=page.cells.get(i*4096+j)
      if(rows)for(const t of rows)if(t.x>=left&&t.x<right&&t.z>=top&&t.z<bottom)yield t
    }
  }
}

// Future AKV2 bakes contain the same exact half-metre cell centres.
// Compare packed x,z in the source two-centimetre grid in linear time.
export function absentSummits(i,j,count,view){
  const page=gardenSummits(i,j)
  if(!page)return
  // Most horizon pages predate these extra trees. Reject unrelated x
  // coordinates with ten low bits before probing the exact (x,z) map.
  // Build this index only in the horizon worker, never for a walk.
  if(!page.mask){
    page.mask=new Uint8Array(1024)
    page.keys=new Map()
    for(const t of page.rows){
      const x=(t.x-i*1200+24)*50,z=(t.z-j*1200+24)*50
      page.mask[x&1023]=1
      page.keys.set((x|z<<16)>>>0,t)
    }
  }
  const {mask,keys}=page
  let pending
  for(let k=0,o=16;k<count;k++,o+=14){
    const packed=view.getUint32(o,true)
    if(!mask[packed&1023])continue
    const match=keys.get(packed)
    if(!match)continue
    pending??=new Set(page.rows)
    pending.delete(match)
  }
  return pending?[...pending]:page.rows
}
