import {clamp,pathBounds} from './world.js'
import {airlink} from './architecture-airlink-plan.js'
import {atPort,portChart} from './quay-profile.js'
import {railwayLines} from './rail-map.js'
import {memorialPlaces} from './memorial-places.js'
import {campusSymbols,placeSymbols} from './campus-places.js'
import {transitSymbols} from './transit-map.js'
import {sailingLines} from './ferry-map.js'
import {onHarbour} from './crossing.js'

const names={
  Street:'St',Road:'Rd',Avenue:'Ave',Lane:'Ln',Place:'Pl',Crescent:'Cres',Terrace:'Tce',
  Drive:'Dr',Court:'Ct',Parade:'Pde',Grove:'Gr',Heights:'Hts',Rise:'Rise',Close:'Cl',
  Boulevard:'Blvd',Highway:'Hwy',Esplanade:'Esp',Motorway:'Mwy',Square:'Sq',Parkway:'Pkwy'
}
const short=text=>text.replace(/ (\w+)$/,(end,kind)=>' '+(names[kind]||kind))
  .replace(/^Auckland (Northern|Southern) Mwy/,'$1 Mwy')
const tau=2*Math.PI
const face='-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
const guides=new WeakMap()
const light={
  sea:'#9bcbd6',land:'#eeeDE3',coast:'#78afbf',sand:'#eedbae',forest:'#b2cea6',
  park:'#cadeb9',built:'#d9d7ca',outline:'#c8c6ba',rail:'#938e818a',
  case:'#d4d2c4',over:'#b0ae9b',road:['#fffefa','#fff','#fffbee','#f2c37d'],
  path:'#9b9d8f',focus:'#f4a259',font:'#39483e',rim:'#fffffa',urban:'#2f473f',pin:'#147cd1'
}
const dark={
  sea:'#356d79',land:'#283b38',coast:'#5c9293',sand:'#776f52',forest:'#365c46',
  park:'#466b51',built:'#394d49',outline:'#273c36',rail:'#b8b6a5',
  case:'#243731',over:'#172d2a',road:['#71847e','#879991','#a4b1a9','#cfaf81'],
  path:'#708774',focus:'#f0c887',font:'#f4f8f3',rim:'#20322f',urban:'#e3ece3',pin:'#2f94ff'
}
const category=k=>k<=2?3:k<=4||k===16?2:k===5?1:k===10?4:k===11?5:0
const square=1024
class Grid{
  constructor(){
    this.bins=new Map()
    this.all=[]
    this.huge=[]
  }
  add(obj){
    this.all.push(obj)
    const i=Math.floor(obj.a/square),j=Math.floor(obj.b/square)
    const m=Math.floor(obj.c/square),n=Math.floor(obj.d/square)
    if((m-i+1)*(n-j+1)>160){this.huge.push(obj);return}
    for(let u=i;u<=m;u++)for(let v=j;v<=n;v++){
      const key=u*10000+v
      if(!this.bins.has(key))this.bins.set(key,[])
      this.bins.get(key).push(obj)
    }
  }
  near(x,z,rx,rz){
    const inside=t=>t.a<x+rx&&t.b<z+rz&&t.c>x-rx&&t.d>z-rz
    if(rx*rz>5e8)return this.all.filter(inside)
    const out=new Set(this.huge.filter(inside))
    for(let i=Math.floor((x-rx)/square);i<=Math.floor((x+rx)/square);i++)
      for(let j=Math.floor((z-rz)/square);j<=Math.floor((z+rz)/square);j++){
        const list=this.bins.get(i*10000+j)
        if(list)for(const t of list)if(inside(t))out.add(t)
      }
    return out
  }
}
export function cartography(guide){
  if(guides.has(guide))return guides.get(guide)
  const coast=new Grid(),parks=new Grid(),roads=new Grid()
  for(const p of guide.coast)coast.add({p,...pathBounds(p)})
  for(const [k,p] of guide.open)parks.add({p,k,...pathBounds(p)})
  for(const [k,p,code,deck=0] of guide.roads){
    const bounds=pathBounds(p)
    let name=guide.roadNames?.[code]||''
    if(k===1&&deck===1&&onHarbour(bounds.x,bounds.z))name='Auckland Harbour Bridge'
    roads.add({p,k,name,deck,category:category(k),...bounds})
  }
  const map={coast,parks,roads}
  guides.set(guide,map)
  return map
}

