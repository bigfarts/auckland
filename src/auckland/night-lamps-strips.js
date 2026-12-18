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

// One low-profile white batten in each open roof bay, clear of the
// central brace. A single light volume shades the two diffusers and
// their return on the timetable, bench, framing and passenger space.
export const shelterLens={x:.841,w:1.142,d:.093}
export function shelterLights(b,top,depth){
  const {x,w,d}=shelterLens
  const z=depth*.143,y=top-.082
  for(const u of [-x,x]){
    b.box(u,top-.041,z,w+.094,.058,d+.047,0xa6afae,'metal')
    b.box(u,y+.006,z,w,.012,d,0xebede6,'paint')
  }
  // The shallow PV module also fits the compact roof. Keep its cell
  // seams and sensor bezel in the pedestrian level of detail.
  const Y=top+.147,D=Math.min(.753,depth-.345)
  b.box(-x,Y+.022,0,1.442,.046,D,0x7b8587,'metal')
  b.box(-x,Y+.047,0,1.406,.009,D-.036,0x233346,'metal')
  if(!b.level){
    for(let i=-4;i<=4;i++)b.box(-x+i*.14,Y+.052,0,.005,.003,D-.039,0x546877,'metal')
    for(let i=-1;i<=1;i++)b.box(-x,Y+.053,i*(D-.036)*.25,1.401,.003,.004,0x63737b,'metal')
    b.box(.14,top-.037,z,.114,.049,.124,0x808c8c,'metal')
    b.pipe([.14,top-.06,z],[.14,top-.079,z],.036,0xd8dad4,'paint',.027,8)
  }
  const p=b.worldPoint(0,y,z),e=b.m.elements
  b.canopyLights??=[]
  b.canopyLights.push([p.x,p.z,p.y,y,Math.atan2(e[8],e[10]),depth,5])
}
