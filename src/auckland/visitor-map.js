// Visitor positions change independently of the surveyed map. A small
// SVG above each canvas keeps street labels, map tiles and hit areas
// intact. The room client calls this on position and membership changes.
const maps=new WeakMap()
export function refreshVisitorMaps(region){
  maps.get(region)?.forEach(update=>update())
}

const title=p=>String(p.name||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()||'Visitor'
const colour=p=>'#'+(p.colour&0xffffff).toString(16).padStart(6,'0')
export function visitorTarget(p){
  return p?{visitor:p.id,x:p.x,z:p.z,name:title(p),mode:p.mode}:null
}

const face='600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
const el=(parent,name,props={})=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',name)
  for(const [key,value] of Object.entries(props))node.setAttribute(key,value)
  parent?.append(node)
  return node
}
const ink='#172d29'
function marker(layer,mini){
  const g=el(layer,'g')
  const line=el(g,'line',{stroke:ink,'stroke-opacity':.65,'stroke-width':1.6})
  const badge=el(g,'g',{transform:mini?'scale(.82)':'scale(1)'})
  const halo=el(badge,'circle',{r:11.4,stroke:ink,'stroke-width':1.8})
  const pin=el(badge,'g')
  const d='M-3.75 -5.15 0 -11.5 3.75 -5.15 A6.38 6.38 0 1 1 -3.75 -5.15 Z'
  el(pin,'path',{d,stroke:ink,'stroke-opacity':.55,'stroke-width':4})
  const tip=el(pin,'path',{d,stroke:'#fff','stroke-width':2})
  const stack=el(badge,'g')
  el(stack,'circle',{r:8.9,fill:ink,stroke:'#fff','stroke-width':1.8})
  const count=el(stack,'text',{y:3.6,fill:'#fff'})
  count.style.font='700 10.5px system-ui, sans-serif'
  const tag=el(g,'g')
  const plate=el(tag,'rect',{rx:8,y:-9,height:18,fill:ink,'fill-opacity':.95})
  const name=el(tag,'text',{y:3.8,fill:'#fff'})
  name.style.font=face
  return ({x,y,cx,cy,people,label,active})=>{
    g.setAttribute('transform',`translate(${x} ${y})`)
    const p=people.find(q=>q.id===active)||people[0]
    const many=people.length>1
    const shift=Math.hypot(cx-x,cy-y)
    line.style.display=shift?'':'none'
    if(shift){
      const t=Math.max(0,1-9/shift)
      line.setAttribute('x2',(cx-x)*t)
      line.setAttribute('y2',(cy-y)*t)
    }
    halo.style.display=active===p.id?'':'none'
    pin.style.display=many?'none':''
    stack.style.display=many?'':'none'
    if(many){
      if(count.textContent!==String(people.length))count.textContent=people.length
      halo.setAttribute('stroke',colour(p))
    }else{
      halo.setAttribute('stroke',ink)
      pin.setAttribute('transform',`rotate(${-p.yaw*180/Math.PI})`)
      tip.setAttribute('fill',colour(p))
    }
    tag.style.display=label?'':'none'
    if(label){
      tag.setAttribute('transform',`translate(0 ${label.dy})`)
      plate.setAttribute('x',-label.half)
      plate.setAttribute('width',label.half*2)
      if(name.textContent!==label.name)name.textContent=label.name
    }
  }
}

