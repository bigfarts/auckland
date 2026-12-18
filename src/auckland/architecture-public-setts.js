// Joint orientation travels on the existing paint sheet. A single
// geometry-independent tag replaces thousands of strokes for each block
// and keeps the edges at full detail on the fine moving surface patch.
const hex=x=>x.toString(16).padStart(2,'0')
const heading=Math.atan2(.936154995,-.351587584)
const arc=Math.PI/174
export function settPaint(axis,value=220){
  let angle=((axis-heading)/arc)%174
  if(angle>87)angle-=174
  if(angle< -87)angle+=174
  return '#1a'+hex(value)+hex(158+Math.round(angle))
}
