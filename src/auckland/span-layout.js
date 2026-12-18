// Geometry order matters to the light field. Validate both topology
// and metric location without hashing millions of bytes in the walk.
export function spanSignature(group){
  let hash=2166136261
  function add(v){hash=Math.imul(hash^v,16777619)}
  for(const node of group.children){
    const g=node.geometry,p=g.attributes.position
    for(const c of node.name)add(c.charCodeAt(0))
    add(p.count);add(g.index.count)
    for(let k=0;k<p.array.length;k+=47)add(Math.round(p.array[k]*1000))
  }
  return hash>>>0
}
