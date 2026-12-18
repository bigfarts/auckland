import {streetsNear} from './junctions.js'

// Reuse the intersection graph across the 60/120 m ground and block jobs.
// Sheet changes clear the keys so a newly populated shore can close a link.
const cache=new WeakMap(),tile=240
export function resetStreets(world){cache.delete(world)}
export function* streetNodes(b,padMetres=0){
  const world=b.region
  if(!cache.has(world))cache.set(world,new Map())
  const saved=cache.get(world)
  const a=b.ox-padMetres,c=b.oz-padMetres,u=b.ox+b.size+padMetres,v=b.oz+b.size+padMetres
  for(let i=Math.floor(a/tile);i<Math.ceil(u/tile);i++)
    for(let j=Math.floor(c/tile);j<Math.ceil(v/tile);j++){
      const key=i*32768+j
      let cells=saved.get(key)
      if(!cells){
        const {nodes}=streetsNear(world,(i+.5)*tile,(j+.5)*tile,tile*.708+28)
        cells=[]
        for(const p of nodes.values()){
          if(!p.arms.size||Math.floor(p.x/tile)!==i||Math.floor(p.z/tile)!==j)continue
          if(p.branch||p.stop||p.gate||p.yield)cells.push(p)
        }
        if(saved.size>=54)saved.delete(saved.keys().next().value)
        saved.set(key,cells)
      }
      for(const n of cells)if(n.x>=a&&n.x<u&&n.z>=c&&n.z<v)yield n
    }
}
