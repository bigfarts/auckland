import {Atlas} from './data.js'
import {draw} from './render.js'
import {layers,noCheck,pending} from './layers.js'
import {gestures,places} from './controls.js'
import {describe,instructions} from './inspect.js'
import {locate,interior,nearby,toWorld,updateView,viewBox} from './geometry.js'

const el=id=>document.getElementById(id)
const canvas=el('atlas'),map=el('map'),app=el('app')
const options=new URLSearchParams(location.search)
const original={x:4235.3,z:-2720.95}
const mobile=matchMedia('(max-width:770px)')
const atlas=new Atlas(schedule)
let view,data,buildings=[],areas=[],focus,point,waiting,hover,frame,stamp,request
let aerial=options.get('base')!=='map',hidden=options.get('outlines')==='off'
const initialLayer=options.get('layer')
if(Object.hasOwn(layers,initialLayer))el('layer').value=initialLayer
function pair(text){
  if(!text)return
  const a=text.split(',').slice(0,2)
  if(a.length===2&&a.every(n=>n.trim()&&Number.isFinite(+n)&&Math.abs(+n)<150000))return {x:+a[0],z:+a[1]}
}
const here=pair(options.get('here'))
const camera={}
const start=here||{x:4245,z:mobile.matches?-2709:-2770}
updateView(camera,+options.get('scale')|| (here?3.48:mobile.matches?2.22:2.62),start.x,start.z)
const selected=pair(options.get('pick'))
waiting=here?(selected||options.get('pick')!=='none'?{...(selected||here),id:+options.get('id')||null,
  owner:options.get('owner'),stamp:options.has('stamp')?+options.get('stamp'):null}:null):original

function schedule(){
  if(!frame)frame=requestAnimationFrame(paint)
}
function visibleUI(){
  el('aerial').setAttribute('aria-pressed',String(aerial))
  el('streets').setAttribute('aria-pressed',String(!aerial))
  el('visible').setAttribute('aria-pressed',String(!hidden))
  el('visible').title=hidden?'Show outlines and labels':'Hide outlines and labels'
}
function expand(open){
  // The expanded mobile panel leaves only a short strip of map visible.
  if(open&&focus){
    const [x,z]=interior(focus)
    move(camera.scale,x,z)
  }
  app.classList.toggle('expanded',open)
  el('expand').setAttribute('aria-expanded',String(open))
  el('expand').querySelector('span').textContent=open?'Collapse':'Details'
  el('info').scrollTop=0
}
function apply(f,p){
  focus=f;point=p;waiting=null;stamp=null
  expand(false)
  schedule()
}
function clear(){
  apply(null,null)
}
function find(target){
  if(!target||(!view.close&&!target.id))return
  // Number searches use metre-rounded map coordinates. Check the original
  // address point before attributing a record near the edge of a plan.
  if(target.type==='address'){
    const address=data.pages.flatMap(s=>s.addresses).find(a=>a.name===target.name&&
      a.sub===target.sub&&Math.hypot(a.x-target.x,a.z-target.z)<1.5)
    if(!address&&data.loading)return
    if(address)target={...target,...address}
  }
  const items=target.id&&data.pin?data.pin.buildings:data.pages.flatMap(p=>p.buildings)
  const hit=target.id?items.find(f=>f.id===target.id&&
    (target.stamp==null||target.stamp===f.stamp)):locate(items,target.x,target.z)
  if(hit){
    apply(hit,target.type==='address'?target:null)
  }else if(!data.loading){
    apply(null,{...target,mismatch:!!target.id})
  }
}