// At street scale friends can be within a few pixels of one another.
// Group them instead of offsetting a row of pins onto other streets.
function arrange(canvas,mini,view,peers){
  const {x,z,scale,w,h,pick,here,hits=[],yaw}=view
  const u=a=>(a-x)*scale+w*.5,v=b=>(b-z)*scale+h*.5
  const groups=[],spacing=mini?16:22
  for(const p of [...peers].sort((a,b)=>a.id-b.id)){
    const cx=u(p.x),cy=v(p.z)
    if(!(cx>=0&&cy>=0&&cx<=w&&cy<=h))continue
    const near=groups.find(a=>Math.hypot(a.cx-cx,a.cy-cy)<spacing)
    if(near)near.people.push(p)
    else groups.push({cx,cy,x:cx,y:cy,people:[p],active:pick?.visitor})
  }
  // Keep the blue local arrow visible, especially at shared start poses.
  const self=here?[u(here[0]),v(here[1])]:[w*.5,h*.5]
  const anchors=[self]
  if(Number.isFinite(yaw))anchors.push([self[0]-11*Math.sin(yaw),self[1]-11*Math.cos(yaw)])
  if(pick&&!pick.visitor)anchors.push([u(pick.x),v(pick.z)])
  for(const stop of hits)if(stop.r)anchors.push([stop.x,stop.y])
  for(const a of groups){
    const {cx,cy}=a
    const overlaps=(x,y)=>anchors.some(([px,py])=>Math.hypot(x-px,y-py)<spacing+3)
    if(overlaps(cx,cy)){
      const start=Math.atan2(cy-self[1],cx-self[0])
      for(const j of [0,1,-1,2,-2,3,-3,4]){
        const angle=start+j*Math.PI/4
        const x=cx+Math.cos(angle)*(spacing+5),y=cy+Math.sin(angle)*(spacing+5)
        if(x>=9&&y>=9&&x<=w-9&&y<=h-9&&!overlaps(x,y)&&
           !groups.some(b=>b!==a&&Math.hypot(x-b.x,y-b.y)<spacing)){
          a.x=x;a.y=y;break
        }
      }
    }
  }
  if(mini||scale<.16||groups.length>3||!groups.length)return groups
  const ctx=canvas.getContext('2d')
  ctx.save()
  ctx.font=face
  for(const a of groups){
    if(a.people.length>1)continue
    const name=title(a.people[0]),half=Math.ceil(ctx.measureText(name).width*.5)+7
    if(half>Math.min(82,w*.19)||a.x<half+8||a.x>w-half-8)continue
    for(const dy of [-25,25]){
      const x=a.x,y=a.y+dy
      if(y<16||y>h-17||y<63&&(x-half<217||x+half>w-64)||x+half>w-65&&y>h-210||
         y>h-48&&(x-half<114||x+half>w-200)||pick&&y>h-92&&Math.abs(x-w*.5)<half+135)continue
      if(anchors.some(([u,v])=>Math.abs(x-u)<half+15&&Math.abs(y-v)<24))continue
      if(hits.some(t=>t.w&&Math.abs(t.x-x)<half+t.w+3&&Math.abs(t.y-y)<t.h+11))continue
      if(groups.some(b=>b!==a&&(Math.abs(b.x-x)<half+13&&Math.abs(b.y-y)<23||
         b.label&&Math.abs(b.x-x)<half+b.label.half+4&&Math.abs(b.y+b.label.dy-y)<22)))continue
      a.label={dy,half,name}
      break
    }
  }
  ctx.restore()
  return groups
}

export function visitorMap(region,canvas,mini,frame,hover){
  if(!region)return
  let layer,slots=[],groups=[],active=false
  function clear(){
    layer?.remove()
    layer=null
    slots=[];groups=[]
    hover?.()
  }
  function update(){
    const users=region.visitors
    if(!users?.length&&!active)return
    active=!!users?.length
    const view=frame(users)
    if(!active||!view){if(layer)clear();return}
    groups=arrange(canvas,mini,view,users)
    if(!groups.length){if(layer)clear();return}
    if(!layer){
      layer=el(null,'svg',{'aria-hidden':'true','text-anchor':'middle'})
      layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;stroke:none;fill:none'
      canvas.after(layer)
    }
    while(slots.length>groups.length){slots.pop();layer.lastChild.remove()}
    for(let i=0;i<groups.length;i++)(slots[i]??=marker(layer,mini))(groups[i])
    hover?.()
  }
  if(!maps.has(region))maps.set(region,new Set())
  maps.get(region).add(update)
  function hit(x,y){
    let closest=Infinity,person
    for(const a of groups){
      const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy)
      if(d>=closest||d>13&&!(a.label&&Math.abs(dx)<=a.label.half&&Math.abs(dy-a.label.dy)<=9))continue
      const k=a.people.findIndex(p=>p.id===a.active)
      person=a.people[(k+1)%a.people.length]
      closest=d
    }
    return visitorTarget(person)
  }
  return {update,clear,hit}
}
