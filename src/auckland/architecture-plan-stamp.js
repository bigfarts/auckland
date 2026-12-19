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

// Match the archived 5 cm polyline, type, width and layer flags. The
// way ID is checked separately because a sheet can clip the same way.
export function laneStamp(r){
  if(!r[7]?.length)return
  let h=2166136261
  for(const k of [1,2,4])h=Math.imul(h^r[k],16777619)
  h=Math.imul(h^r[7].length,16777619)
  for(const x of r[7])h=Math.imul(h^x,16777619)
  return h>>>0
}

// No title, material, measured roof, plant or supplementary attributes.
// Preserve a revised survey even when its footprint has not changed.
export function laneFallback(r,kind){
  if(r[5]!==0||r[6]!==kind||r[7]!==1||r.length!==9)return false
  return kind===1?r[3]===32&&r[4]===50&&r[8]===1:
    kind===9&&r[3]===30&&r[4]===30&&r[8]===0
}