function keep(){
  const rect=map.getBoundingClientRect(),avoid=[]
  for(const id of ['maps','share','legend','scale','credits']){
    const b=el(id).getBoundingClientRect()
    if(b.width)avoid.push({x:b.x-rect.x+b.width/2,y:b.y-rect.y+b.height/2,dx:b.width/2,dy:b.height/2})
  }
  return avoid
}
function legend(layer,counts){
  const key=el('key')
  el('legend').hidden=!view.close
  if(hidden||!view.close){
    key.replaceChildren()
    return
  }
  const rows=Object.values(layer.items)
  for(const extra of [pending,noCheck])if(counts.has(extra))rows.push(extra)
  const signature=el('layer').value+':'+aerial+':'+rows.map(o=>o[0]+(counts.get(o)||0)).join(',')
  if(key.dataset.values===signature&&key.childElementCount)return
  key.dataset.values=signature
  key.replaceChildren()
  for(const row of rows){
    const item=document.createElement('div')
    const dot=document.createElement('i'),value=document.createElement('b')
    dot.className=row===noCheck?'dot missing':'dot';dot.style.setProperty('--color',row[aerial?1:2])
    value.textContent=(counts.get(row)||0).toLocaleString('en-NZ')
    item.append(dot,row[0],value)
    key.append(item)
  }
  const hint=document.createElement('small')
  hint.textContent='Buildings in view'
  key.append(hint)
}
function toolbar(){
  const width=view.w<365?80:Math.min(108,view.w-292)
  const distance=width/view.scale,base=10**Math.floor(Math.log10(distance))
  const bar=base*[5,2.5,2,1].find(n=>n<=distance/base+1e-8)
  el('scale').textContent=bar>=1000?(bar/1000)+' km':bar+' m'
  el('scale').style.width=bar*view.scale+'px'
  el('plus').disabled=camera.scale>=15
  el('minus').disabled=camera.scale<=.006
  el('progress').hidden=!data.loading
  el('retry').hidden=!data.failed
  const air=aerial&&view.close
  el('photoCredit').textContent=air?'Aerial © Auckland Council / NIWA · ':''
  el('maps').hidden=!view.close
  el('centre').title=focus||point?'Centre on selection':'Return to Devonport'
  el('centre').setAttribute('aria-label',el('centre').title)
}
function panel(){
  const match=data.pin||focus&&data.pages.find(s=>s.i+'_'+s.j===focus.owner)
  const key=focus?[focus.id,focus.stamp,!!focus.evidence,match?.failed,!!focus.raw,el('layer').value,data.pages.map(s=>s.i+'_'+s.j)].join('|'):
    [point?.x,point?.z,waiting?.x,waiting?.z,Math.round(view.x),Math.round(view.z),view.close].join('|')
  if(key===stamp)return
  stamp=key
  const more=el('record').querySelector('details[open]')
  if(focus){
    const pages=match&&!data.pages.includes(match)?[...data.pages,match]:data.pages
    describe(focus,pages,match?.failed,point?.name,el('layer').value)
    if(more&&el('record').querySelector('details'))el('record').querySelector('details').open=true
  }else instructions(point||waiting,view,!!waiting&&data.loading)
}
function paint(){
  frame=0
  view=viewBox(camera,map.clientWidth,map.clientHeight)
  if(!view.w||!view.h)return
  data=atlas.read(view,aerial,waiting?.id?waiting.owner:focus?.owner)
  if(waiting)find(waiting)
  // The owning sheet may have been evicted while looking across town.
  if(focus){
    const owner=data.pin||data.pages.find(s=>s.i+'_'+s.j===focus.owner)
    focus=owner?.buildings.find(f=>f.id===focus.id&&f.stamp===focus.stamp)||focus
  }
  const layer=layers[el('layer').value]
  const result=draw(canvas,view,data,{aerial,layer,hidden,focus,point,hover,areas,keep:keep()})
  buildings=result.buildings
  legend(layer,result.counts)
  toolbar()
  panel()
  canvas.dataset.ready=String(!data.loading)
  canvas.dataset.buildings=buildings.length
}

