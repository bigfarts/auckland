// Register a fluorescent fitting in the worker's own coordinate frame.
// Its luminous face and the streamed light field then share the same
// placement, including the two different levels at a rail interchange.
export function stationStrip(b,x,y,z,w,t,d,tint,floor,enclosed=false){
  b.box(x,y,z,w,t,d,tint,'archLantern')
  const p=b.worldPoint(x,y-t*.5-.009,z),e=b.m.elements
  const yaw=Math.atan2(e[8],e[10])+(d>w?Math.PI*.5:0)
  b.canopyLights??=[]
  b.canopyLights.push([p.x,p.z,p.y,p.y-floor,yaw,Math.max(w,d),enclosed?4:3])
}