// Click selection uses the displayed line, including streets that have
// no numbered addresses. It does not need to fetch a 3D terrain tile.
export function nearestStreet(map,x,z,range){
  let best=null
  if(!map)return null
  // The plan centreline is between carriageways. Give the deck
  // precedence at Princes Street and the Sulphur Beach underpass.
  if(onHarbour(x,z))return {name:'Auckland Harbour Bridge',d:0}
  for(const street of map.roads.near(x,z,range,range)){
    if(!street.name)continue
    const {p}=street
    for(let j=2;j<p.length;j+=2){
      const a=p[j-2],b=p[j-1],u=p[j]-a,v=p[j+1]-b
      const f=clamp(((x-a)*u+(z-b)*v)/Math.max(1,u*u+v*v),0,1)
      const d=Math.hypot(x-a-f*u,z-b-f*v)
      if(d<range){range=d;best={name:street.name,d}}
    }
  }
  return best
}
function line(ctx,p,closed=false,ox=0,oz=0,factor=1){
  ctx.moveTo(ox+p[0]*factor,oz+p[1]*factor)
  for(let j=2;j<p.length;j+=2)ctx.lineTo(ox+p[j]*factor,oz+p[j+1]*factor)
  if(closed)ctx.closePath()
}

// Roads are split at junctions, name changes, bridges and survey seams.
// Chain touching pieces before measuring the available text length.
function joined(roads){
  if(roads.length===1)return [roads[0].p]
  const ends=new Map(),lines=[],seen=new Set()
  for(const r of roads){
    const p=r.p
    for(const i of [0,p.length-2]){
      const key=p[i]*1e6+p[i+1]
      if(!ends.has(key))ends.set(key,[])
      ends.get(key).push({r,i})
    }
  }
  function extend(p){
    while(true){
      const x=p.at(-2),z=p.at(-1),dx=x-p.at(-4),dz=z-p.at(-3)
      const options=ends.get(x*1e6+z)
      let best,score=.71
      for(const o of options){
        if(seen.has(o.r))continue
        const i=o.i?o.i-2:2
        const u=o.r.p[i]-x,v=o.r.p[i+1]-z
        const alignment=(u*dx+v*dz)/(Math.hypot(u,v)*Math.hypot(dx,dz))
        if(alignment>score){score=alignment;best=o}
      }
      if(!best)return
      const q=best.r.p
      seen.add(best.r)
      if(best.i){for(let j=q.length-4;j>=0;j-=2)p.push(q[j],q[j+1])}
      else for(let j=2;j<q.length;j+=2)p.push(q[j],q[j+1])
    }
  }
  for(const r of roads){
    if(seen.has(r))continue
    seen.add(r)
    const p=[...r.p]
    extend(p)
    const q=[]
    for(let j=p.length-2;j>=0;j-=2)q.push(p[j],p[j+1])
    extend(q)
    lines.push(q)
  }
  return lines
}

// Produce candidate text baselines through gently curving runs. Clip
// before choosing a centre so even a kilometre-long line can be labelled
// on a small screen, without drawing a clipped name at the frame edges.
function baselines(points,project,w,h,pad){
  const lines=[]
  let a=project(points[0],points[1]),b=a
  const add=()=>{
    const vx=b[0]-a[0],vy=b[1]-a[1],l=Math.hypot(vx,vy)
    if(l<14)return
    const dx=vx/l,dy=vy/l
    let t0=0,t1=l
    for(const [p,d,size] of [[a[0],dx,w],[a[1],dy,h]]){
      if(Math.abs(d)<.00001){
        if(p<pad||p>size-pad)return
      }else{
        const u=(pad-p)/d,v=(size-pad-p)/d
        t0=Math.max(t0,Math.min(u,v))
        t1=Math.min(t1,Math.max(u,v))
      }
    }
    if(t1-t0<14)return
    const sign=dx<0||dx===0&&dy>0?-1:1
    lines.push({x:a[0]+dx*(t0+t1)*.5,y:a[1]+dy*(t0+t1)*.5,
      dx:dx*sign,dy:dy*sign,span:t1-t0})
  }
  for(let i=2;i<points.length;i+=2){
    const p=project(points[i],points[i+1])
    if(i>2){
      const vx=p[0]-a[0],vy=p[1]-a[1]
      const distance=Math.abs(vx*(b[1]-a[1])-vy*(b[0]-a[0]))/Math.max(.01,Math.hypot(vx,vy))
      const ux=b[0]-a[0],uy=b[1]-a[1],px=p[0]-b[0],py=p[1]-b[1]
      if(distance>4.1||px*ux+py*uy<.934*Math.hypot(ux,uy)*Math.hypot(px,py)){
        add();a=b
      }
    }
    b=p
  }
  add()
  return lines
}