function select(place){
  const zoom={address:5.43,point:4.21,place:3.1,street:2.42,suburb:1.04}
  const level=Math.max(zoom[place.type],map.clientWidth/2000,map.clientHeight/1800)
  updateView(camera,level,place.x,place.z)
  clear()
  if(['address','point','place'].includes(place.type))waiting=place
  else point={...place,road:place.type==='street'?place.name:''}
  if(hidden){hidden=false;visibleUI()}
  canvas.focus({preventScroll:true})
}
function move(scale,x,z){
  updateView(camera,scale,x,z)
  waiting=null
  schedule()
}
function hit(u,v,touch){
  const [x,z]=toWorld(view,u,v)
  if(mobile.matches&&app.classList.contains('expanded'))expand(false)
  if(!view.close){
    const s=Math.max(view.scale*3.2,Math.min(1.4,view.scale*9))
    move(s,x,z)
    return
  }
  const f=locate(buildings,x,z,(touch?7:2)/view.scale)
  if(f){
    hidden=false;visibleUI()
    apply(f,null)
  }else if(data.loading){
    waiting={x,z}
    schedule()
  }else if(focus||point)clear()
  else apply(null,{x,z})
}
function over(u,v){
  const tip=el('tooltip')
  const f=u==null||hidden||!view.close?null:locate(buildings,...toWorld(view,u,v))
  if(f!==hover){
    hover=f;tip.hidden=!f;canvas.classList.toggle('hovering',!!f)
    if(f){
      const {numbers,road}=nearby(f,data.pages)
      tip.textContent=f.name||numbers[0]?.name||(road?'Near '+road:'Building '+f.id)
    }
    schedule()
  }
  if(f){
    tip.style.left=Math.max(4,Math.min(view.w-tip.offsetWidth-5,u+14))+'px'
    tip.style.top=(v+52<view.h?v+13:v-45)+'px'
  }
}
function reset(){
  const [x,z]=focus?interior(focus):point?[point.x,point.z]:[start.x,start.z]
  move(focus||point?Math.max(2.85,view.scale):2.62,x,z)
}

function permalink(){
  const url=new URL(location.href)
  url.search='';url.hash=''
  const p=url.searchParams
  const coord=(x,z)=>x.toFixed(3)+','+z.toFixed(3)
  p.set('here',coord(camera.x,camera.z));p.set('scale',camera.scale.toFixed(4))
  p.set('layer',el('layer').value)
  if(!aerial)p.set('base','map')
  if(hidden)p.set('outlines','off')
  if(focus){
    p.set('pick',coord(...interior(focus)))
    p.set('id',focus.id);p.set('stamp',focus.stamp);p.set('owner',focus.owner)
  }else if(waiting||point){
    const a=waiting||point
    p.set('pick',coord(a.x,a.z))
  }else p.set('pick','none')
  return url.href
}

function notify(text){
  const notice=el('feedback')
  clearTimeout(request)
  notice.hidden=false;notice.textContent=text
  request=setTimeout(()=>{notice.hidden=true},2100)
}
el('share').onclick=async ()=>{
  const url=permalink()
  try{
    await navigator.clipboard.writeText(url)
    notify('Map link copied')
  }catch{
    el('link').value=url;el('permalink').showModal();el('link').select()
  }
}
el('help').onclick=()=>el('guide').showModal()
el('dismiss').onclick=()=>el('guide').close()
el('done').onclick=()=>el('permalink').close()
el('close').onclick=clear
el('expand').onclick=()=>expand(!app.classList.contains('expanded'))
el('retry').onclick=()=>atlas.retry()
el('aerial').onclick=()=>{aerial=true;visibleUI();schedule()}
el('streets').onclick=()=>{aerial=false;visibleUI();schedule()}
el('visible').onclick=()=>{hidden=!hidden;visibleUI();over();schedule()}
el('layer').onchange=()=>{hidden=false;visibleUI();schedule()}
places(()=>camera,select,names=>{areas=names;schedule()})
gestures(canvas,()=>viewBox(camera,map.clientWidth,map.clientHeight),move,hit,over,reset,clear)
visibleUI()
new ResizeObserver(schedule).observe(map)
schedule()
