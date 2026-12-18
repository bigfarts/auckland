// Verify the published survey ring, including any courtyards. The swatch,
// class and laser-derived roof heights can change independently of the plan.
export function structureStamp(r){
  let h=2166136261
  const add=v=>{h=Math.imul(h^v,16777619)}
  const ring=q=>{
    add(q.length)
    for(let i=0;i<q.length;i++)add(q[i])
  }
  add(r[2])
  ring(r[1])
  if(r[11])for(const q of r[11])ring(q)
  return h>>>0
}