// Separating axes of two rotated rectangles. Reserving just the oriented
// text footprint keeps near-vertical streets legible in a tight grid.
function overlap(a,b){
  const x=a.x-b.x,y=a.y-b.y
  const dot=Math.abs(a.dx*b.dx+a.dy*b.dy)
  const cross=Math.abs(a.dx*b.dy-a.dy*b.dx)
  return Math.abs(x*a.dx+y*a.dy)<a.l+dot*b.l+cross*b.r&&
    Math.abs(x*a.dy-y*a.dx)<a.r+cross*b.l+dot*b.r&&
    Math.abs(x*b.dx+y*b.dy)<b.l+dot*a.l+cross*a.r&&
    Math.abs(x*b.dy-y*b.dx)<b.r+cross*a.l+dot*a.r
}
const rect=(x,y,l,r)=>({x,y,l,r,dx:1,dy:0})
function labels(ctx,roads,areas,project,scale,w,h,mini,col,current,reserved,transitNames){
  const used=reserved.slice(),placed=[]
  ctx.lineJoin='round'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  if(!mini&&areas){
    ctx.font='600 '+(scale>.12?14:12)+'px '+face
    for(const [name,k,u,v,n] of areas){
      if(transitNames.has(name))continue
      const [x,y]=project(u,v)
      if(x<0||y<12||x>w||y>h-15||scale<.012&&n<500&&k>2)continue
      const slot=rect(x,y,ctx.measureText(name).width*.5+10,12.5)
      if(x<slot.l-4||x>w-slot.l+4||used.some(b=>overlap(b,slot)))continue
      used.push(slot)
      ctx.lineWidth=3.55;ctx.strokeStyle='#f4f4eccf';ctx.strokeText(name,x,y)
      ctx.fillStyle=col.urban;ctx.fillText(name,x,y)
    }
  }
  if(scale<.014)return placed
  const groups=new Map()
  for(const a of roads){
    if(!a.name||a.category===4)continue
    const featured=current===a.name
    if(!featured&&scale<[.164,.083,.042,.014,99,.727][a.category])continue
    if(!groups.has(a.name))groups.set(a.name,{items:[],major:0,featured,name:a.name})
    const g=groups.get(a.name)
    g.items.push(a)
    g.major=Math.max(g.major,a.category<4?a.category:0)
  }
  const entries=[]
  for(const g of groups.values()){
    const lines=joined(g.items).flatMap(p=>baselines(p,project,w,h,mini?9:11))
    if(!lines.length)continue
    lines.sort((a,b)=>b.span-a.span)
    const first=lines[0]
    const size=mini?(w<165?9.7:10.9)+(g.featured?.65:0):clamp(10.6+g.major*.413+Math.log2(scale*4)*.45,10.6,14.7)
    const weight=g.featured?680:mini?563:g.major>1?620:518
    const font=weight+' '+size.toFixed(2)+'px '+face
    ctx.font=font
    const name=mini||scale<.65||first.span<ctx.measureText(g.name).width+12?short(g.name):g.name
    const width=ctx.measureText(name).width
    if(first.span<width*(g.featured?.76:.909))continue
    const priority=(g.featured?2300:0)+g.major*130+Math.min(260,first.span)-.18*Math.hypot(first.x-w*.5,first.y-h*.5)
    entries.push({...g,text:name,lines,size,width,font,priority})
  }
  entries.sort((a,b)=>b.priority-a.priority)
  for(const g of entries){
    ctx.font=g.font
    const l=g.width*.5
    for(const {x,y,dx,dy,span} of g.lines){
      if(span<g.width*(g.featured?.76:.908))break
      const margin=Math.max(0,(span-g.width)*.5-(mini?1:3))
      const candidates=[0,margin*.58,-margin*.58,margin,-margin]
      let drawn=false
      // At the marker, allow the selected street's name to sit beside
      // a short line rather than directly beneath the view arrow.
      const shifts=g.featured?[0,16,-16,24,-24,29,-29]:[0]
      place:for(const shift of shifts)for(const offset of candidates){
        const px=x+offset*dx-dy*shift,py=y+offset*dy+dx*shift
        const slot={x:px,y:py,dx,dy,l:l+(mini?3:5),r:g.size*.57+(mini?1.2:2.6)}
        const ax=Math.abs(dx)*l+Math.abs(dy)*g.size*.5
        const ay=Math.abs(dy)*l+Math.abs(dx)*g.size*.5
        if(px-ax<3||px+ax>w-3||py-ay<3||py+ay>h-3)continue
        if(used.some(b=>overlap(b,slot)))continue
        used.push(slot)
        ctx.save()
        ctx.translate(px,py);ctx.rotate(Math.atan2(dy,dx))
        ctx.lineWidth=mini?3.15:3.35
        ctx.strokeStyle=mini&&g.featured&&!shift?'#f2cb90':col.rim
        ctx.fillStyle=mini&&g.featured?(shift?'#ffe1af':'#362b1e'):g.featured?'#843b18':col.font
        ctx.strokeText(g.text,0,.55)
        ctx.fillText(g.text,0,.55)
        ctx.restore()
        placed.push(g.name)
        drawn=true;break place
      }
      if(drawn)break
    }
  }
  return placed
}

