import {readIndex} from '../auckland/archive.js'
import {clamp} from '../auckland/world-math.js'
import {toWorld} from './geometry.js'
import {directory} from './search.js'

const el=id=>document.getElementById(id)
export function places(centre,choose,areas){
  const input=el('query'),form=el('search'),popup=el('suggest'),list=el('results'),notice=el('notice')
  let items=[],active=-1,timer,revision=0,ready
  const load=()=>ready??=readIndex('names').then(names=>{
    areas(names.areas)
    return directory(names)
  }).catch(error=>{ready=null;throw error})
  load().catch(()=>{})
  function hide(){
    revision++
    clearTimeout(timer)
    popup.hidden=true
    input.setAttribute('aria-expanded','false')
    input.removeAttribute('aria-activedescendant')
  }
  function select(i){
    const item=items[i]
    if(!item)return
    hide()
    input.value=''
    el('clear').hidden=true
    input.blur()
    choose(item)
  }
  function focus(i){
    if(!items.length)return
    active=(i+items.length)%items.length
    for(const li of list.children)li.setAttribute('aria-selected',String(+li.dataset.index===active))
    const node=list.children[active]
    node.scrollIntoView({block:'nearest'})
    input.setAttribute('aria-activedescendant',node.id)
  }
  async function search(now=false){
    clearTimeout(timer)
    const text=input.value.trim()
    el('clear').hidden=!input.value
    items=[]
    active=-1
    list.replaceChildren()
    input.removeAttribute('aria-activedescendant')
    if(!text){hide();return}
    const stamp=++revision
    popup.hidden=false
    input.setAttribute('aria-expanded','true')
    notice.textContent='Searching…'
    try{
      const fn=await load()
      if(stamp!==revision)return
      const hits=await fn(text,centre())
      if(stamp!==revision)return
      items=hits
      notice.textContent=items.length?'':'No match. Try a street name and suburb.'
      for(const [i,item] of items.entries()){
        const li=document.createElement('li')
        li.id='result-'+i
        li.dataset.index=i
        li.setAttribute('role','option')
        li.setAttribute('aria-selected','false')
        li.innerHTML='<svg aria-hidden="true"><use href="#i-pin"/></svg>'
        const label=document.createElement('span'),hint=document.createElement('small')
        label.textContent=item.name
        hint.textContent=item.sub
        label.append(hint);li.append(label);list.append(li)
        li.onclick=()=>select(i)
      }
      if(now)select(0)
    }catch{
      if(stamp===revision)notice.textContent='Could not load addresses. Press Enter to retry.'
    }
  }
  input.oninput=()=>{
    hide()
    el('clear').hidden=!input.value
    items=[]
    if(input.value.trim())timer=setTimeout(search,175)
  }
  input.onfocus=()=>{if(input.value)search()}
  input.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();hide();input.blur();return}
    if(!popup.hidden&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
      e.preventDefault()
      focus(e.key==='ArrowDown'?active+1:active<0?items.length-1:active-1)
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(!popup.hidden&&items.length)select(Math.max(active,0))
    else search(true)
  }
  el('clear').onclick=()=>{input.value='';el('clear').hidden=true;hide();input.focus()}
  document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))hide()})
  form.addEventListener('focusout',e=>{if(e.relatedTarget&&!form.contains(e.relatedTarget))hide()})
}

export function gestures(canvas,view,move,hit,hover,reset,clear){
  const points=new Map()
  const local=e=>{
    const rect=canvas.getBoundingClientRect()
    return [e.clientX-rect.left,e.clientY-rect.top]
  }
  const centre=()=>{
    const [a,b]=points.values()
    return b?[(a[0]+b[0])*.5,(a[1]+b[1])*.5]:a
  }
  const span=()=>{
    const [a,b]=points.values()
    return b?Math.max(2,Math.hypot(a[0]-b[0],a[1]-b[1])):1
  }
  const shift=(from,to,factor)=>{
    const v=view(),[x,z]=toWorld(v,...from)
    const scale=clamp(v.scale*factor,.006,15)
    move(scale,x-(to[0]-v.w/2)/scale,z-(to[1]-v.h/2)/scale)
  }
  const zoom=(factor,at=[view().w/2,view().h/2])=>shift(at,at,factor)
  let start,tap=false
  canvas.onpointerdown=e=>{
    if(e.button!==0||points.size>=2)return
    canvas.setPointerCapture(e.pointerId)
    const p=local(e)
    points.set(e.pointerId,p)
    tap=points.size===1
    start=p
    hover()
    canvas.classList.add('dragging')
  }
  canvas.onpointermove=e=>{
    const p=local(e)
    if(!points.has(e.pointerId)){
      if(!points.size&&e.pointerType==='mouse')hover(...p)
      return
    }
    if(tap&&Math.hypot(start[0]-p[0],start[1]-p[1])<5)return
    tap=false
    const old=centre(),width=span()
    points.set(e.pointerId,p)
    shift(old,centre(),span()/width)
  }
  const finish=e=>{
    if(!points.delete(e.pointerId))return
    if(!points.size)canvas.classList.remove('dragging')
    if(tap&&e.type==='pointerup')hit(...local(e),e.pointerType==='touch')
    tap=false
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish
  canvas.onpointerleave=()=>hover()
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    hover()
    const dy=e.deltaY*(e.deltaMode?16:1)*(e.ctrlKey?.009:.0028)
    zoom(Math.exp(-clamp(dy,-.77,.77)),local(e))
  },{passive:false})
  canvas.ondblclick=e=>{e.preventDefault();zoom(1.85,local(e))}
  canvas.onkeydown=e=>{
    const v=view()
    if(e.key==='Enter')hit(v.w/2,v.h/2)
    else if(e.key==='+'||e.key==='=')zoom(1.5)
    else if(e.key==='-')zoom(1/1.5)
    else if(e.key==='Escape')clear()
    else if(e.key==='Home')reset()
    else{
      const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
      if(!delta)return
      const d=(e.shiftKey?260:72)/v.scale
      move(v.scale,v.x+d*delta[0],v.z+d*delta[1])
    }
    e.preventDefault()
  }
  el('plus').onclick=()=>zoom(1.56)
  el('minus').onclick=()=>zoom(1/1.56)
  el('centre').onclick=reset
}