function roadMesh(ctx,routes,scale,mini,col,current){
  const visible=[],groups=new Map()
  for(const r of routes){
    const a=r.category
    if(scale<.011&&r.k>4||scale<.024&&r.k>5||scale<.236&&r.k===9||scale<.375&&a===5)continue
    const level=(r.deck+1)*8+[2,3,4,5,1,0][a]
    if(!groups.has(level))groups.set(level,{roads:[],a,deck:r.deck})
    groups.get(level).roads.push(r)
    visible.push(r)
  }
  ctx.lineCap=ctx.lineJoin='round'
  const thickness=a=>mini?Math.max([3.5,4.4,5.2,6.53,1.6,1.1][a],[7.1,9.3,11.6,14.3,2,1.2][a]*scale):
    Math.min(124,Math.max([.86,1.51,2.11,3.14,1.2,1.12][a],[7.3,9.7,12.8,15.4,1.62,1.38][a]*scale))
  const outline=mini?1.53:scale>.038?clamp(1+scale*1.09,1.19,2.45):0
  for(const [level,{roads,a,deck}] of [...groups].sort(([a],[b])=>a-b)){
    ctx.globalAlpha=deck<0?.41:1
    const wide=thickness(a)
    ctx.beginPath()
    for(const r of roads)line(ctx,r.p)
    if(a>=4){
      if(a===4&&scale>.3){
        ctx.lineWidth=(wide+3)/scale;ctx.strokeStyle=col.rail;ctx.stroke()
      }
      ctx.lineWidth=wide/scale;ctx.strokeStyle=a===4?col.rail:col.path
      ctx.setLineDash([2.29/scale,2.38/scale]);ctx.stroke();ctx.setLineDash([])
    }else{
      if(outline){
        ctx.lineWidth=(wide+outline+(deck>0?1.1:0))/scale;ctx.strokeStyle=deck>0?col.over:col.case;ctx.stroke()
      }
      ctx.lineWidth=wide/scale;ctx.strokeStyle=col.road[a];ctx.stroke()
    }
    if(current){
      let any=false
      ctx.beginPath()
      for(const r of roads)if(r.name===current){line(ctx,r.p);any=true}
      if(any){
        ctx.lineWidth=Math.max(wide,mini?5:4.3)/scale
        ctx.strokeStyle=col.focus;ctx.stroke()
      }
    }
  }
  ctx.globalAlpha=1
  return visible
}

export function scaleBar(ctx,scale,h,mini){
  const max=(mini?51:90)/scale
  const base=10**Math.floor(Math.log10(max))
  const metres=base*(max/base>=5?5:max/base>=2?2:1),w=metres*scale
  const x=mini?12:16,y=h-(mini?11:17)
  const text=metres>=1000?(metres/1000)+' km':metres+' m'
  ctx.save()
  ctx.textAlign='left';ctx.textBaseline='bottom';ctx.lineJoin='round'
  ctx.font=(mini?'600 10px ':'600 11px ')+face
  const box=ctx.measureText(text).width
  const a=mini?'#1d2e28':'#ffffffed',b=mini?'#fcfff9':'#35483e'
  ctx.strokeStyle=a;ctx.lineWidth=3.2;ctx.strokeText(text,x,y-4)
  ctx.fillStyle=b;ctx.fillText(text,x,y-4)
  ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y-3)
  ctx.stroke();ctx.strokeStyle=b;ctx.lineWidth=1.38;ctx.stroke()
  ctx.restore()
  return rect(x+w*.5,y-8,Math.max(w,box)*.5+4,13)
}
function reserveScale(scale,h,mini){
  return mini?rect(27,h-17,26,13):rect(58,h-22,58,20)
}

export function drawMap(canvas,map,options){
  const {x,z,scale,mini=false,world,areas,current,here,pick}=options
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||!map)return []
  const ctx=canvas.getContext('2d',{alpha:false})
  const ratio=clamp(window.devicePixelRatio||1,mini?2:1.5,2.5)
  const width=Math.round(w*ratio),height=Math.round(h*ratio)
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  ctx.setTransform(width/w,0,0,height/h,0,0)
  const col=mini?dark:light
  ctx.fillStyle=col.sea;ctx.fillRect(0,0,w,h)
  const rx=w*.5/scale,rz=h*.5/scale
  const point=(a,b)=>[w*.5+(a-x)*scale,h*.5+(b-z)*scale]
  ctx.save()
  ctx.translate(w*.5,h*.5);ctx.scale(scale,scale);ctx.translate(-x,-z)
  ctx.lineCap=ctx.lineJoin='round'
  ctx.fillStyle=col.land;ctx.beginPath()
  for(const t of map.coast.near(x,z,rx,rz))line(ctx,t.p,true)
  ctx.fill()
  ctx.strokeStyle=col.coast;ctx.lineWidth=.67/scale;ctx.stroke()
  for(const a of map.parks.near(x,z,rx,rz)){
    ctx.beginPath();line(ctx,a.p,true)
    ctx.fillStyle=a.k===11?col.sea:a.k===8?col.sand:a.k===5?col.forest:col.park
    ctx.fill()
  }
  const ferries=options.transit!==false&&options.marina?.ferries
  if(scale>.062&&atPort(x,z,Math.max(rx,rz)))portChart(ctx,col.land,col.sea)
  if(scale>.115&&options.marina?.tiles){
    ctx.lineWidth=.61/scale
    ctx.strokeStyle=col.coast
    for(const tile of options.marina.tiles){
      if(Math.abs(tile.x+200-x)>tile.r+rx||Math.abs(tile.z+200-z)>tile.r+rz)continue
      for(const d of tile.decks){
        if(d.a>x+rx||d.b>z+rz||d.c<x-rx||d.d<z-rz)continue
        ctx.fillStyle=d.kind===1?col.path:col.built
        ctx.beginPath()
        line(ctx,d.ring,true)
        for(const p of d.holes)line(ctx,p,true)
        ctx.fill('evenodd')
        if(scale>.39&&d.kind!==1)ctx.stroke()
      }
    }
  }
  if(world&&scale>.396){
    const size=Math.max(rx,rz)
    ctx.beginPath()
    const seen=new Set()
    for(const s of world.near(x,z,size))for(const [k,name,p] of s.a){
      if(k!==3&&k!==4&&k!==5)continue
      const key=s.x*10000+s.z+p[0]*10+p[1]
      if(seen.has(key))continue
      seen.add(key)
      line(ctx,p,true,s.x,s.z,.1)
    }
    ctx.fillStyle=col.park
    ctx.fill()
    ctx.beginPath()
    for(const m of world.houses(x,z,size,true)){
      if(m.r[6]===11&&!airlink(m.r)||m.r[6]===13||m.d<z-rz||m.b>z+rz||m.a>x+rx||m.c<x-rx)continue
      line(ctx,m.r[1],true,m.s.x,m.s.z,.1)
      for(const cutout of m.r[11]||[])line(ctx,cutout,true,m.s.x,m.s.z,.1)
    }
    ctx.fillStyle=col.built
    ctx.fill('evenodd')
    if(scale>.687){ctx.strokeStyle=col.outline;ctx.lineWidth=.722/scale;ctx.stroke()}
  }
  if(ferries)sailingLines(ctx,ferries,x,z,rx,rz,scale,mini,pick)
  const shown=roadMesh(ctx,map.roads.near(x,z,rx+12,rz+12),scale,mini,col,current)
  if(options.transit!==false)railwayLines(ctx,x,z,rx,rz,scale,mini)
  ctx.restore()
  const reserved=[reserveScale(scale,h,mini)]
  const selectedStop=options.transit!==false&&(pick?.station||pick?.pier)
  if(mini)reserved.push(rect(w*.5,h*.5,13,13),rect(w-17,20,15,20),rect(w-23,h-9,22,8))
  else{
    reserved.push(rect(w-34,h-110,22,87),rect(w-35,35,22,22),rect(w-109,h-10,110,10),rect(108,30,100,21))
    if(here)reserved.push(rect(...point(...here),11,11))
    if(pick&&!selectedStop)reserved.push(rect(...point(pick.x,pick.z),11,12))
    if(pick)reserved.push(rect(w*.5,h-50,87,26))
  }
  const transit=[],transitNames=new Set()
  const layout={
    font:face,hits:options.transitHits,pick,here:here?point(...here):[w*.5,h*.5],shown:transit,labels:transitNames,
    reserve(x,y,l,r){
      const area=rect(x,y,l,r)
      if(reserved.some(s=>overlap(s,area)))return false
      reserved.push(area)
      return true
    }
  }
  if(options.transit!==false)transitSymbols(ctx,ferries,point,w,h,scale,mini,layout)
  if(x+rx>1590&&x-rx<1960&&z+rz> -750&&z-rz< -250)campusSymbols(ctx,point,w,h,scale,mini,layout)
  if(scale>=(mini?.53:.122)&&memorialPlaces.some(p=>Math.abs(x-p.x)<rx&&Math.abs(z-p.z)<rz))
    placeSymbols(ctx,memorialPlaces,point,w,h,scale,mini,layout)
  const stops=transit.join('|')
  if(canvas.dataset.transit!==stops)canvas.dataset.transit=stops
  const displayed=labels(ctx,shown,areas,point,scale,w,h,mini,col,current,reserved,transitNames)
  scaleBar(ctx,scale,h,mini)
  if(!mini){
    const marker=(pos,r,colour)=>{
      ctx.beginPath();ctx.arc(...point(...pos),r,0,tau)
      ctx.lineWidth=2.7;ctx.strokeStyle='#fff';ctx.fillStyle=colour;ctx.fill();ctx.stroke()
    }
    if(here){
      const [px,py]=point(...here)
      if(Number.isFinite(options.yaw)){
        ctx.save()
        ctx.translate(px,py);ctx.rotate(-options.yaw)
        ctx.beginPath();ctx.moveTo(-6,-9);ctx.lineTo(0,-19);ctx.lineTo(6,-9);ctx.closePath()
        ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke()
        ctx.fillStyle=col.pin;ctx.fill()
        ctx.restore()
      }
      marker(here,6.5,col.pin)
    }
    if(pick&&!transit.includes(pick.name))marker([pick.x,pick.z],7.5,'#e36332')
  }
  return displayed
}
